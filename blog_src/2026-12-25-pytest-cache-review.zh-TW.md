---
type: post
title: pytest 的 PR 核准了，PyPy 卻讓我改了測試
date: 2026-12-25
rss_time: 23:17:00+08:00
description: 我想測兩個不同的物件，在程式裡寫了兩次 float("nan")。結果在 PyPy 上，a == b 是 False，a is b 卻是 True。
tags: [開源貢獻, pytest, Python, 軟體測試]
---

[上次寫到最後](/blog/zh-tw/2026-12-20-pytest-fixture-cache/)，我還有一個問題沒解決。兩次分別建出來的 `(1, 2)`，有人希望 pytest 可以共用同一份 fixture。那 `(1,)` 和 `(True,)` 呢？Python 說它們相等，但我想測的偏偏就是裡面的型別。

今天收到[維護者的回覆](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6499787534)。這幾天上游剛好把決定「能不能沿用這份 fixture」和「什麼時候該清掉它」的比較邏輯[放到同一個函式裡](https://github.com/pytest-dev/pytest/pull/15696)。我把 [PR #15665](https://github.com/pytest-dev/pytest/pull/15665) 移到新版的 `main`，也把[最早那三組參數](https://github.com/pytest-dev/pytest/issues/15663)的測試擴大到 13 組。

## 字典裡有兩個地方要看

```python
a = {1: "x"}
b = {True: "x"}

print(a == b)         # True
print(next(iter(a)))  # 1
print(next(iter(b)))  # True
```

這次連字典的值都一模一樣。假如只拿著 `1` 去查另一個字典，照樣找得到 `"x"`。要分得出來，還得把兩邊實際存的鍵拿出來比。而且調換字典的插入順序，結果也應該一樣。

[這次的改法](https://github.com/pytest-dev/pytest/commit/1793c3f1855e327d941833dbb2c6cb22cc2e962e) 先看是不是同一個物件，再比型別。遇到內建的 list、tuple 和 dict，就往裡面逐層比。這樣兩份 `(1, 2)` 仍然可以共用，`([1],)` 和 `([True],)` 也分得開了。還有[另一支 PR 提到的正負零](https://github.com/pytest-dev/pytest/pull/15733)，連型別都相同，得另外看浮點數的符號。

原本的 `083dabb1e` 在 13 組裡有 7 組拿錯參數。改完 13 組都過了。晚上收到 [Ronny 的核准](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6508531270)，他還特別提到字典的插入順序。

## 我寫了兩次，真的是兩個嗎？

為了測「同一個物件可以共用，兩個比較起來不相等的物件不能共用」，我在字典裡放了 NaN。結果 PyPy 那一項沒過。我把問題縮到四行，在本機的 PyPy 3.11.16 跑了一次。

```python
a = float("nan")
b = float("nan")
print(a == b)  # False
print(a is b)  # True
```

偏偏我這次才剛把「是不是同一個物件」放到判斷的第一步。照這個結果，程式當然會在第一步就回傳 `True`。

最後我[只改了測試](https://github.com/pytest-dev/pytest/commit/1fb1f5d97befb9d0250d72c104731d798fec8a8e)，寫了一個 `NeverEqual`，讓它的 `__eq__` 永遠回傳 `False`。要測同一個物件就放兩次同一個實例，要測不同物件就各建一個。[PyPy 這次過了](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160152824539)。

## 同一個測試，兩邊各跑 100 次

Ubuntu 上的完整測試有 5,061 項通過。但 GitHub Actions 上 Python 3.10 的[除錯器測試](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160152824494)在等待子程序輸出結束時逾時。我把這一項單獨拿出來，用四個 worker 在兩個版本各跑了 100 次。

| Python 3.10.22 | 通過 | 逾時 |
| --- | --- | --- |
| 上游 `083dabb1e` | 99 | 1 |
| PR `1fb1f5d97` | 100 | 0 |

單看這張表，很容易以為改完就好了。但我把它跟 fixture 測試放在一起跑時，自己的分支也遇過一次相同的逾時。我把[對照結果貼回 PR](https://github.com/pytest-dev/pytest/pull/15665#issuecomment-8069655503)，請維護者幫忙重跑。

晚上 11 點 27 分，[原本逾時的 Python 3.10 測試重跑後通過了](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160162231733)。這中間我沒有再改程式。[CI 全部通過](https://github.com/pytest-dev/pytest/actions/runs/51803666680)。晚上 11 點 34 分，這支 PR [合併進 pytest 的 `main`](https://github.com/pytest-dev/pytest/commit/b252dc21da10c669486b2ace7b052a6b049b7e4b) 了。
