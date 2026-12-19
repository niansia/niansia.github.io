---
type: post
title: 替 AstrBot 修正 Gemini 遇到整數 enum 就全部失敗的問題
date: 2026-10-19
description: 向 AstrBot 回報 Gemini 原生提供商在工具參數含整數 enum 時，每個請求都在本地失敗，修正已於 10 月 21 日合併。
tags: [開源貢獻, AstrBot]
---

讀 [AstrBot](https://github.com/AstrBotDevs/AstrBot) 原始碼時發現，使用 Gemini 原生提供商時，只要有一個工具參數是整數的 enum，所有對話都會失敗，於是回報了 [#10634](https://github.com/AstrBotDevs/AstrBot/issues/10634)。這種參數很常見，FastMCP 會把 `Literal[10, 20, 50]` 產生成 `{"type": "integer", "enum": [10, 20, 50]}`。`ToolSet.google_schema()` 轉換工具 schema 時把 enum 原樣複製，但 google-genai 的 `Schema.enum` 只接受字串，建立 `types.Tool` 時就在本地丟出 `ValidationError`，請求根本沒有送出去，使用者只會收到「All chat models failed」，同一組工具裡的其他工具也跟著不能用。這是用一個 FastMCP 工具、本地假的 Gemini 介面和模擬 NapCat 的 OneBot 客戶端實際重現的。

修正放在 [PR #10635](https://github.com/AstrBotDevs/AstrBot/pull/10635)。只把 enum 的值轉成字串不夠，因為 Gemini API 只允許字串欄位帶 enum，其他型別會回 400；整個改成字串也不行，模型會傳回 `"20"`，期待整數的工具會拒絕。所以字串欄位的 enum 照舊，其他型別保留原本的 type、拿掉 enum，把可選值寫進說明裡，模型照樣傳整數，工具原本的檢查也還在；enum 裡的 `null` 改用 `nullable` 表示，工具本身的 schema 不會被修改。測試涵蓋整數、布林和可為 null 的字串 enum，並實際建立一次 `types.Tool` 確認不再失敗。這項修正已於 10 月 21 日合併。
