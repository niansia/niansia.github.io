---
type: post
title: Three pytest cases passed. I ran them backwards and all three failed.
date: 2026-12-20
rss_time: 01:51:00+08:00
description: The case labeled True failed on its own and passed if I ran it after 1. A print statement showed me what actually reached the test.
tags: [open source, pytest, Python, testing]
---

For once, the line I wanted to see after fixing a bug was **2 failed, 1 passed**.

I wrote a test that should pass only for integers and gave it `1`, `True` and `1.0`. The exact type check matters here. Python's `bool` is a subclass of `int`, so `isinstance(value, int)` would let `True` through.

```python
# test_values.py
import pytest


@pytest.mark.parametrize("value", [1, True, 1.0], scope="module")
def test_int_only(value):
    print(repr(value), type(value).__name__)
    assert type(value) is int
```

I ran `python -m pytest -s -v --tb=no test_values.py` with pytest 9.2.0. Here's the output with the file names and a little noise trimmed away.

```text
test_int_only[1]     1 int
test_int_only[True]  1 int
test_int_only[1.0]   1 int
3 passed
```

## What happened to True?

On the left, in brackets, is the ID pytest gave each case. On the right is what the function printed. Going by the IDs, I'd tested three different inputs. Going by the printout, **I'd tested the integer 1 three times**.

I reversed the parameters to `[1.0, True, 1]` so the float ran first. This time even the integer case failed.

```text
test_int_only[1.0]   1.0 float
test_int_only[True]  1.0 float
test_int_only[1]     1.0 float
3 failed
```

Run just the middle case and it prints `True bool` again. Drop `scope="module"` and all three cases get their own values in a single run. What had the first case left behind for the next two?

## When is it safe to reuse a value?

A fixture prepares something a test needs. If ten tests in a module need the same database, sharing a fixture can save nine trips through setup. There's no `@pytest.fixture` in the example above, but pytest uses the same machinery to pass parameters directly to a test.

The interesting part is how pytest decides whether it can reuse the cached result. In Python, `1 == True == 1.0`. Once the first case put an integer in the cache, both of the other keys compared equal to it. Both cases got the integer back.

I tried [the same example](https://github.com/pytest-dev/pytest/issues/15663) on older releases. It caught two failures on 8.2.2 and passed all three cases on 8.3.0. Tracking the change down to [#12600](https://github.com/pytest-dev/pytest/pull/12600) explained why switching to `is` would cause trouble. Two separately created lists with the same contents can share a fixture. Requiring the very same list object would make pytest set it up twice.

## A different way to get three passes

When pytest [orders the tests](https://github.com/pytest-dev/pytest/pull/14746), it already keeps these three values apart. In [PR #15665](https://github.com/pytest-dev/pytest/pull/15665) I applied the same rule at lookup time. Check that the cache keys have the same type before comparing their values. This only checks the outer type, so `[1]` and `[True]` still compare the way lists normally do.

With the patch, only the integer case passes, whichever way I run the file. For the regression test in pytest itself, I paired each value with its expected type.

```python
@pytest.mark.parametrize(
    "value, expected_type",
    [(1, int), (True, bool), (1.0, float)],
    scope="module",
)
def test_value(value, expected_type):
    assert type(value) is expected_type
```

Now I'm happy to see `3 passed`. If the cache ever hands the second case an integer in place of `True` again, that single assertion will catch it.

I opened my first pull request to pytest on December 20.

**Later that evening** — [A maintainer confirmed the bug](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7873792750) and pointed out a case I'd missed. What if each value sits inside a tuple? I tried `(1,)` and `(True,)`. The second case got `(1,)` again. Both outer types are tuples, so the check in this patch can't tell them apart. I [asked in the original thread](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7887182592) whether that deserves a separate issue.

## December 21 update — Giving the two cases names

[Ronny suggested a small experiment](https://github.com/pytest-dev/pytest/issues/15663#issuecomment-7892694380) and mentioned that he takes care to give his tests IDs. Would naming the two cases `int` and `bool` help keep their values apart?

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

Each run had one failure. Here are the two failing lines, first in the order above, then with both the values and their IDs reversed.

```text
test_value[bool] collected (True,) received (1,)
test_value[int]  collected (1,)    received (True,)
```

The second case got the first case's value both times. The IDs made it easy to see which case failed. They didn't change the cache lookup. Dropping `scope="module"` let both cases pass in either order.

The tuples behaved the same way on pytest 9.2.0 and [the first version of #15665](https://github.com/pytest-dev/pytest/commit/615f2487a15b2aad02b0eb7fe76361e363fb4a8c). The patch does keep `1` and `True` apart when passed directly. But [an earlier issue](https://github.com/pytest-dev/pytest/issues/8281#issuecomment-5046122086) makes a good case for sharing a fixture between two separately created `(1, 2)` tuples. What should count as “the same” if we want to keep that behavior and still tell `(1,)` from `(True,)`?

**December 25 update** Checking types inside containers let me keep both behaviors. [The maintainer approved the PR](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6508531270) and [the patch landed on `main`](https://github.com/pytest-dev/pytest/commit/b252dc21da10c669486b2ace7b052a6b049b7e4b) that evening. I wrote about [the new comparison and the assumption PyPy caught in my test](/blog/en/2026-12-25-pytest-cache-review/).
