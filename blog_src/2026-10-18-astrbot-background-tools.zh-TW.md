---
type: post
title: 替 AstrBot 修正插件後台工具被同步執行的問題
date: 2026-10-18
description: 向 AstrBot 回報插件宣告為後台任務的工具總是被同步執行，並送出修正 PR。
tags: [開源貢獻, AstrBot]
---

改 [#10398](https://github.com/AstrBotDevs/AstrBot/pull/10398) 時讀了後台任務相關的程式，發現 [AstrBot](https://github.com/AstrBotDevs/AstrBot) 插件用 `is_background_task=True` 註冊的工具其實不會在背景執行，於是回報了 [#10610](https://github.com/AstrBotDevs/AstrBot/issues/10610)。照設計，模型呼叫這種工具時應該先回覆「後台任務已提交」，等工具跑完再喚醒主代理把結果交給使用者；但 v4.26.0 加入逐工具權限（[#8693](https://github.com/AstrBotDevs/AstrBot/pull/8693)）之後，插件工具都會被 `_PermissionGuardedTool` 包一層，這層沒有複製 `is_background_task`，執行器讀到的永遠是 `False`。內建工具和 MCP 工具都不會設定這個值，所以受影響的是插件工具，而且在預設設定下完全不會生效：工具要跑 10 秒，使用者就要等 10 秒才收到回覆。這是用一個最小插件、本地假的 OpenAI 介面和模擬 NapCat 的 OneBot 客戶端實際重現的。

修正放在 [PR #10611](https://github.com/AstrBotDevs/AstrBot/pull/10611)：包裝層也複製 `is_background_task`。後台執行時呼叫的仍然是包裝層的 `call()`，權限檢查照樣會跑，被拒絕時「Permission denied」會透過後台結果交回主代理。另外補了兩個測試，涵蓋包裝後的插件工具會被送進背景，以及權限檢查失敗時工具不會被呼叫。這個 PR 在 12 月 14 日關閉，未合併。
