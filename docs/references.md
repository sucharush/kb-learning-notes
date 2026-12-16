---
title: Papers & Documentation
---

# Papers & Documentation

Primary papers and official documentation for the retrieval chapters. The notes derive mathematical consequences explicitly and qualify empirical claims by the models and tasks studied.

## Representation and architecture

1. Vaswani et al. (2017). [Attention Is All You Need](https://arxiv.org/abs/1706.03762). Section 3 describes attention and Transformer architecture.
2. Mikolov et al. (2013). [Efficient Estimation of Word Representations in Vector Space](https://arxiv.org/abs/1301.3781). Context-prediction objectives for word representations.
3. Mikolov et al. (2013). [Distributed Representations of Words and Phrases and their Compositionality](https://arxiv.org/abs/1310.4546). Section 2.2 introduces negative sampling.
4. Devlin et al. (2019). [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://aclanthology.org/N19-1423/). Section 3.1 explains the original pretraining objectives.
5. Press and Wolf (2017). [Using the Output Embedding to Improve Language Models](https://aclanthology.org/E17-2025/). Input-output embedding weight tying.

## Sentence representations and retrieval

6. Reimers and Gurevych (2019). [Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks](https://aclanthology.org/D19-1410/). Architecture, pooling, sentence-level objectives, and evaluations.
7. Karpukhin et al. (2020). [Dense Passage Retrieval for Open-Domain Question Answering](https://aclanthology.org/2020.emnlp-main.550/). Section 3 covers dual encoders and retrieval training.
8. Gao, Yao, and Chen (2021). [SimCSE: Simple Contrastive Learning of Sentence Embeddings](https://aclanthology.org/2021.emnlp-main.552/). Contrastive views and sentence-representation learning.
9. [ColBERT](https://arxiv.org/abs/2004.12832) and [SPLADE](https://arxiv.org/abs/2107.05720). Examples of late interaction and learned sparse expansion.

## Contrastive learning and geometry

10. van den Oord, Li, and Vinyals (2018). [Representation Learning with Contrastive Predictive Coding](https://arxiv.org/abs/1807.03748). Section 2.3 gives the InfoNCE and density-ratio analysis.
11. Wang and Isola (2020). [Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere](https://proceedings.mlr.press/v119/wang20k.html). Theory and experiments on normalized representation geometry.
12. Ethayarajh (2019). [How Contextual are Contextualized Word Representations? Comparing the Geometry of BERT, ELMo, and GPT-2 Embeddings](https://aclanthology.org/D19-1006/). Empirical analysis of contextual representation geometry.

## Lexical retrieval and indexing

- [Introduction to Information Retrieval, Binary Independence Model](https://nlp.stanford.edu/IR-book/html/htmledition/the-binary-independence-model-1.html) and [Robertson and Zaragoza, The Probabilistic Relevance Framework](https://www.ccs.neu.edu/home/vip/teach/IRcourse/IR_surveys/robertson_foundations.pdf) develop the odds model and BM25.
- [Lucene BM25Similarity](https://lucene.apache.org/core/9_12_1/core/org/apache/lucene/search/similarities/BM25Similarity.html) documents the positive IDF convention.
- [HNSW](https://arxiv.org/abs/1603.09320) and the [Faiss index guide](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) cover graph navigation, coarse partitions and compression.

## Fusion, ranking and evaluation

- [Reciprocal Rank Fusion](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf) and [An Analysis of Fusion Functions for Hybrid Retrieval](https://arxiv.org/abs/2210.11934) explain rank and score combination.
- [Passage Re-ranking with BERT](https://arxiv.org/abs/1901.04085) illustrates joint query and passage encoding.
- [IR measures](https://ir-measur.es/en/latest/measures.html) lists metric definitions and options.

## Retrieval and generation

- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401) develops sequence-level and token-level marginalization.
- [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/) investigates context position. [ReAct](https://arxiv.org/abs/2210.03629) studies reasoning with external actions.

## Implementation references

- Sentence Transformers: [loss overview](https://sbert.net/docs/sentence_transformer/loss_overview.html) and [loss API reference](https://www.sbert.net/docs/package_reference/sentence_transformer/losses.html). Useful for mapping supervision formats to objectives; APIs are version-dependent.
- VitePress: [version 1.6.4 guide](https://vuejs.github.io/vitepress/v1/guide/getting-started) and [math support](https://vuejs.github.io/vitepress/v1/guide/markdown#math-equations). The local reading site uses this version.
