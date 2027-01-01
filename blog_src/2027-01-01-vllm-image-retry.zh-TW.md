---
type: post
title: 同一個 UUID，vLLM 怎麼又要我傳一次圖片？
date: 2027-01-01
rss_time: 21:19:31+08:00
description: 我把兩張圖放進同一筆被退回的請求。一張引擎早就收到了，另一張還沒送出去。清完快取，兩張的紀錄都沒了。
tags: [開源貢獻, vLLM, Code Review, 多模態, Python]
---

連著收到兩次 HTTP 400，第二次才讓我覺得奇怪。

我先傳了一張圖，替它取了個 `uuid`。接下來只送這個 `uuid`，vLLM 也認得這張圖。然後我多帶了 `logprobs=true` 和 `top_logprobs=50`。這台測試伺服器的上限是 20，第一次 400 在預期內。

把這兩個參數拿掉，照剛剛成功的方式再送一遍，這次 vLLM 要我把圖補回去。

```text
Cache miss for image at index 0 but data is not provided.
```

我用 `tiny-random/qwen3-vl` 在 CPU 上跑了同一組請求。最後一次重試，`main` 的 `01fe3ae` 回 200，[PR #76715](https://github.com/vllm-project/vllm/pull/76715) 的 `60756f8` 回 400。

## 如果同一筆請求裡有兩張圖呢？

這篇 PR 要處理的情況是，前端準備好圖片後，會先記下這張圖已經送過。萬一請求在送到引擎之前就被退回，下次前端可能省略圖片資料，這時引擎根本找不到圖。

我把兩種情況放進同一筆請求。A（`warm`）之前就傳成功了，這次只帶 UUID。B（`fresh`）是第一次出現，還帶著圖片資料。讓請求被退回，再把排隊等著清除的紀錄處理完，檢查前端的 LRU 快取。

| 圖片 | 分支共同起點 | PR 版本 | 我預期的結果 |
| --- | --- | --- | --- |
| A，引擎已經收過 | 留下 | 移除 | 留下 |
| B，這次才加入 | 留下 | 移除 | 移除 |

[取出圖片雜湊值的函式](https://github.com/vllm-project/vllm/blob/60756f8e293cd51b2b37ba5b2b5f6482d5701965/vllm/v1/engine/input_processor.py#L55-L72) 把兩個值都交了出去。光看這份清單，已經分不出哪張圖是這次才要送的。

我在本機試著跳過已經命中、沒有附上圖片資料的項目。重跑後，快取裡只剩 `warm`。單獨送 A、單獨送 B 和兩張一起送，三個案例都符合預期。

我在 [Review 裡附上兩個重現案例和一小段修改](https://github.com/vllm-project/vllm/pull/76715#pullrequestreview-6583555895)，問作者能不能讓測試同時放進一張命中快取的圖和一張新圖。這樣，測試要過，重送 A 時得認得舊的 UUID，重送 B 時也得記得把圖片帶上。
