---
type: post
title: AstrBot 分好詞，SQLite 怎麼又拆了？
date: 2026-12-29
rss_time: 09:02:00+08:00
description: 我把兩個印地語詞放進同一個知識庫。用 FTS5，搜哪個詞都會找到兩筆。換成記憶體裡的 BM25，兩次都只找到我要的那一筆。
tags: [開源貢獻, AstrBot, Code Review, SQLite, FTS5]
---

[上次搜尋杏桃找到鳳梨](/blog/zh-tw/2026-12-27-astrbot-fts/)，我至少還改過那筆資料。這次我連編輯都省了。

我在空的知識庫裡放了一個印地語詞 `दान`，然後搜尋 `दिन`。找到了。

兩個詞長得很像。把它們各放在一行，留意第一個字母旁邊那一筆。

```text
दान
दिन
```

我在看 AstrBot 的 [PR #12253](https://github.com/AstrBotDevs/AstrBot/pull/12253)。作者舉了一個俄文例子。搜尋 `кот` 時，原本的分詞方式把它拆成三個字母，連 `Ток` 都能搜到。這次改動讓這類詞在分詞時保持完整。我在 `28618d3` 上試了這一組，確實搜不到了。

那兩個印地語詞呢？我把它們分別存進兩個全新的資料庫，先看 [`tokenize_text()`](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/knowledge_base/retrieval/tokenizer.py#L37-L56) 交出了什麼，再用 SQLite 的 `fts5vocab` 查索引裡到底有什麼。

| 放進去的詞 | Python 分詞結果 | FTS5 索引裡的詞 |
| --- | --- | --- |
| `दान` | `दान` | `द`、`न` |
| `दिन` | `दिन` | `द`、`न` |

## 搜尋詞已經加了雙引號

AstrBot 把分好的詞用空格接起來，送進 [SQLite 的全文索引](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L152-L172)。表裡指定了 `unicode61`，所以 SQLite 還會再分一次詞。兩個詞用來區分母音的記號，到了右邊那欄都不見了。

我回頭看[搜尋時送給 SQLite 的字串](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/astrbot/core/knowledge_base/retrieval/tokenizer.py#L59-L65)，每個詞外面都已經加了雙引號。SQLite 會把引號內的內容當成[一個片語](https://www.sqlite.org/fts5.html#fts5_phrases)，要求分出來的詞按順序相鄰。可是這兩筆連順序都一樣。

[送出 Review](https://github.com/AstrBotDevs/AstrBot/pull/12253#pullrequestreview-6538508714) 之後，我把兩個詞放進同一個資料庫，各佔一筆。這次直接看索引裡每個詞的位置。兩筆都是位置 0 存 `द`，位置 1 存 `न`。

| 搜尋 | FTS5 找到的文件 | 記憶體裡的 BM25 備援 |
| --- | --- | --- |
| `दान` | `दान`、`दिन` | `दान` |
| `दिन` | `दान`、`दिन` | `दिन` |

## 再試一次 PR 裡的波斯語例子

[新加的測試](https://github.com/AstrBotDevs/AstrBot/blob/28618d3329aa0186a7623ea83073761ad4543882/tests/unit/test_sparse_retriever.py#L125-L136)有一個波斯語詞 `می‌رود`。中間藏了一個看不見的字元 `U+200C`。測試要求，只搜後半段 `رود` 時，這一筆不該出現。

這個測試走的是記憶體裡的 BM25 備援。我用同一份資料再走一次 FTS5，整個詞就被搜出來了。打開索引看，後半段已經有了自己的位置。

我在 Review 裡附上五組測試和輸出，問作者能不能讓 FTS5 也跑這兩組例子。要是只拿完整的詞去查自己，印地語和波斯語都會過。得多問一句，**還有什麼也能把它搜出來？**

## 12 月 29 日補記

[作者確認了第二次分詞的結果](https://github.com/AstrBotDevs/AstrBot/pull/12253#issuecomment-8171704517)，在 [`8ed9f91`](https://github.com/AstrBotDevs/AstrBot/commit/8ed9f91b166f57b53f3254cf0d4cae395ed31c3d) 調整了 `unicode61` 保留的字元類別，讓母音記號和零寬非連字符留在詞裡。現在兩組例子都進了 FTS5 測試。作者也特別提到，用這個分支舊版建好的資料庫，第一次搜尋時會重建索引。
