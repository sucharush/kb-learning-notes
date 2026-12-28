<script setup>
import TaskTrace from '../.vitepress/theme/TaskTrace.vue'
</script>

# Session, State & Request Management {#overview}

A reader asks a library assistant for books about the night sky. It lists *Night sky atlas* first and *Sky photography* second. The reader asks, “Is the second one good for learning photography?” Halfway through the reply, the page reloads.

The reader is still signed in and the chat history is visible. **Has generation stopped? Would resending the question produce two answers? Will the next model call know what “the second one” refers to?**

Each question concerns an object with its own lifetime.

| Object | When it starts | What happens next |
| --- | --- | --- |
| HTTP request | A client makes one attempt | Once the response ends, checking progress takes another request |
| Authentication session | A successful sign-in establishes a session | It can span many requests and page reloads |
| Conversation | The app creates a thread and records relationships between messages | It can survive sign-out and a change of device |
| Task | The service accepts a generation operation | It can outlive the submission request and browser connection |
| Model context | The app assembles input for one model call | The next call needs the relevant information supplied or referenced again |

In this design, the server stores conversations, a background task generates each answer and the browser can retrieve progress. The IDs, event numbers and status names below are application conventions.

## 1. Request and response {#requests}

### One question can involve many requests {#messages}

Recall the [HTTP message structure](../deployment/index.md#http). The browser submits a follow-up in conversation `C7`. The service returns a task identifier first. These excerpts omit unrelated fields.

```http
POST /conversations/C7/turns HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json
Idempotency-Key: K1

{"text":"Is the second one good for learning photography?"}
```

```http
HTTP/1.1 202 Accepted
Location: /tasks/T9
Content-Type: application/json

{"taskId":"T9","status":"Pending"}
```

- **Headers** carry metadata. The [Authorization header](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1) carries a bearer token. The key `K1` identifies the reader's intent to submit this turn once.
- The **body** carries the follow-up in the request and the initial status in the response. [202 Accepted](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.3) means the service accepted the request. The task could still fail.
- **Query parameters** follow the question mark in a URL. For example, `GET /tasks/T9/events?after=12` asks for updates after event 12. URLs may appear in logs, so keep credentials out of them.

Another common design uses `Set-Cookie` to store a **session ID** in a browser cookie. The browser sends it back in the `Cookie` header on eligible requests. The server uses the ID to look up the login session. A cookie is a mechanism for storing and sending data. A session ID is one value it can carry. The bearer example and cookie-based sign-in can be used independently.

### Building a trusted request context {#request-context}

```text
Validate credentials → Identify U3 → Check U3's access to C7 → Create T9
```

A **request context** holds information shared across the layers handling one request. After validating credentials, the entry point can attach the verified identity, request ID and deadline. A user ID supplied in the body proves nothing about the caller's identity. Access to `C7`, task `T9` and the retrieved records each needs an authorization check.

| Identifier | Scope in this example | On retry |
| --- | --- | --- |
| Request ID | One attempt, such as `R1` | The next attempt gets `R2` |
| Correlation ID | Links requests, background work and downstream logs for one operation | Can stay the same |
| Idempotency key | Lets the service recognize a repeated submission, such as `K1` | Reuse the key for the same operation |

Pass the necessary correlation information explicitly across service boundaries. Each downstream service verifies the caller using credentials it can validate. [W3C Trace Context](https://www.w3.org/TR/trace-context/) describes one way to propagate tracing information. A trace identifier grants no access.

A task may outlive the request. Save the minimum information needed to execute it, such as its owner, conversation and input message version. Recheck permissions as needed when the task runs. Avoid storing the original cookie or bearer token as long-lived task data.

## 2. Session management {#sessions}

### Sign-in sessions and conversations {#session-ids}

An **authentication session** lets a service recognize a signed-in caller over time. A **conversation session** represents a continuing exchange. This application stores the history independently of the login session.

| Event | User ID | Login session ID | Conversation ID |
| --- | --- | --- | --- |
| First question on a laptop | U3 | S1 | C7 |
| New chat in the same browser | U3 | S1 | C8 |
| Sign in on a phone and continue the first chat | U3 | S2 | C7 |
| Sign out on the laptop, sign in again and reopen the first chat | U3 | S3 | C7 |

The user ID identifies an account, the session ID identifies one sign-in session and the conversation ID identifies a thread. Knowing `C7` grants no access to it. Whether signing out of `S1` also revokes `S2` depends on the sign-out policy.

### From creation to destruction {#session-lifecycle}

Consider a login session held on the server.

1. **Create.** After authentication, generate a fresh, unpredictable session ID. Record the user, creation time and expiry. The browser can store the ID in a cookie with `Secure`, `HttpOnly` and an appropriate `SameSite` setting.
2. **Restore.** On reload, the server checks the returned ID, expiration and revocation status. It can then load conversations the user may access.
3. **Expire.** An idle timeout limits inactivity. An absolute timeout caps the lifetime from creation. The server enforces both limits.
4. **Destroy.** At sign-out, invalidate the server record and clear the login cookie. Deleting chats, cancelling tasks and revoking sessions on other devices each follow their own rules.

The [session management guide](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) covers ID protection and invalidation. In [OAuth 2.0](../deployment/index.md#oauth), the client presents an **access token** to a resource API. If issued a **refresh token**, the client can present it to the authorization server to obtain a new access token while the grant remains valid. The refresh token can also expire or be revoked. Reloading a page, renewing credentials and restoring a chat are independent actions. [RFC 6749 §1.5](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)

### Where session state lives {#session-storage}

**Stateful** and **stateless** depend on the boundary under discussion. If later requests must reach the process holding the login record, that process keeps state across requests. If any instance can handle the request using its credentials and a shared store, the application instances can be stateless even though the system retains sessions and conversations.

| Session storage | What happens on restart or a change of instance? | Decision |
| --- | --- | --- |
| Process memory | Other processes cannot see the record. A restart loses it. | Can users tolerate signing in again? |
| Shared key-value store such as [Redis](https://redis.io/docs/latest/develop/use-cases/session-store/) | Instances can look up the same ID. Entries can have a time to live (TTL). | Choose expiry, eviction and persistence policies |
| Persistent database | Records survive independently of the application process | Decide how to enforce expiry, revoke access and remove old records |

## 3. State management {#state}

### Recovering after a page reload {#restore}

Suppose the server has saved 18 output fragments for task `T9`. The browser has rendered only 12. Both views can be accurate at their respective points in the stream.

| State | Authoritative source | Recovery |
| --- | --- | --- |
| Draft and scroll position | Client-side state | Memory-only values disappear. Separate locally saved drafts by account and conversation. |
| Message history, selected branch and task status | Server-side state | Recheck access and fetch the records |
| Reply on screen | Client view built from a server snapshot and updates | Resume from a known position in the same task |

**Initialization** loads a snapshot. **Updates** append fragments in sequence. **Persistence** determines what survives a restart. **Synchronization** brings the client view up to date with the server.

If the new snapshot includes fragments 1 through 18, apply only events from 19 onward. If the client kept the first 12 fragments, it can instead fetch the rest after 12. **The resume position must match the content actually retained.** Remembering 12 while losing the text would drop the opening. Ignore duplicate events by task and sequence number. On a gap, fetch missing events or reload the snapshot. A service without event history can restore only what it persisted.

### Two tabs editing the same message {#concurrency}

Two tabs read version 4 of message `M3`. A saves first, creating version 5. B submits an edit based on version 4. An unconditional write would erase A's changes.

With **optimistic concurrency control**, the server checks “still version 4” and performs the write in one atomic operation. B's condition fails. B can fetch version 5 and choose to merge or branch. HTTP can express the condition with a strong ETag and [If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1). A failed precondition usually returns `412 Precondition Failed`.

Version checks handle competing edits. A different problem arises when the same edit arrives twice.

## 4. Task and request lifecycle {#tasks}

### Can work continue after the response? {#task-status}

A **synchronous request** waits for the result within the interaction. An **asynchronous task** lets the service return a task ID (also called a job ID) and deliver the result later. Task `T9` can run after submission request `R1` ends. A request can also deliver partial output as it is computed. Streaming and independent task execution are separate design choices.

```text
Pending → Running → Completed
   │         ├────→ Failed
   │         └────→ Cancelled
   └──────────────→ Cancelled
```

Pending work awaits execution. Running work has started. This design records Completed after saving the result, Failed on execution failure and Cancelled once cancellation is confirmed. Completion and cancellation can race. The service must settle the final state atomically so a late event cannot overwrite a confirmed outcome.

### How progress reaches the client {#streaming}

| Mechanism | How updates arrive | When it helps |
| --- | --- | --- |
| Polling | The client periodically requests the latest state | Completion matters more than immediate updates |
| Streaming response | The client reads chunks from a single response | Displaying a reply as it is generated |
| [Server-sent events (SSE)](https://html.spec.whatwg.org/multipage/server-sent-events.html) | The server pushes named events over an HTTP stream | Progress and text updates, with a separate request for cancellation |
| [WebSocket](https://www.rfc-editor.org/rfc/rfc6455.html) | Either peer can send messages over an established connection | Frequent exchange of control messages and updates |

SSE is a form of streaming. Event IDs can help a reconnecting client report its last position. Replay depends on whether the server retained events. A closed connection, a pause in output and a finished task are distinct observations.

### Timeouts, retries and idempotency {#idempotency}

Suppose the service created `T9` but the browser timed out before receiving the response. A **timeout** tells us only that the caller stopped waiting. A **retry** makes another HTTP request. **Cancellation** requires communicating the intent to stop and checking the outcome. External actions that already took effect do not automatically roll back.

[Idempotency](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) concerns the intended server-side effect of repeating the same request. A task-creation POST can support request deduplication through the following contract.

| Action | Request ID | Idempotency key | Result |
| --- | --- | --- | --- |
| First submission, response lost | R1 | K1 | Create T9 |
| Retry the same submission | R2 | K1 | Recover T9 |
| Reader asks for a new answer | R3 | K2 | Create T10 |

Within the scope of a user and operation, atomically record the key, an input fingerprint and the associated task. For the same key and input, return the existing task or report work in progress. Reject conflicting input under the same key. Two requests that independently check and then create can still duplicate work. The guarantee ends when the deduplication record expires. External writes inside the task need their own protection.

### Compare four actions at the same instant {#compare}

<TaskTrace />

## 5. LLM conversation management {#conversation}

### History and the current context {#context-window}

**Message history** records what happened. A **message role** identifies the source and purpose of an entry, such as instructions (system), a reader's question (user), a reply or tool call (assistant), or a result (tool). Names vary by interface.

**Conversation context** is the information available to a particular model call. In a multi-turn conversation, the follow-up depends on the earlier order of the books. A summary saying “we discussed two books about the night sky” loses the referent of “the second one,” even when the full transcript is safely stored.

Consider a model with a shared input and output **context window** of 8,192 tokens. Reserve 1,024 for the answer. Instructions and the current question use 768, and retrieved passages and tool results use 2,048. The maximum remaining history budget is

$$
8192 - 1024 - 768 - 2048 = 4352 \text{ tokens}.
$$

The counts include message formatting overhead. Actual limits depend on the model. [RAG context construction](../retrieval/rag.md#context-construction-under-a-budget) draws on the same budget.

- **Truncation** removes older turns. Keep coherent exchanges and tool call–result pairs together.
- **Summarization** compresses earlier turns. Here the summary could retain “First B1, second B2, B2 is *Sky photography*.” Retrieve the original message when needed. A title suggests a subject but provides little evidence of suitability for beginners.

### Editing, regenerating and interrupting {#branches}

One design records a parent for each message and builds the model input along the selected branch.

```text
M1 user → M2 assistant (B1, B2)
           ├─ M3 user (second?) ─┬─ M4 assistant (T9)
           │                     └─ M5 assistant (T10)
           └─ M6 user (first?) ──── M7 assistant
```

- **Regenerate** keeps M3 and its ancestors, then starts T10. M4 and M5 are alternative answers. A follow-up uses only the selected path.
- **Edit** saves the revised question as M6, continuing from M2. An answer to M3 should stay out of the context for M6.
- **Interrupt** can stop rendering immediately and request cancellation of T9. Route fragments by task and message ID. Mark any partial answer incomplete if cancellation succeeds. Late fragments from T9 must never appear in M5.

### Tool calls have state too {#tools}

The [agent runtime](../deployment/index.md#tools-and-agent-runtimes) can look up B2 before answering. Each result needs to be matched to its call.

```text
assistant  Tool Call    call_1   lookup(B2)
tool       Tool Result  call_1   Sky photography
assistant  Answer                …
```

Record the call ID, arguments, execution status and result. This keeps parallel results paired even when they arrive out of order. On recovery, check which calls finished and which outcomes remain unknown. A reservation submitted before an interruption may have succeeded. Check its status or reuse its original operation key before retrying. Generating a new answer should never silently make a second reservation.

**Return to the page reload.** Restore the user and conversation, then check the task by ID. Show the saved reply if T9 completed. Resume from the snapshot position if it is running. Mark unfinished content if it was cancelled. Only start a new generation operation when the reader actually asks for another candidate.
