# MCP 与 Agent Runtime {#tools-and-agent-runtimes}

这次你没用搜索框，直接问图书馆的聊天助手「馆里有关于夜空的书吗？」模型也许能说出几本相关的书。但要回答这家图书馆到底有没有这些书，助手得去查馆藏。

## 谁告诉助手可以搜书？ {#discovery}

网页上的搜索按钮由开发者事先接好。点击时，前端知道要请求 `GET /search`，也知道把搜索词放在 `q` 里。

现在换一个场景。聊天应用今天接入图书馆目录，明天可能又接入另一个资料库。它需要一种统一的办法，向每个服务询问「你有哪些工具？每个工具需要填什么？」这就是 **Model Context Protocol（MCP）** 能解决的问题之一。

以一次搜索为例，下面用自然语言表示协议里的两轮交流。

| 聊天应用里的 MCP Client | 提供目录能力的 MCP Server |
| --- | --- |
| 可以调用哪些工具？（`tools/list`） | 有一个 `search` 工具，需要一个字符串参数 `q` |
| 请用 `night sky` 搜索。（`tools/call`） | 找到 *Night sky atlas*（B1）和 *Sky photography*（B2） |

这里的 **Tool** 就是服务公开给调用方的一项操作。第一次交流拿到操作说明和参数约束，第二次才执行检索。Server 可以直接调用第一节的检索函数，也可以转而请求已有的 REST API。单独测试这个工具时无需启动大模型。

::: details 远端的 Client 和 Server 怎样交换这些消息？
[Streamable HTTP](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports#streamable-http) 通过 HTTP 传输 MCP 消息。消息用 JSON-RPC 表达要调用的方法、参数和对应的结果。服务端可以返回单个 JSON 响应，也可以通过事件流传递多条消息。这里传送的是协议消息，模型是否逐字显示回答是另一件事。
:::

## 谁负责把书目变成回答？ {#loop}

假设模型根据工具说明提出「用 `night sky` 搜索」。这时还没有真正查过目录。应用要检查参数，通过 MCP Client 执行调用，再把返回的 B1 和 B2 交给模型。模型有了证据，才能据此回答读者。

```text
读者提问 → 模型提出搜索 → 应用执行搜索
               ↑              │
               └── 返回两条书目 ┘
               ↓
           模型回答读者
```

在这个例子里，协调上述步骤、保存中间结果并控制何时结束的执行环境叫 **Agent Runtime**。如果每次都固定先搜索再回答，也可以直接写成 [RAG 流程](../retrieval/rag.md)，无需让模型选择下一步。

## 登记了地址，服务就能用了吗？ {#registration}

把远端 MCP Server 的地址登记到聊天应用（Registration），应用就知道应该去哪里连接。真正启动并维护服务进程属于部署（Deployment）。如果服务已停机，登记的地址仍然可能留在列表里。

即使工具清单可以正常获取，读者也可能只看到简介。发现工具、获准调用工具、获准读取某条记录是三次不同的判断。检索结果进入模型上下文前，要按读者的[可访问集合](../retrieval/indexes.md#what-the-database-adds)筛选。

若 MCP Server 还要调用另一个受保护的 API，需要取得适用于下游的凭据，不能直接转发从 MCP Client 收到的 [Access Token](https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization)。

::: details Virtual Server 是一台虚拟机吗？
有些实现把选定的工具组合成一个逻辑入口，称为 Virtual Server。它可能对应多个服务，也可能只展示某个服务的部分工具。单凭这个名称无法判断是否创建了虚拟机。
:::
