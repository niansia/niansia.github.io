---
type: post
title: 改完 pytest，還是 1 failed, 1 passed
date: 2026-12-26
rss_time: 20:16:00+08:00
description: 我把 NumPy 的 1.0 轉成 Python 的 1.0，測試就失敗了。被捨入的是等號另一邊的 1.0004。
tags: [開源貢獻, pytest, NumPy, Python, 軟體測試]
---

[上次修 pytest](/blog/zh-tw/2026-12-20-pytest-fixture-cache/)，我想看到的是 `2 failed, 1 passed`。這次光看最後一行，連我自己都分不出來跑的是哪一版。

我把下面這兩個測試存成 `test_two.py`，用 `python -m pytest -q test_two.py` 分別在 pytest 9.2.0 和我的修正分支上跑了一次。

```python
import numpy as np
from pytest import approx

value = np.float16(1)


def test_outside():
    assert value == approx(1.0004)


def test_inside():
    assert value == approx(
        1.0006, abs=0.0007
    )
```

兩次都是 **1 failed, 1 passed**。往上看，句點換了一邊。

| NumPy 2.5.5 | pytest 的輸出 | 失敗的測試 |
| --- | --- | --- |
| pytest 9.2.0 | `.F` | `test_inside` |
| 套用修正後 | `F.` | `test_outside` |

句點代表通過。第一個測試差了大約 `0.0004`，而 `pytest.approx(1.0004)` 預設只容許差 `0.0000010004`。差距將近容許誤差的 400 倍，竟然過了。第二個差得更多，約 `0.0006`，但我明明放寬到 `0.0007` 了，怎麼反而沒過？

## 把 1.0 轉成 1.0

我在 [Issue #15767](https://github.com/pytest-dev/pytest/issues/15767) 裡放的那組對照更簡單。在 pytest 9.2.0 上，兩次都跟 `1.0004` 比，第二次把陣列裡唯一的數字拿出來，轉成 Python 的 `float`。

```python
actual = np.array([1.0], np.float16)
as_float = float(actual[0])
target = approx(1.0004)

print(actual == target)    # True
print(as_float == target)  # False
```

`float16` 裝得下完整的 `1.0`。轉型前後，左邊的值一點也沒變。那究竟是哪個數字被捨入了？

我把 pytest 拿掉，只留下一次比較和兩次減法。

```pycon
>>> print(value == 1.0004)
True
>>> float(1.0004 - value)
0.0
>>> float(1.0006 - value)
0.0009765625
```

照 [NumPy 2 的型別提升規則](https://numpy.org/doc/stable/reference/arrays.promotion.html#detailed-behavior-of-python-scalars)，這裡的 Python 浮點數會先被捨入到 `float16` 的精度。`1.0` 往上數，下一個能用 `float16` 表示的數已經是 `1.0009765625`。

兩個數的中點是 **1.00048828125**。我挑的兩個預期值剛好分居兩側。`1.0004` 往下捨入成 `1.0`，差值就消失了。`1.0006` 往上捨入，算出來的差值一下子就超過了我給的 `0.0007`。

所以，把左邊的 `1.0` 轉成 Python 的 `float`，保住的是右邊那幾位小數。

## 少做一次比較也沒用

`approx` 會先看兩邊是不是相等。相等就直接回傳 `True`，連容許誤差都不用算。假如把這一步拿掉呢？上面那行 `1.0004 - value` 已經算給我看了，差值還是零。

我和 OpenAI Codex 一起重現了這兩種誤判。在 [PR #15769](https://github.com/pytest-dev/pytest/pull/15769) 裡，我用 `.item()` 把 `float16`、`float32` 和 `complex64` 轉成 Python 的數值再算。兩邊都得處理，因為把 `np.float16(1)` 寫進 `approx()` 裡，也會遇到同樣的問題。算相對容許誤差和印出失敗訊息裡的差值時，也得用同樣的精度。

這次拿來對照的 `main` 剛好是 `b252dc21d`，也就是昨晚[那支 fixture 快取的 PR](/blog/zh-tw/2026-12-25-pytest-cache-review/) 合併後的版本。[新增的三個測試](https://github.com/pytest-dev/pytest/pull/15769/commits/1ee159680db1c77672eddf5d3f1cad9f361ff847)在這一版上全都失敗。套用修正後，用 NumPy 2.5.5 在 Windows 和 WSL 裡的 Ubuntu 各跑一次，`testing/python/approx.py` 的 208 項測試都通過了。

開頭的 `test_outside` 要怎麼放進 pytest 自己的測試裡？拿回 Issue 裡的陣列，把原本的 `==` 換成 `!=`。

```python
assert actual != approx(1.0004)
```

這樣哪天 pytest 又讓原本那行 `==` 通過，這一行就會失敗。

## 12 月 27 日補記

[shihchengwei-lab 在 PR 裡留了一個例子](https://github.com/pytest-dev/pytest/pull/15769#issuecomment-8112839713)。這回 `==` 該失敗，也確實失敗了。往下讀兩行，pytest 卻說兩個數差了零。

```python
actual = np.array(1.0, dtype=np.float16)
expected = np.array(1 + 2**-12)
assert actual == approx(expected)
```

```text
Max absolute difference: 0.0
Max relative difference: 0.0
```

跟前面的 `np.array([1.0], np.float16)` 比，這裡少了一對中括號。陣列裡還是只有一個數，取出它的索引卻從 `(0,)` 變成了 `()`。印失敗訊息時，pytest 會照著索引逐層取值。碰到空的 `()`，迴圈一次也沒跑，整個零維陣列就這樣原封不動地拿去做減法了。

我[改用 NumPy 自己的索引](https://github.com/pytest-dev/pytest/pull/15769/commits/53a544262a8a557f15571e346502474a603765c5)。`actual[()]` 取出來的是 `float16`，前面寫的 `.item()` 終於用得上了。[把等號兩邊對調再跑一次](https://github.com/pytest-dev/pytest/pull/15769#issuecomment-8119922345)，兩次印出的絕對差和相對差都是 `0.000244140625`。

這次光把 `==` 換成 `!=`，改之前就會過。所以新加的測試還得核對那兩行。用 NumPy 2.5.5 在 Windows 上重跑，這回是 209 項全過。
