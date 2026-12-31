---
type: post
title: 我只打了 /resize，怎麼會填錯寬度？
date: 2026-12-31
rss_time: 17:42:52+08:00
description: 同一張 photo.png 配上同一句指令，私訊拿到預設的 512，到了 Misskey 聊天室卻連指令都沒跑起來。拿掉照片，或多打三個數字，兩種做法都讓錯誤消失了。
tags: [開源貢獻, AstrBot, Code Review, Misskey, Python]
---

```text
插件 example: 参数 width 类型错误。完整参数: width(int)=512
```

我把指令改成 `/resize 640`，錯誤就消失了。可是我想測的偏偏是省略寬度的時候。

我在看 [AstrBot #12327](https://github.com/AstrBotDevs/AstrBot/pull/12327)。Misskey 的聊天訊息只附一張圖時，圖片資料放在 `file`。AstrBot 原本只找複數的 `files`，所以帶圖的訊息進來，轉完只剩文字。這篇 PR 把圖片找回來了。

那如果圖片附在一條指令上呢？

## 兩邊都收到了圖

我寫了一個測試用的 `/resize`，把寬度設成 `width: int = 512`。連縮圖的程式都不用寫，先看 AstrBot 會帶什麼參數來呼叫它。

在 `b43c824` 上，我用模擬的 Misskey 訊息跑過轉換和 `WakingCheckStage`，把外掛回覆攔在本機。這是同一張 `photo.png` 在兩邊的結果。

| 送到哪裡 | 我打的字 | 訊息元件 | 指令拿到的寬度 |
| --- | --- | --- | --- |
| 私訊 | `/resize` | Plain、Image | 512 |
| 聊天室 | `/resize` | Plain、Image | 參數錯誤 |
| 聊天室 | `/resize 640` | Plain、Image | 640 |

我又把聊天室那張圖拿掉，只留 `/resize`。512 回來了。

## 第一個參數被占走了

把[私訊和聊天室的轉換結果](https://github.com/AstrBotDevs/AstrBot/blob/b43c8244744dc603f90133e05ebbcac69d9cab8d/astrbot/core/platform/sources/misskey/misskey_adapter.py#L725-L786)攤開看，訊息元件旁邊還有一份純文字 `message_str`。

```text
/resize
/resize 图片[photo.png]
```

第二行多出來的字是 AstrBot 替附件加的說明。[指令解析器](https://github.com/AstrBotDevs/AstrBot/blob/b43c8244744dc603f90133e05ebbcac69d9cab8d/astrbot/core/star/filter/command.py#L243-L275) 去掉指令名稱，按空白切開。於是它試著把 `图片[photo.png]` 轉成整數。難怪補上 640 就能過，這次排在第一個的總算是數字。

我在本機讓新加的單圖分支比照私訊，保留 `Image`，略過純文字裡的附件說明。原來的 `files` 分支照舊。PR 裡的四個測試改前改後都通過，[我把另外這四種輸入和輸出附在 review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12327#pullrequestreview-6572683123)。

這次只打 `/resize`，聊天室裡拿到了 512，旁邊還有一張圖。
