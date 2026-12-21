---
type: post
title: AstrBot 回了 HTTP 200，B 的設定檔裡卻寫著 A 的喚醒詞
date: 2026-12-21
rss_time: 22:32:00+08:00
description: 我在 AstrBot 選了 B，一個字都沒改就按儲存。重新讀取 B 的設定檔，喚醒詞變成了 /bot-A。再試一次 B → A → B，連剛打的字都可能被舊資料蓋掉。
tags: [開源貢獻, AstrBot, Vue, 軟體測試]
---

[早上做 Code Review](/blog/zh-tw/2026-12-21-astrbot-code-review/) 時，我趁檔案還沒上傳完就切換對話。晚上打開 AstrBot 的設定頁，我也試了一次。先點 A，趁它還在載入就點 B。

B 的喚醒詞是 `/bot-B`。我看著它顯示出來，過了一下，最後一個字母自己從 B 變成了 A。

![左上角仍然選著 Profile B，表單裡的喚醒詞卻是 /bot-A，回覆前綴也換成了 A 的。](img/astrbot-config-switch/profile-b.png)

我在兩份臨時設定檔上做了個實驗。**一個字都不改，直接按儲存。**

## 存檔後，B 裡面寫了什麼？

我用 Playwright 在 Chrome 裡模擬讀取設定的請求，先扣住 A 的回應，等畫面顯示 B 才讓 A 回來。這樣每次都能重現，不用比手速。

按下儲存，瀏覽器送往 `/api/v1/config-profiles/B` 的資料裡，喚醒詞和回覆前綴都來自 A。

我把修正前後擷取到的兩份請求內容原樣送進 AstrBot 的 FastAPI 路由。測試裡模擬了身分驗證、服務啟停和連線檢查。每次存完，我都去看磁碟上的 JSON，再用 `AstrBotConfig` 重新讀取 B。

| 版本 | 儲存 B | 重讀 B 的喚醒詞 | 回覆前綴 |
| --- | --- | --- | --- |
| 修正前 | HTTP 200 | `/bot-A` | `[Bot A]` |
| 修正後 | HTTP 200 | `/bot-B` | `[Bot B]` |

兩次伺服器都成功寫入了收到的值。如果測試只檢查狀態碼，修正前就會通過。[寫入和重讀紀錄](/assets/data/astrbot-config-switch/persist.txt)裡也能看到，A 自己的檔案一直沒變。

## 再切回 B，光比對編號就不夠了

我在 [Issue #12124](https://github.com/AstrBotDevs/AstrBot/issues/12124) 寫下 A 切到 B 的情況。照這個例子，收到回應時看一眼目前選的是誰，把 A 的回應丟掉就好了。那如果慢的是上一次的 B 呢？

我把這個順序寫成了[回歸測試](https://github.com/AstrBotDevs/AstrBot/blob/33af87a7bb96d48fe257094e60bf1c368ebb5239/dashboard/tests/configProfileLoading.test.mjs#L28-L54)。

1. 連續選 B → A → B，讓最後一次的 B 先載入。
2. 把喚醒詞改成 `/edited`。
3. 讓第一次的 B 帶著 `/old` 回來，接著讓 A 回來，再按儲存。

我試著只比對設定檔編號，測試真的送出了 `/old`。兩次選的都是 B，編號完全正確，剛打的字卻沒了。

[現在每次載入都有自己的流水號](https://github.com/AstrBotDevs/AstrBot/blob/33af87a7bb96d48fe257094e60bf1c368ebb5239/dashboard/src/views/ConfigPage.vue#L562-L586)。只有最後一次發出的請求能填入表單。重跑同一個測試，這次 B 收到的是 `/edited`。

## 送出 PR 之後

審查時又碰到兩個要等的地方。[重新命名後更新清單](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002419327)時，表單得留著，否則還沒存的草稿會消失。[儲存 A 等待兩步驟驗證](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002419340)時，如果已經切到 B，舊的確認視窗就該一起關掉。

我多補了三個測試，在第一版修正上三個都失敗。[第二次修改](https://github.com/AstrBotDevs/AstrBot/pull/12125/commits/33af87a7bb96d48fe257094e60bf1c368ebb5239)後，連同原本兩個案例，五個都通過了。[本機測試紀錄](/assets/data/astrbot-config-switch/verification.txt)也留了切換前後瀏覽器實際送出的內容。

最後一則討論問到，測試放在前端目錄，CI 跑得到嗎？我打開 [Dashboard 的執行紀錄](https://github.com/AstrBotDevs/AstrBot/actions/runs/50821393989/job/156844743528)，逐一找到這五個測試的名字，才把[紀錄貼回去](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002636952)。

寫於 12 月 21 日晚間。[PR #12125](https://github.com/AstrBotDevs/AstrBot/pull/12125) 的三則審查討論都已解決，Dashboard 共 146 項測試通過，PR 尚未合併。
