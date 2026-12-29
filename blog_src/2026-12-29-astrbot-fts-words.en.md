---
type: post
title: Why did SQLite split my words again?
date: 2026-12-29
rss_time: 09:02:00+08:00
description: I put two different words in an AstrBot knowledge base. Full-text search returned both documents for either word. The in-memory fallback could tell them apart.
tags: [open source, AstrBot, Code Review, SQLite, FTS5]
---

[The last time I searched for apricot and got pineapple](/blog/en/2026-12-27-astrbot-fts/), I'd at least edited the chunk. This time I didn't even do that.

I put a single Hindi word, `दान`, in a fresh knowledge base. A search for `दिन` found it.

Here they are on separate lines. Look at the mark next to the first letter.

```text
दान
दिन
```

I was reading [AstrBot PR #12253](https://github.com/AstrBotDevs/AstrBot/pull/12253). The author gave a Russian example. The old tokenizer split `кот` into three letters, so a search for it could turn up `Ток`. The patch keeps words like these together. I tried that pair at `28618d3` and got no hits, just as I'd hoped.

For the Hindi pair, I indexed each word in a fresh database. I checked what [`tokenize_text()`](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/knowledge_base/retrieval/tokenizer.py#L37-L56) returned, then asked SQLite's `fts5vocab` what actually made it into the index.

| Input | Python tokens | Terms in FTS5 |
| --- | --- | --- |
| `दान` | `दान` | `द`, `न` |
| `दिन` | `दिन` | `द`, `न` |

## The query already had quotes around it

AstrBot joins the tokens with spaces and sends the string to [a full-text table](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L152-L172). The table specifies `unicode61`, so SQLite gets another turn at splitting the text. The vowel signs that distinguish the two words are both missing from the last column.

I went back to [the query builder](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/knowledge_base/retrieval/tokenizer.py#L59-L65). It already puts each word in double quotes. FTS5 treats the quoted text as [a phrase](https://www.sqlite.org/fts5.html#fts5_phrases), so the resulting terms have to appear next to each other, in order. These two words even have that in common.

After [posting my review](https://github.com/AstrBotDevs/AstrBot/pull/12253#pullrequestreview-6538508714), I put both words in the same database, one per document. This time I asked for the position of each term. Both documents had `द` at position 0 and `न` at position 1.

| Query | Documents found by FTS5 | In-memory BM25 fallback |
| --- | --- | --- |
| `दान` | `दान`, `दिन` | `दान` |
| `दिन` | `दान`, `दिन` | `दिन` |

## Back to the Persian example in the PR

One of the [new test cases](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/tests/unit/test_sparse_retriever.py#L125-L136) uses the Persian word `می‌رود`. There's an invisible character in the middle, a zero-width non-joiner (`U+200C`). Searching for just the last part, `رود`, should give no results.

That test exercises the in-memory BM25 fallback. When I tried the same example with FTS5 enabled, the document came back. In the index, the last part had a term all to itself.

I attached five cases and their output to the review and asked if the FTS5 tests could cover both examples too. Looking up each whole word in its own document worked in both Hindi and Persian. The question that caught the problem was **what else would find it?**

## December 29 update

[The author confirmed the second split](https://github.com/AstrBotDevs/AstrBot/pull/12253#issuecomment-8171704517) and changed the character categories in [`8ed9f91`](https://github.com/AstrBotDevs/AstrBot/commit/8ed9f91b166f57b53f3254cf0d4cae395ed31c3d) so `unicode61` keeps vowel marks and the zero-width non-joiner inside words. Both examples are now in the FTS5 tests. The author also noted that the first search rebuilds the index for databases created on earlier revisions of the branch.
