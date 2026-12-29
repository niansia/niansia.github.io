---
type: post
title: 把 aaa 改成 zzz，vLLM 怎麼就報錯了？
date: 2026-12-29
rss_time: 23:42:34+08:00
description: 同一份權重讀了兩次。我改了另一個檔案的名字，再讀一次，這回載入器直接報錯。那個檔案裡根本沒有這份權重。
tags: [開源貢獻, vLLM, Code Review, safetensors, Python]
---

`aaa.safetensors` 裡只有一個數字，`3.0`。我關心的那份權重放在另外兩個檔案裡。

在 vLLM 的 [Issue #73786](https://github.com/vllm-project/vllm/issues/73786) 裡，有人遇到兩個分片都存了同名權重，後讀到的那份剛好全是零。模型一路載入完畢，生成的結果卻出了問題。[PR #78573](https://github.com/vllm-project/vllm/pull/78573) 接手了 [#54230](https://github.com/vllm-project/vllm/pull/54230) 的修正，讓載入器讀取每個分片時，先核對索引裡的 `weight_map`。

我把例子縮到每份權重都只有一個數字，這樣就看得出哪一份被讀了出來。

| 檔案 | 實際存了什麼 | 索引指定從這裡讀什麼 |
| --- | --- | --- |
| `model-1.safetensors` | `main.weight = 1.0` | `main.weight` |
| `model-2.safetensors` | `main.weight = 0.0`、`ple.weight = 2.0` | `ple.weight` |
| `aaa.safetensors` | `extra.weight = 3.0` | 沒列在索引裡 |

## 什麼時候會讀到第三個檔案？

照預設方式載入，只拿到 `1.0` 和 `2.0`，跟索引一致。

有些模型會自己指定要讀哪些檔案。我借了 [HYV4DFlyForCausalLM 的設定](https://github.com/vllm-project/vllm/blob/87c9dfc20d6b57b89ade4acef1a2a44b430b3f3e/vllm/models/hy_v4/nvidia/dfly.py#L519-L524)，在來源上設了 `allow_patterns_overrides=["*.safetensors"]`。這次三個檔案都符合條件。

在我的測試目錄裡，`glob` 先列出 `aaa.safetensors`。把載入器依序交出來的值印出來，看到這四筆。

```text
extra.weight  3.0
main.weight   1.0
main.weight   0.0
ple.weight    2.0
```

我只把 `aaa.safetensors` 改名為 `zzz.safetensors`。這次它排到最後，載入器讀到它就停了。

```text
ValueError: Safetensors shard 'zzz.safetensors' is not present in the checkpoint index
```

## 兩個提早結束的地方

我回頭看[決定要不要過濾權重的迴圈](https://github.com/vllm-project/vllm/blob/87c9dfc20d6b57b89ade4acef1a2a44b430b3f3e/vllm/model_executor/model_loader/weight_utils.py#L644-L653)。先遇見索引沒列的檔案，函式就回傳 `None`，後面兩個分片也跟著跳過過濾。先讀到第二個分片裡多出來的 `main.weight`，函式就交出整份對照表。輪到第三個檔案時，表裡查不到它。

換台電腦，改檔名未必會讓檔案換位置。所以我又做了一個對照，**連檔名都保留，只換 `glob` 交回來的順序**。不論用 `lazy` 還是 `eager`，都能重現這兩種結果。

我把[兩支腳本和輸出貼在 Review 裡](https://github.com/vllm-project/vllm/pull/78573#pullrequestreview-6547315216)。我的問題是，能不能讓前兩個分片照索引讀，另外選進來的檔案照原樣載入？畢竟裝著 `3.0` 的檔案排在哪裡，都不該決定那個 `0.0` 能不能混進來。
