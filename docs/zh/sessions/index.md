<script setup>
import TaskTrace from '../../.vitepress/theme/TaskTrace.vue'
</script>

# 会话、状态与请求管理 {#overview}

读者问图书馆助手「有哪些关于夜空的书？」助手依次列出 *Night sky atlas* 和 *Sky photography*。读者追问「第二本适合学摄影吗？」回答刚显示一半，页面被刷新了。

刷新页面会断开原来接收回答的连接。那服务端还会继续生成吗？

在本例里，会。我们让服务端在后台生成回答，浏览器随时可以再问它「刚才写到哪里了？」要看清浏览器怎样找回这条回答，先回到读者按下发送键的那一刻。

## 1. 请求与响应 {#requests}

### 一个问题可以对应多个请求 {#messages}

[搜索书目时](../deployment/runtime.md#http)，浏览器发出一次请求，就收到了两本书的记录。聊天回答可能要等得更久。这里，服务端先告诉浏览器「问题收到了」，并给这次生成分配一个编号。浏览器之后可以拿着编号查询进度。

先在下面两段消息中找两个编号。浏览器告诉服务端要继续哪一段对话（C7）。服务端告诉浏览器接下来要跟踪哪个任务（T9）。

```http
POST /conversations/C7/turns HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json
Idempotency-Key: K1

{"text":"第二本适合学摄影吗？"}
```

```http
HTTP/1.1 202 Accepted
Location: /tasks/T9
Content-Type: application/json

{"taskId":"T9","status":"Pending"}
```

第一段消息的正文（Body）里有读者的追问。第二段的正文里，T9 的状态是 Pending，意思是还在等待执行。[202 Accepted](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.3.3) 表示服务端接下了这件事。真正的回答要稍后才能拿到。

假设后来浏览器显示了 12 个文字片段，页面才刷新。如果浏览器保留了这些内容，就可以再发一次请求 `GET /tasks/T9/events?after=12`。问号后的查询参数（Query Parameter）`after=12` 告诉服务端从第 12 个片段之后继续。**请求换了一次，追踪的仍是 T9。**

::: details 请求头里的另外两行有什么用？
[Authorization Header](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1) 携带 Bearer Token，供服务验证。网址可能进入日志，要避免把访问凭据放进网址。

`Idempotency-Key: K1` 用来识别同一次提交的重试。[第 4 节](#idempotency)会比较重试和重新生成。
:::

### 如何从请求得到可信的用户信息 {#request-context}

```text
验证凭据 → 确认用户 U3 → 检查 U3 能否操作 C7 → 创建任务 T9
```

**Request Context** 是处理一次请求时各层共享的信息。入口验证凭据后，把确认的用户身份、请求编号和截止时间等放入上下文。请求体里自行填写的 User ID 不能作为身份证明。访问 `C7`、查询 `T9` 和读取检索结果时，都要检查相应权限。

| 标识 | 本例中的范围 | 重试时 |
| --- | --- | --- |
| Request ID | 一次请求尝试，如 `R1` | 新请求分配 `R2` |
| Correlation ID | 将同一操作的请求、后台执行和下游日志关联起来 | 可以沿用同一个关联编号 |
| Idempotency Key | 服务端用来识别重复提交的键，如 `K1` | 同一次操作沿用原键 |

::: details 如果后台任务还要调用其他服务，哪些信息需要传过去？
跨服务调用要显式传递需要的关联信息，下游用自己能验证的凭据确认调用方。可参考 [W3C Trace Context](https://www.w3.org/TR/trace-context/) 中的跨服务追踪机制。追踪编号本身不授予访问权。

后台任务可能活得比请求久。创建任务时应保存它所需的最少信息，例如所属用户、对话和输入消息版本。执行时按需重新检查权限，避免把原请求里的 Cookie 或 Bearer Token 当作长期任务数据。
:::

## 2. 会话管理 {#sessions}

### 登录会话和对话会话 {#session-ids}

**Authentication Session** 让服务在一段时间内识别已经登录的调用者。**Conversation Session** 描述一段持续的交互。本例让对话历史独立于登录状态保存。

| 场景 | User ID | 登录 Session ID | Conversation ID |
| --- | --- | --- | --- |
| 电脑上首次提问 | U3 | S1 | C7 |
| 同一浏览器新建对话 | U3 | S1 | C8 |
| 手机上登录后继续原对话 | U3 | S2 | C7 |
| 电脑退出后重新登录，打开原对话 | U3 | S3 | C7 |

User ID 指向账户，Session ID 指向一次登录，对话 ID 指向一组消息。知道 `C7` 的编号不代表有权打开它。退出电脑上的 `S1` 是否同时撤销手机上的 `S2`，取决于退出策略。

### 从创建到销毁 {#session-lifecycle}

上面的请求用 Access Token 访问 API。现在看另一种常见的网页登录方式。服务端保存一条登录记录，请浏览器用 **Cookie** 记住这条记录的编号，也就是 Session ID。

登录时，服务端通过响应头 `Set-Cookie` 交代浏览器保存这个值。以后只要请求符合 Cookie 的发送规则，浏览器就会在请求头 `Cookie` 中带回它。这样，刷新页面之后服务端也能找到原来的登录记录。

1. **创建**。认证成功后生成新的、不可预测的 Session ID，记录用户、创建时间与有效期。浏览器可通过带有 `Secure`、`HttpOnly` 和适当 `SameSite` 属性的 Cookie 保存它。
2. **恢复**。页面刷新后，服务端检查随请求返回的 ID、有效期和撤销状态。确认身份后再加载该用户可访问的对话。
3. **过期**。空闲期限限制多久没有活动就失效，绝对期限限制从创建起最长能持续多久。服务端负责执行这些限制。
4. **销毁**。退出时使服务端记录失效，并清除浏览器中的登录 Cookie。删除对话、取消任务和撤销其他设备的登录各有自己的规则。

::: details 刷新页面会自动续期 Access Token 吗？
[Session 管理指南](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)讨论了 Session ID 的保护与失效。

[OAuth 2.0](../deployment/identity.md#oauth) 中，**Access Token** 用于访问资源 API。若签发了 **Refresh Token**，客户端可在授权仍有效时向授权服务器申请新的 Access Token。Refresh Token 也可能过期或被撤销。刷新网页、续期凭据和恢复对话是三个独立动作。[RFC 6749 §1.5](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5)
:::

### 状态放在哪里 {#session-storage}

假设网站有 A、B 两个进程轮流接待读者。登录时是 A 处理的，刷新后这次请求却到了 B。B 能找到刚才的登录记录吗？

如果只有 A 在自己的内存里记住了这次登录，后续请求就依赖 A。我们说这个进程是有状态的（Stateful）。

如果 A 把记录存到两边都能读取的地方，B 也能按 Session ID 找到它。此时两个进程可以不保留上次请求的状态（Stateless），整个系统仍然记得谁登录了。

| Session Storage | 切换实例或重启时 | 需要作出的选择 |
| --- | --- | --- |
| 进程内存 | 其他进程看不到本地记录，重启会丢失 | 是否能接受重新登录 |
| 共享键值存储，如 [Redis](https://redis.io/docs/latest/develop/use-cases/session-store/) | 多个实例可按 ID 查询，记录可设置生存时间（TTL） | 过期、淘汰和持久化策略 |
| 持久化数据库 | 记录可独立于应用进程保留 | 如何检查有效期、撤销和清理旧记录 |

## 3. 状态管理 {#state}

### 刷新后怎样恢复 {#restore}

假设服务端已保存任务 `T9` 的前 18 个输出片段，浏览器只渲染到第 12 个。此时双方看到的内容不同，却都可能是正确的。

| 状态 | 谁持有权威版本 | 刷新后的处理 |
| --- | --- | --- |
| 输入框草稿、滚动位置 | 客户端（Client-side State） | 仅在内存中保存的部分会丢失。本地保存的草稿需按账户和对话区分 |
| 消息历史、当前分支、任务状态 | 服务端（Server-side State） | 验证权限后重新读取 |
| 正在显示的回答 | 客户端根据服务端快照和增量构造 | 从同一任务的已知位置继续 |

先看服务端的一份**快照**。它保存了某个时刻的回答正文，并注明这段文字写到了第几个片段。刷新后应该从哪里接着读，取决于浏览器拿到了什么。

- 取回了写到第 18 个片段的快照，就从第 19 个接着读。
- 如果本地还留着前 12 个片段，也可以从第 13 个开始补。
- 如果只记住了数字 12，却丢掉了正文，直接从 13 开始就会缺少开头。这时先取回已保存的文字。

用已有内容建立初始画面叫**初始化**。收到新片段再追加到画面上叫**更新**。把正文保存下来，让页面关闭后仍然能找回，叫**持久化**。让浏览器逐步追上服务端的进度，就是这里的**状态同步**。

任务编号和片段序号还能用来识别重复或缺失的内容。遇到缺口，可以请求补发或重读快照。能恢复多少，取决于哪一端实际保存了正文。

### 两个标签页同时编辑 {#concurrency}

两个标签页都读到消息 `M3` 的版本 4。A 先提交修改，服务端将版本更新为 5。B 仍按版本 4 提交。直接覆盖会让 A 的修改消失。

采用**乐观并发控制**时，服务端把「当前仍是版本 4」与写入放在同一个原子操作中。B 的条件不再成立，可以先取回版本 5，再选择合并或另开分支。HTTP 可用强 ETag 和 [If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) 表达这个条件，失败时通常返回 `412 Precondition Failed`。

版本检查处理的是两个不同修改之间的冲突。接下来讨论同一个修改被提交两次的问题。

## 4. 任务与请求生命周期 {#tasks}

### 请求结束后，任务还在运行吗 {#task-status}

**同步请求**让客户端在这次交互中等待结果。**异步任务**允许服务先返回 Task ID（也称 Job ID），稍后再取得结果。即使提交请求 `R1` 已结束，任务 `T9` 仍可运行。一次请求也可以边算边返回内容，是否分段传输与是否创建独立任务是两个设计选择。

```text
Pending → Running → Completed
   │         ├────→ Failed
   │         └────→ Cancelled
   └──────────────→ Cancelled
```

本例中，Pending 表示等待执行，Running 表示正在执行。结果保存成功后才进入 Completed。执行出错进入 Failed，确认取消后进入 Cancelled。完成和取消可能同时发生，服务端需要原子地确定最终状态，避免迟到的事件覆盖已确认的结果。

### 客户端怎样获得进度 {#streaming}

| 机制 | 消息如何到达 | 适用场景 |
| --- | --- | --- |
| Polling | 客户端定期发请求读取最新状态 | 只关心是否完成，能接受轮询间隔带来的延迟 |
| Streaming Response | 在同一个响应中逐步读取数据 | 边生成边显示回答 |
| [SSE](https://html.spec.whatwg.org/multipage/server-sent-events.html) | 服务端通过 HTTP 事件流向客户端推送命名事件 | 传递进度或文本片段，客户端可另发取消请求 |
| [WebSocket](https://www.rfc-editor.org/rfc/rfc6455.html) | 建立连接后双方都可主动发消息 | 需要频繁交换控制消息与更新 |

SSE 是流式传输的一种形式。事件 ID 可帮助客户端重连时报告上次收到的位置。能否补发仍取决于服务端是否保留事件。连接关闭、输出停止和任务完成需要分别判断。

### 超时、重试与幂等性 {#idempotency}

假设服务端已经创建 `T9`，但浏览器在收到响应前超时。**Timeout** 只说明调用方等不到结果。**Retry** 会产生新的 HTTP 请求。**Cancellation** 需要把取消意图传给执行方，再确认它是否停止。已经生效的外部操作不会自动回滚。

[幂等性（Idempotency）](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)关注重复执行同一请求对服务端产生的预期效果。创建任务的 POST 可以通过以下约定实现请求去重（Request Deduplication）。

| 操作 | Request ID | Idempotency Key | 结果 |
| --- | --- | --- | --- |
| 第一次提交，响应丢失 | R1 | K1 | 创建 T9 |
| 原样重试 | R2 | K1 | 找回 T9 |
| 读者主动要求重新生成 | R3 | K2 | 创建 T10 |

服务端在用户和操作范围内原子地登记键、输入摘要和任务关联。同键同输入返回原任务或报告处理中，同键不同输入应拒绝。若两个请求都先查询、再各自创建，就仍可能重复执行。保留期结束后去重保证也会结束。任务内部的外部写操作还需要自己的保护。

### 对照实验：同一时刻的四种选择 {#compare}

<TaskTrace zh />

## 5. 大模型对话管理 {#conversation}

### 历史记录与本轮上下文 {#context-window}

**Message History** 保存对话中发生过的事情。**Message Role** 标明内容来源和用途，例如系统指令（system）、读者提问（user）、模型回答或工具调用（assistant）、工具结果（tool）。具体角色名随接口而异。

**Conversation Context** 是本次调用实际获得的信息。多轮对话（Multi-turn Conversation）要把追问与前文联系起来。本例中，模型需要知道此前列表的顺序。仅保留「聊过两本夜空主题的书」这句摘要，即使历史完整保存，模型仍无法确定「第二本」指哪本。

考虑一个输入输出共用 **Context Window** 的模型。若窗口为 8,192 tokens，预留 1,024 给回答，指令和当前问题占 768，检索结果和工具输出占 2,048，则历史消息最多可用

$$
8192 - 1024 - 768 - 2048 = 4352 \text{ tokens}.
$$

这里假设已计入消息格式开销。实际限制依模型而定。这个预算与 [RAG 的上下文构造](../retrieval/rag.md#context-construction-under-a-budget)共享同一窗口。

- **Truncation** 省去较早的轮次，尽量保留完整问答和调用结果对。
- **Summarization** 压缩较早的内容。本例可保留「第 1 本 B1，第 2 本 B2，B2 的标题是 Sky photography」，必要时再取回原消息。书名能提示主题，不能单独证明这本书适合初学者。

### 编辑、重新生成与打断 {#branches}

一种做法是记录每条消息的父节点，按当前分支构造模型输入。

```text
M1 user → M2 assistant（B1, B2）
           ├─ M3 user（第二本？）─┬─ M4 assistant（T9）
           │                      └─ M5 assistant（T10）
           └─ M6 user（第一本？）─── M7 assistant
```

- **Regenerate** 保留 M3 及其上文，新建生成任务 T10。M4 和 M5 是两个候选答案，后续追问只沿选定路径读取。
- **Edit** 将修改后的问题保存为 M6，从 M2 继续。原先针对 M3 的回答不应被误当成 M6 的上下文。
- **Interrupt** 可以先停止界面展示，再请求取消 T9。流式输出按任务和消息编号归属。若取消成功，保留的半条回答应标为未完成。即使 T9 的片段迟到，也不能拼进 M5。

### 工具调用也有状态 {#tools}

[Agent Runtime](../deployment/agents.md#loop) 可以在形成答案前查询 B2。一次调用至少需要把请求和结果对应起来。

```text
assistant  Tool Call    call_1   lookup(B2)
tool       Tool Result  call_1   Sky photography
assistant  Answer                …
```

记录调用 ID、参数、执行状态和结果，多个工具乱序返回时仍能正确配对。恢复时先检查哪些调用已完成，哪些结果仍未知。中断生成后，已提交的预约可能仍然成功。重试前应查询预约状态，或使用原操作的幂等键。生成一个新回答不应自动产生第二次预约。

**回到刷新页面的瞬间。** 先恢复用户和对话，再按任务编号读取状态。如果 T9 已完成，显示保存的回答。如果仍在运行，按快照位置继续接收。若已取消，标明哪些内容没有完成。只有读者确实希望再生成一个候选答案时，才创建新的生成操作。
