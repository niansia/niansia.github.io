---
type: post
title: 前兩句都選了模型 A，怎麼是後兩句接在一起？
date: 2027-01-01
rss_time: 01:23:25+08:00
description: 我在 AstrBot 的測試裡連發三則訊息。只把讀取模型設定的 get 換成 pop，第二句就另開了對話，第三句反而接了上去。
tags: [開源貢獻, AstrBot, Code Review, Python, AgentRuntime]
---

我送了三則訊息，內容就叫 `one`、`two`、`three`。前兩則都指定模型 A，第三則留空，想讓它用預設模型。

跑完一看，`one` 自己一個對話，`two` 和 `three` 在另一個。三則記下的模型都是 A。

[AstrBot #12330](https://github.com/AstrBotDevs/AstrBot/pull/12330) 讓外掛可以替每一則訊息選擇執行環境，順便帶上設定。[作者剛改過會話的比對方式](https://github.com/AstrBotDevs/AstrBot/pull/12330#discussion_r5108874283)，讓同一個聊天裡設定相同的訊息接著聊，設定不同的另開對話。我想試試看，runtime 把設定拿來用之後，還找不找得到原本的對話。

## 取出模型名稱，再把剩下的設定往下傳

我用 PR 裡的 `memory` runtime，在建立會話時記下模型名稱。先用第一行跑一輪，再換成第二行。

```python
model = config.get("model", "default")  # 第一次
model = config.pop("model", "default")  # 第二次，替換上一行
```

兩種寫法都拿得到 A。用 `pop` 的話，接下來就能把其餘選項交給下一個函式，不必再傳一次 `model`。

| 讀取方式 | one，指定 A | two，指定 A | three，留空 |
| --- | --- | --- | --- |
| `get` | 對話 1，A | 對話 1，A | 對話 2，預設 |
| `pop` | 對話 1，A | 對話 2，A | 對話 2，A |

## 同一份設定，算了兩次

第一則訊息進來時，AstrBot [拿設定去找會話](https://github.com/AstrBotDevs/AstrBot/blob/480a6e65b09576740e014cd0598573d8b659e886/astrbot/core/agent_service.py#L618-L625)，這時候字典裡還有 `"model": "A"`。沒找到，於是呼叫 `open_session()` 建立一個。

等到[把新會話記下來](https://github.com/AstrBotDevs/AstrBot/blob/480a6e65b09576740e014cd0598573d8b659e886/astrbot/core/agent_service.py#L393-L396)，AstrBot 又讀了一次那份字典。`pop` 已經把唯一的欄位取走了，於是模型 A 的對話被記在空設定底下。

第二句又拿 A 去找，當然找不到。新開的對話 2 又寫進空設定的位置。到第三句，我第一次真的傳了空設定，剛好找到對話 2。

我在本機把第一次查找用的 key 留下來，存回去時直接沿用。再跑那三則訊息，兩行結果都跟表格第一行一樣了。PR 新增的三個測試也都通過。

[我的 review 裡有重現腳本和完整輸出](https://github.com/AstrBotDevs/AstrBot/pull/12330#pullrequestreview-6576876412)。表裡的 A 是測試時替會話記下的標籤，沒有真的呼叫模型。
