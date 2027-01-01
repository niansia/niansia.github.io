---
type: post
title: vLLM 說會忽略 format，為什麼還擋下了 SecretStr？
date: 2027-01-01
rss_time: 21:28:36+08:00
description: SecretStr 可以用，要求字串至少八個字元也可以。把兩個條件寫在同一個欄位，vLLM 卻說 xgrammar 不支援。我拿七個字元和八個字元直接試了一次。
tags: [開源貢獻, vLLM, Code Review, Python, Pydantic, xgrammar]
---

```python
value: SecretStr = Field(min_length=8)
```

這行有兩種改法可以讓 vLLM 接受。拿掉 `Field(min_length=8)`，或是把 `SecretStr` 換成普通的 `str`。

我在看 [vLLM #78347](https://github.com/vllm-project/vllm/pull/78347)。Pydantic 把 `SecretStr` 轉成 JSON Schema 時，會多寫一個 `"format": "password"`。這篇 PR 讓 xgrammar 遇到不認得的格式時，可以把欄位當成一般字串處理。

那麼，一般字串能設的長度限制，換成這個欄位應該也能用吧？

## 七個字元和八個字元

我在 `488cd08` 指定使用 xgrammar，把那行欄位宣告產生的 schema 交給 vLLM 驗證。它說裡面有 xgrammar 不支援的功能。換成 `bytes`，再加上 `max_length=16`，也得到同樣的錯誤。

我把欄位的字串規則單獨抽出來，直接交給 xgrammar 0.2.9，看看它究竟接受哪些字串。

| 格式與限制 | 試的字串 | xgrammar 接受嗎？ |
| --- | --- | --- |
| password，至少 8 個字元 | `1234567` | 否 |
| password，至少 8 個字元 | `12345678` | 是 |
| binary，最多 16 個字元 | 16 個 x | 是 |
| binary，最多 16 個字元 | 17 個 x | 否 |
| email，至少 20 個字元 | `a@b.co` | 是 |

最後一列讓我想保留原來的檢查。xgrammar 認得 `email`，這次卻讓六個字元過了關。反倒是它不認得的兩個格式，長度剛好差一個字元就能分出來。

## 同一個 format 看了兩次

我回頭看 [vLLM 的驗證流程](https://github.com/vllm-project/vllm/blob/488cd089f024e0cb69971f8b8ca0a82e1ea6260b/vllm/v1/structured_output/backend_xgrammar.py#L380-L396)。前面才印出警告說會忽略這個格式，後面的 [長度檢查](https://github.com/vllm-project/vllm/blob/488cd089f024e0cb69971f8b8ca0a82e1ea6260b/vllm/v1/structured_output/backend_xgrammar.py#L336-L339) 看到 `format` 還在，就把欄位擋了下來。

我在 Python 端試著只在檢查用的副本裡拿掉要忽略的格式。這次兩個欄位都通過，`email` 和 `pattern` 搭配長度限制的案例仍然會被擋下。

這個組合在原本的 `main` 就過不了。我把[程式、輸出和試改的差異附在 Review 裡](https://github.com/vllm-project/vllm/pull/78347#pullrequestreview-6583598679)，建議把開頭那一行也放進測試。Rust 端有類似的判斷，這次只讀了程式碼，實際跑的是 Python。
