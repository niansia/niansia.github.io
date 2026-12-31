---
type: post
title: 加了 sleep(0)，AstrBot 才顯示平台啟動失敗
date: 2027-01-01
rss_time: 01:20:48+08:00
description: 同一個測試用的介面卡記了一次錯誤。我改用 AstrBot 平常的方式啟動它，錯誤次數還是 1，狀態卻從 error 變成 stopped。開了 webhook，又變成 running。
tags: [開源貢獻, AstrBot, Code Review, Python, asyncio]
---

把 `await asyncio.sleep(0)` 加在記錄錯誤的前一行，測試就過了。

我把它拿掉，又跑了一次。錯誤次數還是 1，平台狀態卻從 `error` 變回 `stopped`。

我在看 [AstrBot #12314](https://github.com/AstrBotDevs/AstrBot/pull/12314)。有些介面卡的 `run()` 結束了，後台還以為它在跑。這篇 PR 想讓後台顯示它已經停了。不過，介面卡也可能自己記下錯誤就返回，沒有往外丟例外。這時候我想在後台看到它啟動失敗。

## 我只換了啟動方式

PR 已經有測試涵蓋這個情況。我沿用裡面的 `_StubPlatform(record_error_then_return=True)`，每次跑完都讀一次 `get_stats()`。

| 怎麼啟動 | 狀態 | 錯誤次數 |
| --- | --- | --- |
| 跟測試一樣，直接等 `_task_wrapper` | `error` | 1 |
| 由 `_start_platform_task` 啟動 | `stopped` | 1 |
| 同上，開啟 webhook | `running` | 1 |

第三列讓我有點好奇。PR 裡明明特別避開了 webhook，怎麼還會有東西把 `error` 改成 `running`？

## 先跑的是哪一行？

[啟動平台時](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L61-L69)，AstrBot 先排入執行介面卡的工作，再排入負責追蹤狀態的 wrapper。我的測試介面卡一開始就記錄錯誤，還沒把執行權交出去就結束了。輪到 wrapper，它做的[第一件事](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L298-L302)是寫入 `RUNNING`。

這就說得通了。等到[判斷要不要寫入 STOPPED](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L325-L330) 時，早就看不到 `ERROR`。一般介面卡被標成已停止，webhook 則保留了剛才寫進去的執行中。

加上那行 `sleep(0)`，介面卡會先讓出執行權，wrapper 就有機會先寫入 `RUNNING`。後面才記下的錯誤留住了。

我把 `sleep(0)` 拿掉，改成只在狀態還是 `PENDING` 時才寫入 `RUNNING`。這次兩種啟動失敗都顯示 `error`。再讓介面卡正常返回，一般模式是 `stopped`，webhook 仍是 `running`。

[重現腳本和兩次的輸出都附在我的 review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12314#pullrequestreview-6576850178)。整個測試只用了 PR 裡的模擬介面卡，沒有連上實際平台。
