---
type: post
title: vLLM 把後半段搬回來了，前半段去哪了？
date: 2026-12-30
rss_time: 00:11:22+08:00
description: B 的提示詞只有 9 個 token，前 4 個已經在 CPU 快取裡。後面 4 個也搬回來了，排程器卻把 9 個全排進了下一輪。
tags: [開源貢獻, vLLM, Code Review, KV cache, Python]
---

```text
next step {'id-3': 1, 'id-2': 9}
```

我盯著最後那個 `9` 看了一下。`id-2` 是請求 B，整段提示詞也才 9 個 token。前 8 個的 KV 快取分成兩塊，每塊 4 個。第一塊原本就在 CPU 上，第二塊剛從下一層儲存搬回來。

怎麼又從頭排了一次？

## 四個位置，剛好夠用

[vLLM PR #78809](https://github.com/vllm-project/vllm/pull/78809) 的測試裡，A 和 B 各有一塊要搬回 CPU。替 A 騰位置時，得留意 B 還要用的那一塊。這個 PR 讓兩筆搬移在挑選要淘汰的資料時，都能看到對方的需求。

我把 CPU 快取從三格加到四格，讓第三個請求 C 在同一輪寫入一塊新資料。把這一輪需要的東西列出來，正好四格。

| 請求 | 已經在 CPU 上，要留下來 | 這一輪要放進來 |
| --- | --- | --- |
| A | 無 | 第一塊 |
| B | 第一塊 | 第二塊 |
| C | 無 | 新算出來的一塊 |

一開始，除了 B 的第一塊，另外三格都放著這一輪用不到的資料。換掉那三塊就夠了。

## 哪一次寫入把它換掉了？

我在 C 的 `prepare_store()` 回傳時就查了 `evicted_keys`。**B 的第一塊已經在裡面了。** 這時 A 和 B 的搬移都還在排隊。

回頭看[排程器的呼叫順序](https://github.com/vllm-project/vllm/blob/7a45dd7486bff56802c9da31823760c025b8d0e0/vllm/distributed/kv_transfer/kv_connector/v1/offloading/scheduler.py#L2552-L2601)，C 的一般寫入排在 `on_schedule_end()` 之前。等到[替搬移分配空間](https://github.com/vllm-project/vllm/blob/7a45dd7486bff56802c9da31823760c025b8d0e0/vllm/v1/kv_offload/tiering/manager.py#L1289-L1313)時，`extra_protected` 才把 B 的第一塊列入保護。兩筆搬移都成功了，可是缺了開頭，B 就沒辦法從第二塊接著用。

我用 vLLM 的排程器在 CPU 上重播了一次，worker 的回傳值用測試資料模擬。拿掉 C，下一輪查 A 和 B 的三塊都是 `HIT`。加回 C，就看到開頭那行輸出。換成 LRU 或 ARC 都一樣。這裡記錄的是排程器交出去的 token 數，沒有在 GPU 上跑模型。

我把[測試和重播結果附在 Review 裡](https://github.com/vllm-project/vllm/pull/78809#pullrequestreview-6547711322)，問作者能不能讓一般寫入也看得到這些等待中的請求，或是另外開一題處理。
