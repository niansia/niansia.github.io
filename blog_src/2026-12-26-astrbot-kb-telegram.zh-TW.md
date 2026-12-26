---
type: post
title: 改個知識庫的名字，怎麼連文件都切得不一樣了？
date: 2026-12-26
rss_time: 01:58:30+08:00
description: 這次看了 AstrBot 的兩支 PR。一邊是 SQLite 明明存了三個短橫線，上傳時卻沒用到。另一邊是我在 Telegram 跟 Bob 打招呼，機器人也想回話。
tags: [開源貢獻, AstrBot, Code Review, SQLite, Telegram]
---

我把同一行字上傳了兩次。

```text
alpha---beta
```

第一次，準備寫進知識庫的只有一塊 `alpha---beta`。第二次，變成了 `alpha` 和 `beta` 兩塊。兩次之間我沒動文件，也沒重設分隔符號，只呼叫了一次 `refresh_kb()`。

## 改名的請求裡根本沒有分隔符號

AstrBot 的 [PR #12194](https://github.com/AstrBotDevs/AstrBot/pull/12194) 讓人可以自己指定文件要從哪裡切開。假如有兩筆很短的問答，剛好可以一起塞進同一塊，搜尋第一題時就可能連第二題也一起撈回來。現在可以在中間加上 `---`，匯入時先沿著這條線切開。

我想知道，同一個知識庫有人在改名字，另一個人剛好存了新的分隔符號，下一份文件會怎麼切？

直接讓兩個請求同時跑，試了十次都沒碰到問題。後來我在 `ba04870bc` 上用一個暫存的 SQLite 資料庫，把順序固定下來。

1. 改名的請求先讀出原本的設定。這時還沒有分隔符號，先讓它等一下。
2. 另一個請求把分隔符號設成 `---`，等它存完。
3. 讓改名繼續。這個請求只傳了 `kb_name`。

兩個請求都成功了。打開 SQLite 查，分隔符號也確實是 `---`。可是透過 `get_kb()` 拿到的那份設定裡，`chunk_separator` 還是 `None`。

[改名一開始讀了整筆資料](https://github.com/AstrBotDevs/AstrBot/blob/ba04870bc78bfc221ee706ff06b06b9dacafb148/astrbot/core/knowledge_base/kb_mgr.py#L245-L268)，[存完又把整筆交回記憶體裡的 helper](https://github.com/AstrBotDevs/AstrBot/blob/ba04870bc78bfc221ee706ff06b06b9dacafb148/astrbot/core/knowledge_base/kb_mgr.py#L298-L308)。這就解釋了為什麼查資料庫看不出問題，下一次匯入卻還在用舊設定。

兩次上傳都沒另外指定分隔符號，我記下了交給 `insert_batch` 的內容。

| 上傳時機 | 送出的區塊 |
| --- | --- |
| 改名完成後 | `["alpha---beta"]` |
| 重新整理後 | `["alpha", "beta"]` |

我在 [Review 裡附上腳本和輸出](https://github.com/AstrBotDevs/AstrBot/pull/12194#pullrequestreview-6508958166)，也問作者，能不能讓同一個 `kb_id` 的更新等前一個請求把資料庫和 helper 都更新完，再開始讀取。

## 我在叫 Bob，怎麼機器人也要回？

另一支 [PR #12198](https://github.com/AstrBotDevs/AstrBot/pull/12198) 想解決群組裡兩個機器人搶著回答的問題。訊息裡已經點名了別人，AstrBot 可以把這句話留在群聊上下文裡，這一輪就不用主動接話。

我在本機模擬 Telegram 超級群組，把主動回覆機率調到 100%，讓兩次測試都不用碰運氣。

兩句話都有留在群聊上下文。差別在於 AstrBot 呼叫了幾次 `request_llm`。

| 訊息 | 標記 | 次數 |
| --- | --- | ---: |
| `hello @bob_test` | `mention` | 0 |
| `hello Bob` | `text_mention` | 1 |

第二行的 Bob 在測試裡一樣有被標記。即使他沒有使用者名稱，Telegram 仍然知道這個 Bob 是誰，使用者編號就放在 `entity.user.id`。

我回頭看 `f07c148` 的[群聊判斷](https://github.com/AstrBotDevs/AstrBot/blob/f07c14841ced64f4e7152c8ebe0b8fe35b680c41/astrbot/builtin_stars/astrbot/group_chat_context.py#L110-L123)，它會找訊息裡有沒有指向其他人的 `At`。再往前看 [Telegram 轉換訊息的地方](https://github.com/AstrBotDevs/AstrBot/blob/f07c14841ced64f4e7152c8ebe0b8fe35b680c41/astrbot/core/platform/sources/telegram/tg_adapter.py#L630-L657)，才發現只有 `mention` 走進了建立 `At` 的那一段。輪到第二句，群聊程式只看得到純文字。

我在 [#12198 的 Review](https://github.com/AstrBotDevs/AstrBot/pull/12198#pullrequestreview-6509499191) 裡附了模擬訊息和執行結果，也提議，遇到 `text_mention` 時也可以用使用者編號建立 `At`，畫面上仍然顯示 Bob。這是轉接器的工作，也可以跟這次的群聊改動分開處理。

如果測試一開始就把 Bob 包成 `At`，兩句話大概都會順利通過。偏偏這次我想看的，就是 Bob 有沒有走到那一步。

**12 月 26 日晚間補記**　[#12194 的作者](https://github.com/AstrBotDevs/AstrBot/pull/12194#issuecomment-8082663861)照著腳本重現了問題，後來[讓同一個知識庫的設定更新排隊執行](https://github.com/AstrBotDevs/AstrBot/commit/9becb0d321131954d43b036dde366de1807a0ac6)。[#12198 的作者](https://github.com/AstrBotDevs/AstrBot/pull/12198#issuecomment-8086798884)也[補上了 Telegram 的 `text_mention`](https://github.com/AstrBotDevs/AstrBot/commit/35d6813f4d13a13a8166aeab4ba4ffef2729831a)。他重跑了上面那兩句話，兩句都留在群聊上下文裡，呼叫 `request_llm` 的次數都是零。只說 `hello`，機器人還是會回話。
