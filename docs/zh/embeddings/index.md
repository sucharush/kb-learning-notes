# Embedding 模型与 Dense Retrieval

文本 embedding 的用途取决于一件事：在选定的评分方式下，向量之间的关系能否反映任务关心的关系？要回答它，需要同时考察表示函数、训练数据和目标。

## 研究对象 {#the-object-of-study}

设文本为 $x$，编码器为 $f_\theta$。

$$
z=f_\theta(x)\in\mathbb R^d.
$$

检索时，查询和文档可以使用不同映射。

$$
u=f_{\theta_q}(q),\qquad
v=g_{\theta_d}(d),\qquad
s(q,d)=\operatorname{sim}(u,v).
$$

两侧可以共享参数，也可以独立训练。相似度可以取内积或余弦。理想情况下，相关文档按这个规则得分更高。改写句与原句表达近似的意思，答案段落则提供问题需要的信息。这两种关系对应不同的正例定义。

## 五个设计维度 {#five-distinct-design-dimensions}

| 维度 | 例子 | 决定什么 |
| --- | --- | --- |
| 表示对象 | token、上下文中的 token、句子、段落 | 向量代表谁 |
| 架构 | 查表、Transformer、pooling、投影 | 如何产生向量 |
| 目标 | 语言建模、对比分类、排序 | 奖励哪种关系 |
| 训练过程 | 预训练、fine-tuning、冻结部分参数 | 何时更新哪些参数 |
| 推理与评分 | 输入格式、归一化、内积 | 如何产生排名 |

Transformer 是架构，对比学习是一类学习方法，embedding 是表示。三者可以按任务组合。

## 概念之间的依赖 {#the-conceptual-dependency}

前向计算从文本开始，依次得到 token ID、input embedding、上下文状态、文本表示和分数。

$$
\text{text}
\longrightarrow
\text{token IDs}
\longrightarrow
\text{input embeddings}
\longrightarrow
\text{contextual states}
\longrightarrow
\text{text representation}
\longrightarrow
\text{score}.
$$

训练时，损失的梯度沿可微路径反向传播。架构限制可表达的函数，目标规定哪些结果更好，数据决定模型能观察到什么，评分规则决定怎样使用表示。

## 相关主题 {#related-topics}

1. [表示与编码](./representations.md)区分模型参数和随输入变化的激活值。
2. [表示如何学得](./training-objectives.md)联系词向量、语言建模和检索训练。
3. [对比学习](./contrastive-learning.md)推导损失与采样假设。
4. [相似度与检索](./similarity-and-retrieval.md)讨论几何结构如何影响排序。

## 比较 embedding 模型 {#models}

先看**比较的单位**。查询 *night sky photography*（夜空摄影）可能匹配 *photographing stars*（拍摄星星）。匹配结果取决于编码器保留了哪些线索，以及评分函数怎样汇总这些线索。

| 表示 | 每段保存的内容 | 评分方式 |
| --- | --- | --- |
| 单个稠密向量 | 经 pooling 得到的单个向量 | 内积或余弦 |
| 多个稠密向量 | 一组上下文向量，通常每个选定 token 对应一个 | 逐个匹配查询向量，再聚合 |
| 学习型稀疏表示 | 部分词表项的权重 | 将共同激活项的权重乘积求和 |

单向量模型需要在看到另一侧文本之前编码夜空与摄影的组合。后期交互（late interaction）保留每个查询 token 的匹配结果。一种常用规则是

$$
s(q,d)=\sum_{i=1}^{m}\max_{1\le j\le n} u_i^\top v_j,
$$

$u_i$ 和 $v_j$ 分别是查询和段落的 token 向量。若三个最佳匹配分数为 0.9、0.8、0.2，总分为 1.9。前两个强匹配可以掩盖第三个弱匹配，最佳匹配甚至可能来自段落中互不相关的位置。保留多个向量增加了可用细节，也提高了存储和计算成本。[后期交互论文](https://arxiv.org/abs/2004.12832)

学习型稀疏编码器可能给查询中没有出现的 *stars* 分配权重，具体取决于训练。BM25 使用词项出现情况和语料统计。两者都可以借助倒排索引。[学习型词项扩展](https://arxiv.org/abs/2107.05720)

### 怎样阅读模型说明 {#how-to-read-a-model-description}

- **监督信号**来自改写、翻译还是问答？多语言能力和训练关系是两个不同维度。
- **编码过程**是否共享参数？比较输出前要核对角色指令、输入长度、pooling 和归一化。
- **评分方式**是否与训练一致？把逐词匹配改成 mean pooling，即使权重不动也改变了评分函数。

在目录中加入白天摄影和纯天文学两篇材料，观察模型能否同时识别两个条件。对多条有标注的查询重复实验，再判断模型的适用范围。

## 关键问题 {#key-questions}

Token embedding 表怎样与网络共同训练？语言建模为何不能保证余弦检索的质量？温度和负采样怎样影响梯度？内积、余弦与欧氏距离何时给出相同排名？检索分数为什么不能直接解释为答案正确率？
