# 表示如何学得

预测或判别任务通过损失函数约束表示。一个目标即使没有显式定义语义，也可能让模型学到有用的语言结构。以下目标可以单独使用，也可以在不同训练阶段组合。

## 1. Word2Vec 如何学到词表 {#_1-word2vec-prediction-learns-a-lookup-table}

在完整 softmax 形式的 Skip-gram 中，中心词 $w$ 用于预测上下文词 $c$。

$$
p(c\mid w)
=
\frac{\exp(u_c^\top v_w)}
{\sum_{c'\in\mathcal V}\exp(u_{c'}^\top v_w)}.
$$

输入向量 $v_w$ 与输出向量 $u_c$ 来自两张参数表。最小化负对数似然会更新两者。上下文统计接近的词受到相近的预测约束。[原始论文](https://arxiv.org/abs/1301.3781)

负采样采用另一种目标。

$$
\ell_{\mathrm{SGNS}}
=
-\log\sigma(u_c^\top v_w)
-\sum_{k=1}^K
\log\sigma(-u_{n_k}^\top v_w),
\qquad n_k\sim P_n.
$$

$\sigma$ 是 sigmoid，$P_n$ 是噪声分布。模型区分真实共现词对和随机噪声词对。这里各项是二分类损失，与完整 softmax 似然及下文多分类 InfoNCE 的归一化方式不同。[负采样论文第 2.2 节](https://arxiv.org/abs/1310.4546)

这些经典词向量是静态的，同一词条在不同上下文中使用相同参数。

## 2. 语言建模与联合训练 {#_2-language-modeling-jointly-trains-embeddings-and-the-network}

### 2.1 自回归预测 {#_2-1-autoregressive-prediction}

对序列 $t_{1:n}$，目标为

$$
\mathcal L_{\mathrm{AR}}
=
-\sum_{i=1}^n
\log p_\Theta(t_i\mid t_{<i}).
$$

模型用此前上下文计算隐藏状态，再通过输出层得到词表分数和概率分布。Input embedding、Transformer 权重和输出层都能由这个目标更新。输入查表和输出词表投影承担不同功能，部分架构让它们共享权重（weight tying）。[Press 与 Wolf](https://aclanthology.org/E17-2025/)

### 2.2 掩码语言建模 {#_2-2-masked-language-modeling}

记扰动后的输入为 $\widetilde x$，选作预测目标的位置集合为 $\mathcal M$。

$$
\mathcal L_{\mathrm{MLM}}
=
-\sum_{i\in\mathcal M}
\log p_\Theta(t_i\mid\widetilde x).
$$

模型利用可见上下文恢复选中 token。原始 BERT 还联合使用下一句预测任务，这里单独列出 MLM。[BERT 第 3.1 节](https://aclanthology.org/N19-1423/)

### 2.3 联合更新具体发生在哪里 {#_2-3-what-training-embeddings-together-with-the-model-means}

将参数写成 $\Theta=(E,W)$。其中一条计算路径为

$$
E
\longrightarrow H_\Theta(x)
\longrightarrow \text{prediction}
\longrightarrow \mathcal L.
$$

对直接查表路径，某一行的梯度由该 token 所有出现位置的贡献累加。若输入和输出权重绑定，同一行还会收到来自输出层的梯度。

Token embedding 作为参数参与优化。句子向量通常是编码器的激活值，无需为每个句子单独拟合一行。冻结 $E$ 后仍可训练 Transformer，也可以冻结整个底座只训练投影。架构本身无法决定哪些参数会更新。

## 3. 语言建模与检索的目标差异 {#_3-why-language-modeling-is-not-the-same-objective-as-retrieval}

语言建模奖励准确预测 token。检索需要满足另一种关系。

$$
s(q,d^+)>s(q,d^-).
$$

语言建模损失没有直接约束任意 pooling 和评分函数满足这个不等式。隐藏状态中存在的信息，可能需要任务专用预测头才能读出。[SBERT 第 1、5 节](https://aclanthology.org/D19-1410/)在句子相似度实验中观察到直接 pooling BERT 的局限。结论需结合当时的模型和评价条件理解。

## 4. 句子与检索训练目标 {#_4-sentence-and-retrieval-objectives}

| 目标 | 监督信号 | 约束 |
| --- | --- | --- |
| 文本对分类 | 关系标签 | 能预测蕴含、矛盾等关系 |
| 相似度回归 | 连续标签 | 评分接近标注值 |
| 间隔排序 | 正负例偏好 | 正例领先至少指定间隔 |
| 对比分类 | 候选中的正例 | 从候选集合识别正例 |
| 蒸馏 | 教师分数或分布 | 拟合教师偏好 |

一种基于得分的三元组损失为

$$
\mathcal L_{\mathrm{triplet}}
=
\max\{0,\;m-s(q,d^+)+s(q,d^-)\},
\qquad m>0.
$$

满足间隔后该项不再提供梯度。间隔必须匹配分数范围，余弦有界，过大的间隔可能无法达到。

给定教师和学生在同组候选上的分布 $P_T,P_S$，可用

$$
\mathcal L_{\mathrm{KD}}
=
D_{\mathrm{KL}}(P_T\|P_S).
$$

学生会继承教师的相对偏好，也可能继承错误。该目标无法自动校准真实相关性概率。也可以直接拟合分数或分差。具体数据格式可参考 [Sentence Transformers 损失概览](https://sbert.net/docs/sentence_transformer/loss_overview.html)。

## 5. 训练阶段与多目标 {#_5-training-stages-and-joint-objectives}

常见流程是加载预训练语言编码器，选择聚合和评分规则，再用文本对或查询与文档训练。也可以从头训练、局部冻结或联合优化多个任务。例如

$$
\mathcal L
=
\lambda_{\mathrm{LM}}\mathcal L_{\mathrm{LM}}
+\lambda_{\mathrm{ret}}\mathcal L_{\mathrm{ret}}
+\lambda_{\mathrm{KD}}\mathcal L_{\mathrm{KD}}.
$$

各项依次对应语言建模、检索与蒸馏。具体模型可以只选一部分。联合训练既可以指多个模块共享同一损失，也可以指共享参数接收多个任务的信号。各项的实际作用还取决于损失尺度和梯度方向，不同目标可能相互促进或冲突。

## 6. 正例定义了关系 {#_6-positive-pairs-define-the-relation}

| 任务 | 正例来源 | 关系 |
| --- | --- | --- |
| 语义相似度 | 改写句对 | 表意近似 |
| 问答检索 | 问题与答案段落 | 提供所需信息 |
| 跨语言表示 | 翻译对 | 内容跨语言对应 |
| 自监督学习 | 同一输入的两种视图 | 对指定扰动保持一致 |

无监督 SimCSE 对同一句子做两次独立 dropout 编码，形成正例对，其他句子作为负例。监督来自视图构造和采样。[SimCSE 第 3 节](https://arxiv.org/html/2104.08821v2)

数据构造决定哪些变化应被忽略。对齐改写句的训练未必能满足非对称问答关系。

## 联系与思考 {#connections-and-open-questions}

继续阅读[对比学习](./contrastive-learning.md)。多个有效答案如何进入损失？目标何时相互干扰？检索编码器应保留教师的哪些偏好？
