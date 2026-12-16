---
title: How Representations Are Learned
---

# How Representations Are Learned

Representations are learned through tasks that constrain their values. A loss need not explicitly mention "semantics" to produce useful linguistic structure, but different objectives impose different constraints.

The objectives below can be used separately or combined across training stages.

## 1. Word2Vec: prediction learns a lookup table

In the full-softmax Skip-gram formulation, a center word $w$ predicts a context word $c$:

$$
p(c\mid w)
=
\frac{\exp(u_c^\top v_w)}
{\sum_{c'\in\mathcal V}\exp(u_{c'}^\top v_w)}.
$$

$v_w$ and $u_c$ belong to separate input and output parameter tables. Minimizing negative log-likelihood updates both. Words with similar context statistics face related prediction constraints. [Mikolov et al., 2013](https://arxiv.org/abs/1301.3781)

Negative sampling uses a different objective:

$$
\ell_{\mathrm{SGNS}}
=
-\log\sigma(u_c^\top v_w)
-\sum_{k=1}^K
\log\sigma(-u_{n_k}^\top v_w),
\qquad n_k\sim P_n.
$$

Here $\sigma$ is the sigmoid and $P_n$ a noise distribution. The loss distinguishes observed pairs from sampled noise pairs. It is not the full-softmax likelihood, nor the multiclass InfoNCE loss discussed later. [Negative sampling paper, Section 2.2](https://arxiv.org/abs/1310.4546)

These classic word representations are static: a word uses the same table entry in each context.

## 2. Language modeling jointly trains embeddings and the network

### 2.1 Autoregressive prediction

For a token sequence $t_{1:n}$,

$$
\mathcal L_{\mathrm{AR}}
=
-\sum_{i=1}^n
\log p_\Theta(t_i\mid t_{<i}).
$$

A hidden state computed from the preceding context is mapped to vocabulary logits, then to a probability distribution. Input embeddings, Transformer weights, and output parameters can all be optimized under this loss.

The input lookup table and output vocabulary projection are distinct concepts. Weight tying shares their parameters in some architectures; it is a design choice, not part of the definition of an embedding. [Press and Wolf, 2017](https://aclanthology.org/E17-2025/)

### 2.2 Masked language modeling

Let $\widetilde x$ be a corrupted input and $\mathcal M$ the selected prediction positions:

$$
\mathcal L_{\mathrm{MLM}}
=
-\sum_{i\in\mathcal M}
\log p_\Theta(t_i\mid\widetilde x).
$$

The model reconstructs selected tokens using the available context. Original BERT combines MLM with next-sentence prediction; the expression above isolates MLM to show the training signal. [BERT, Section 3.1](https://aclanthology.org/N19-1423/)

### 2.3 What "training embeddings together with the model" means

Write the parameters as $\Theta=(E,W)$. The computation contains the path

$$
E
\longrightarrow H_\Theta(x)
\longrightarrow \text{prediction}
\longrightarrow \mathcal L.
$$

For the direct lookup path, contributions to a particular row of $E$ accumulate over occurrences of that token. If input and output weights are tied, additional gradients arrive through the output path.

Thus, token embeddings are jointly optimized because they are part of the model. A text embedding is usually an activation computed by the trained encoder, rather than a separate parameter fitted for every sentence.

This distinction also explains partial freezing. A frozen $E$ can still feed a trainable Transformer; a frozen Transformer can feed a trainable projection. The architecture alone does not specify which parameters are updated.

## 3. Why language modeling is not the same objective as retrieval

Language modeling rewards token prediction. Retrieval requires a different relation:

$$
s(q,d^+)>s(q,d^-).
$$

The language-model loss does not directly enforce this inequality for a chosen pooling rule and similarity function.

Useful information may exist in hidden states without being accessible through a simple cosine score. A task-specific head can exploit information that pooled-vector similarity fails to expose. Original SBERT reports limitations of directly pooled BERT representations on its sentence-similarity evaluations. That observation is specific to the evaluated models and settings. [SBERT, Sections 1 and 5](https://aclanthology.org/D19-1410/)

The general modeling lesson is to consider the objective, aggregation, and final scoring rule together.

## 4. Sentence and retrieval objectives

Contrastive learning is one important family, not the definition of embedding training.

| Objective | Supervision | Constraint |
| --- | --- | --- |
| Text-pair classification | Relation labels | Representations support relation prediction |
| Similarity regression | Continuous similarity labels | A score approximates labeled similarity |
| Margin ranking | Positive preferred to negative | Positive score exceeds negative by a margin |
| Contrastive classification | Positive among candidates | Identify the positive within a candidate set |
| Distillation | Teacher scores or distributions | Match the teacher's preferences |

A score-based triplet loss is

$$
\mathcal L_{\mathrm{triplet}}
=
\max\{0,\;m-s(q,d^+)+s(q,d^-)\},
\qquad m>0.
$$

This term supplies no gradient once its margin is satisfied. The margin must be meaningful on the score scale; with bounded cosine scores, arbitrary margins may be unattainable.

For candidate distributions $P_T$ and $P_S$ from a teacher and student, one possible distillation objective is

$$
\mathcal L_{\mathrm{KD}}
=
D_{\mathrm{KL}}(P_T\|P_S).
$$

This transfers candidate-relative preferences, including the teacher's errors. It does not automatically calibrate the student's scores as probabilities of real-world relevance. Other distillation objectives can operate on scores or score differences.

The [Sentence Transformers loss overview](https://sbert.net/docs/sentence_transformer/loss_overview.html) maps several supervision formats to implemented objectives. Their names should be read together with their formulas: related names can describe materially different losses.

## 5. Training stages and joint objectives

One common recipe starts with a pretrained language encoder, chooses a text representation and scoring rule, and then trains on text pairs or query-document examples. Other recipes train from scratch, freeze part of the network, or combine several tasks.

A schematic joint objective is

$$
\mathcal L
=
\lambda_{\mathrm{LM}}\mathcal L_{\mathrm{LM}}
+\lambda_{\mathrm{ret}}\mathcal L_{\mathrm{ret}}
+\lambda_{\mathrm{KD}}\mathcal L_{\mathrm{KD}}.
$$

This notation does not mean every model uses all three terms. It illustrates that "joint training" can refer to shared parameters receiving several supervision signals, as well as embeddings and network weights receiving one signal together.

Loss scales and gradient directions matter, not only the numerical weights. Two objectives may reward compatible relations in some examples and conflicting relations in others.

## 6. Positive pairs define the relation

| Task | A possible positive pair | Relationship |
| --- | --- | --- |
| Semantic similarity | Paraphrases | Approximately equivalent meaning |
| Question answering | Question and answer passage | The passage supplies requested information |
| Cross-lingual representation | Translation pair | Corresponding content across languages |
| Self-supervised learning | Two views of one input | Consistency under a chosen perturbation |

Unsupervised SimCSE uses independent dropout realizations of the same sentence as positive views, with other sentences as negatives. The signal comes from view construction and sampling rather than manual labels. [SimCSE, Section 3](https://arxiv.org/html/2104.08821v2)

Consequently, data construction specifies what should remain invariant. A model trained to align paraphrases is not automatically optimized for every asymmetric question-passage relationship.

## Connections and open questions

Continue to [Contrastive learning](./contrastive-learning.md).

Questions to retain: how should multiple valid answers be represented in the loss, when do objectives interfere, and which teacher preferences should a retrieval encoder preserve?
