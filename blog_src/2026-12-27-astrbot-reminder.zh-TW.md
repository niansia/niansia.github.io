---
type: post
title: 只改了五分鐘，提醒怎麼晚了八個鐘頭？
date: 2026-12-27
rss_time: 21:33:00+08:00
description: 兩個早上九點的提醒，改完分鐘卻差了八小時。12 月 31 日，AstrBot 合併了這個修正。我又拿 1900 年的加爾各答試了一次，這回要看的是最後十秒。
tags: [開源貢獻, AstrBot, Python, JavaScript, 時區]
---

兩個提醒都設在早上九點。我想把它們延後五分鐘，於是只把分鐘從 `00` 改成 `05`，小時那一欄沒動。

存完再看，一個排在早上九點零五分，另一個排在**下午五點零五分**。

這是我在 [AstrBot #12241](https://github.com/AstrBotDevs/AstrBot/issues/12241) 用的例子。兩個一次性提醒都用 `Asia/Shanghai`，差別只有第二個時間字串結尾多寫了 `+08:00`。剛建立時，排程器把兩個都排在 UTC 01:00。

## 小時那一欄，打開就不一樣了

我把編輯端的時區設成 UTC，記下表單讀進去的時間和儲存後的排程。最後一欄換算回提醒原本的時區。

| 建立時填的時間 | 編輯框（UTC） | 儲存後的排程（UTC） | 換回上海時間 |
| --- | --- | --- | --- |
| `09:00` | 09:00 | 09:05 | 17:05 |
| `09:00+08:00` | 01:00 | 01:05 | 09:05 |

我本來想，既然兩個提醒建好時排在同一刻，送到編輯框的值應該也一樣。翻到[回傳任務資料的地方](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/astrbot/dashboard/services/cron_service.py#L27-L47)，才發現它直接把當初填的 `run_at` 拿了出來。

同一個 `2099-01-02T09:00:00`，交給[排程器](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/astrbot/core/cron/manager.py#L407-L417)，它會去看任務設定的時區。交給[編輯框裡的 JavaScript](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/dashboard/src/views/CronJobPage.vue#L749-L762)，`new Date(value)` 會用本機時區。兩邊讀到的都是九點，差在一邊是上海的九點，另一邊是 UTC 的九點。

只要把分鐘改掉，表單就會把整個日期時間送回去。這時送出的是 `09:05Z`，結尾那個 `Z` 把九點零五分明確定在 UTC。原本只出現在編輯框裡的八小時，就這樣存進了排程。

## 九點的後面該補什麼？

在 [PR #12242](https://github.com/AstrBotDevs/AstrBot/pull/12242) 裡，我讓後端在回傳一次性提醒時，替沒寫時差的時間補上任務當天的 UTC 時差。原本寫了 `+08:00` 的就照原樣回傳，資料庫裡的原始字串也留著。

我用暫存的 SQLite 資料庫，把 APScheduler 暫停，直接比對下次執行時間。表單那一段是在 Node 裡執行 Vue 原本的時間函式，沒有真的等到 2099 年。修完再跑，兩條都從 UTC 01:00 移到 01:05。

本機的 103 項排程測試通過了。[GitHub 上的 Windows、macOS 和 Ubuntu 測試](https://github.com/AstrBotDevs/AstrBot/actions/runs/52114822871)也都通過了。接著 Sourcery [提到一種帶秒數的時差](https://github.com/AstrBotDevs/AstrBot/pull/12242#discussion_r5066511751)，我又把日期往回調了將近兩百年。

這次用 `Asia/Kolkata`，日期是 1900 年 1 月 2 日。Python 給我的早上九點長這樣。

```text
1900-01-02T09:00:00+05:21:10
```

排程器算出 UTC 03:38:50。把上面那串交給同一個 `new Date(value)`，結果是 `Invalid Date`，編輯框整格空白。

[另一則意見](https://github.com/AstrBotDevs/AstrBot/pull/12242#discussion_r5066511745)得在 SQLite 裡刻意放入一筆時區型別錯誤的舊資料才重現，平常從 WebUI 建立任務不會寫出那種值。這兩個案例都在第一版 PR 送出後才補測。

原本我只在意有沒有多那八個小時。現在還得看那十秒，因為少了它，連九點都算不準。

## 12 月 31 日補記

今天上午，AstrBot 把 [PR #12242](https://github.com/AstrBotDevs/AstrBot/pull/12242) 合併進了 `master`，[Issue #12241](https://github.com/AstrBotDevs/AstrBot/issues/12241) 也關閉了。

我補測加爾各答時，讓後端自己查當年的時差。要是當初存進去的字串就帶著 `+05:21:10` 呢？[RC-CHN 在合併前補上了這一種情況](https://github.com/AstrBotDevs/AstrBot/commit/7ca390d0b7e8841b79bcfab7b0e3d0e3999ddd20)，也照顧到只把時間存在 `cron_expression` 的舊提醒。

我把[合併後的 `serialize_job()`](https://github.com/AstrBotDevs/AstrBot/blob/4bb6524e6040000f62ef0bd659eb67d0950ea7fe/astrbot/dashboard/services/cron_service.py#L30-L82) 單獨拿出來跑，再把回傳的時間交給 Node。加爾各答的九點，不管有沒有先寫上時差，這次 `new Date()` 都讀成了 UTC 03:38:50。要是把時差末尾的十秒直接切掉，答案就會變成 03:39:00。

最後回到上海那兩個提醒。把分鐘改成 `05`，[兩個都是早上九點零五分](/assets/data/astrbot-reminder-2026-12-31.txt)。
