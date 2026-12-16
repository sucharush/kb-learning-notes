# Deployment and agent infrastructure

A search function can run inside a Python process, behind an HTTP endpoint or as a tool called by an agent. Each interface changes how inputs arrive, where failures surface and which component controls the next step.

## Processes and HTTP {#http}

A process owns the listening socket and handles requests. In the [catalog server example](./running-service.md), a client sends a query to a local HTTP endpoint. The server parses the query, calls the retrieval function and serializes its result as JSON. The same ranking can be checked by calling the function directly.

HTTP defines how clients and servers exchange messages. REST describes architectural constraints for a networked application, including a uniform interface and stateless requests. A JSON response alone says little about which constraints the service follows.

## Packaging and storage

A container image bundles application code with runtime dependencies. A registry stores images. A hosting service starts containers from a selected image and routes traffic to the configured port.

| Artifact | Typical lifecycle |
| --- | --- |
| Code and dependencies | Version together in an image |
| Corpus and index | Persist independently and associate each index with a corpus revision |
| Configuration | Supply paths and ports when starting the service |
| Credentials | Inject at runtime and rotate independently of the image |

A bind mount maps a host path into a container. A managed volume has its own lifecycle. Removing a container discards its writable layer while separately retained volumes can be attached to a replacement. Object storage provides another option for downloading versioned artifacts into a temporary cache.

## Tools and agent runtimes

An MCP host uses a client to discover tools from a server. The client can request tool descriptions with `tools/list` and invoke a selected tool with `tools/call`. A deterministic search function can serve both requests without generating text. A local subprocess can communicate over stdio. Streamable HTTP carries protocol messages over an HTTP endpoint.

The server must run somewhere reachable by the client. Registering its address tells the host how to connect. An agent runtime manages the loop around a model, including validating arguments, executing calls, retaining results and enforcing a stopping condition. A fixed [retrieval-augmented generation pipeline](../retrieval/rag.md) can invoke retrieval directly.

## Request paths and access

| Interface | Request path |
| --- | --- |
| Web search | Browser → HTTP API → Retrieval function |
| Tool call | Chat interface → Agent runtime → MCP client → MCP server → Retrieval function |

Authentication establishes the calling identity. Authorization determines which records that identity may retrieve. A shared service credential identifies the application but may provide no information about individual readers. Access decisions must cover the records passed into model context.

## Diagnosing failures

| Observation | Evidence to inspect |
| --- | --- |
| Process exits at startup | Startup logs, dependencies, required configuration and port conflicts |
| No HTTP response | Listener address, network route and port mapping |
| HTTP error | Status, response body and request logs at the gateway and handler |
| Health succeeds but search fails | Corpus availability and which dependencies the health check exercises |
