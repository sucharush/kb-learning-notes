# Hybrid search and reranking

The query *telescope loan* has two useful matches in the [library collection](./bm25.md). A names the service directly. D says *Borrow a scope for one week*. Lexical search misses D, while a semantic retriever may prefer it. How much influence should each ranking have?

## The candidate set comes first

Take the top $L$ lexical results and top $D$ dense results, then form their union by stable passage ID. If there are $h$ shared IDs, the union has $L+D-h$ candidates. Keep both ranks on a shared item. Deduplicating by book title instead could collapse two distinct editions.

Use the calculated lexical scores and **illustrative** dense scores below. Only the first three from each list enter the union. The last column gives dense scores for every record so we can also study rescoring. Assume ties break by ID.

| ID | BM25 | Lexical rank retained | Dense rank retained | Dense cosine |
| --- | ---: | ---: | ---: | ---: |
| A | 1.751 | 1 | 2 | 0.80 |
| B | 1.328 | 2 | — | 0.50 |
| C | 0.770 | 3 | — | 0.40 |
| D | 0 | — | 1 | 0.90 |
| E | 0 | — | 3 | 0.70 |

Here $h=1$, so five distinct candidates survive. The dense system assigned a positive score to B even though B fell below its cutoff. **A missing rank is a censored observation.** Replacing every missing score by zero introduces an assumption. For the next calculation, explicitly rescore the union with both methods.

## Adding scores means choosing units

Let $b_i$ and $v_i$ denote lexical and dense scores. Define

$$
F_i=\alpha b_i+(1-\alpha)v_i,\qquad 0\le\alpha\le1.
$$

At $\alpha=0.5$, B scores 0.914 and D scores 0.450. Equal coefficients give a one-unit increase in either score the same value. A unit is large relative to the observed cosine range and modest relative to the lexical range.

For B to beat D we need $1.328\alpha>0.4(1-\alpha)$, or $\alpha>0.2315$ approximately. Multiplying every lexical score by ten leaves the lexical ranking untouched and moves this boundary to about 0.0292. A scoring implementation can therefore change a hybrid ranking without changing either component ranking.

### Normalize against which population?

Min–max normalization maps a score $s$ to $(s-s_{\min})/(s_{\max}-s_{\min})$. Over the five candidates, B becomes approximately $(0.758,0.20)$ and D becomes $(0,1)$. At equal weights their combined scores are 0.479 and 0.500. **The order reverses.**

Now remove C, the lowest cosine. B becomes the new cosine minimum and receives zero on that channel. The pair B and D did not change, yet the transformation did. A very large outlier similarly compresses other scores.

Standardization uses $(s-\mu)/\sigma$. It measures deviations relative to candidate spread and remains sensitive to the sampled population. For a constant channel, both transformations have a zero denominator. One explicit convention is to assign that channel a constant contribution for this query and rely on the other channel to discriminate.

Calibration asks a different question. If a mapping predicts 0.7 relevance, roughly 70% of comparable cases assigned that value should satisfy a specified label. Fit and test the mapping on separate judgments drawn from the intended candidate process. Even individually calibrated channels can contain overlapping information. Their mean has no automatic calibration guarantee. See [An Analysis of Fusion Functions for Hybrid Retrieval](https://arxiv.org/abs/2210.11934).

## Reciprocal rank fusion

[Reciprocal rank fusion](https://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf) uses only the retained lists. With one-based ranks and an offset $c>0$,

$$
F_{\mathrm{RRF}}(i)=
\sum_{j:\,i\in L_j}\frac{1}{c+r_j(i)}.
$$

For $c=60$, A receives $1/61+1/62=0.03252$. D receives $1/61=0.01639$, B gets $1/62=0.01613$, and C and E tie at $1/63$. The ranking is A, D, B, C, E under our tie rule.

Why does agreement count so much? Adjacent ranks differ by $1/[(c+r)(c+r+1)]$. When ranks are small relative to $c$, an additional list contributes roughly $1/c$, much larger than a one-position improvement. At depth one, however, only A and D remain and they tie. Changing retrieval depth changes the evidence available to fusion.

Strictly increasing transformations preserve each list's order and thus its RRF contribution. The cost is that a decisive win and a near tie at the same ranks become indistinguishable. Repeating nearly identical retrievers can also count essentially the same signal twice.

## What a reranker learns

A bi-encoder computes document representations independently. A [cross-encoder](https://arxiv.org/abs/1901.04085) processes a query and candidate together. Query tokens can attend directly to a condition or exception in that passage. For $K$ candidates, a conventional cross-encoder scores $K$ pairs. Batching reduces elapsed time, while attention work per full-attention layer still grows quadratically with combined sequence length. Truncating an exception removes evidence the model would need.

Architecture determines where interaction occurs. **Learning to rank** specifies the supervision applied to the resulting scores $s_i$.

| Unit of supervision | Example loss | What it rewards |
| --- | --- | --- |
| Pointwise | $\log(1+\exp(s_i))-y_i s_i$ | Predict a binary label $y_i$ for each pair |
| Pairwise | $\log(1+\exp(s_j-s_i))$ | Place preferred passage $i$ above $j$ |
| Listwise | $-\sum_i p_i\log\operatorname{softmax}(s)_i$ | Match a target distribution $p$ over candidates |

A pairwise loss falls as the preferred margin increases and is invariant to a shared score shift. A listwise target can be obtained by normalizing nonnegative gains when their sum is positive. A teacher reranker can also supply soft targets for [distillation](../embeddings/training-objectives.md). Matching the teacher on a sampled list need not preserve its ordering on unseen candidates.

## The ceiling imposed by selection

Suppose the first stage retains only A and B. Even a perfect reranker of those two cannot return D. With relevant set $R$, candidate set $C$ and a final cutoff $k$, the best possible recall under pure reordering is

$$
\frac{\min(k,|C\cap R|)}{|R|},\qquad |R|>0.
$$

For A and D as the relevant set, this ceiling is 0.5 at $k=2$. A reranker with an additional retrieval step changes the candidate set and hence the bound.

**Discussion.** Freeze candidate IDs to compare rerankers, then vary candidate depth with the reranker fixed. Report the ceiling and the achieved value together. [Retrieval evaluation](./evaluation.md) develops metrics for separating these effects.
