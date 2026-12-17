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

- [服务接口、打包与 agent runtime](./deployment/index.md)
- [运行 Python 服务](./deployment/running-service.md)

## 资料来源 {#sources}

数值示例使用构造数据。理论出处与实现细节见[论文和技术文档](./references.md)。
