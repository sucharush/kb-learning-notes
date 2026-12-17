# 相似度与检索

解释检索分数时，要同时说明输入约定、表示方式、评分规则和任务。

## 1. 内积、余弦与距离 {#_1-dot-product-cosine-and-distance}

对于非零向量，

$$
u^\top v=\|u\|\|v\|\cos(u,v).
$$

内积同时利用方向和范数，余弦只使用方向。范数能否提供有用信号取决于训练，不能直接当作置信度。对于单位向量，

$$
u^\top v=\cos(u,v),\qquad
\|u-v\|^2=2-2u^\top v.
$$

因此，在同一批单位向量上精确搜索，最大内积、最大余弦与最小欧氏距离给出相同顺序。近似索引采用不同搜索过程时，结果仍可能不同。

还有一个更弱的条件。若文档均为单位向量，归一化固定的非零查询只会把所有内积乘以相同正数，排名不变，分数却变了。对于按未归一化内积训练的模型，改用余弦可能改变排序。

## 2. Bi-encoder 的分解 {#_2-the-bi-encoder-factorization}

Bi-encoder 分别计算两侧表示。

$$
s(q,d)=f_{\theta_q}(q)^\top g_{\theta_d}(d).
$$

文档可以预先编码，新查询只需编码一次再做向量搜索。[DPR 第 3 节](https://aclanthology.org/2020.emnlp-main.550/)给出了使用独立问题与段落编码器的实例。

生成文档向量时并不知道将来的具体查询，因此固定大小的输出需要保留多种潜在问题所需的信息。这个限制无法单独预测某个事实是否会丢失。

将有限查询和文档的向量按行排列为 $Q,D$，则

$$
S=QD^\top,\qquad \operatorname{rank}(S)\le d.
$$

当目标分数表的秩超过 $d$ 时，内积 bi-encoder 无法精确表达它。这个结论针对分数矩阵。排名质量还受其他因素影响，增加维度未必改善排序。

Cross-encoder 联合处理查询和文档，在网络内部交互。表示依赖双方，因此不能沿用这种文档独立缓存方式。详见[Hybrid Search 与 Reranking](../retrieval/hybrid.md)。

## 3. 相关性可以不对称 {#_3-relevance-can-be-asymmetric}

余弦对两个向量对称，但

$$
s(q,d)=\operatorname{sim}(f(q),g(d))
$$

与 $\operatorname{sim}(f(d),g(q))$ 未必相等。不同参数、角色前缀、指令和输入处理都可能改变映射。问题提出信息需求，答案段落提供信息，两者无需互为改写。应遵循模型训练时的角色和指令约定。

## 4. 分数与答案概率 {#_4-a-score-is-not-an-answer-probability}

余弦落在 $[-1,1]$ 内。线性变换到 $[0,1]$ 也不能自动获得校准概率。连训练中的 softmax 都依赖候选集。

$$
p(d\mid q,C)
=
\frac{\exp(s(q,d)/\tau)}
{\sum_{d'\in C}\exp(s(q,d')/\tau)}.
$$

增加候选会改变分母，原来那对文本的得分可以完全不变。概率描述的是候选分类事件。[负采样推导](./contrastive-learning.md#negative-distribution)还表明，最优 logit 可能取决于采样密度比。余弦 0.8 不能解释为段落有 80% 的概率正确回答问题。

检索相关性、证据是否充足、生成答案是否正确，分别需要评价。

## 5. 表示空间的性质与局限 {#_5-properties-and-limitations-of-the-representation}

### 5.1 主题与关系 {#_5-1-topic-similarity-does-not-settle-the-relation}

“允许匿名访问”和“禁止匿名访问”共享主题和大部分词汇，却给出相反规则。主题聚类可以让它们接近，规则一致性判断却必须保留冲突。否定、数量、时间和实体角色能否影响最终评分取决于训练约束。

### 5.2 各向异性与分数基线 {#_5-2-anisotropy-and-score-baselines}

[Ethayarajh 的研究](https://aclanthology.org/D19-1006/)在 BERT、ELMo、GPT-2 的相关层中观察到方向分布不均匀。该观察不能直接推广到所有检索编码器。

设 $z_i=c+\varepsilon_i$。很强的公共分量 $c$ 可能抬高内积和余弦的整体基线。单个高分也可能部分来自整个空间的结构。

### 5.3 截断和 chunking {#_5-3-truncation-and-chunking-change-the-input-object}

若文本 $x$ 被截断为 $x'$，编码器实际计算的是 $f(x')$。被删除的信息无法参与此次计算。Chunking 后表示对象变成特定局部语境中的段落，定义、指代和条件可能跨越边界。输入窗口很长也不能保证各种信息布局下的表示质量一致。

### 5.4 分布变化与兼容性 {#_5-4-distribution-shift-and-compatibility}

术语、罕见标识符和写作风格可能偏离训练数据。原有线索在新语料中未必可靠。模型版本、pooling 或输入格式变化也会改变表示映射，等维的新旧向量未必可以混用。

## 6. 相关方法 {#_6-connections-to-later-chapters}

| 主题 | 与表示学习的联系 |
| --- | --- |
| [BM25](../retrieval/bm25.md) | 从词项统计得到相关性证据 |
| [Hybrid Search 与 Reranking](../retrieval/hybrid.md) | 合并不同尺度的结果，并对候选进行更细致的交互建模 |
| [多向量检索](./index.md#models) | 保留多个表示，再定义匹配和聚合规则 |
| [检索评价](../retrieval/evaluation.md) | 检查学到的关系是否符合任务标注 |

## 思考题 {#open-questions}

哪些任务需要单向量难以保留的交互？如何区分表示局限、监督不匹配和标注不完整？怎样度量 chunking 造成的信息变化？什么条件下才能把分数校准为特定事件的概率？
