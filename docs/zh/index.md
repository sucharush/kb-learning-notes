# 检索与表示

从文本表示和排序算法，到为其他程序提供检索能力的服务。

## 信息检索 {#information-retrieval}

以下示例使用虚构的图书馆目录。英文原始记录保持一致，方便对照分词、词频与排名。

| 章节 | 核心问题 |
| --- | --- |
| [1. Embedding 模型与 Dense Retrieval](./embeddings/index.md) | 训练目标鼓励模型保留哪些关系？ |
| [2. 词项检索与 BM25](./retrieval/bm25.md) | 同一个词再出现一次，能增加多少分？ |
| [3. 文档、Chunking 与索引](./retrieval/indexes.md) | 从解析、切分到近邻搜索，证据在哪一步丢失了？ |
| [4. Hybrid Search 与 Reranking](./retrieval/hybrid.md) | 为什么改变分数尺度就能颠倒排名？ |
| [5. 检索评价](./retrieval/evaluation.md) | 为什么召回率翻倍，倒数排名却不变？ |
| [6. RAG](./retrieval/rag.md) | 检索结果能支持答案中的哪些陈述？ |

## 部署与 Agent 基础设施 {#deployment-and-agent-infrastructure}

| 章节 | 核心问题 |
| --- | --- |
| [从代码到运行中的服务](./deployment/running-service.md) | 函数返回后，为什么还能继续接收请求？ |
| [部署与运行环境](./deployment/index.md#http) | 前端、后端和镜像分别在哪里？ |
| [云网络与代理](./deployment/index.md#request-paths-and-access) | 请求怎样到达私有服务，又怎样访问外部资源？ |
| [身份与授权](./deployment/index.md#identity) | 登录后，应用可以代表读者做什么？ |
| [MCP 与 Agent Runtime](./deployment/index.md#tools-and-agent-runtimes) | 为什么发现工具后仍可能无法调用？ |
| [环境隔离与发布](./deployment/index.md#delivery) | 本地验证、部署和上线分别证明什么？ |
| [故障诊断](./deployment/index.md#diagnosing-failures) | 页面能打开，为什么搜索仍会失败？ |

## [会话、状态与请求管理](./sessions/index.md) {#sessions}

| 章节 | 核心问题 |
| --- | --- |
| [请求与响应](./sessions/index.md#requests) | 一次提问为什么会产生多个 Request ID？ |
| [会话管理](./sessions/index.md#sessions) | 重新登录后为什么能继续原来的对话？ |
| [状态管理](./sessions/index.md#state) | 刷新后从哪里恢复，两个标签页同时编辑会怎样？ |
| [任务与请求生命周期](./sessions/index.md#tasks) | 超时重试与重新生成有什么区别？ |
| [大模型对话管理](./sessions/index.md#conversation) | 历史记录还在，模型为什么会忘记前文？ |

## 资料来源 {#sources}

数值示例使用构造数据。理论出处与实现细节见[论文和技术文档](./references.md)。
