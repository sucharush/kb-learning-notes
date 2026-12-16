# Documents, chunks and indexes

Suppose exact vector search returns the nearest passage in a catalog, yet the passage omits the borrowing period. Two questions matter. Did any indexed unit contain the complete evidence? If it did, could the search procedure find it?

## Constructing a searchable unit

Start with an expanded version of [catalog record A](./bm25.md). Its heading is *Telescope loan*. A table underneath lists *Standard period* and *Seven days*. A footnote says *School groups may arrange extensions*. A parser that emits three unrelated strings has already lost the link between a policy, a number and an exception.

Preserve a source ID, version, heading path, page or character offsets and access metadata alongside each span. Serialize a table row with its column labels. Preserve the original span for citation even when adding a heading to the text used for encoding. Repeated headings can affect lexical frequencies, so record which fields participate in scoring.

### Where boundaries fall

| Strategy | Boundary rule | Likely failure on the example |
| --- | --- | --- |
| Fixed window | Split after a token budget | The condition lands outside the selected span |
| Recursive | Try sections, paragraphs and sentences before a hard size limit | Extracted tables may lack useful separators |
| Semantic | Split at a large shift in adjacent sentence or window representations | A short exception can look like a topic change |
| Parent–child | Search small children and fetch their enclosing section | A large parent can consume the context budget |

For a fixed window of $w$ tokens with overlap $o$, the stride is $w-o$. With $0\le o<w$ and a nonempty source of length $L$, stopping as soon as the final token is covered requires

$$
1+\max\left(0,\left\lceil\frac{L-w}{w-o}\right\rceil\right)
$$

windows. For $L=220,w=100,o=20$ the inclusive ranges are 1–100, 81–180 and 161–220. Evidence spanning 95–110 survives in the second window. Evidence spanning 75–110 still crosses a boundary. Overlap provides a limited guarantee. A contiguous span of at most $o+1$ tokens fits in some window under these assumptions.

For long inputs the ratio of indexed tokens to source tokens approaches $w/(w-o)$. At 20% overlap the ratio is 1.25. The extra copies also compete for positions in the top results.

## Chunking changes the scoring population

In the five-record example, *loan* occurs in two records. Replace A with three windows. Suppose two contain *loan*. Now there are seven units, three containing *loan*. Under the positive [BM25 convention](./bm25.md), IDF changes from $\log(6/2.5)$ to $\log(8/3.5)$. B's score can change even though B itself was untouched. Length statistics change too.

For dense retrieval each window gets its own representation. If a document receives its best child score, documents with more children have more chances to score highly. Under an illustrative independent null model with child-score CDF $F$, the probability of a maximum above $t$ among $m$ children is $1-F(t)^m$. At $F(t)=0.95$ it rises from 5% for one child to about 40% for ten. Overlapping windows are dependent, so this calculation illustrates a direction of bias rather than predicting its size.

Decide whether the reader wants unique books, individual passages or evidence for claims. For unique books, group by parent before counting results. For evidence, keep offsets so two windows containing the same sentence can be recognized.

## Finding neighbors under a fixed representation

Freeze the corpus, query encoder, candidate filter and similarity function. For $N$ dense vectors of dimension $d$, a flat inner-product scan evaluates $N$ scores in $O(Nd)$ arithmetic plus top-$k$ selection. Float32 storage alone requires $4Nd$ bytes. One million 768-dimensional vectors occupy 3.072 GB in decimal units before IDs or index overhead.

Use this exact scan as a reference. In high dimensions, many irrelevant coordinates can make distances concentrate. For independent random unit vectors under isotropy, the dot product has mean zero and variance $1/d$. Real embeddings can be highly anisotropic. Intrinsic structure and margins around the cutoff help determine how hard the search actually is.

### HNSW · Navigate a graph

In [Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320), vectors occupy a dense bottom layer and progressively sparser upper layers. Starting near the top, move toward closer nodes, descend and broaden the search at the base. Edges provide routes between neighborhoods. A finite search budget can leave a better region unexplored.

Increasing the graph degree budget $M$ generally increases memory. Construction breadth affects the neighbors considered when building edges. Query breadth, often called efSearch, controls how many alternatives remain in play. Measure latency and neighbor recall together as breadth changes.

### IVF · Select regions before scanning

An inverted file index learns coarse centroids and assigns vectors to lists. A query probes nearby centroids and scans their lists. With 100 balanced lists and four probes, roughly 4% of vectors are scanned, plus the cost of selecting centroids. Skew can make the actual fraction much larger. A true neighbor near a cell boundary may live in an unprobed list.

With full vectors, exhaustive scanning of all lists recovers flat search under the same metric, filters and tie handling. Compression adds another source of error.

### Product quantization · Approximate the scores

Split a vector into $m$ blocks. Learn a codebook of $K$ representative subvectors per block and store the selected indices. For squared Euclidean distance, precompute a query lookup table for each block.

$$
\lVert q-x\rVert^2\approx
\sum_{j=1}^{m}\lVert q_j-c_{j,a_j(x)}\rVert^2.
$$

Here $a_j(x)$ selects a centroid from block $j$. With 96 blocks and 256 entries each, the code needs 96 bytes versus 3,072 bytes for the raw vector above. This 32-fold ratio excludes codebooks, IDs and other index structures. Quantization can reverse near ties. Recomputing exact scores for a shortlist repairs only errors among retained candidates. The [Faiss index guide](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes) compares these storage and search choices.

## What the database adds

A vector database associates vectors with IDs, metadata, updates and durable storage. The index is one component. If the best two unrestricted hits are ineligible, filtering them after a top-two search returns nothing even when valid hits exist. Compare approximate and exact search on the **same eligible set**. Enforce access restrictions before exposing results.

For an update, track the source revision, chunking rule, encoder version and index snapshot together. Replace obsolete child IDs when a source shrinks. A persisted index can survive a restart while remaining incompatible with a new encoder. A small set of fixed queries and expected source revisions can detect a stale snapshot.

## A controlled comparison

Let the exact top three be A, D, E and the approximate list A, D, C. Neighbor recall is $2/3$. If only A and D answer the question, both searches still recover every relevant passage. [Relevance recall](./evaluation.md) uses a different denominator.

**Discussion.** Hold chunks fixed while varying search breadth. Then repeat exact search under different boundaries. Which change improves evidence coverage at a fixed latency or token budget? Carry the selected units into [hybrid search](./hybrid.md).
