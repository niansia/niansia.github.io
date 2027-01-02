---
type: post
title: 機器人醒了，卻沒認出 /help
date: 2027-01-02
rss_time: 16:24:31+08:00
description: 在 /help 後面緊接一個 QQ 表情，AstrBot 看得見開頭的斜線，卻找不到指令。把同一個表情移到最前面，連喚醒都沒了。
tags: [開源貢獻, AstrBot, Code Review, QQ, OneBot]
---

`wake=True`，`match=False`。我回頭看了一下輸入，文字那一段確實只有 `/help`。

多出來的是緊跟在後面的一個 QQ 表情。在 OneBot 的群組訊息裡，它自己佔了一段 `face`，編號 201。兩段中間沒有空格。

[AstrBot #12359](https://github.com/AstrBotDevs/AstrBot/pull/12359) 想讓語言模型也看得到 QQ 表情。我[上次測 QQ 表情](/blog/zh-tw/2026-12-29-astrbot-qq-faces/)時，追的是模型最後收到了什麼。這次我把表情放在指令旁邊，想看看訊息送到模型之前，誰還會讀到它。

## 把同一個表情從後面移到前面

我用四則模擬的 OneBot 群組訊息跑過訊息轉換、喚醒和指令比對。喚醒前綴設成 `/`。在改動前的 `d7e5b3e`，四則都能喚醒，也都能對上指令。換到 `1b4893e`，結果就分開了。

| 訊息順序 | 喚醒檢查後的文字 | 喚醒 | 對上指令 |
| --- | --- | --- | --- |
| `/help` | `help` | 有 | 有 |
| `/help` 接表情 | `help[表情:201]` | 有 | 沒有 |
| 表情接 `/help` | `[表情:201]/help` | 沒有 | 沒有 |
| `/stop` 接表情 | `stop[表情:201]` | 有 | 沒有 |

[轉換訊息時](https://github.com/AstrBotDevs/AstrBot/blob/1b4893e104e4bb349a58ea2a661fea68c10a044c/astrbot/core/platform/sources/aiocqhttp/aiocqhttp_platform_adapter.py#L477-L480)，表情被寫進了共用的 `message_str`。去掉斜線後，[指令過濾器](https://github.com/AstrBotDevs/AstrBot/blob/1b4893e104e4bb349a58ea2a661fea68c10a044c/astrbot/core/star/filter/command.py#L254-L257) 讀到的 `help` 後面還有個左方括號。它要的是完整的指令名稱，或是名稱後面接空格。表情挪到最前面，斜線又不在開頭了。

我在[審查留言](https://github.com/AstrBotDevs/AstrBot/pull/12359#pullrequestreview-6589020232)裡提議，讓指令繼續讀原本的文字，等到組合模型輸入時，再按訊息順序放回 `Face`。附件裡有離線腳本和兩個版本的輸出。測試用模擬的外掛清單，沒有連上 QQ，也沒有執行指令。
