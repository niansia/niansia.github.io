---
type: post
title: 飽和度 1.25 一看就錯，0.75 呢？
date: 2026-12-27
rss_time: 00:45:00+08:00
description: Kornia 在 12 月 31 日合併了修正。三個淡紅色都找回來了。不過，同一批像素，我的遮罩跟參考值有 131 格不同，維護者怎麼只剩 17 格？
tags: [開源貢獻, Kornia, PyTorch, 電腦視覺, bfloat16]
---

我在 [Kornia #7179](https://github.com/kornia/kornia/issues/7179) 裡用來重現問題的圖只有一列，從左到右愈來愈接近白色。

| RGB | 用 `bfloat16` 算出的 HLS 飽和度 |
| --- | --- |
| (255, 250, 250) | 1.25 |
| (255, 252, 252) | 0.75 |
| (255, 254, 254) | 0.00390625 |
| (255, 255, 255) | 0 |

這麼淡的紅色，飽和度應該有多高？

在 HLS 裡，固定亮度和色相，看看顏色還能再濃多少。前三個像素的 R 值都已經是 255，再往紅色那邊推一點就超出範圍了。所以它們雖然愈來愈亮，**飽和度卻都應該接近 1**。直到最後一格變成純白，飽和度才掉到 0。

我在 Windows 上跑了 `rgb_to_hls`，再用 `in_range` 選出飽和度介於 0.9 和 1 的紅色。上面四個數字，一個太大，三個太小，遮罩是 `[0, 0, 0, 0]`。

在飽和度上加一行 `clamp(0, 1)` 呢？遮罩變成 `[1, 0, 0, 0]`。第一個像素回來了。第二個本來就在 0 到 1 之間，`clamp` 根本不會動到它。

## 分子是 3，分母怎麼變成 4？

拿第二個像素來算。RGB 除以 255 再轉成 `bfloat16`，R 是 1，G 和 B 都是 `253/256`。先略過分母裡很小的 `eps`，[Kornia 當時的寫法](https://github.com/kornia/kornia/blob/d0a261095a6fbf94b1b07dd26107ec0fe0a2a254/kornia/color/hls.py#L81-L91)在亮部算的是這個比值。

```text
      maxc - minc
S = -----------------
    2 - (maxc + minc)
```

把 `maxc` 換成 1，分子分母都等於 `1 - minc`。為了看得清楚一點，把兩邊各乘上 256。

```python
import torch

m = torch.tensor(252 / 255, dtype=torch.bfloat16)
print(float((1 - m) * 256))        # 3.0
print(float((2 - (1 + m)) * 256))  # 4.0
```

括號裡的 `1 + m` 應該是 `509/256`。在這個位置，`bfloat16` 能表示的兩個相鄰數是 `508/256` 和 `510/256`。剛好落在正中間，按取偶規則往下捨入到 `508/256`。拿 2 去減，剩下 `4/256`。表格裡的 **0.75 就是這個 3 除以 4**。

第三個像素更巧。`1 + m` 這回往上捨入成 2，分母變成 0。為了避免除以零，Kornia 改用 1 當除數，於是分子的 `1/256` 就這樣成了飽和度。

## 先把 1 減掉

我拿同一批已經捨入到 `bfloat16` 的像素，用 `x.float()` 轉成 `float32` 再跑一次，三個淡紅色就都選到了。轉型補不回先前捨去的位數，但這次連 `509/256` 都存得下。

我和 OpenAI Codex 一起追了這個問題。我在 `main` 上跑了重現程式，Codex 寫了修正和[最初的兩個回歸測試](https://github.com/kornia/kornia/pull/7180/files)。我送出的 [PR #7180](https://github.com/kornia/kornia/pull/7180) 把亮部的分母改成 `1 - ((maxc - 1) + minc)`。這三個像素的 `maxc` 都是 1，第一步就減成了 0。用原來的 `bfloat16` 再跑，遮罩是 `[1, 1, 1, 0]`。

## 有五個像素，原本是對的

RGB 三個數字都在 0 到 255 之間。只看其中的最大值和最小值，把兩者相等的情形也算進去，一共有 32,896 種組合。每組都用 `(最大值, 最小值, 最小值)` 做一個像素。先轉成 `bfloat16`，再用同一批數值以 `float64` 算一次，看看兩張遮罩有幾格不同。

| 算法 | 飽和度超過 1 | 遮罩不同 |
| --- | ---: | ---: |
| 原版 | 63 | 228 |
| 原版加上 `clamp` | 0 | 165 |
| PR 裡的改法 | 0 | 131 |

從 228 減到 131，實際上是修好了 102 格，又多錯了 5 格。其中一格是 `(249, 142, 142)`。參考值約為 0.89916，修正後算出 0.8984375，明明都小於 0.9，為什麼後者會入選？

跟[昨天在 pytest 碰到的事](/blog/zh-tw/2026-12-26-pytest-approx/)很像。這次輪到我寫的門檻被捨入了。[`in_range` 會把我傳進去的 0.9 也轉成 `bfloat16`](https://github.com/kornia/kornia/blob/d0a261095a6fbf94b1b07dd26107ec0fe0a2a254/kornia/filters/in_range.py#L27-L30)。

```python
print(float(torch.tensor(0.9, dtype=torch.bfloat16)))
# 0.8984375
```

下限也算在內。這一格剛好壓線。

## 12 月 31 日補記

[Kornia 把 #7180 合併進了 `main`](https://github.com/kornia/kornia/commit/c5ff67f796351aaa6ebf3f8bc4f8cacc94e3e496)，[原本的 Issue](https://github.com/kornia/kornia/issues/7179) 也關了。看完[維護者的測試結果](https://github.com/kornia/kornia/pull/7180#pullrequestreview-6573901903)，我又回頭看了一次剛才那格壓線的像素。

同樣是 32,896 組，維護者在 CPU 和 MPS 上都看到超出上限的 63 格歸零。不過，遮罩跟參考值不同的格子從 118 格降到 17 格。為什麼我這裡還有 131 格？

差別就在那個 0.9。我把範圍直接傳給 `in_range`，門檻跟著影像一起用 `bfloat16`。維護者用 `float32` 設門檻。剛才的 0.8984375 在我這裡剛好入選，換成後者就落在門檻外了。

合併前，我也照著[討論裡的建議](https://github.com/kornia/kornia/issues/7179#issuecomment-8183859904)補了[互補色測試](https://github.com/kornia/kornia/blob/c5ff67f796351aaa6ebf3f8bc4f8cacc94e3e496/tests/color/test_hls.py#L191-L222)。假設從 1 往下走一格的距離是 `q`，就拿幾乎是白色的 `(1, 1-q, 1-q)` 和幾乎是黑色的 `(0, q, q)` 來比。把 `eps` 也設成 `q`，兩邊的飽和度都得是 `q / (q + q)`，正好一半。灰色則得是 0。

最早那張只有四個像素的圖也留在測試裡。從 `rgb_to_hls` 一路跑到 `in_range`，最後要看到的就是 `[1, 1, 1, 0]`。
