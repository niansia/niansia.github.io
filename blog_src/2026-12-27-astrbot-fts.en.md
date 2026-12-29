---
type: post
title: Why did a search for apricot return pineapple?
date: 2026-12-27
rss_time: 20:47:00+08:00
description: I edited the only chunk in an AstrBot knowledge base. The save succeeded and vector search found the new text. After a restart, keyword search could only find it by its old name.
tags: [open source, AstrBot, code review, SQLite, FTS5]
---

If a vector search for an apricot turned up a pineapple, I might let it slide. They’re both fruit.

This was SQLite full-text search. And a search for `pineapple` itself came up empty.

I was reviewing [AstrBot PR #12229](https://github.com/AstrBotDevs/AstrBot/pull/12229), which lets you edit a single chunk in a knowledge base. My entire knowledge base was one word, `apricot`. I changed it to `pineapple`, saved, closed the store, opened it again and tried both words with `search_sparse`.

| Before the edit | Search for `apricot` | Search for `pineapple` |
| --- | --- | --- |
| A successful lookup | No hits | `pineapple` |
| One extra lookup that failed | `pineapple` | No hits |

For the second run, I briefly held a lock on the database from another SQLite connection so one full-text search would fail. **I released the lock before editing the chunk.** Both saves succeeded. Vector search found the new text after both restarts. I used fixed embeddings for the test and ran SQLite, FTS5 and FAISS locally.

## What’s in row 1?

After I [posted the test and output in my review](https://github.com/AstrBotDevs/AstrBot/pull/12229#pullrequestreview-6521318968), I added one more query. SQLite’s `fts5vocab` can show you the words in an index and the document IDs they point to. Joining those IDs to the documents table puts the indexed word and the current text side by side.

```sql
CREATE VIRTUAL TABLE temp.vocab
USING fts5vocab(main, documents_fts, instance);

SELECT v.term, v.doc, d.text
FROM vocab v JOIN documents d ON v.doc = d.id;
```

| When I looked | Indexed word | Document ID | Stored text |
| --- | --- | --- | --- |
| Control, after reopening | pineapple | 1 | pineapple |
| Failed read, after reopening | apricot | 1 | pineapple |
| Same run, after a manual rebuild | pineapple | 1 | pineapple |

That middle row explains the [query AstrBot runs](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L579-L589). The index says `apricot` matches row 1. AstrBot then asks `documents` for the text in row 1, which already says `pineapple`.

## What outlasted the lock?

The [failed lookup](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L596-L602) set `fts5_available` to `False`. It was still false when I edited the chunk. Of the [three steps in the edit](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L396-L400), removing the old word and indexing the new one both got skipped. The text update in between went through.

On reopening, FTS5 worked again. AstrBot [compared the row counts](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L506-L511). One document, one index entry. The check passed.

In the review I asked whether an edit that skips indexing could record that fact in the same transaction as the text change. The next time FTS5 is available, AstrBot would know to rebuild the index.

After running `rebuild_fts_index()` by hand, I counted again. One document, one index entry. This time I could find the pineapple.

## December 29 update

[The author reproduced it with a second SQLite connection](https://github.com/AstrBotDevs/AstrBot/pull/12229#issuecomment-8120783997). In [`2e17315`](https://github.com/AstrBotDevs/AstrBot/commit/2e17315fdac77280765e90c7e0daa22e07268ef1), when AstrBot skips an index write, it records the need for a rebuild in the same transaction as the text edit. The first keyword search checks that flag once FTS5 is available again. After reopening the database, the author got no hits for `apricot` and found the edited chunk with `pineapple`, without rebuilding the index by hand.
