# Deployment and agent infrastructure {#overview}

A reader opens the library website, but a search never returns results. An agent can list the search tool, yet it cannot retrieve the full text of a book. Follow one query through the system and ask three questions. **Where does the code run? Which services can the request reach? What may the caller read?**

## Processes and HTTP {#http}

In the [local catalog lab](./running-service.md), the client and server run on the same machine. Moving the search interface into a browser and the retrieval function onto a remote host makes their separate lifecycles easier to see.

```text
Browser ── fetch page and scripts ──→ Static file service
Browser ── submit search terms ─────→ Backend API → Catalog index
Browser ←─ matching records ───────── Backend API
```

**Separate frontend and backend deployments** let the page assets and the API change independently. The downloaded scripts run in the reader's browser. A remote backend process reads the index. Both services can share a domain name. Loading the page verifies only the first path. An older page may still call a newer backend, so the interfaces need to remain compatible.

For `https://catalog.example/search?q=night+sky`, the browser typically uses DNS to resolve the domain name to one or more IP addresses. It connects to one of them on port 443, the default for HTTPS. The address may belong to a proxy. An **endpoint** is an entry point to a service. An HTTP operation is often identified by its method and path, such as `GET /search`.

| HTTP message | What it carries in this search |
| --- | --- |
| Request | The method and target specify the operation. The URL contains the query. An `Accept` header can request JSON. This request has no body. |
| Response | The status code indicates the outcome. The `Content-Type` header identifies the format. The body contains the matching records as JSON. |

Headers carry metadata. A message body can carry additional content, such as complex search filters in a POST request. HTTP defines message semantics. REST describes architectural constraints such as a uniform interface and stateless requests. A JSON response alone tells us little about whether an API follows those constraints.

## Packaging and storage {#packaging-and-storage}

### Where does the image live and where does the process run? {#runtime}

```text
Source and dependencies → Build → Image → Image registry
                                               ↓ pull
Host machine → Container runtime → Application process in a container
```

A **virtual machine (VM)** runs its own operating system on virtual hardware. A **container** isolates processes, typically sharing the host kernel with other containers. One VM can host several containers.

An **image** contains application files, dependencies and startup instructions. An **image registry** stores and distributes images. A version can remain in the registry after the running instance disappears. Conversely, pushing a new image can leave the old process serving requests.

The meaning of **runtime** depends on what it runs. The container runtime uses an image and runtime configuration to create and start a container. Inside it, the Python runtime executes the application. An agent runtime coordinates model and tool calls.

With **self-hosting**, the operator typically maintains the host, updates the environment and restarts failed processes. A **managed service** takes on some of those duties. To understand the division of responsibility, ask who patches the host, restarts a failed process and restores the index. Running the application yourself on a rented cloud VM still counts as self-hosting.

### Which state needs to survive? {#storage}

| Artifact | Typical lifecycle |
| --- | --- |
| Code and dependencies | Version together in an image |
| Corpus and index | Persist independently and associate each index with a corpus revision |
| Configuration | Supply paths and ports when starting the service |
| Credentials | Inject at runtime and rotate independently of the image |

A bind mount maps a host path into a container. A managed volume has its own lifecycle. Removing a container discards its writable layer while separately retained volumes can be attached to a replacement. Object storage provides another option for downloading versioned artifacts into a temporary cache.

## Request paths and access {#request-paths-and-access}

### From a domain name to a private network {#network}

A **virtual private cloud (VPC)** is a logically isolated network in a cloud environment. A **subnet** occupies part of its address space. Private IP addresses can be reached across connected private networks with suitable routes. Public IP addresses are routable over the internet. A public entry point can forward requests to a backend with only a private IP address.

```text
Browser → Public entry point → Retrieval service in a private subnet → Index service
```

From the retrieval service's perspective, a connection from the public entry point is **ingress**. A connection it opens to the index service is **egress**. That same connection is ingress for the index service. The reference point matters at each step.

| Question | What determines the answer? |
| --- | --- |
| Where does traffic go next? | A **route table** selects the next hop based on the destination address range. Replies also need a working return path. |
| Is the connection allowed? | A **security group** typically controls inbound and outbound traffic for associated resources using criteria such as source, destination, protocol and port. |
| Which sources or destinations are permitted? | An **allowlist** names the permitted set. A network rule might allow specific source IPs. An application might allow specific destination domains. |

The public entry point may reach the retrieval service even when retrieval cannot reach the index. Each connection depends on its own routes and rules. Once both work, the service still has to decide which records the reader may see.

### Which side does a proxy represent? {#proxies}

```text
Client → Forward proxy → Site's reverse proxy → Backend service
```

Both proxies forward the request in the same direction. The distinction depends on **who selects the proxy and who chooses the destination**, as described in the [HTTP definitions of intermediaries](https://www.rfc-editor.org/rfc/rfc9110.html#section-3.7).

- The client side selects a **forward proxy**. The client names a destination and the proxy connects on its behalf. A proxy that controls outbound access is often called an **egress proxy**.
- The service side provides a **reverse proxy**. Clients contact the advertised address and the proxy selects a backend. It might route page requests and searches under the same domain to different services.
- An **API gateway** often acts as a reverse proxy for multiple APIs. It can check credentials, route requests and enforce rate limits. An **AI gateway** can also route by model and enforce token quotas. One entry point can perform several of these roles.

### Why can a NAT gateway look like an egress proxy? {#egress}

Suppose the catalog queries an external bibliography. Both mechanisms can make multiple callers appear to share a source IP. They act on different information.

| Mechanism | What it processes | Effect on the catalog query |
| --- | --- | --- |
| NAT gateway | Network address translation (NAT) rewrites addresses and often ports, keeping mappings for replies | Several private addresses can share a public address for outbound connections |
| Egress proxy | Opens connections for clients and applies policies using destination information it can see | Can restrict connections to approved bibliography sites or record the destinations |

The two can work together. A proxy checks the destination, then its outbound connection passes through NAT. The external site may see the NAT gateway's public IP, which cannot identify an individual reader. A proxy that only relays an encrypted tunnel may have no access to the message body.

## Identity and authorization {#identity}

**Authentication** establishes who is calling. **Authorization** determines whether that identity may perform an operation on a resource. The library application has a **service identity**. Each reader has a **user identity**. Two readers can search through the same application and have different rights to the full text.

### What does a credential establish? {#credentials}

| Term | Question it answers |
| --- | --- |
| API key | Which application or account receives credit for the call? A shared key usually cannot distinguish readers. |
| Access token | What access has been granted? The application may act on its own behalf or with authority delegated by a user. |
| Bearer token | How is the credential used? Possession of a valid token suffices within its limits, without separate proof of possession of a key. |

An access token can be a [bearer token](https://www.rfc-editor.org/rfc/rfc6750.html#section-1.2). An API also checks the intended recipient (**audience**), permitted operations (**scope**) and access rules for individual records. Permission to call a model does not automatically grant access to the catalog.

### From sign-in to delegated access {#oauth}

**Single sign-on (SSO)** lets multiple applications reuse an existing sign-in session. [OpenID Connect (OIDC)](https://openid.net/specs/openid-connect-core-1_0.html#Introduction) lets an application verify a user's sign-in through an ID token. [OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.1) defines how an application obtains limited access to a resource. All three can play a part in one interaction.

Suppose a reader wants to view their borrowing history in a reading app. Consider an app with a backend using the authorization code flow.

1. **Register the OAuth client.** During client registration, the app registers permitted callback addresses and receives a public client ID. A backend capable of keeping a secret may authenticate to the authorization server with a client secret. Scripts distributed to browsers cannot keep a shared secret confidential.
2. **Request authorization.** The app directs the browser to the authorization server and requests permission to read borrowing history. The server authenticates the reader and evaluates existing grants, consent or policy.
3. **Return to the app.** On approval, the browser returns to a registered redirect URI (callback URL) with a short-lived authorization code. The app receives the callback at this address. The borrowing API has its own endpoint.
4. **Access the resource.** The backend exchanges the code for an access token and presents it to the borrowing API. The API validates the credential and determines whose records it may return.

SSO may spare the reader a second password prompt while the app still lacks permission to read their history. This example describes responsibilities. See [OAuth security best practices](https://www.rfc-editor.org/rfc/rfc9700.html) for protocol safeguards.

### Secrets and runtime configuration {#secrets}

Environment variables are one way to supply configuration to a process. [Secret management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) also governs who can read, rotate and revoke credentials. A service can receive credentials at startup through a controlled channel. If a frontend build embeds a secret in a script, anyone who downloads the script can read it. Keep secrets out of source code, images and logs as well.

## Tools and agent runtimes {#tools-and-agent-runtimes}

A REST client calls the retrieval function by constructing an HTTP request according to the API contract. The Model Context Protocol (MCP) provides a standard way to discover tools, describe their inputs and invoke them.

```text
Web page → REST API ─────────────────────→ Retrieval function
Agent runtime → MCP client → MCP server → Retrieval function
```

An **MCP server** describes the **tools** it offers. After initialization and capability negotiation, the host application's **MCP client** can use `tools/list` to obtain tool names, descriptions and input schemas, then submit arguments with `tools/call`. The server can run the retrieval function directly or call an existing REST API. Deterministic retrieval works without an LLM.

[Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http) carries MCP's JSON-RPC messages over an HTTP endpoint. A request can receive a single JSON response or an event stream carrying multiple protocol messages. Streaming these messages is independent of whether a model streams its output tokens.

The **agent runtime** coordinates the model and tools. It validates arguments, executes calls, retains results and decides when to stop. An AI gateway can route the model requests. A fixed [RAG pipeline](../retrieval/rag.md) can call retrieval directly without an agent loop.

### What exists after registration? {#registration}

| Action | What it establishes | What still needs checking |
| --- | --- | --- |
| Deployment | Creates or updates a running instance in the target environment | Is the instance healthy and reachable by the caller? |
| MCP server registration | Tells the host application how to find the service | Can it respond? Which tools may the caller invoke? |
| OAuth client registration | Creates a client record at the authorization server | Has the client obtained the access required for this call? |

Some implementations call a logical entry point exposing selected tools a **virtual server**. It might combine tools from several services or expose a subset from one service. The term alone tells us little about whether a new VM or process exists.

**Why can the agent list a tool yet fail to read a book?** Discovery gives the client a tool description. Invocation requires permission to run the tool. Retrieval then selects records from the reader's [accessible collection](../retrieval/indexes.md#what-the-database-adds). Only permitted content may enter the model context. If the server calls another protected API, it must obtain suitable downstream credentials and must never forward the [access token it received from the MCP client](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

## From local checks to release {#delivery}

A command-line interface (CLI) on a laptop can run a local function or call a remote endpoint. **Where you type a command and where the code under test runs are separate questions.** The [local lab](./running-service.md#_1-establish-the-direct-result) checks the sample ranking. Pointing the CLI at a remote QA endpoint exercises that environment's network path, identity checks and index.

### Environment isolation {#environments}

| Environment | What it tests or serves | Example configuration, permissions and data |
| --- | --- | --- |
| Local | Function and process behavior | Loopback address and a small fictional catalog |
| Dev | Interaction between components | Development endpoints, development identities and a rebuildable index |
| QA | Repeatable acceptance checks for a release candidate | Separate credentials, fixed test records and expected results |
| Prod | Live requests from users | Production endpoints, restricted service identities and live data |

Consider a configuration error. If QA accidentally points to the production index, can its service identity overwrite production data? Separate settings reduce the chance of a mistake. Independent permissions can block an unauthorized write even after a connection succeeds. OAuth callback addresses must also match the application in each environment.

### When does a build reach readers? {#release}

```text
Commit → Automated tests → Build → Deploy to QA → Acceptance checks
                                                        ↓
Readers use new version ← Release ← Deploy to Prod ← Same artifact
```

- **Build** produces a versioned artifact, such as an image, from source and dependencies.
- **Deploy** starts or updates instances using that artifact and the target environment's configuration.
- **Release** makes the version available to its intended users. A new retrieval service can run through checks before receiving live queries. A simpler workflow may deploy and release in one step.

**Continuous integration (CI)** automates builds and tests as changes are integrated. **CD** can mean **continuous delivery**, which keeps verified changes ready for deployment, or **continuous deployment**, which automatically deploys changes that pass the checks to production.

**Infrastructure as code (IaC)** describes networks, subnets, routes and compute resources in versioned definitions. Tools apply those definitions to create or update resources. Environments can share definitions while using different address ranges, resources and permissions. Committing a definition records the intended change. After applying it, compare the actual resources with the intended state.

## Diagnosing failures {#diagnosing-failures}

| Observation | Evidence to inspect |
| --- | --- |
| Process exits at startup | Startup logs, dependencies, required configuration and port conflicts |
| No HTTP response | DNS results, routes, security groups, proxies, listener address and port mapping |
| HTTP error | Status, response body and gateway and handler logs. Identify which component returned the error. |
| Health check succeeds but search fails | Index connectivity, caller permissions and the dependencies the check exercises |
| Rankings differ between QA and Prod | Version actually receiving traffic, index revision, configuration and records visible to the reader |

Return to the two opening observations. If the page loads, inspect the browser's search request and its response next. If the tool is visible but the book is missing, distinguish a denied invocation, a record outside the reader's permissions and a retrieval miss. All three can leave the book out of the answer.
