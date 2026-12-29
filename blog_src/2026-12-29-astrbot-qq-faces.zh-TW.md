---
type: post
title: 在兩個 QQ 表情中間加個 OK，表情就回來了
date: 2026-12-29
rss_time: 09:03:00+08:00
description: 我模擬了兩則追加給 AstrBot 的訊息。引用同一張照片，傳同一對表情，只差兩個字母。一次收到兩個表情，一次只剩下引文。
tags: [開源貢獻, AstrBot, Code Review, QQ, Python]
---

```text
<Quoted Message>
Photo[Image]
</Quoted Message>
```

這是我在 AstrBot 裡攔下來的整段文字。照片是上一則訊息的。我這次只回了兩個表情，一個都沒留下來。

[Issue #12240](https://github.com/AstrBotDevs/AstrBot/issues/12240) 裡的使用者在 QQ 群裡引用機器人發的圖文，@ 它，接著按了「讚」和「笑哭」。在 AstrBot 的訊息摘要裡看得到兩個表情，到了模型那邊卻只剩下 `@機器人`。

[PR #12244](https://github.com/AstrBotDevs/AstrBot/pull/12244) 把 QQ 內建的表情也加進了正文。程式讀到一個 `Face`，就在原來的位置放上它的編號。作者的[測試](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/tests/test_process_stage_images.py#L1353-L1379)還特別試了兩個表情緊挨著，以及中間夾著「好看」的情況。

## 要是它還在回上一句呢？

AstrBot 可以把新訊息追加到進行中的對話。我在 `e51dc1a` 上照著測試組了一條群聊訊息，讓它走 [`try_capture_follow_up()`](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/pipeline/process_stage/follow_up.py#L154-L175)。我用 mock 接住 `chat.steer()` 收到的內容，沒有連線到 QQ 或模型。

兩次都引用同一則圖文。把開頭那三行引文拿掉，看看前面還剩什麼。

| 兩個表情之間 | 引文前的文字 |
| --- | --- |
| 什麼都沒加 | 空白 |
| 加了 `OK` | `@Bot[表情:201]OK[表情:182]` |

第一輪裡，[負責組正文的函式](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/message/mention_render.py#L40-L63)其實已經交出了 `@Bot[表情:201][表情:182]`。我往下追，才發現這段文字還得過兩關。

## 兩次檢查，隔著一段引文

[`follow_up_text()`](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/message/mention_render.py#L110-L136) 會先看使用者有沒有打字。兩個表情和 @ 都有各自的訊息元件，純文字欄位 `message_str` 卻是空的。於是剛組好的正文被跳過了。

最後還有一次補救的機會。假如文字仍是空的，程式就會改用訊息摘要，那裡看得到表情。偏偏在這兩次判斷之間，程式把引文放了進去。

**第一次問的是我有沒有打字。第二次，連機器人自己說過的話也算進去了。**

我把[重現腳本和兩組輸出附在 Review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12244#pullrequestreview-6538528612)，問作者能不能讓正文裡的 `Face` 也算是使用者說的話，保留原本只 @ 機器人的處理方式。

後來我又把「讚」和「笑哭」的順序對調。組正文的函式跟著調換了兩個編號，送往 `chat.steer()` 的文字卻跟開頭那三行一字不差。

再加回 `OK`，這次就看得出來，我是先按讚，還是先笑了。

## 12 月 29 日補記

[作者在同一版重現了這個問題](https://github.com/AstrBotDevs/AstrBot/pull/12244#issuecomment-8173584500)，又用 OneBot 離線回放確認 [`10e266d`](https://github.com/AstrBotDevs/AstrBot/commit/10e266ddede58b0edf7c83c21082eab303f6bf28) 的結果。現在引用別人時，只要正文有 `Face`，就算沒打字也會保留。兩個表情緊挨著、中間加上 `OK`、只 @ 機器人，這三組都進了回歸測試。作者回報，修改前一組失敗，修改後三組全過。
