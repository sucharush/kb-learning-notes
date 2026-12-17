# 对比学习

给定一个查询和若干候选文档，用 softmax 交叉熵识别正例。以下推导说明梯度如何作用、温度改变了什么，以及负例采样引入了哪些假设。

## 1. 候选分类 {#_1-candidate-classification}

查询 $q$ 的候选集 $C=\{d_0,\ldots,d_m\}$ 中，$d_0=d^+$ 是唯一标注正例，其余为训练负例。定义

$$
u=f_{\theta_q}(q),\quad
v_j=g_{\theta_d}(d_j),\quad
s_j=s(u,v_j),\quad \tau>0.
$$

候选概率与单样本损失为

$$
p_j=
\frac{\exp(s_j/\tau)}
{\sum_{k=0}^m\exp(s_k/\tau)},
\qquad
\ell=-\log p_0.
$$

这是常见的 InfoNCE 候选分类形式。若要进一步解释为互信息下界，还要满足相应的采样条件。[CPC 第 2.3 节](https://arxiv.org/html/1807.03748v2)

将分子分母同时除以正例的指数项，得到

$$
\ell=
\log\!\left(
1+\sum_{j=1}^m
\exp\left(\frac{s_j-s_0}{\tau}\right)
\right).
$$

损失只依赖分差。所有候选分数同时加上同一常数时，损失不变。

## 2. 梯度鼓励什么 {#_2-what-the-gradients-encourage}

对原始分数求导。

$$
\frac{\partial\ell}{\partial s_j}
=
\frac{p_j-\mathbf1[j=0]}{\tau}.
$$

正例的导数是 $(p_0-1)/\tau$，负例为 $p_j/\tau$。从分数看，梯度下降倾向于提高正例分数、降低负例分数。同一候选集中，分数更高的负例获得更大的权重。

实际更新作用于共享参数，其他样本和优化器状态也有影响。单次更新未必让每个样本的分数都朝期望方向变化。

### 2.1 内积评分 {#_2-1-gradients-for-an-inner-product-score}

若 $s_j=u^\top v_j$，则

$$
\nabla_u\ell
=
\frac1\tau
\left(\sum_{j=0}^mp_jv_j-v_0\right),
$$

$$
\nabla_{v_j}\ell
=
\frac{p_j-\mathbf1[j=0]}{\tau}\,u.
$$

查询向量的下降方向由正例向量与候选加权均值之差决定。这里求得的是激活值的梯度，随后才通过链式法则更新编码器。

### 2.2 归一化改变几何结构 {#_2-2-normalized-outputs-change-the-geometry}

设原始输出 $a\ne0$，$u=a/\|a\|$。归一化的雅可比矩阵为

$$
\frac{\partial u}{\partial a}
=
\frac1{\|a\|}(I-uu^\top),
$$

因此

$$
\nabla_a\ell
=
\frac1{\|a\|}(I-uu^\top)\nabla_u\ell.
$$

投影在一阶上移除了径向分量。通过归一化优化余弦，与直接优化未归一化内积的梯度不同。实现通常还要对接近零的范数做数值保护。

## 3. 温度与分差 {#_3-temperature-changes-the-scale-of-differences}

取一组构造分数。

$$
s_0=0.8,\qquad s_1=0.6,\qquad s_2=0.2.
$$

| 温度 $\tau$ | 正例 $p_0$ | 负例 $p_1$ | 负例 $p_2$ | 损失 $\ell$ |
| --- | --- | --- | --- | --- |
| 1.0 | 0.4224 | 0.3458 | 0.2318 | 0.8619 |
| 0.1 | 0.8789 | 0.1189 | 0.0022 | 0.1291 |

温度降低使分布更集中。低分负例的影响几乎消失，得分接近正例的候选仍保留明显权重。

小温度未必使梯度更大。$1/\tau$ 与概率同时变化。正例已经明显领先时，概率误差可能极小。若错误标注的负例得分很高，影响反而可能加剧。固定模型在推理时把所有分数除以同一正温度不会改变顺序，训练时改变温度则会改变优化过程。

## 4. 批内负例 {#_4-in-batch-negatives}

给定 $B$ 个正例对 $(q_i,d_i^+)$，构造分数矩阵

$$
S_{ij}=s(f(q_i),g(d_j^+)).
$$

将每行的对角项视为正例。

$$
\mathcal L
=
-\frac1B\sum_{i=1}^B
\log
\frac{\exp(S_{ii}/\tau)}
{\sum_{j=1}^B\exp(S_{ij}/\tau)}.
$$

每份文档编码一次就能供多个查询复用。这里假设非对角文档可以作为负例。重复段落、等价查询和共享答案都可能破坏该假设。[DPR 第 3 节](https://aclanthology.org/2020.emnlp-main.550/)

增大 batch size 同时增加比较次数和假负例风险。梯度累积通常不会把多个 micro-batch 的文档合并到同一个 softmax 分母。以上目标是单向的，是否加入文档到查询的反向目标取决于多对多关系。

## 5. 困难负例与假负例 {#_5-hard-negatives-and-false-negatives}

**困难负例**确实不相关，但得分很高或容易混淆。**假负例**实际上相关，却被标成负例。

例如，查询如何回滚事务时，只解释隔离级别的段落可能是困难负例。另一篇介绍回滚的段落则可能是未标注正例。难度和标签正确性是两件事。高分负例的梯度权重较大，直接挖掘最近邻可能放大标注错误。

### 5.1 多个已知正例 {#_5-1-multiple-known-positives}

用 $P$ 表示候选中的正例下标集合。可以奖励整个集合得到的概率质量。

$$
\ell_{\mathrm{any}}
=
-\log
\frac{\sum_{j\in P}\exp(s_j/\tau)}
{\sum_{k\in C}\exp(s_k/\tau)}.
$$

这个目标可能主要依靠容易的正例。也可以对每个正例的负对数概率求平均。

$$
\ell_{\mathrm{all}}
=
-\frac1{|P|}
\sum_{j\in P}
\log
\frac{\exp(s_j/\tau)}
{\sum_{k\in C}\exp(s_k/\tau)}.
$$

后者相当于以正例上的均匀分布为目标计算交叉熵，更强调正例之间的概率均衡。

## 6. 负采样分布改变学习目标 {#negative-distribution}

考虑理想采样过程。给定 $q$，一个正例来自 $p_+(d\mid q)$，其余候选独立来自 $p_n(d\mid q)$，正例位置均匀随机。假定位置 $j$ 为正例，候选集合的似然正比于

$$
p_+(d_j\mid q)
\prod_{k\ne j}p_n(d_k\mid q).
$$

提取所有位置共享的负例密度乘积，由贝叶斯公式得

$$
P(j\text{ is positive}\mid q,C)
\propto
\frac{p_+(d_j\mid q)}{p_n(d_j\mid q)}.
$$

当评分函数容量充分，且负采样密度在相关支撑集上为正时，一种最优 logit 满足

$$
\frac{s^*(q,d)}{\tau}
=
\log\frac{p_+(d\mid q)}{p_n(d\mid q)}
+c(q).
$$

[CPC 第 2.3 节](https://arxiv.org/html/1807.03748v2)讨论以边缘分布采负例的密度比解释。上式允许负采样依赖查询。改变负例分布可以改变分类器需要区分的关系。分数由此带有采样条件。

真实挖掘过程可能使候选相互依赖，余弦有界，模型容量也有限。因此不能将理想最优解直接当成实际模型的输出公式。

## 7. 坍塌、对齐和分散 {#_7-collapse-alignment-and-dispersion}

如果所有输入都映射为同一个非零向量，所有候选得分相同。

$$
p_j=\frac1{m+1},\qquad
\ell=\log(m+1).
$$

在模型有能力区分样本时，这通常达不到期望的低损失。加入负例也不能保证优化成功，完全坍塌的参数状态可能具有特殊梯度。

对于归一化表示，对齐性（alignment）描述正例之间的接近程度，均匀性（uniformity）描述特征在球面上的分散程度。[Wang 与 Isola](https://proceedings.mlr.press/v119/wang20k.html)在特定渐近条件下将两者与对比目标联系起来。有限数据的向量无需精确均匀覆盖球面。

## 联系与思考 {#connections-and-open-questions}

继续阅读[相似度与检索](./similarity-and-retrieval.md)。如何估计假负例比例？正例关系冲突时会发生什么？训练候选与实际搜索语料的分布有何不同？
