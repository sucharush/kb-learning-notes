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

## [Deployment and agent infrastructure](./deployment/index.md) {#deployment-and-agent-infrastructure}

| Chapter | Key question |
| --- | --- |
| [From search box to book list](./deployment/running-service.md) | How does a search on your phone find books in the library’s catalog? |
| [Deployment and runtimes](./deployment/runtime.md) | How can readers search after the developer goes home? |
| [Cloud networking and proxies](./deployment/network.md) | How does traffic reach a private service and how does that service reach external resources? |
| [Identity and authorization](./deployment/identity.md) | What can an app do on a reader's behalf after sign-in? |
| [MCP and agent runtimes](./deployment/agents.md) | Why might a tool be visible but unavailable to call? |
| [Environment isolation and releases](./deployment/delivery.md) | What do local checks, deployment and release each establish? |
| [Diagnosing failures](./deployment/diagnosis.md) | Why might search fail when the page loads? |

## [Session, State & Request Management](./sessions/index.md) {#sessions}

| Chapter | Key question |
| --- | --- |
| [Request and response](./sessions/index.md#requests) | Why can one question have several request IDs? |
| [Session management](./sessions/index.md#sessions) | How can a conversation survive signing out? |
| [State management](./sessions/index.md#state) | What survives a reload or concurrent edits in two tabs? |
| [Task and request lifecycle](./sessions/index.md#tasks) | How does retrying after a timeout differ from regenerating? |
| [LLM conversation management](./sessions/index.md#conversation) | Why can a model forget a detail that is still in the transcript? |

## Sources

The numerical examples use constructed data. [Papers and documentation](./references.md) provide the theoretical and implementation references.
