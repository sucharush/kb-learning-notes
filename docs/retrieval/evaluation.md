# Retrieval evaluation

For *telescope loan*, the first result already gives the loan period. Does retrieving a second supporting passage count as an improvement? A reader seeking one quick answer and an editor collecting all policy evidence have different success criteria. Choose the event to measure before comparing systems.

## Define the judgment unit

Use the [five library records](./bm25.md) and write down the intended question, *How long can a reader borrow a telescope?* Judge each record independently. In this fictional catalog, *scope* refers to the same equipment.

| ID | Grade | Reason |
| --- | ---: | --- |
| A | 3 | Names the equipment and states the seven-day period |
| D | 2 | Gives the equivalent period using shorthand |
| B, C, E | 0 | Discuss renewals, viewing or returns without the period |

For binary metrics, choose grade at least 2 as relevant. Thus $R=\{A,D\}$ with two relevant records. Store judgments by query ID, passage ID and grade. If two passages are children of the same book and the task asks for books, collapse results to unique book IDs before scoring and construct book-level judgments too.

A missing judgment means the assessor has yet to decide. Treating every unjudged item as irrelevant can penalize a new retriever that surfaces material absent from an older judgment pool. Pool candidates from several systems, record the judged fraction at the cutoff and inspect disagreements. For ambiguous queries, preserve the intended interpretation with the label.

## A ranking that improves without moving rank one

Take the two rankings from [hybrid search](./hybrid.md). The first uses raw equal-weight scores. The second uses rank fusion with the stated tie rule.

| Rank | Raw average | Relevant? | RRF | Relevant? |
| ---: | --- | --- | --- | --- |
| 1 | A | Yes | A | Yes |
| 2 | B | No | D | Yes |
| 3 | C | No | B | No |
| 4 | D | Yes | C | No |
| 5 | E | No | E | No |

Let $y_i$ indicate relevance at rank $i$, and $h_k=\sum_{i=1}^k y_i$. Assume at least $k$ results and a nonempty relevant set. For shorter lists, the convention here counts unfilled slots as misses.

$$
P@k=\frac{h_k}{k},\qquad
R@k=\frac{h_k}{|R|},\qquad
\mathrm{Hit}@k=\mathbf 1[h_k>0].
$$

Precision measures useful slots. Recall measures coverage of known relevant items. Hit rate is the mean of the per-query hit indicator. When each query has exactly one relevant item, hit and recall coincide. Here they diverge.

### First success and repeated success

Reciprocal rank is $1/r$ for the first relevant rank $r$, or zero if none is found within the evaluation depth. Mean reciprocal rank (MRR) averages this quantity over queries. Both lists have reciprocal rank 1. No change below A can improve it.

Average precision (AP) samples precision at every relevant rank and divides by the number of known relevant items.

$$
\mathrm{AP}=\frac{1}{|R|}\sum_{i=1}^{n} y_i P@i.
$$

For the raw list, relevant positions are 1 and 4, so AP is $(1+2/4)/2=0.75$. RRF obtains $(1+2/2)/2=1$. Missing relevant items contribute zero under this denominator. Mean average precision (MAP) averages query AP values. State the denominator explicitly for truncated AP because conventions differ.

### Graded evidence and position

Let $g_i$ be the grade at rank $i$. Use exponential gain and logarithmic discount.

$$
\mathrm{DCG}@k=\sum_{i=1}^k\frac{2^{g_i}-1}{\log_2(i+1)},\qquad
\mathrm{NDCG}@k=\frac{\mathrm{DCG}@k}{\mathrm{IDCG}@k}.
$$

IDCG uses the best ordering of the judged collection at that cutoff. At rank three the ideal gain is $7+3/\log_2 3\approx8.893$. The raw list earns 7. Swapping A and D in the ideal list preserves binary AP but reduces graded DCG to $3+7/\log_2 3$. The gain function encodes how strongly the evaluation favors the most useful source.

| Per-query measure | Raw average | RRF |
| --- | ---: | ---: |
| Precision@3 | 0.333 | 0.667 |
| Recall@3 | 0.500 | 1.000 |
| Hit@3 | 1 | 1 |
| Reciprocal rank | 1 | 1 |
| AP over all five | 0.750 | 1.000 |
| NDCG@3 | 0.787 | 1.000 |

For a query with no judged relevant documents, recall and AP have a zero denominator. NDCG has the same issue if ideal gain is zero. Declare whether these queries are excluded or assigned a value. Evaluate genuine no-answer cases separately, for example by measuring the rate of unsupported answers. Check the [metric definitions and options](https://ir-measur.es/en/latest/measures.html) when comparing implementations.

## Locating the source of an improvement

Measure successive stages on a fixed query set. Each comparison answers a different question.

| Comparison | Hold fixed | Measure |
| --- | --- | --- |
| Approximate vs exact search | Encoded vectors, metric and filters | [Neighbor recall](./indexes.md), latency and memory |
| Lexical vs dense vs union | Corpus, labels and candidate budget | Relevant coverage before reranking |
| Fusion vs reranking | Candidate IDs and final cutoff | Ordering quality, such as NDCG@10 |
| Context selection vs full list | Ranking and token budget | Required evidence that reaches the generator |

An ablation removes one component while preserving the rest where possible. If the union gets twice as many candidates as a baseline, compare both equal-depth and equal-cost settings. Otherwise more work may explain part of the improvement.

## How stable is the difference?

For each query compute the paired difference $\delta_i=M_i(B)-M_i(A)$. Report the mean, the distribution and how often queries improve or regress. Four illustrative differences $(0.30,0.10,-0.20,0)$ average to $0.05$. The largest gain alone exceeds the total gain. Inspect that query before generalizing.

A paired bootstrap resamples query indices with replacement, preserving each A/B pair. Recompute the mean difference for each resample and inspect the 2.5th and 97.5th percentiles for an approximate 95% interval. A tiny set like the four-query illustration supplies little information about tails. If queries share users or paraphrase families, split and resample at a suitable cluster level. The interval only captures variation represented by the sample.

Tune weights on development queries and reserve a held-out test set. Offline relevance labels isolate ranking. Online clicks also reflect position, presentation and who saw each result. Randomized comparisons with a defined user outcome help separate those effects.

**Discussion.** If both rankings already put A first, would an answer generator improve when D moves up? [Retrieval-augmented generation](./rag.md) examines which evidence actually reaches the answer.
