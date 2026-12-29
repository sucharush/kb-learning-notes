# Retrieval-augmented generation

A reader asks, *Can I borrow a telescope for ten days if I renew it?* The [library catalog](./bm25.md) gives a standard period of seven days and mentions renewals. The text leaves the renewal conditions unspecified. This question separates three abilities that a single answer score can obscure. The system must find evidence, preserve it in context and avoid extending a rule beyond what the evidence permits.

## Two sources of information

**Parametric knowledge** influences generation through learned model weights. **Non-parametric memory** supplies records that a retriever can select at inference time. Replacing a policy passage can change the evidence available to the generator without changing its weights. The answer can still depend on both sources.

Consider a question $x$, a retrieved passage $z$ and an answer sequence $y$. One formulation in the [original RAG paper](https://arxiv.org/abs/2005.11401) treats the passage as a latent variable. In a sequence-level formulation, each term scores the entire answer under one passage.

$$
p(y\mid x)\approx\sum_{z\in T_k(x)}
p_\eta(z\mid x)\prod_{i=1}^{|y|}
p_\theta(y_i\mid x,z,y_{<i}).
$$

Here $T_k(x)$ is the retriever's shortlist. Truncating a full distribution discards probability mass unless the weights are renormalized. In a token-level variant the sum over passages occurs inside the product, allowing different passages to contribute at different positions.

A common application instead assembles selected excerpts into one context $C$ and generates from $p_\theta(y\mid x,C)$. This lets the generator read passages jointly. It also makes selection and ordering part of the computation. A BM25 score or cosine value can rank passages in this design without being interpreted as a probability.

## From the user question to evidence

Split the question into claims that would resolve it.

| Claim to establish | Evidence available |
| --- | --- |
| What is the ordinary loan period? | A says seven days. D also expresses one week in the example. |
| Are telescope loans renewable? | B names renewals but gives no equipment-specific rule. |
| Would renewal permit ten days in total? | No supplied passage gives the allowed extension. |

Preserve the original question for generation. A rewrite such as *telescope loan renewal conditions* targets the missing rule. Expansion can add *scope*, *borrow* and *extension* to improve lexical coverage. A rewrite such as *ten-day telescope renewal policy* may bias retrieval toward an assumption that the policy exists.

For a multi-part question, retrieve ordinary terms and exceptions separately, then merge by stable passage ID. Keeping the source query for each hit makes it possible to tell whether one subquestion supplied all the results. A second search on the same five passages cannot recover a rule the collection never contained.

## Context construction under a budget

Suppose the model accepts 4,096 tokens shared between input and output. Reserve 768 for the answer and 640 for instructions, conversation and the question. The evidence budget is 2,688 tokens, including separators and source labels. Use the generator's tokenizer to count them.

For a larger fictional collection, consider four excerpts with costs that already include their labels.

| Excerpt | Tokens | Content |
| --- | ---: | --- |
| P | 1,200 | Standard loan policy |
| Q | 1,100 | Duplicate summary of the standard period |
| R | 900 | Renewal eligibility |
| S | 500 | Maximum duration after renewal |

Taking P and Q in rank order leaves 388 tokens. Taking P, R and S instead costs 2,600 and covers three distinct questions. This second example assumes additional sources exist. It does not add evidence to the original five-record catalog.

A simplified selection objective makes the trade-off explicit. Let $E_i$ be the claims supported by excerpt $i$, $w_c$ a nonnegative importance weight and $l_i$ the token cost.

$$
\max_{S:\,\sum_{i\in S}l_i\le B}
\sum_c w_c\,\mathbf 1\left[c\in\bigcup_{i\in S}E_i\right].
$$

This budgeted coverage model gives no extra credit for duplicating a claim. It suits a task where coverage dominates corroboration. In practice the support sets are uncertain, multiple independent sources can matter, and a condition may require reading two excerpts together. A greedy approximation can prioritize newly covered weight per token, while keeping a rule and its exceptions together.

### Position, provenance and contradictions

Preserve document identity, effective date and neighboring qualifiers with each excerpt. When policies disagree, establish which edition governs the question before merging statements. If authority is unclear, report the conflict.

Even when every excerpt fits, placement can affect whether a model uses it. [Lost in the Middle](https://aclanthology.org/2024.tacl-1.9/) observed sensitivity to evidence position in the evaluated settings. To test this, hold passages and wording fixed, rotate the decisive excerpt through the beginning, middle and end, and score the same required claim. The result is specific to the tested task, model and context length.

## Reading the answer claim by claim

For the original five passages, a supported answer would be

> The standard telescope loan is seven days (A). The catalog mentions renewals (B), but it does not say whether a telescope loan can be extended to ten days.

Compare that with *You can renew once for three extra days (B).* The citation names a real passage. The passage supplies neither the number of renewals nor the extension length. The unsupported detail is a hallucination relative to the provided evidence. Refusing all parts would also lose the supported seven-day answer.

| Evaluation layer | Test | Diagnostic intervention |
| --- | --- | --- |
| Retrieval | Did the candidate list contain the required sources? | Check whether the corpus contains them at all |
| Selection | Did the final prompt retain the relevant clause and exception? | Compare retrieved spans with the exact prompt |
| Groundedness | Does each factual claim follow from the supplied text? | Inspect entailment and contradictions per claim |
| Correctness | Does the answer agree with an authoritative reference? | Check current policy independently |
| Completeness | Does it address each answerable part and identify gaps? | Score a checklist of required claims |

An outdated passage can support a wrong answer. A correct guess can lack support. These cases explain why groundedness and correctness need separate measurements. To isolate the generator, provide a manually verified evidence set and compare it with the normal pipeline on identical questions. A gap motivates examining retrieval and selection, while errors that persist deserve generation-level analysis.

## Fixed retrieval and agent-directed search

In a fixed pipeline, code performs retrieval, chooses context and invokes the generator. RAG needs no agent decision to follow this sequence.

In an agent loop, the model can request a search, observe its result and choose a follow-up. For the telescope question the first search might establish the standard period. The next targets renewal eligibility. Stop when the claims are supported, no new sources appear or the search budget is exhausted. Repeated requests returning the same passage IDs add no independent confirmation. [ReAct](https://arxiv.org/abs/2210.03629) illustrates interaction between reasoning and external actions.

**Discussion.** Compare fixed and adaptive search under the same total retrieval and token budgets. Track supported answers, unnecessary calls and well-founded abstentions on unanswerable questions. The [section on agent runtimes](../deployment/agents.md) follows the application as it executes a tool call, while [retrieval evaluation](./evaluation.md) supplies the ranking diagnostics.
