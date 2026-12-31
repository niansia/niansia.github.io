---
type: post
title: 新人還沒說話，QQ 的歡迎詞引用了誰？
date: 2026-12-31
rss_time: 17:46:07+08:00
description: 我讓 AstrBot 在有人入群時回一句 Welcome。開啟自動引用後，送出前的請求多了一個訊息編號。把入群事件的編號拿掉，還是有。
tags: [開源貢獻, AstrBot, Code Review, QQ, Python]
---

有人加入群組，機器人回一句 `Welcome`。這時候要是開著「引用原訊息」，它能引用什麼？

我在看 [AstrBot #12328](https://github.com/AstrBotDevs/AstrBot/pull/12328)。這篇 PR 讓外掛可以收到 QQ 官方機器人的入群和退群通知。作者也特別處理了歡迎詞，讓機器人主動發送。畢竟新人到這一步，可能連一句話都還沒說。

## 我把入群事件的編號拿掉了

我用 PR 裡的測試資料，把入群事件的編號取成 `join-1`，外掛的回覆只放一行純文字。關著自動引用時，SDK 組好的請求沒有引用對象。打開 `reply_with_quote` 再跑一次，`msg_id` 和 `event_id` 都是空的，另一個欄位卻有值。

```json
{
  "message_reference": {
    "message_id": "join-1"
  }
}
```

退群也試了一次，這裡跟著變成 `leave-1`。

我乾脆把入群事件的 ID 拿掉。這次出現一長串 UUID，跟 AstrBot 在本機替這則通知補上的編號一模一樣。

## 一句純文字怎麼多了引用？

先前測 [QQ 表情](/blog/zh-tw/2026-12-29-astrbot-qq-faces/) 時，我看的是使用者傳了什麼。這次我跟著機器人的回覆往外走。

`ResultDecorateStage` 先替 `Welcome` 加上一個 `Reply`。到了 `RespondStage`，QQ 介面卡已經知道這是入群通知，會用主動發送的序號。可是[往下幾行](https://github.com/AstrBotDevs/AstrBot/blob/fd3d74b04c715769e0fd068043653bd0122ec401/astrbot/core/platform/sources/qqofficial/qqofficial_message_event.py#L625-L654)，程式又從訊息鏈中找到那個 `Reply`，把編號填進了引用欄位。

我在本機讓這一步也跳過 `QQGroupMemberNotice`。入群、退群和缺少 ID 的入群通知，三次都沒有再帶引用。最後換成一則普通群組訊息，原來的 `REFIDX_1` 也還在。

[我把重現腳本和兩次的輸出放在 review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12328#pullrequestreview-6572708901)。測試在 SDK 送出前就攔下了請求，沒有把歡迎詞傳到 QQ。至於 QQ 收到這種引用會怎麼顯示，這次的測試看不出來。
