---
type: post
title: 帳單地址不能省，填個 {} 卻可以？
date: 2026-12-26
rss_time: 21:54:00+08:00
description: 我在 AstrBot 裡試了三個地址。明明共用同一份格式，只有帳單地址拿掉城市以後，還能通過檢查。
tags: [開源貢獻, AstrBot, Code Review, Gemini, JSON Schema]
---

把 `billing` 整個拿掉，過不了。把它放回去，裡面什麼都不填，過了。

我在看 AstrBot 的 [PR #12168](https://github.com/AstrBotDevs/AstrBot/pull/12168) 時，替一個叫 `ship` 的測試工具填了三個地址。收件地址在羅馬，帳單地址在奧斯陸，辦公室在巴黎。為了省事，每個地址都只要填一個欄位，城市。

```json
{
  "shipping": {
    "city": "Rome",
    "billing": {"city": "Oslo"}
  },
  "office": {"city": "Paris"}
}
```

AstrBot 要把工具的參數格式轉給 Gemini。我在本機把轉換前後的兩份 JSON Schema 都拿來驗證上面這筆資料，兩邊都通過。接著每次從原本那三個地址開始，只動一個地方。

| 改了哪裡 | 轉換前 | 轉換後 |
| --- | --- | --- |
| 辦公室改填 `{}` | 沒過 | 沒過 |
| 刪掉收件地址的城市 | 沒過 | 沒過 |
| 刪掉整個 `billing` | 沒過 | 沒過 |
| `billing` 改填 `{}` | 沒過 | 通過 |

最後兩行最有意思。AstrBot 還記得要我填帳單地址，卻忘了地址裡該填什麼。

## 奧斯陸跟巴黎有什麼不同？

三個地址都用 `$ref` 指向同一份 `Address` 定義。辦公室直接用就好。收件地址多了一個要求，除了城市，還得附上帳單地址。我把這個要求寫在 `shipping` 的 `$ref` 旁邊。

```python
ref = {"$ref": "#/$defs/Address"}

properties = {
    "office": ref,
    "shipping": {
        **ref,
        "properties": {
            "billing": ref,
        },
        "required": ["billing"],
    },
}
```

假如 `Address` 自己裡面又有一個 `Address`，一路展開下去就沒完沒了。作者在[前一輪審查](https://github.com/AstrBotDevs/AstrBot/pull/12168#discussion_r5035846678)已經處理過這個問題。沿途再遇到同一個引用，就只留下型別。

可是我的 `Address` 裡面只有 `city`。要是每個地址都得再附一個帳單地址，巴黎那間辦公室怎麼不用填？

## 先合併，還是先展開？

[這一行](https://github.com/AstrBotDevs/AstrBot/blob/63a1e971882549f305c866490c3dcd7f26827317/astrbot/core/agent/tool.py#L212)先把 `Address` 和 `shipping` 另外加的欄位合併，再把整份交給下一層。等程式走到 `billing`，它已經分不出這個欄位是誰加的了。它看到自己正在展開 `Address`，眼前又有一個 `Address`，於是只留下 `{"type": "object"}`。

我在本機試著把順序換一下。展開 `Address` 時，記下這一路已經走過它。展開 `shipping` 自己加的欄位時，沿用進來時的那份紀錄。最後才把兩邊合起來。

```python
return merge(
    inline(target, (*chain, ref)),
    inline(siblings, chain),
)
```

這樣一改，表格裡的四種填法都沒通過檢查。把奧斯陸填回去，三個地址又都能通過。原本 `test_tool_google_schema.py` 裡的 14 個測試，改之前和改之後也都通過。

我把[重現腳本和前後兩次輸出](https://github.com/AstrBotDevs/AstrBot/pull/12168#pullrequestreview-6514842350)附在這次的 Review 裡。腳本只跑到 `ToolSet.google_schema()`，再用同一個驗證器檢查兩份規則。整個過程沒送出任何 Gemini 請求。

要重現這個問題，記得刪掉奧斯陸，留下那對大括號。

## 12 月 29 日補記

[作者把這組地址加進了測試](https://github.com/AstrBotDevs/AstrBot/pull/12168#issuecomment-8122797336)。在 [`a700acb`](https://github.com/AstrBotDevs/AstrBot/commit/a700acb04c9e0678e02bb1553d18f0d831390bf3) 裡，展開 `$ref` 指向的內容時才把這個引用加進紀錄。旁邊的欄位沿用原來的紀錄，所以 `shipping.billing` 再用一次相同的地址格式，就不會被當成遞迴。作者確認新案例在舊版失敗，改完後檔案裡的 15 個測試全過。
