---
type: post
title: 兩次 AstrBot Code Review，從第二個附件到 499,500 次走訪
date: 2026-12-21
rss_time: 10:10:00+08:00
description: 我在對話 A 一次選了兩個檔案，第二個卻跟著 B 的訊息送出去。另一個 PR 裡，光是問「有幾個任務在等」，程式就把同一批任務數了好幾遍。
tags: [開源貢獻, AstrBot, Code Review, 軟體測試, Python]
---

看這張圖，左邊選的是 Session B，輸入框裡打了 `Only B`，上面還有個 `B.txt`。檔名跟對話名稱剛好對得上。

![Session B 送出前的畫面。我在這裡只打了 Only B，沒有選任何檔案。](img/astrbot-review/batch-B.png)

問題是，**兩個檔案都是我在 A 裡選的。**

## 一次選兩個檔案，程式讀了兩次對話編號

[昨晚那篇文章](/blog/zh-tw/2026-12-20-astrbot-telegram-stream/)最後提到，AstrBot 的 WebChat 會把沒送出的附件帶到下一段對話。我在 [#12098](https://github.com/AstrBotDevs/AstrBot/issues/12098) 回報後，另一位貢獻者送了 [PR #12099](https://github.com/AstrBotDevs/AstrBot/pull/12099)。

今天早上我在 `f8cb7cb` 上重跑原來的步驟。上傳一個檔案，切到 B，送出文字，再切回 A。檔案好好地待在 A。PR 裡的九項媒體處理測試也都通過了。

接著我在 A 一次選了 `A.txt` 和 `B.txt`，趁第一個還在上傳時切到 B。等兩個都傳完，我在 B 送出 `Only B`。瀏覽器送出的請求裡多了一筆附件。

```json
{
  "session_id": "B",
  "message": [
    {"type": "plain", "text": "Only B"},
    {"type": "file", "attachment_id": "upload-B", "filename": "B.txt"}
  ]
}
```

為什麼偏偏是第二個？[處理這批檔案的迴圈](https://github.com/AstrBotDevs/AstrBot/blob/f8cb7cb78dce2688ee0b48ef5a87afb20feeac0d/dashboard/src/components/chat/Chat.vue#L2168-L2177)會等第一個檔案上傳完，才開始處理下一個。每次開始上傳，[程式都會讀取當下的對話編號](https://github.com/AstrBotDevs/AstrBot/blob/f8cb7cb78dce2688ee0b48ef5a87afb20feeac0d/dashboard/src/composables/useMediaHandling.ts#L232-L237)。輪到第二個檔案時，我已經在 B 了。

我在 [Review](https://github.com/AstrBotDevs/AstrBot/pull/12099#pullrequestreview-6433908054) 裡提議，使用者一次選完檔案，就在那一刻記下整批檔案屬於哪個對話。

## 換一下誰先傳完

還有一種情況，選取檔案時連對話編號都沒有。

我在新對話上傳 `A.txt`，檔案還沒傳完就先送一行字，讓這段對話存成 C。接著再開一個新對話，上傳 `B.txt`。兩次測試我只改了上傳完成的順序。

| 先傳完的檔案 | 已儲存的 C | 新草稿 |
| --- | --- | --- |
| A.txt | A.txt | B.txt |
| B.txt | B.txt | A.txt |

![第二次測試中，新的草稿只選過 B.txt，畫面卻顯示 A.txt。](img/astrbot-review/B-first-blank.png)

兩份草稿在還沒取得編號時，都用空字串 `""` 當鍵。我把這個線索和兩種順序的結果一起留給作者。這組測試用 Playwright 在 Chrome 裡模擬 API，讓我能控制誰先傳完。[五組瀏覽器紀錄](/assets/data/astrbot-review/webchat-12099.json)只記到畫面和送出的請求，沒有把檔案傳到真實伺服器。

## 沒有限制排隊人數，還需要點名嗎？

另一篇 [PR #12062](https://github.com/AstrBotDevs/AstrBot/pull/12062#issuecomment-7871381596) 的作者想確認，當一個閒置的會話允許一個任務排隊，連續送進來兩個任務，第二個能不能留下？

第一個任務已經被接收，還沒開始執行。它接下來就能用掉空著的執行位置，所以第二個才是第一個需要排隊的任務。

我把上限設成 1，前兩個都能進來，第三個才拋出 `QueueFull`。改成 2，第四個才被拒絕。兩組都按提交順序執行。接著我把上限拿掉，發現[程式還是每次都會先算排隊人數](https://github.com/AstrBotDevs/AstrBot/blob/d5e37db28d31424f2c0f61a86ae695b2e95bc433/astrbot/core/agent/runtime.py#L383-L391)。

要算出這個數字，得[逐一檢查集合裡的任務](https://github.com/AstrBotDevs/AstrBot/blob/d5e37db28d31424f2c0f61a86ae695b2e95bc433/astrbot/core/agent/runtime.py#L340-L345)。我讓第一個任務先別開始，在這段空檔連續提交，記下光是計數就看了多少個元素。

| 提交次數 | `d5e37db` | 先檢查上限 |
| ---: | ---: | ---: |
| 10 | 45 | 0 |
| 100 | 4,950 | 0 |
| 1,000 | 499,500 | 0 |

第一次集合是空的，第二次有一個，最後一次有 999 個。加起來就是 **0 + 1 + … + 999 = 499,500**。在這種連續提交的情況下，計數的總工作量會隨著提交次數呈平方成長。

我在本機把計數和閒置時減一的邏輯一起移進 `if max_pending_turns is not None:`。沒設上限時，這部分就不用走訪集合了。設回 1 和 2，兩組結果也都沒變。[完整測試紀錄](/assets/data/astrbot-review/queue-12062.txt)列了三個版本的操作次數，這次沒有量延遲，也沒有測中途取消。

寫完[第二份 Review](https://github.com/AstrBotDevs/AstrBot/pull/12062#pullrequestreview-6433985896)，我想把一個步驟留給下次測試。先別急著等第一件事做完。趁檔案還在上傳，切一次對話。趁第一個任務還沒開始，再送一個進來。

12 月 21 日上午，兩份審查意見都已送出，還在等作者回覆。

晚上我把同一招用在 AstrBot 的設定頁。趁 A 還沒載入就切到 B，按下儲存，結果[在 B 的設定檔裡讀到了 A 的喚醒詞](/blog/zh-tw/2026-12-21-astrbot-config-switch/)。
