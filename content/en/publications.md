---
title: "Publications"
draft: false
disableShare: true
ShowReadingTime: false
ShowPostNavLinks: false
ShowBreadCrumbs: false
ShowCodeCopyButtons: false
ShowWordCount: false
showtoc: false
---

You can also find my publications on [Google Scholar](https://scholar.google.com/citations?user=kxinNOUAAAAJ&hl=en).

---

<div class="paper">

## Are Optimal Algorithms Still Optimal? Rethinking Sorting in LLM-Based Pairwise Ranking with Batching and Caching

Juan Wisznia, Cecilia Bolaños, Juan Tollo, Giovanni Franco Gabriel Marraffini, Agustín Andrés Gianolini, **Noé Fabián Hsueh**, Luciano Del Corro

*ACL 2025 (Short Papers)* · [Paper](https://aclanthology.org/2025.acl-short.83/) · [arXiv](https://arxiv.org/abs/2505.24643)

<details>
<summary>In simple terms</summary>

LLMs can rank search results by comparing documents two at a time, with a sorting algorithm deciding which pairs to compare. These algorithms are usually chosen to make as few comparisons as possible, but with an LLM the real cost is the number of inference calls, and the two are not always the same. We propose measuring sorting algorithms by their inference calls instead, taking into account two common optimizations: batching (running several comparisons in one call) and caching (reusing the results of earlier comparisons). We tested Heapsort, Bubblesort and Quicksort with five open LLMs on standard search benchmarks (TREC and BEIR). Heapsort, the best choice in classical theory, loses its advantage once these optimizations are used: Quicksort needs about 44% fewer calls with batches of just two comparisons, and caching cuts Bubblesort's calls by about 46% on average.

</details>
</div>

---

<div class="paper">

## The Greatest Good Benchmark: Measuring LLMs' Alignment with Utilitarian Moral Dilemmas

Giovanni Franco Gabriel Marraffini\*, Andrés Cotton\*, **Noé Fabián Hsueh**\*, Axel Fridman, Juan Wisznia, Luciano Del Corro (\*equal contribution)

*EMNLP 2024* · [Paper](https://aclanthology.org/2024.emnlp-main.1224/) · [arXiv](https://arxiv.org/abs/2503.19598) · [Code](https://github.com/noehsueh/greatest-good-benchmark)

<details>
<summary>In simple terms</summary>

People increasingly turn to LLMs for advice, including on moral questions, but it is unclear what moral views these models express and whether they match ours. We created the Greatest Good Benchmark, which measures how LLMs respond to utilitarian dilemmas, where the good of the many is weighed against the cost to a few. It adapts a questionnaire from psychology, the Oxford Utilitarianism Scale, in which models rate how much they agree with moral statements. Because the wording of a prompt can sway the answer, we asked each question in several ways and many times, and extended the original 9 statements with 90 new ones reviewed by experts. We then compared 15 LLMs with the general population and with established moral theories. Most models strongly favor helping everyone equally and reject causing harm for the greater good, a combination that matches neither the general population nor any of the moral theories.

</details>
</div>
