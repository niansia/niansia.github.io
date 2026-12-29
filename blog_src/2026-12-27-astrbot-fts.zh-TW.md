---
type: post
title: 搜尋 apricot，怎麼找到的是 pineapple？
date: 2026-12-27
rss_time: 20:47:00+08:00
description: AstrBot 的知識庫裡只有一個文字區塊。我把它改成 pineapple，儲存成功，向量搜尋也找得到。重開之後，關鍵字搜尋卻只認得舊的 apricot。
tags: [開源貢獻, AstrBot, Code Review, SQLite, FTS5]
---

如果用向量搜尋，輸入杏桃，找到鳳梨，我大概會想，畢竟都是水果。

可是這次我用的是 SQLite 的全文搜尋。更奇怪的是，直接搜 `pineapple`，一筆都沒有。

我在看 AstrBot 的 [PR #12229](https://github.com/AstrBotDevs/AstrBot/pull/12229)。這個改動讓人可以單獨編輯知識庫裡的一個文字區塊。測試裡，整個知識庫只有一個字 `apricot`。把它改成 `pineapple`，儲存，關掉再重開，然後用 `search_sparse` 把兩個字各查一次。

| 儲存前做過什麼 | 搜尋 `apricot` | 搜尋 `pineapple` |
| --- | --- | --- |
| 正常查詢 | 找不到 | `pineapple` |
| 多了一次失敗的查詢 | `pineapple` | 找不到 |

第二次我用另一條 SQLite 連線暫時鎖住資料庫，讓一次全文查詢失敗。**先把鎖放掉，才開始編輯。** 兩次都存得進去，重開後向量搜尋也都找得到新內容。測試用固定的向量代替模型輸出，SQLite、FTS5 和 FAISS 都在本機實際執行。

## 第 1 筆到底寫了什麼？

把[測試和輸出附在 Review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12229#pullrequestreview-6521318968)之後，我又加了一個查詢。SQLite 有個 `fts5vocab`，可以把索引裡的詞和對應的文件編號列出來。拿這個編號去查正文，就能讓兩個答案出現在同一列。

```sql
CREATE VIRTUAL TABLE temp.vocab
USING fts5vocab(main, documents_fts, instance);

SELECT v.term, v.doc, d.text
FROM vocab v JOIN documents d ON v.doc = d.id;
```

| 查詢時機 | 索引裡的詞 | 文件編號 | 正文 |
| --- | --- | --- | --- |
| 正常那組，重開後 | pineapple | 1 | pineapple |
| 讀取失敗那組，重開後 | apricot | 1 | pineapple |
| 同一組，手動重建索引後 | pineapple | 1 | pineapple |

再回頭看 AstrBot [搜尋時用的 SQL](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L579-L589)，它問索引哪一筆符合 `apricot`，得到編號 1。接著它去 `documents` 取第 1 筆的文字，那裡早就改成 `pineapple` 了。

## 鎖放了，還有什麼留著？

那次[查詢失敗](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L596-L602)把 `fts5_available` 設成了 `False`。資料庫的鎖已經解除，這個值卻一路留到編輯的時候。於是[儲存的三個步驟](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L396-L400)裡，刪舊詞和加新詞都跳過了，夾在中間的正文照常更新。

重開以後，FTS5 又能用了。AstrBot 會[核對文件和索引的筆數](https://github.com/AstrBotDevs/AstrBot/blob/dff78c5a415fbd3fab1b4a7983e40c2e9c81edb7/astrbot/core/db/vec_db/faiss_impl/document_storage.py#L506-L511)。這時兩邊各有一筆，檢查通過。

我在 Review 裡問，假如這次沒更新到索引，能不能在儲存文字的同時把這件事也記進資料庫，等 FTS5 恢復時再重建？

手動跑完 `rebuild_fts_index()`，我又數了一次。文件一筆，索引一筆。這一次，終於搜得到鳳梨了。

## 12 月 29 日補記

[作者用第二條 SQLite 連線重現了這個問題](https://github.com/AstrBotDevs/AstrBot/pull/12229#issuecomment-8120783997)。在 [`2e17315`](https://github.com/AstrBotDevs/AstrBot/commit/2e17315fdac77280765e90c7e0daa22e07268ef1) 裡，跳過索引寫入時，AstrBot 會在儲存文字的同一筆交易裡記下「需要重建」。FTS5 恢復後，第一次關鍵字搜尋會先看這個記號。作者重開資料庫再查，`apricot` 沒有結果，`pineapple` 找到了更新後的內容。這次不用手動重建了。
