# 表示与编码

理解 embedding 需要区分**保存在模型中的参数**与**针对某次输入计算出的表示**。

## 1. Input embedding 是模型参数 {#_1-input-embeddings-are-parameters}

Tokenizer 把文本映射为 token ID。

$$
T(x)=(t_1,\ldots,t_n),\qquad t_i\in\{1,\ldots,V\}.
$$

Token 可以是子词。设词表大小为 $V$，隐藏维度为 $h$，input embedding matrix 为

$$
E\in\mathbb R^{V\times h},
$$

位置 $i$ 的输入向量通过查表得到。

$$
e_i=E_{t_i,:}.
$$

参数固定时，同一 token ID 总是取出同一行，此时还没有融合本句的上下文。$E$ 可以随机初始化或继承预训练参数。只要允许更新并收到有效梯度，优化器就能在训练网络时一起更新它，无需另设 embedding 损失。

用独热行向量乘 $E$ 与查表在数学上等价。向量中的语言信息来自后续训练。

## 2. 上下文表示是激活值 {#_2-contextual-representations-are-activations}

Transformer 输出一串隐藏状态。

$$
H_\Theta(x)=
\begin{bmatrix}
h_1(x)^\top\\
\vdots\\
h_n(x)^\top
\end{bmatrix}
\in\mathbb R^{n\times h}.
$$

$\Theta$ 包括 input embedding 与网络参数。位置编码由架构决定。$h_i(x)$ 随整段输入变化，每次前向计算都会生成。单个自注意力头的核心运算如下。

$$
Q=XW_Q,\quad K=XW_K,\quad A=XW_V,
$$

$$
\operatorname{Attention}(X)
=
\operatorname{softmax}\!\left(
\frac{QK^\top}{\sqrt{d_k}}+M
\right)A.
$$

这里 $d_k$ 是键的维度，$A$ 表示值矩阵，避免与词表大小 $V$ 混淆。掩码 $M$ 决定哪些位置可以交换信息。完整架构还包含多头组合、残差、归一化和前馈层。[Transformer 第 3 节](https://arxiv.org/abs/1706.03762)

同一 token 在不同语境下的最终状态可以不同。普通因果自注意力中，当前位置看不到后面的 token。这会影响整段表示应该从哪个位置读取。

## 3. 从序列得到单向量 {#_3-from-a-sequence-to-one-vector}

先做 pooling，也可以附加投影，最后按需归一化。

$$
a(x)=P_\psi(H_\Theta(x)),\qquad
z(x)=N(a(x)).
$$

$P_\psi$ 表示聚合与可能的投影，$N$ 表示归一化或恒等映射。

| 方法 | 操作 | 条件 |
| --- | --- | --- |
| mean pooling | 平均选中位置的状态 | 排除填充，特殊 token 按模型约定处理 |
| 特殊 token | 取 CLS 等位置的最终状态 | 训练需要使该位置能够汇总信息 |
| 最后一个有效 token | 取最后一个有效位置 | 可见范围取决于注意力掩码 |
| attention pooling | 学习各位置的权重 | 聚合参数也需要监督信号 |

[SBERT 第 3、6 节](https://aclanthology.org/D19-1410/)比较了 CLS、mean pooling 和 max pooling。实验结果依赖具体模型与任务。

对带掩码的 mean pooling，有

$$
a(x)=
\frac{\sum_i m_i h_i(x)}{\sum_i m_i},
\qquad m_i\in\{0,1\}.
$$

Pooling 本身没有可训练参数，梯度依然可以穿过它。

$$
\frac{\partial\mathcal L}{\partial h_i}
=
\frac{m_i}{\sum_jm_j}
\frac{\partial\mathcal L}{\partial a}.
$$

句子级损失因此能更新 Transformer。这里各有效位置的系数相同，但此前的计算路径不同，各 token 对参数更新的影响仍可能不同。推理时更换 pooling 会改变整个表示函数。

## 4. 参数、输出与缓存 {#_4-parameters-computed-outputs-and-cached-vectors}

| 对象 | 是否为模型参数 | 变化方式 |
| --- | --- | --- |
| 输入表 $E$ | 是 | 未冻结时由优化器更新 |
| 上下文状态 $H_\Theta(x)$ | 否 | 根据输入与模型重新计算 |
| 文本 embedding $f_\theta(x)$ | 否 | 经编码流程得到 |
| 已存文档向量 | 通常否 | 文档或编码器变化后重新编码 |

向量数据库一般缓存模型输出。冻结编码器会阻止参数更新，同一编码器仍可为不同文本生成不同表示。确定性推理下，固定输入与参数得到固定输出。训练时的 dropout、截断或输入格式变化都可能改变结果。

## 5. Embedding 的数学边界 {#_5-what-embedding-does-not-guarantee}

NLP 中使用 embedding 一词，并不自动保证单射、可逆性或距离保持。对所有输出施加相同的正交变换，有

$$
(Ru)^\top(Rv)=u^\top v,\qquad R^\top R=I.
$$

内积保持不变，坐标轴却变了。仅凭评分往往无法唯一确定各维的语义。两个模型输出维度相同也无法保证坐标系兼容。

## 联系与思考 {#connections-and-open-questions}

继续阅读[表示如何学得](./training-objectives.md)。Pooling 可能丢失哪些信息？中间层与末层有什么差异？何时需要保留多个向量？
