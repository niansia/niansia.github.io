---
type: post
title: pytest 順著跑全過，倒著跑全錯
date: 2026-12-20
rss_time: 01:51:00+08:00
description: 只跑 True 這一筆，測試就失敗。把整數 1 排在它前面，它居然過了。我在測試裡多印了一行，才看見 pytest 實際傳了什麼進來。
tags: [開源貢獻, pytest, Python, 軟體測試]
---

這次修完 bug，我想在終端機裡看到的是 **2 failed, 1 passed**。

我寫了一個只讓整數通過的測試，分別餵它 `1`、`True` 和 `1.0`。這裡刻意用 `type(value) is int`。在 Python 裡，`bool` 是 `int` 的子類別，換成 `isinstance(value, int)` 就會連 `True` 也放行。

```python
# test_values.py
import pytest


@pytest.mark.parametrize("value", [1, True, 1.0], scope="module")
def test_int_only(value):
    print(repr(value), type(value).__name__)
    assert type(value) is int
```

在 pytest 9.2.0 上跑 `python -m pytest -s -v --tb=no test_values.py`，把輸出裡的檔名和路徑省掉，剩下這幾行。

```text
test_int_only[1]     1 int
test_int_only[True]  1 int
test_int_only[1.0]   1 int
3 passed
```

## 第二行的 True 去哪了？

左邊的方括號是 pytest 給測試取的名字。右邊是我在函式裡印出來的值和型別。看名字，三筆都測到了。看右邊，**連第二筆拿到的都是整數 1**。

把參數順序反過來，改成 `[1.0, True, 1]`，讓浮點數先跑。這次連最後那個理應通過的 `1` 都失敗了。

```text
test_int_only[1.0]   1.0 float
test_int_only[True]  1.0 float
test_int_only[1]     1.0 float
3 failed
```

如果只跑中間那筆，印出來的又是 `True bool`。拿掉 `scope="module"`，三筆一起跑也都拿得到原來的值。上一筆測試到底留下了什麼，讓下一筆跟著變了？

## 相等的兩個值，能不能共用同一份結果？

pytest 用 fixture 幫測試準備資料。假設同一份檔案裡有十個測試都需要同一個資料庫，讓它們共用一次初始化，就能省下重建九次的時間。這裡雖然沒寫 `@pytest.fixture`，pytest 在內部也用這套機制處理直接傳入的參數。

問題出在決定能不能沿用上一次的結果。在 Python 裡，`1 == True == 1.0` 成立。第一筆把整數存進快取，接下來兩筆的參數跟它比起來都相等，於是都拿回了那個整數。

我把[重現案例](https://github.com/pytest-dev/pytest/issues/15663)拿去跑不同版本。8.2.2 會抓到兩個失敗，8.3.0 開始卻全過了。繼續往回找，讀到 [#12600](https://github.com/pytest-dev/pytest/pull/12600)，才發現直接改用 `is` 也有代價。兩個分別建立、內容相同的 list，原本可以共用一次準備好的資料，改完就得做兩次。

## 讓測試通過的另一種寫法

pytest 在[安排測試順序](https://github.com/pytest-dev/pytest/pull/14746)時，已經會把這三個值分開。我在 [PR #15665](https://github.com/pytest-dev/pytest/pull/15665) 裡把同樣的判斷加到實際取用快取的地方。先看兩個鍵的型別是否相同，再比較它們的值。這只檢查最外層，所以 `[1]` 和 `[True]` 仍然照 Python 的 list 規則比較。

修正後，順著跑、倒著跑，都只有整數那一筆通過。至於放進 pytest 的回歸測試，我給每個值配上它應該有的型別。

```python
@pytest.mark.parametrize(
    "value, expected_type",
    [(1, int), (True, bool), (1.0, float)],
    scope="module",
)
def test_value(value, expected_type):
    assert type(value) is expected_type
```

這回我才想看到 `3 passed`。同樣是三個綠燈，現在就算只把第二筆的 `True` 偷換成 `1`，測試也會立刻抓到。

12 月 20 日，我第一次向 pytest 送出了 PR。

**當晚補記**　[維護者確認了這個問題](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7873792750)，還提到一個很容易漏掉的例子。把整數和布林值各放進一個 tuple 裡會怎樣？我試了 `(1,)` 和 `(True,)`，第二筆果然又拿到了 `(1,)`。兩個參數的外層型別都是 tuple，這次的修正分不開它們。我在[原討論裡追問](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7887182592)，這個例子是否值得另開一題。

## 12 月 21 日，替兩筆測試取個名字

[Ronny 建議做個小實驗](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7892694380)，也提到他平常會仔細指定測試 ID。那就把這兩筆分別叫做 `int` 和 `bool`，看看名字不同，拿到的值會不會也不同。

```python
import pytest


@pytest.mark.parametrize(
    "value", [(1,), (True,)], ids=["int", "bool"], scope="module"
)
def test_value(value, request):
    expected = request.node.callspec.params["value"]
    print("collected", repr(expected), "received", repr(value))
    assert type(value[0]) is type(expected[0])
```

把參數和對應的 ID 一起反過來跑，兩次各有一筆失敗。把失敗的那一行排在一起看就很清楚了。

```text
test_value[bool] collected (True,) received (1,)
test_value[int]  collected (1,)    received (True,)
```

兩次都是第二筆拿到了第一筆的值。指定 ID 讓人一眼看出是哪筆測試，卻沒改變快取的判斷。拿掉 `scope="module"`，兩種順序就都通過了。

這組對照在 pytest 9.2.0 和 [#15665 的第一版](https://github.com/pytest-dev/pytest/commit/615f2487a15b2aad02b0eb7fe76361e363fb4a8c) 上結果相同。直接傳 `1` 和 `True` 時，修正後已經分得開。可是[有人正需要兩個分別建立的 `(1, 2)` 共用同一份 fixture](https://github.com/pytest-dev/pytest/issues/8281#issuecomment-5046122086)。要分開 `(1,)` 和 `(True,)`，又保留前一種用法，該怎麼定義「相同」？

**12 月 25 日補記**　後來我把比較做到容器裡面，逐層檢查型別，這兩種用法都保住了。維護者[核准了這支 PR](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6508531270)。當晚，這份修正也[合併進了 pytest 的 `main`](https://github.com/pytest-dev/pytest/commit/b252dc21da10c669486b2ace7b052a6b049b7e4b)。後續寫在[〈pytest 的 PR 核准了，PyPy 卻讓我改了測試〉](/blog/zh-tw/2026-12-25-pytest-cache-review/)。
