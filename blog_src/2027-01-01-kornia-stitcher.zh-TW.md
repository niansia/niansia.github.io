---
type: post
title: 拼完兩張圖，Kornia 只還我左邊那張
date: 2027-01-01
rss_time: 22:05:30+08:00
description: 兩張圖各寬 16 像素，重疊 8 像素。同一個平移，給四組配對只拿回左圖，多給一組就拼出完整的 24 像素。第五組點到底多告訴了 RANSAC 什麼？
tags: [開源貢獻, Kornia, PyTorch, 電腦視覺, RANSAC]
---

```text
4 ransac 16 True
5 ransac 24 False
4 vanilla 24 False
```

我在 Kornia 的 `main` 上跑了 [#7272 的範例](https://github.com/kornia/kornia/issues/7272)。第一行最後那個 `True`，是我拿拼接結果跟左圖做 `torch.equal` 得到的。**兩張圖送進去，回來的每個像素都跟左圖一樣。**

測試裡的兩張圖各寬 16 像素。我讓配對器直接給出重疊區域的四個角，右圖的點往右移 8 像素，就會對上左圖的點。拼完應該有 24 像素寬。

第二次多給的那一對點，也只說了同一件事。右圖的 `(3, 8)` 對上左圖的 `(11, 8)`。

## 四個點用來算，第五個點用來驗算

在這個例子裡，四個角就能決定兩張圖之間的投影變換。選 `vanilla`，用這四對點直接算，就得到第三行的 24。

預設的 RANSAC 還要判斷這個變換值不值得信。拿四對點去算，再拿原來那四對點驗算，就算全對，也沒有別的配對能替這個結果作證。所以 [Kornia 要求支持模型的點數多於抽樣用的點數](https://github.com/kornia/kornia/blob/cc30560c662fa6ff2ec8c095c8d0c072feb883c8/kornia/geometry/ransac.py#L800-L806)。

這次找不到共識，RANSAC 回傳一個全零矩陣，還有一份全部為 `False` 的遮罩。[拼接器把遮罩丟了](https://github.com/kornia/kornia/blob/cc30560c662fa6ff2ec8c095c8d0c072feb883c8/kornia/contrib/image_stitching.py#L104-L114)，繼續拿那個矩陣去變換右圖。最後右圖一個像素也沒留下，整個呼叫卻順利結束。

## 把第五個點放錯地方

如果把最低配對數改成五，下面這兩種情形還是分不出來。

| 五組配對 | 第五組點 | 拼接結果 |
| --- | --- | --- |
| 整張圖平移 8 像素 | 也平移 8 像素 | 拼出 24 像素寬的全景 |
| 四個角都在原位 | 把 `(30, 45)` 配到 `(80, 16)` | 找不到共識 |

[Draft PR #7273](https://github.com/kornia/kornia/pull/7273) 保留了 RANSAC 的判斷。拼接器現在會先看遮罩，找不到共識就停下來，告訴呼叫端是哪一筆失敗。批次測試把失敗的那一對圖放在第二筆，錯誤訊息得明確寫出 `sample 1`。

Codex 也用 SIFT 跑了兩張從合成紋理裁下來的圖。四組配對的位移都是 `(64, 0)`。修正前，預設拼接器把寬 192 像素的左圖還了回來。換成 `vanilla`，原來的 256 像素都在。

我親自重跑了開頭的例子，並送出 Issue 和 Draft PR。Codex 協助找出問題、撰寫修正和測試。在 PyTorch 2.14.0 和 2.5.1 上，61 項拼接測試都在 CPU 上通過了。
