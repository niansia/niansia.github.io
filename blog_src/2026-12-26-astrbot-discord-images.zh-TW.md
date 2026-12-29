---
type: post
title: 第 12 張圖怎麼跑到第 11 張前面了？
date: 2026-12-26
rss_time: 22:18:00+08:00
description: 我在 AstrBot 的 Discord 測試裡，只把最後一張圖從網址換成本機 PNG。十二張一張都沒少，最後兩頁卻得倒著看。
tags: [開源貢獻, AstrBot, Code Review, Discord, Python]
---

假如這十二張圖是一篇漫畫，想看第十一頁，得等下一則訊息。偏偏結局已經跟著前十頁一起送出去了。

我在看 AstrBot 的 [PR #12155](https://github.com/AstrBotDevs/AstrBot/pull/12155)。原本一次送十二張圖片網址，py-cord 會因為單則訊息裡的嵌入內容超過十個而拒絕傳送，連前面的文字也送不出去。作者把圖片分批送，還加了[一個測試](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/tests/test_discord_adapter.py#L569-L596)，把每次送出的網址串回去，檢查順序有沒有變。

我在 `1802ff5` 上跑了這個測試，通過了。接著我只換了第十二張圖的來源。

| 圖片來源 | 第一則 | 第二則 |
| --- | --- | --- |
| 全部用網址 | 1–10 | 11、12 |
| 第 12 張用本機 PNG | 1–10、12 | 11 |

兩組都是十二張，也都只送了兩則。光是把所有網址串回去看，第二組照樣會得到排得整整齊齊的 1 到 11。

## 排在第十二，怎麼又是第一個？

[解析訊息鏈的時候](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/astrbot/core/platform/sources/discord/discord_platform_event.py#L323-L362)，AstrBot 把網址圖片放進 `embeds`，本機圖片放進 `files`。用頁碼代替圖片，第二組到了[準備分批的地方](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/astrbot/core/platform/sources/discord/discord_platform_event.py#L97-L109)，剩下這兩份清單。

```text
embeds = [1, 2, …, 10, 11]
files  = [12]
```

第一輪從兩份清單各拿最多十個。第十二頁是 `files` 裡的第一個，當然第一輪就被拿走了。第二輪只剩下第十一頁。

我在本機跑 py-cord 2.7.1，用 mock 攔下送往 Discord 的呼叫，記下每次帶了哪些圖。一般頻道和互動回覆的結果一樣。每組都只呼叫一次 `DiscordPlatformEvent.send()`，圖片之間也沒有互相引用。這裡比的是哪一頁跟著哪一則訊息送出，沒有假設 Discord 會怎麼排列同一則裡的圖片。

我把[重現腳本和輸出附在 Review 裡](https://github.com/AstrBotDevs/AstrBot/pull/12155#pullrequestreview-6514938780)，問作者能不能照著訊息鏈原來的順序分批。遇到第十一張網址圖片，這一則的 `embeds` 已經滿了，就從第十一張開新的一則。接著讀到本機 PNG，自然就會跟著第十一張一起走。

## 把 PNG 從頭排到尾

寫完 Review，我又試了一件事。固定十一張網址圖片的順序，把同一張本機 PNG 插進每一個可能的位置。先放在第一張前面，再放到第一張和第二張之間，一直試到最後。

一般頻道和互動回覆各跑了十二次。**十二種排法，只有一種分批結果。** 第一則永遠是前十張網址圖片加上那張 PNG，第二則永遠只有最後一張網址圖片。

把 PNG 放在最前面和放在最後面，交給那個 `for` 迴圈的兩份清單完全一樣。光改迴圈裡的切法，怎麼猜得回來？

## 12 月 29 日補記

[作者回覆](https://github.com/AstrBotDevs/AstrBot/pull/12155#issuecomment-8158991620)，[`806bad6`](https://github.com/AstrBotDevs/AstrBot/commit/806bad6bf59379a17c8d80939a0d54c7201b5470) 改成沿著原本的訊息順序分批。再放一個項目就會超過檔案或嵌入內容的上限時，才另開下一則訊息。一般頻道和互動回覆都改了。這樣一來，輪到那張 PNG 時，程式還知道它原本排在哪裡。
