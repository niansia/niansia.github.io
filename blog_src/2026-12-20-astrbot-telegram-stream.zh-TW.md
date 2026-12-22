---
type: post
title: 多打一個字，Telegram 群組裡卻只剩五個字
date: 2026-12-20
rss_time: 23:21:00+08:00
description: 先送出 intro，再補 4,091 個 x，一切正常。多補一個 x，整段回覆就只剩開頭。12 月 22 日，AstrBot 合併了這個修正。維護者還試了把多出來的 x 換成換行。
tags: [開源貢獻, AstrBot, Telegram, Python, 軟體測試]
---

今晚測 AstrBot，我讓機器人先說 `intro`，接著給它一長串 `x`。兩次輸入只差最後一個字元。

```text
intro + 4091 × x    →    4096
intro + 4092 × x    →       5
```

右邊是測試結束後，群組裡能讀到的字元數。第二次剩下的五個字剛好就是 `intro`。這個數字讓我回頭去看，第一則訊息送出去以後，程式還做了什麼？

## 那一個多出來的 x

AstrBot 在 Telegram 群組裡做串流回覆時，會先送出一則短訊息，等模型繼續生成，再編輯那則訊息。這樣讀者可以看著文字長出來，群組也不用一直跳通知。

[Telegram 規定](https://core.telegram.org/bots/api#editmessagetext)一則文字訊息最多 4,096 個字元。我用本機的模擬客戶端重現這個限制，把每次傳送和編輯的長度記下來。[原版的紀錄](https://github.com/AstrBotDevs/AstrBot/issues/12100)裡，最奇怪的是第二步。

```text
send(5) → send(4097) ✗ → edit(4097) ✗ → edit(4097) ✗
```

程式知道原來那則訊息裝不下了，於是開新的一則。偏偏交出去的仍是從 `intro` 開始的整段文字。後來連收尾時改用純文字再試一次，也還是同樣的長度。

我在 [PR #12101](https://github.com/AstrBotDevs/AstrBot/pull/12101) 裡把第一則訊息補滿，只把多出來的那個 `x` 送到同一個話題。接下來，模型再吐出文字，就接著編輯第二則。

```text
send(5) → edit(4096) → send(1)
```

## 第二則訊息開頭的兩個空格

只檢查每則有沒有超過上限，其實很好騙。把每一段開頭的空白都刪掉，長度照樣合格。可是如果下一段剛好從一行 Python 程式碼開始，那些空格很可能是縮排。

於是我在回歸測試裡把第一段的最後一個位置留給 😀，第二段一開始放兩個空格，最後再接上 `tail`。總共 8,198 個字元。測試把模擬客戶端收到的三則訊息依序接回去，**逐字比對原文**。我試著把刪掉縮排的寫法換回去，測試立刻就紅了。

[處理審查意見](https://github.com/AstrBotDevs/AstrBot/pull/12101/commits/952e461a763c4ac897b3ede35008e507417ba6b4)時，我又多想了一步。假設編輯訊息時網路逾時，拿相同的訊息編號和內容重試，目標還是同一則。可是新訊息送出去以後沒收到回應，有可能群裡早就看見了。這時盲目重送，大家就會收到兩份。

## 同一晚，另一則多帶了東西的訊息

在 WebChat，我先在對話 A 選了 `A.txt`，沒有送出。接著切到 B，只打了 `Only B`。結果瀏覽器送出的請求裡，對話編號是 B，附件編號卻是 A 的 `upload-A`。

我用 Playwright 模擬後端，把上傳完成的時間分別排在切換對話之前和之後。兩次都能重現。我把截圖和請求紀錄放進 [Issue #12098](https://github.com/AstrBotDevs/AstrBot/issues/12098)。這裡驗證到的是瀏覽器送出的內容，測試沒有連上真實後端。

今晚一邊少了 4,092 個字元，另一邊多了一個檔案。下次測聊天介面，我會把「送出」之後的那一刻也留在測試裡，看看對方到底會收到什麼。

12 月 20 日，Telegram 修正通過了 [Linux、Windows 和 macOS 的測試](https://github.com/AstrBotDevs/AstrBot/actions/runs/50642063159)。

12 月 21 日補記。另一位貢獻者修好了 WebChat 的單檔案例。我在 [Code Review 時又試了兩個檔案](/blog/zh-tw/2026-12-21-astrbot-code-review/)，這次只有第二個跟著我去了 B。

## 12 月 22 日補記

上午 9:43，AstrBot 把 [PR #12101](https://github.com/AstrBotDevs/AstrBot/pull/12101) 合併進了 `master`，[原本的 Issue](https://github.com/AstrBotDevs/AstrBot/issues/12100) 也關閉了。

我一開始多送的是一個 `x`。[RC-CHN 補的測試](https://github.com/AstrBotDevs/AstrBot/blob/ef178c07a147ba069689fe0b0756884a76e53749/tests/test_telegram_adapter.py#L1282-L1286)把這個字換成了換行。第一則訊息剛好寫滿 4,096 個字元，最後一個是 `Z`。如果為了湊出第二則訊息，先把 `Z` 從第一則拿走，串流又剛好在這時中斷，讀者就少看了一個字。

合併後，單獨一個換行不會另發一則訊息，原來的 `Z` 也留在原位。我用模擬客戶端重跑了 [Telegram 的 69 項測試](/assets/data/astrbot-merged-2026-12-22.txt)，全部通過。
