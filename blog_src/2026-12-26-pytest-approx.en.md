---
type: post
title: I patched pytest. Still 1 failed, 1 passed
date: 2026-12-26
rss_time: 20:16:00+08:00
description: I converted a NumPy 1.0 to a Python 1.0 and a passing test failed. The number getting rounded was on the other side of the comparison.
tags: [open source, pytest, NumPy, Python, testing]
---

[Last time I worked on pytest](/blog/en/2026-12-20-pytest-fixture-cache/), I was hoping to see `2 failed, 1 passed`. This time I couldn't even tell which version I'd run from the last line of output.

I saved these two tests as `test_two.py` and ran `python -m pytest -q test_two.py` once with pytest 9.2.0 and once on my branch.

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

Both runs ended with **1 failed, 1 passed**. Further up, the dot had moved.

| NumPy 2.5.5 | pytest output | Failing test |
| --- | --- | --- |
| pytest 9.2.0 | `.F` | `test_inside` |
| With the patch | `F.` | `test_outside` |

The dot marks a passing test. In the first test, the difference is about `0.0004`. The default tolerance for `pytest.approx(1.0004)` is just `0.0000010004`. How did a test pass with a difference nearly 400 times that large? And why did the second one fail? The difference there is a little bigger, about `0.0006`, but I'd allowed `0.0007`.

## Converting 1.0 to 1.0

The pair I posted in [issue #15767](https://github.com/pytest-dev/pytest/issues/15767) is simpler. On pytest 9.2.0 I kept `1.0004` on the right both times. On the second try I took the only element out of the array and converted it to a Python `float`.

```python
actual = np.array([1.0], np.float16)
as_float = float(actual[0])
target = approx(1.0004)

print(actual == target)    # True
print(as_float == target)  # False
```

A `float16` can represent `1.0` exactly. The value on the left hadn't changed at all. So which number was getting rounded?

I took pytest out of the picture and tried one comparison and two subtractions.

```pycon
>>> print(value == 1.0004)
True
>>> float(1.0004 - value)
0.0
>>> float(1.0006 - value)
0.0009765625
```

Under [NumPy 2's promotion rules](https://numpy.org/doc/stable/reference/arrays.promotion.html#detailed-behavior-of-python-scalars), the Python float in each of these expressions gets rounded to `float16` precision. The very next `float16` above `1.0` is `1.0009765625`.

Halfway between them is **1.00048828125**. My two expected values landed on opposite sides of that midpoint. `1.0004` rounds down to `1.0` and the difference disappears. `1.0006` rounds up, putting the difference well outside my tolerance of `0.0007`.

Converting the `1.0` on the left to a Python `float` saved the extra digits on the right.

## What if I skip the equality check?

`approx` checks for equality first. If the two numbers compare equal, it returns `True` without ever calculating the tolerance. Even if I skip that check, I still have to evaluate `1.0004 - value`. We just saw what that gives me. Zero.

I worked with OpenAI Codex to reproduce both cases. In [PR #15769](https://github.com/pytest-dev/pytest/pull/15769) I used `.item()` to get a Python number from a `float16`, `float32` or `complex64` before doing the arithmetic. I had to do this on both sides. Putting the `np.float16(1)` inside `approx()` triggers the same bug. The relative tolerance and the differences printed in a failure report need the same precision too.

The tip of `main` when I started was `b252dc21d`, the very commit that landed [my fixture cache fix](/blog/en/2026-12-25-pytest-cache-review/) the night before. [All three new tests](https://github.com/pytest-dev/pytest/pull/15769/files) failed on that revision. With the patch and NumPy 2.5.5, all 208 tests in `testing/python/approx.py` passed on both Windows and Ubuntu under WSL.

So how do I put `test_outside` into pytest's own test suite? I went back to the array from the issue and swapped `==` for `!=`.

```python
assert actual != approx(1.0004)
```

If pytest ever lets the original `==` pass again, this line will fail.
