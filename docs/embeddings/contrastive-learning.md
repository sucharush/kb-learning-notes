---
title: Contrastive Learning
---

# Contrastive Learning

This page studies a common retrieval objective: identify a positive document among candidates using softmax cross-entropy. The important questions are how its gradients act, how temperature changes them, and what assumptions negative sampling introduces.

## 1. Candidate classification

For a query $q$, let $C=\{d_0,d_1,\ldots,d_m\}$ contain one positive $d_0=d^+$ and $m$ training negatives. Define

$$
u=f_{\theta_q}(q),\quad
v_j=g_{\theta_d}(d_j),\quad
s_j=s(u,v_j),\quad \tau>0.
$$

The candidate probabilities and loss are

$$
p_j=
\frac{\exp(s_j/\tau)}
{\sum_{k=0}^m\exp(s_k/\tau)},
\qquad
\ell=-\log p_0.
$$

This has the usual InfoNCE candidate-classification form. A mutual-information interpretation additionally needs the appropriate sampling assumptions; the algebraic form alone is insufficient. [CPC, Section 2.3](https://arxiv.org/html/1807.03748v2)

An equivalent expression is

$$
\ell=
\log\!\left(
1+\sum_{j=1}^m
\exp\left(\frac{s_j-s_0}{\tau}\right)
\right).
$$

Only score differences matter. Adding the same constant to every candidate score leaves the loss unchanged.

## 2. What the gradients encourage

Differentiating with respect to the raw scores gives

$$
\frac{\partial\ell}{\partial s_j}
=
\frac{p_j-\mathbf1[j=0]}{\tau}.
$$

The positive receives derivative $(p_0-1)/\tau$; each negative receives $p_j/\tau$. At the score level, descent encourages a higher positive score and lower negative scores. Within one candidate set, higher-scoring negatives receive larger weights.

Model scores are not independent optimization variables. Shared parameters, other examples, and optimizer state interact, so an actual parameter update need not improve every individual score.

### 2.1 Gradients for an inner-product score

If $s_j=u^\top v_j$,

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

The query-side descent direction compares the positive vector with a probability-weighted candidate average. These are activation gradients; the chain rule then updates the encoder parameters.

### 2.2 Normalized outputs change the geometry

Let $a$ be an unnormalized output and $u=a/\|a\|$, with $a\ne0$. Then

$$
\frac{\partial u}{\partial a}
=
\frac1{\|a\|}(I-uu^\top),
$$

and

$$
\nabla_a\ell
=
\frac1{\|a\|}(I-uu^\top)\nabla_u\ell.
$$

The projection removes the radial component at first order. Optimizing cosine through normalization is therefore not identical to optimizing an unnormalized inner product. Implementations generally protect near-zero norms numerically.

## 3. Temperature changes the scale of differences

Consider these constructed scores:

$$
s_0=0.8,\qquad s_1=0.6,\qquad s_2=0.2.
$$

| Temperature $\tau$ | Positive $p_0$ | Negative $p_1$ | Negative $p_2$ | Loss $\ell$ |
| --- | --- | --- | --- | --- |
| $1.0$ | $0.4224$ | $0.3458$ | $0.2318$ | $0.8619$ |
| $0.1$ | $0.8789$ | $0.1189$ | $0.0022$ | $0.1291$ |

Lower temperature sharpens the distribution. Here the low-scoring negative contributes little, while the closer competitor retains appreciable weight.

However, smaller temperature does not always mean larger gradients: both $1/\tau$ and the probabilities change. An already dominant positive may have a tiny probability error. A mislabeled high-scoring negative can instead become disproportionately influential.

For a fixed model, dividing all inference scores by the same positive temperature preserves ranking. During training, temperature changes optimization and can therefore produce a different model.

## 4. In-batch negatives

Given $B$ positive pairs $(q_i,d_i^+)$, construct

$$
S_{ij}=s(f(q_i),g(d_j^+)).
$$

A row-wise objective is

$$
\mathcal L
=
-\frac1B\sum_{i=1}^B
\log
\frac{\exp(S_{ii}/\tau)}
{\sum_{j=1}^B\exp(S_{ij}/\tau)}.
$$

Each document is encoded once and reused as a candidate for other queries. This relies on treating the off-diagonal documents as negatives. Repeated passages, equivalent queries, and shared answers can violate that assumption. In-batch negatives are used in retrieval training such as DPR. [DPR, Section 3](https://aclanthology.org/2020.emnlp-main.550/)

A larger batch changes both the number of comparisons and the chance of false negatives. Ordinary gradient accumulation does not automatically combine documents from separate micro-batches into the same softmax denominator.

The displayed loss is directional. Adding a document-to-query term is a separate modeling choice; it is not automatically appropriate when several queries or documents share valid matches.

## 5. Hard negatives and false negatives

A **hard negative** is genuinely irrelevant under the task definition but scores highly or resembles the positive in confusing ways. A **false negative** is relevant but treated as negative.

For example, a query about rolling back a transaction and a passage about transaction isolation share a topic. The passage may be a useful hard negative if it does not provide the requested information. Another passage explaining rollback may instead be an unrecognized positive.

These categories separate difficulty from label correctness. Because high-scoring negatives receive larger gradient weights, mining the nearest candidates can amplify annotation mistakes.

### 5.1 Multiple known positives

Let $P\subseteq C$ be the known positive set. One possible objective rewards its total probability:

$$
\ell_{\mathrm{any}}
=
-\log
\frac{\sum_{j\in P}\exp(s_j/\tau)}
{\sum_{k\in C}\exp(s_k/\tau)}.
$$

It can succeed by emphasizing easier positives. An alternative averages the log-probability of every positive:

$$
\ell_{\mathrm{all}}
=
-\frac1{|P|}
\sum_{j\in P}
\log
\frac{\exp(s_j/\tau)}
{\sum_{k\in C}\exp(s_k/\tau)}.
$$

The second is cross-entropy against a uniform target distribution over known positives. It asks for more balanced positive probabilities. These objectives encode different preferences; "supports multiple positives" is not a complete specification.

## 6. The negative distribution changes the target {#negative-distribution}

Consider an idealized sampling process. Conditional on $q$, one candidate comes from $p_+(d\mid q)$, the others independently from $p_n(d\mid q)$, and the positive index is uniformly random.

If candidate $j$ is positive, the likelihood of the candidate set is proportional to

$$
p_+(d_j\mid q)
\prod_{k\ne j}p_n(d_k\mid q).
$$

Factoring out the common product of negative densities gives

$$
P(j\text{ is positive}\mid q,C)
\propto
\frac{p_+(d_j\mid q)}{p_n(d_j\mid q)}.
$$

With sufficient scoring capacity and positive negative-sampling density on the relevant support, an optimal softmax logit can therefore satisfy

$$
\frac{s^*(q,d)}{\tau}
=
\log\frac{p_+(d\mid q)}{p_n(d\mid q)}
+c(q).
$$

This derives the sampled-classification target from the stated assumptions. CPC develops the corresponding density-ratio interpretation with marginal negative sampling. [CPC, Section 2.3](https://arxiv.org/html/1807.03748v2)

The implication is precise: changing the negative distribution can change the relationship the classifier is asked to distinguish. The objective does not directly identify an absolute, sampling-independent semantic score.

Real mining can introduce dependent candidates; cosine is bounded; model capacity is finite. Those differences limit direct application of this ideal optimum.

## 7. Collapse, alignment, and dispersion

If all inputs map to the same nonzero vector, all candidates tie:

$$
p_j=\frac1{m+1},\qquad
\ell=\log(m+1).
$$

When discrimination is possible, this is generally not the desired low-loss solution. Negatives do not by themselves guarantee successful optimization: a fully collapsed parameterization can have special gradient behavior.

For normalized features, alignment describes closeness of positives, while uniformity describes dispersion of the feature distribution on the sphere. Theory connects these properties to contrastive objectives under specified asymptotic conditions. It does not require every real dataset's embeddings to form an exactly uniform finite cloud. [Wang and Isola, 2020](https://proceedings.mlr.press/v119/wang20k.html)

## Connections and open questions

Continue to [Similarity and retrieval](./similarity-and-retrieval.md).

Questions to retain: how can false-negative rates be estimated, how do conflicting positive relations interact, and how does a training candidate distribution differ from the corpus searched at inference?
