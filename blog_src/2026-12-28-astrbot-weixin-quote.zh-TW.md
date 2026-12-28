---
type: post
title: 我在微信引用了自己，AstrBot 也引用了自己
date: 2026-12-28
rss_time: 22:57:00+08:00
description: 我先後引用自己傳的 AAA 和 CCC，送出同一句 /help。第一則對了，第二則的原文和發話人都換了。兩次引用裡，微信給的訊息 ID 都對得上。
tags: [開源貢獻, AstrBot, 微信, Python]
---

我在微信裡長按自己傳的 `CCC`，選「引用」，再送出 `/help`。打開 AstrBot 的紀錄，想看看它收到了什麼。

> 未找到任何可用的对话模型（提供商）。

這句話我認得。測試時我沒設定對話模型，每傳一則普通訊息，機器人就會回我這句。奇怪的是，這次它出現在 **`/help` 前面的引用欄**，連發話人都寫著機器人。

## 換個順序，再引一次

那個聊天室裡，我連著傳了 `AAA`、`BBB`、`CCC`。先引用 `AAA` 送 `/help`，紀錄裡是我說的 `AAA`。再引用 `CCC`，就變成了上面那句。

我沒重傳這三則訊息，直接往上滑，找到原來的 `CCC` 和 `AAA`，這次先引 `CCC`，再引 `AAA`。還是只有 `CCC` 認錯。

第二輪收到的兩份引用都沒附原文，倒是有個欄位叫 `ref_msg.message_item.msg_id`。把它跟同一個聊天室裡的原訊息逐筆對照，**兩個 ID 都對得上**。

那 AstrBot 怎麼會挑到別人說的話？

## 差了 424 毫秒

引用裡沒有原文時，這一版的[微信適配器](https://github.com/AstrBotDevs/AstrBot/blob/a7b6d1967b1f8a458325d2fe883b52c7b09b11c5/astrbot/core/platform/sources/weixin_oc/weixin_oc_adapter.py#L1442-L1475)會回頭查最近幾則訊息。它把對話 ID 和引用裡的時間交給[比對函式](https://github.com/AstrBotDevs/AstrBot/blob/a7b6d1967b1f8a458325d2fe883b52c7b09b11c5/astrbot/core/platform/sources/weixin_oc/weixin_oc_adapter.py#L1349-L1371)，訊息 ID 沒跟著傳進去。

拿引用裡的 `create_time_ms` 當零點，兩則候選訊息剛好落在兩邊。

| 聊天室裡的訊息 | 相對於引用裡的時間 |
| --- | ---: |
| 機器人回覆 `BBB` | 早 1,188 毫秒 |
| 我傳的 `CCC` | 晚 1,612 毫秒 |

只看距離，機器人的回覆近了 424 毫秒。選中那一筆，原文和發話人就一起換了。至於引用裡的時間為什麼跟原訊息差了 1,612 毫秒，從這份紀錄還看不出來。

## 把 ID 換成 AAA 的呢？

我把重現腳本和輸出附在 [AstrBot Issue #12267](https://github.com/AstrBotDevs/AstrBot/issues/12267)。離線重播保留了實測的時間差，換掉了絕對時間、訊息 ID 和機器人回覆的文字。下面三次都用同一份聊天紀錄，後兩次各從第一列改一個欄位。

| 引用裡的 ID | 引用時間 | AstrBot 找到的訊息 |
| --- | --- | --- |
| `CCC` 的 ID | 原樣 | 機器人回覆 `BBB` |
| `AAA` 的 ID | 原樣 | 機器人回覆 `BBB` |
| `CCC` 的 ID | 移到 `CCC` 的時間 | 我傳的 `CCC` |

第二列最有意思。手機上引用 `AAA`，兩次都對。離線重播時只換上 `AAA` 的 ID，結果完全沒變。原來一開始那次成功，光靠時間也辦得到。
