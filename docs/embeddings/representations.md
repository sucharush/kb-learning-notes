---
title: Representations & Encoding
---

# Representations & Encoding

The essential distinction is between **trainable parameters stored in a model** and **representations computed for a particular input**.

## 1. Input embeddings are parameters

A tokenizer maps text to token IDs:

$$
T(x)=(t_1,\ldots,t_n),\qquad t_i\in\{1,\ldots,V\}.
$$

A token need not be a whole word. Given an input embedding matrix

$$
E\in\mathbb R^{V\times h},
$$

the input vector at position $i$ is a lookup:

$$
e_i=E_{t_i,:}.
$$

For fixed parameters, the same token ID retrieves the same row, regardless of the current sentence. Context has not yet been incorporated.

$E$ can be initialized randomly or inherited from a pretrained model. If it is trainable and receives a nonzero gradient, the optimizer can update it along with the rest of the network. A separately named "embedding loss" is unnecessary.

Multiplying a one-hot row by $E$ is mathematically equivalent to the lookup. This equivalence explains the operation, not why its learned values contain useful linguistic information.

## 2. Contextual representations are activations

A Transformer produces a sequence of hidden states:

$$
H_\Theta(x)=
\begin{bmatrix}
h_1(x)^\top\\
\vdots\\
h_n(x)^\top
\end{bmatrix}
\in\mathbb R^{n\times h}.
$$

$\Theta$ includes the input embeddings and network parameters. Positional information is incorporated according to the architecture. Each $h_i(x)$ is an input-dependent activation, rather than another independently stored row for the token.

For a self-attention head, the core operation is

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

Here $d_k$ is the key dimension; $A$ denotes the value matrix to avoid reusing $V$, the vocabulary size. The mask $M$ controls which positions can exchange information. The complete Transformer also includes multi-head composition, residual connections, normalization, and feed-forward layers. [Transformer, Section 3](https://arxiv.org/abs/1706.03762)

The same token can therefore have different final states in different contexts. The attention mask also matters: a position in a causal model cannot aggregate information from later tokens through ordinary causal self-attention.

## 3. From a sequence to one vector

A single-vector text encoder adds a pooling operation, possibly a projection, and optionally normalization:

$$
a(x)=P_\psi(H_\Theta(x)),\qquad
z(x)=N(a(x)).
$$

$P_\psi$ denotes pooling and any projection; some pooling operations have no parameters.

| Pooling choice | Operation | Important condition |
| --- | --- | --- |
| Mean pooling | Average selected token states | Exclude padding; treatment of special tokens follows the model |
| Special-token pooling | Select a CLS-like final state | The position must be trained to summarize useful information |
| Last-token pooling | Select the last valid position | Its visible context depends on the attention mask |
| Attention pooling | Learn weights over states | The pooling parameters also need a training signal |

The original SBERT compared CLS, mean, and max pooling with sentence-level objectives. Its results do not establish a universally best pooling rule. [SBERT, Sections 3 and 6](https://aclanthology.org/D19-1410/)

For masked mean pooling,

$$
a(x)=
\frac{\sum_i m_i h_i(x)}{\sum_i m_i},
\qquad m_i\in\{0,1\}.
$$

Although pooling has no parameters,

$$
\frac{\partial\mathcal L}{\partial h_i}
=
\frac{m_i}{\sum_jm_j}
\frac{\partial\mathcal L}{\partial a}.
$$

A sentence-level loss can thus update the Transformer through averaging. Equal coefficients at this operation do not imply equal token influence on the eventual parameter update: the earlier computation paths differ.

Changing pooling at inference changes the representation function. It should not be treated as an interchangeable display setting.

## 4. Parameters, computed outputs, and cached vectors

| Object | A model parameter? | How it changes |
| --- | --- | --- |
| Input table $E$ | Yes | Optimizer updates, unless frozen |
| Contextual states $H_\Theta(x)$ | No | Recomputed from the input and model |
| Text embedding $f_\theta(x)$ | No | Recomputed by the encoding pipeline |
| Stored document vectors | Usually no | Re-encoded when documents or the encoder change |

A vector database normally stores outputs of a model, not the trainable token table. Freezing an encoder prevents parameter updates; it does not prevent the encoder from producing different outputs for different texts.

For deterministic inference with fixed inputs and parameters, the output is fixed. Training-time dropout, input truncation, or a different formatting rule can change that computation.

## 5. What "embedding" does not guarantee

In NLP, the term does not by itself assert injectivity, invertibility, or preservation of an original metric.

Coordinate meanings are generally not uniquely identified by the task. For example, applying the same orthogonal transformation to every output preserves all inner products:

$$
(Ru)^\top(Rv)=u^\top v,\qquad R^\top R=I.
$$

The score can remain unchanged while the coordinate axes change. Individual dimensions need not have separately identifiable semantic labels.

Two models producing vectors of the same dimension are also not necessarily compatible. Equal output shape says nothing about whether the coordinate systems agree.

## Connections and open questions

Continue to [How representations are learned](./training-objectives.md).

Questions for later study: which information does pooling discard, how do intermediate layers differ, and when should a text retain several vectors instead of one?
