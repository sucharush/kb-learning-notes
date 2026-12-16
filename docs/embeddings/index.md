---
title: Text Embeddings / Overview
---

# Text Embeddings

**A useful text embedding is a learned representation whose scoring rule reflects a task-relevant relationship.** Producing a vector is the computational output. Understanding the model requires explaining which relationships training encourages that vector to preserve.

## The object of study

Let $x$ be a text and $f_\theta$ an encoder:

$$
z=f_\theta(x)\in\mathbb R^d.
$$

For retrieval, allow separate query and document mappings:

$$
u=f_{\theta_q}(q),\qquad
v=g_{\theta_d}(d),\qquad
s(q,d)=\operatorname{sim}(u,v).
$$

The parameters may be shared or separate. The similarity function might be an inner product or cosine similarity. The training objective should make relevant documents rank above irrelevant ones under the chosen score.

Relevance is task-dependent. A paraphrase expresses approximately the same meaning as a query; an answer passage supplies information the query requests. These are different relations.

## Five distinct design dimensions

| Dimension | Examples | What it specifies |
| --- | --- | --- |
| Representation target | Token, contextual token, sentence, passage | What the vector represents |
| Architecture | Lookup table, Transformer, pooling, projection | How the vector is computed |
| Objective | Language modeling, contrastive classification, ranking | Which relationships are rewarded |
| Training procedure | Pretraining, fine-tuning, partial freezing | Which parameters are updated and when |
| Inference and scoring | Input formatting, normalization, dot product | How representations become rankings |

A Transformer is an architecture. Contrastive learning is a learning approach. An embedding is a representation. These concepts occupy different dimensions and can be combined in multiple ways.

## The conceptual dependency

The forward path is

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

During training, the loss sends gradients backward through the differentiable parts of this computation.

The architecture constrains what can be represented. The objective specifies what is rewarded. The data determines which relationships are observed. The scoring rule determines how the resulting representation is used.

## Related topics

1. [Representations and encoding](./representations.md): separate model parameters from input-dependent activations.
2. [How representations are learned](./training-objectives.md): connect word vectors, language modeling, and retrieval training.
3. [Contrastive learning](./contrastive-learning.md): derive the loss and examine sampling assumptions.
4. [Similarity and retrieval](./similarity-and-retrieval.md): connect geometry to ranking and its limitations.

## Comparing embedding models {#models}

Start with the **unit of comparison**. A search for *night sky photography* might match a catalog entry about *photographing stars*. The ranking depends on which evidence survives encoding and how the score combines it.

| Representation | What gets stored per passage | How the score is formed |
| --- | --- | --- |
| Single dense vector | One pooled representation | Compare query and passage vectors by inner product or cosine |
| Multiple dense vectors | A set of contextual vectors, often one per selected token | Match individual query vectors against passage vectors, then aggregate |
| Learned sparse representation | Weights on selected vocabulary entries | Sum products of weights on shared active entries |

A single-vector model must encode the combination of *night sky* and *photography* before seeing the other text. A late-interaction model can retain separate matches for each query token. One common rule is

$$
s(q,d)=\sum_{i=1}^{m}\max_{1\le j\le n} u_i^\top v_j,
$$

where $u_i$ and $v_j$ are query and passage token vectors. Suppose the best matches for three query tokens score 0.9, 0.8 and 0.2. Their sum is 1.9. The first two matches can outweigh weak evidence for the third. The maxima may even come from unrelated parts of a passage. Keeping more vectors gives the scorer more detail at the cost of storage and matching work. [Late interaction](https://arxiv.org/abs/2004.12832)

A learned sparse encoder can assign weight to an associated vocabulary term such as *stars* even when it is absent from the query. Whether it does so depends on training. BM25 uses term occurrences and corpus statistics for its scoring evidence. Both approaches can use inverted indexes. [Learned lexical expansion](https://arxiv.org/abs/2107.05720)

### How to read a model description

Compare models along three independent dimensions.

- **Supervision.** Were positives paraphrases, translations or question–passage pairs? A multilingual encoder can still be trained for any of these relationships.
- **Encoding.** Do the two sides share parameters? Check role instructions, input limits, pooling and normalization before comparing outputs.
- **Scoring.** Which operation was optimized during training? Replacing token-level matching with an average changes the scoring function even when the encoder weights stay fixed.

For the catalog example, include a second passage about daytime photography and a third about astronomy. Their rankings reveal whether the model rewards both aspects of the query. Repeat across judged examples before drawing conclusions about a model family.

## Key questions

- How can token embeddings and the rest of a model be trained together?
- Why does a good language model not automatically yield a good cosine-based retriever?
- How do temperature and negative sampling change the training signal?
- When do dot product, cosine, and Euclidean distance produce the same rankings?
- Why is a retrieval score not a probability that a document answers the question?
