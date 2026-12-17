# 论文与技术文档

论文题目保留原文，方便检索。各条说明给出对应的知识点。

## 表示与架构 {#representation-and-architecture}

1. Vaswani et al. (2017). [Attention Is All You Need](https://arxiv.org/abs/1706.03762)。第 3 节讨论注意力机制与 Transformer 架构。

2. Mikolov et al. (2013). [Efficient Estimation of Word Representations in Vector Space](https://arxiv.org/abs/1301.3781)。词表示的上下文预测目标。

3. Mikolov et al. (2013). [Distributed Representations of Words and Phrases and their Compositionality](https://arxiv.org/abs/1310.4546)。第 2.2 节介绍负采样。

4. Devlin et al. (2019). [BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding](https://aclanthology.org/N19-1423/)。第 3.1 节介绍预训练任务。

5. Press and Wolf (2017). [Using the Output Embedding to Improve Language Models](https://aclanthology.org/E17-2025/)。输入与输出的权重共享。

## 句子表示与检索 {#sentence-representations-and-retrieval}

6. Reimers and Gurevych (2019). [Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks](https://aclanthology.org/D19-1410/)。架构、pooling、句子级目标与实验。

7. Karpukhin et al. (2020). [Dense Passage Retrieval for Open-Domain Question Answering](https://aclanthology.org/2020.emnlp-main.550/)。第 3 节讨论 bi-encoder 与检索训练。

8. Gao, Yao, and Chen (2021). [SimCSE: Simple Contrastive Learning of Sentence Embeddings](https://aclanthology.org/2021.emnlp-main.552/)。对比视图与句子表示学习。

9. [ColBERT](https://arxiv.org/abs/2004.12832) 与 [SPLADE](https://arxiv.org/abs/2107.05720)。后期交互和学习型稀疏扩展。

## 对比学习与几何结构 {#contrastive-learning-and-geometry}

10. van den Oord, Li, and Vinyals (2018). [Representation Learning with Contrastive Predictive Coding](https://arxiv.org/abs/1807.03748)。第 2.3 节推导 InfoNCE 与密度比。

11. Wang and Isola (2020). [Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere](https://proceedings.mlr.press/v119/wang20k.html)。归一化表示的几何理论和实验。

12. Ethayarajh (2019). [How Contextual are Contextualized Word Representations? Comparing the Geometry of BERT, ELMo, and GPT-2 Embeddings](https://aclanthology.org/D19-1006/)。上下文表示的几何分析。

## 词项检索与索引 {#lexical-retrieval-and-indexing}

- [Introduction to Information Retrieval, Binary Independence Model](https://nlp.stanford.edu/IR-book/html/htmledition/the-binary-independence-model-1.html) 与 [Robertson and Zaragoza, The Probabilistic Relevance Framework](https://www.ccs.neu.edu/home/vip/teach/IRcourse/IR_surveys/robertson_foundations.pdf)。优势比模型与 BM25。

- [Lucene BM25Similarity](https://lucene.apache.org/core/9_12_1/core/org/apache/lucene/search/similarities/BM25Similarity.html)。正值 IDF 的实现。

- [HNSW](https://arxiv.org/abs/1603.09320) 与 [Faiss index guide](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes)。图搜索、粗分区与压缩。

## 融合、排序与评价 {#fusion-ranking-and-evaluation}

- [Reciprocal Rank Fusion](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf) 与 [An Analysis of Fusion Functions for Hybrid Retrieval](https://arxiv.org/abs/2210.11934)。排名与分数融合。

- [Passage Re-ranking with BERT](https://arxiv.org/abs/1901.04085)。查询和段落的联合编码。

- [IR measures](https://ir-measur.es/en/latest/measures.html)。指标定义和实现选项。

## 检索与生成 {#retrieval-and-generation}

- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)。序列级与 token 级边缘化。

- [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/) 与 [ReAct](https://arxiv.org/abs/2210.03629)。长上下文中的证据位置及推理与行动的结合。

## 实现参考 {#implementation-references}

- Sentence Transformers: [loss overview](https://sbert.net/docs/sentence_transformer/loss_overview.html) 与 [loss API reference](https://www.sbert.net/docs/package_reference/sentence_transformer/losses.html)。监督格式与训练目标的对应。

- VitePress: [version 1.6.4 guide](https://vuejs.github.io/vitepress/v1/guide/getting-started) 与 [math support](https://vuejs.github.io/vitepress/v1/guide/markdown#math-equations)。站点构建与数学公式支持。
