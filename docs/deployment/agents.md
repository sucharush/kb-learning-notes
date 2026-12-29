# MCP and agent runtimes {#tools-and-agent-runtimes}

Instead of filling in the search box, you ask the library assistant, “Do you have any books about the night sky?” A model can suggest titles from memory. To tell you which books this library actually holds, the assistant needs to consult its catalog.

## How does the assistant discover search? {#discovery}

A developer wired up the search button in advance. When a reader clicks it, the frontend knows to call `GET /search` and put the terms in `q`.

Now imagine a chat application connecting to the library catalog today and another collection tomorrow. It needs a common way to ask each service what tools it offers and what inputs they require. This is one problem the **Model Context Protocol (MCP)** addresses.

Here are two exchanges in plain language.

| MCP client in the chat app | MCP server for the catalog |
| --- | --- |
| What tools are available? (`tools/list`) | A `search` tool takes a string named `q` |
| Search for `night sky`. (`tools/call`) | *Night sky atlas* (B1) and *Sky photography* (B2) |

A **tool** is an operation the service exposes. The first exchange obtains a description and input constraints. The second runs the search. The server can call the retrieval function from section 1 directly or delegate to an existing REST API. You can test this tool without running a language model.

::: details How do a remote client and server exchange these messages?
[Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http) carries MCP messages over HTTP. JSON-RPC represents the method, arguments and corresponding result. The server may return a single JSON response or use an event stream for multiple messages. Streaming protocol messages is independent of how the app displays model output.
:::

## Who turns the records into an answer? {#loop}

Suppose the model reads the tool description and proposes a search for `night sky`. At this point no search has run. The application checks the arguments, invokes the tool through the MCP client and sends B1 and B2 back to the model. The model can now use those records as evidence.

```text
Reader asks → Model proposes search → App runs search
                      ↑                     │
                      └──── Two records ────┘
                      ↓
                Model answers
```

The **agent runtime** coordinates these steps, retains intermediate results and controls when the loop ends. If every question always follows a fixed retrieve-then-answer sequence, a [RAG pipeline](../retrieval/rag.md) can call search directly without asking the model to choose the next step.

## Is a registered server ready to use? {#registration}

Registering a remote MCP server's address tells the chat app where to connect. Starting and maintaining the service process is part of deployment. The registered address may remain in the list long after the server stops.

Even if discovery works, a reader might see only the description. Discovering a tool, obtaining permission to invoke it and gaining access to a particular record are separate decisions. Check the reader's [accessible collection](../retrieval/indexes.md#what-the-database-adds) before putting results into model context.

If the MCP server calls another protected API, it must obtain suitable downstream credentials. It must never forward the [access token received from the MCP client](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization).

::: details Is a virtual server a virtual machine?
Some implementations use “virtual server” for a logical entry point exposing selected tools. It may combine several services or expose only some tools from one service. The name alone tells us little about whether a VM exists.
:::
