---
type: post
title: AstrBot 把四則對話換成了半句話
date: 2026-12-29
rss_time: 22:54:57+08:00
description: 同一句沒寫完的摘要，一次讓四則原文都留了下來，一次卻取代了它們。我在 SQLite 裡看到的差別，來自模型停筆的原因。
tags: [開源貢獻, AstrBot, Code Review, Anthropic, SQLite]
---

```text
The remaining tasks are
```

剩下的工作有哪些？這份摘要寫到這裡就停了。

我在試 AstrBot [PR #12278](https://github.com/AstrBotDevs/AstrBot/pull/12278) 新增的 `/compact --all`。這個指令可以把已經結束的幾輪對話壓成一份摘要。要是下一輪只讀得到開頭那半句，就連哪件事還沒做都不知道。

## 先存四則訊息

我用 PR 裡的測試資料，在獨立的 SQLite 資料庫裡放了四則訊息。跑完指令，再把同一段對話讀回來，逐則和原文比對。

我用 Anthropic SDK 組出模擬回覆，交給 AstrBot 原本的轉接器解析。這樣就能讓模型兩次停在同一個字，只換掉 `stop_reason`。另外用一份完整摘要，確認正常結束時真的存得進去。

| 為什麼停下來 | 執行前後的訊息數 | 讀回來的內容 |
| --- | --- | --- |
| `end_turn` | 4 → 2 | 完整摘要和確認訊息 |
| `max_tokens` | 4 → 4 | 四則原文都在 |
| `model_context_window_exceeded` | 4 → 2 | 半句摘要和確認訊息 |

只看筆數，第一輪和第三輪都把四則縮成了兩則。**讓我發現問題的是中間那輪。** AstrBot 其實已經知道摘要可能沒寫完，也知道這時候該留下原文。

## 停筆原因傳到了哪裡？

[在我測的版本裡](https://github.com/AstrBotDevs/AstrBot/blob/6a76e25cd55903a13d41dd3caea9ca44d8f77058/astrbot/core/provider/entities.py#L703-L707)，`is_truncated` 只認得 `length` 和 `max_tokens`。第三輪的 `model_context_window_exceeded` 一路傳到了 `finish_reason`，檢查時卻沒被算進去。生成途中用完上下文空間，這半句話就這樣寫進了資料庫。

我把[三組結果和腳本貼在 Review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12278#pullrequestreview-6546671411)，問這種情況能不能也保留原文。

當晚，作者在 [`efed4ef`](https://github.com/AstrBotDevs/AstrBot/commit/efed4ef2acf5ad13b262b13ae80c724b7333fe90) 把用完上下文空間也列為截斷。新的[回歸測試](https://github.com/AstrBotDevs/AstrBot/blob/efed4ef2acf5ad13b262b13ae80c724b7333fe90/tests/unit/test_conversation_restart.py#L500-L541)把這個停止原因和 `--all` 配成一組，檢查原來的對話還在不在。

上表記的是修改前的結果。[作者照著我的例子重測](https://github.com/AstrBotDevs/AstrBot/pull/12278#issuecomment-8191016408)，確認完整摘要仍能正常儲存。再給它那句 `The remaining tasks are`，無論這次碰到的是輸出上限還是上下文上限，從 SQLite 讀回來的都是原來那四則訊息。
