---
type: post
title: 第二個會話還沒關完，runtime 已經關了
date: 2027-01-02
rss_time: 16:38:50+08:00
description: 我讓 AstrBot 的兩個會話一起收尾，刻意讓第二個停下來。只改第一個會話結束的方式，第二個醒來時，共用的 runtime 就已經關了。
tags: [開源貢獻, AstrBot, Code Review, Python, asyncio]
---

我讓第二個會話停在 `close()` 裡，沒放它繼續跑。照理說，這時候應該還有一件事沒做完。結果一看，負責關掉整個 runtime 的 `unregister_runtime()` 已經結束了。

[AstrBot #12329](https://github.com/AstrBotDevs/AstrBot/pull/12329) 讓外掛卸載或重新載入時可以移除自己註冊的 runtime。[前一輪審查](https://github.com/AstrBotDevs/AstrBot/pull/12329#discussion_r5108872094) 提到，萬一有會話關閉失敗，後面的 `runtime.close()` 就會被跳過。作者把它移進了 [`finally`](https://github.com/AstrBotDevs/AstrBot/blob/16b36e5abb24d1cd868faafb847b6e9c14a199e2/astrbot/core/agent_service.py#L387-L395)。

我想知道，這時候其他會話跑到哪了？

## 先別讓第二個會話繼續

我在本機用 AstrBot 的 `AgentService` 註冊一個簡單的測試 runtime，開了兩個會話。等第二個停在 `asyncio.Event`，我才讓第一個結束。兩次都在放行第二個之前看狀態。

| 第一個會話怎麼結束 | `unregister_runtime()` | 共用的 runtime |
| --- | --- | --- |
| 正常返回 | 還在等 | 開著 |
| 拋出 `RuntimeError` | 已回報錯誤 | 已關閉 |

`asyncio.gather()` 預設會把先遇到的例外拋給呼叫端。外層已經進了 `finally`，第二個會話卻還能繼續跑。假如它最後還得用共用資源寫回資料，就會碰上這個時間差。

## 把錯誤留到最後再報

我保留原本的 `finally`，只在等待會話關閉的那處加上 `return_exceptions=True`，收齊結果後再拋出第一個例外。這回第二個會話收尾時，runtime 還開著，呼叫端最後也收到了錯誤。

[審查留言裡附了腳本和兩次的輸出](https://github.com/AstrBotDevs/AstrBot/pull/12329#pullrequestreview-6589073101)。裡面的 `flush` 只檢查 runtime 是否還開著，整個測試沒有寫入外部儲存空間。
