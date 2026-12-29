---
type: post
title: 同樣只能填 CNY，為什麼第二格要填整數？
date: 2026-12-29
rss_time: 23:07:14+08:00
description: 兩個必填欄位只差型別的排列順序。我把 Gemini SDK 送出前的 JSON 印出來，第二格連 CNY 這三個字母都不見了。
tags: [開源貢獻, AstrBot, Code Review, Gemini, JSON Schema]
---

假設有兩格都要填幣別，而且都只收人民幣。我把 `"CNY"` 填進去，兩格都過。換成 `"USD"` 或整數 `1`，兩格都不過。

我在看 AstrBot 的 [PR #12284](https://github.com/AstrBotDevs/AstrBot/pull/12284)。這次作者想讓工具參數裡的常數傳到 Gemini 那邊。比方說，幣別只准填 `"CNY"`，就給模型一張只有 `"CNY"` 的選單。

我用 Pydantic 的 `primitive_type_array` 產生型別清單，再透過 `json_schema_extra` 加上 `const`。拿掉欄位標題以後，兩格的規則長這樣。

```json
{
  "first":  {"type": ["string", "integer"], "const": "CNY"},
  "second": {"type": ["integer", "string"], "const": "CNY"}
}
```

開頭那三次試填用的是 JSON Schema 驗證器。兩個欄位都允許字串或整數，再加上值必須等於 `"CNY"` 這個條件，就只剩一個答案。

## 再看一次 SDK 送出的內容

[上一次看 Gemini 的地址欄位](/blog/zh-tw/2026-12-26-astrbot-gemini-address/)時，我查到 `ToolSet.google_schema()` 就停了。這次我想多看一步，確認 SDK 把工具宣告寫成 JSON 時，兩格還剩下什麼。

我把同一對型別清單直接交給轉換器，用 `httpx.MockTransport` 在本機接住請求。沒有呼叫線上模型。下面是 `properties` 裡的兩個欄位。

```json
{
  "first":  {"enum": ["CNY"], "type": "STRING"},
  "second": {"type": "INTEGER"}
}
```

兩格都還在 `required` 裡。**第二格必填，原本唯一合法的答案卻填不進去了。**

在 [`a0846de` 的轉換程式](https://github.com/AstrBotDevs/AstrBot/blob/a0846dedd3da7e5943945df9a28da2d684ab692c/astrbot/core/agent/tool.py#L358-L416)裡，遇到型別清單會先挑第一個不是 `null` 的型別。等到要檢查常數時，第二格只剩整數可以試。`"CNY"` 當然過不了，程式也就沒寫進那張選單。

我在本機把順序改了一下。有 `const` 時，先讓清單裡的型別依序試這個值，選第一個符合的。都不符合才沿用原來的做法。原有六個測試照樣通過，新增的兩個測試也從失敗變成通過。

我把[兩份輸出附在 Review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12284#pullrequestreview-6546845408)。現在把修改前後的請求並排看，第一格一個字都沒變。第二格終於也有了那張只有一個選項的選單。
