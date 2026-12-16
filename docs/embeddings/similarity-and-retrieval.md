---
title: Similarity & Retrieval
---

# Similarity & Retrieval

A representation has a useful interpretation only together with its input convention, scoring rule, and task. This page connects training to the numerical scores used for retrieval.

## 1. Dot product, cosine, and distance

For nonzero vectors,

$$
u^\top v=\|u\|\|v\|\cos(u,v).
$$

Dot product uses direction and norm; cosine uses direction. Whether norm carries useful task information depends on training. It should not automatically be called confidence.

For unit vectors,

$$
u^\top v=\cos(u,v),\qquad
\|u-v\|^2=2-2u^\top v.
$$

Maximum dot product, maximum cosine, and minimum Euclidean distance therefore give the same exact ordering over the same normalized vectors. Approximate indexes may still return different results because their search procedures differ.

A weaker condition also suffices for one useful equivalence: if all document vectors are unit length, normalizing a fixed nonzero query rescales all inner-product scores by the same positive constant. Its ranking stays unchanged even though the reported values change.

Changing an unnormalized dot-product model to cosine can change rankings. Normalization is part of the scoring definition, not merely output formatting.

## 2. The bi-encoder factorization

A bi-encoder can score independently computed representations:

$$
s(q,d)=f_{\theta_q}(q)^\top g_{\theta_d}(d).
$$

Document vectors can be computed ahead of time. A new query needs one encoding followed by vector search. DPR is a concrete example of learned dense retrieval with separate question and passage encoders. [DPR, Section 3](https://aclanthology.org/2020.emnlp-main.550/)

The representation of a document is computed without seeing the eventual query. It must retain information useful for many possible queries in a fixed output. This is a modeling constraint, not a guarantee that every long text must lose a particular fact.

For finite query and document collections, stack their vectors into $Q$ and $D$:

$$
S=QD^\top,\qquad \operatorname{rank}(S)\le d.
$$

An inner-product bi-encoder cannot realize every arbitrary score table when the required rank exceeds $d$. This statement concerns score matrices; ranking quality is not determined by rank alone, and increasing dimension does not automatically improve it.

A cross-encoder jointly processes a query-document pair, allowing interactions inside the network. Its representation of the pair depends on both inputs, which prevents the same simple independent-document caching scheme. This distinction motivates later study of reranking.

## 3. Relevance can be asymmetric

Although cosine is symmetric in its vector arguments,

$$
s(q,d)=\operatorname{sim}(f(q),g(d))
$$

need not equal $\operatorname{sim}(f(d),g(q))$. The mappings may differ through parameters, role prefixes, instructions, or other input processing.

A question and an answer passage need not be paraphrases. A question asks for information; the passage provides it. Training should specify which role each text plays.

Model-specific instructions and prefixes must follow that model's intended convention. Their effect comes through the learned encoder, not through a separate mathematical property of cosine.

## 4. A score is not an answer probability

Cosine lies in $[-1,1]$. Rescaling it to $[0,1]$ does not establish probabilistic calibration.

Even the training softmax is candidate-dependent:

$$
p(d\mid q,C)
=
\frac{\exp(s(q,d)/\tau)}
{\sum_{d'\in C}\exp(s(q,d')/\tau)}.
$$

Adding a candidate changes the denominator without changing the original pair's score. The probability describes a relative candidate-classification event.

The [negative-distribution derivation](./contrastive-learning.md#negative-distribution) also shows how an ideal logit can depend on sampling density ratios. A cosine of $0.8$ consequently does not mean an 80% probability that a passage correctly answers a question.

Retrieval relevance, presence of sufficient answer evidence, and correctness of a generated answer are related but distinct evaluation targets.

## 5. Properties and limitations of the representation

### 5.1 Topic similarity does not settle the relation

Consider "anonymous access is allowed" and "anonymous access is prohibited." They share a topic and most words but assert conflicting rules.

For topic clustering they may appropriately be close. For policy consistency they must remain distinguishable. Whether the final score reflects negation, quantity, time, or entity roles depends on what training rewards. Architecture alone is insufficient to establish that behavior.

### 5.2 Anisotropy and score baselines

Contextual representations need not be uniformly distributed in direction. Empirical work on BERT, ELMo, and GPT-2 documents anisotropic geometry in the investigated layers and models. These observations should not be generalized to every retrieval-trained encoder. [Ethayarajh, 2019](https://aclanthology.org/D19-1006/)

To see why a shared component matters, write $z_i=c+\varepsilon_i$. A large common component can raise pairwise inner products and cosine baselines. A high absolute score may then partly reflect overall geometry rather than a uniquely strong pairwise relation.

### 5.3 Truncation and chunking change the input object

If an input $x$ is truncated to $x'$, the actual output is $f(x')$. The missing text is not available to that computation.

Chunking changes the represented object from a document to a passage with particular local context. Definitions, references, or conditions may cross the boundary. Supporting a long input length does not itself guarantee equally good representations for every length or information layout.

### 5.4 Distribution shift and compatibility

Terminology, rare identifiers, and writing style can differ from training data. Signals that supported relevant distinctions in training may fail to do so in the new corpus.

Changing the encoder version, pooling, or input formatting can also change the coordinate system. Old and new document vectors should not be assumed compatible merely because their dimensions agree.

These are questions about learned relations and representation consistency, rather than only vector size.

## 6. Connections to later chapters

| Topic | Connection to this chapter |
| --- | --- |
| BM25 | Defines relevance evidence through term statistics |
| Hybrid search | Combines scores or ranks with different scales and candidate sets |
| Reranking | Adds richer query-document interaction within a candidate set |
| Multi-vector retrieval | Retains several representations and defines a matching aggregation |
| Evaluation | Tests whether learned relations match the task's relevance judgments |

See [Comparing embedding models](./index.md#models) for a worked comparison of single-vector, late-interaction and learned sparse scoring.

## Open questions

1. Which tasks require interactions that a single independent vector struggles to preserve?
2. How can representation limitations be separated from supervision mismatch or incomplete judgments?
3. How should information changes caused by chunking be measured?
4. Under what assumptions can a score be calibrated for a particular relevance event?

These questions lead to architecture, training data, evaluation, and score-fusion theory.
