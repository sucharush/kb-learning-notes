---
title: Contents
---

# Retrieval & Representation

Text representation, search algorithms and the services that deliver ranked results.

## Information Retrieval

The examples use a fictional library catalog.

| Chapter | Guiding question |
| --- | --- |
| [1. Embedding models and dense retrieval](./embeddings/index.md) | Which relationships does the training objective reward? |
| [2. Lexical retrieval and BM25](./retrieval/bm25.md) | How much should a repeated term contribute? |
| [3. Documents, chunks and indexes](./retrieval/indexes.md) | Did the evidence survive parsing, splitting and neighbor search? |
| [4. Hybrid search and reranking](./retrieval/hybrid.md) | Why can scaling scores reverse a ranking? |
| [5. Retrieval evaluation](./retrieval/evaluation.md) | How can recall double while reciprocal rank stays fixed? |
| [6. Retrieval-augmented generation](./retrieval/rag.md) | Which parts of an answer does the evidence support? |

## Deployment and agent infrastructure

- [Service interfaces, packaging and agent runtimes](./deployment/index.md)
- [Running a Python service](./deployment/running-service.md)

## Sources

The numerical examples use constructed data. [Papers and documentation](./references.md) provide the theoretical and implementation references.
