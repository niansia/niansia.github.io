---
type: post
title: My pytest PR got an approval. PyPy caught a bad assumption in my test.
date: 2026-12-25
rss_time: 23:17:00+08:00
description: I needed two distinct objects, so I wrote float("nan") twice. On PyPy, a == b came out False and a is b came out True.
tags: [open source, pytest, Python, testing]
---

I left [the previous post](/blog/en/2026-12-20-pytest-fixture-cache/) with a question. Some people rely on two separately constructed `(1, 2)` tuples sharing a fixture. What about `(1,)` and `(True,)`? Python considers them equal, but the type of the element might be exactly what I'm testing.

[Today's review](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6499787534) pointed me to [a change that had just landed upstream](https://github.com/pytest-dev/pytest/pull/15696). The decisions to reuse a fixture and to tear it down now go through the same comparison function. I rebased [PR #15665](https://github.com/pytest-dev/pytest/pull/15665) on the new `main` and expanded [the original three cases](https://github.com/pytest-dev/pytest/issues/15663) to thirteen.

## Which key did the dictionary keep?

```python
a = {1: "x"}
b = {True: "x"}

print(a == b)         # True
print(next(iter(a)))  # 1
print(next(iter(b)))  # True
```

Even the values are identical here. Looking up `1` in the second dictionary gets me `"x"` just fine. To tell the dictionaries apart, I have to compare the actual keys they stored. And changing the insertion order shouldn't change the answer.

[The new comparison](https://github.com/pytest-dev/pytest/commit/1793c3f1855e327d941833dbb2c6cb22cc2e962e) checks identity first, then type. It works its way into built-in lists, tuples and dictionaries. Two copies of `(1, 2)` can still share a fixture, while `([1],)` and `([True],)` get separate ones. [Another PR](https://github.com/pytest-dev/pytest/pull/15733) turned up a pair with the same type and equal values, `0.0` and `-0.0`. Those need a check for the sign.

On `083dabb1e`, seven of the thirteen cases received the wrong parameter. All thirteen passed after the change. [Ronny approved the PR](https://github.com/pytest-dev/pytest/pull/15665#pullrequestreview-6508531270) this evening and specifically mentioned the dictionary ordering case.

## I wrote it twice. Did I get two objects?

I wanted to test both reusing the very same object and keeping two unequal objects apart. I put NaN inside a dictionary. The test failed on PyPy, so I cut it down to four lines and tried them locally on PyPy 3.11.16.

```python
a = float("nan")
b = float("nan")
print(a == b)  # False
print(a is b)  # True
```

And what had I just put at the top of the comparison function? An identity check. Of course it returned `True` on the first step.

[I changed just the test](https://github.com/pytest-dev/pytest/commit/1fb1f5d97befb9d0250d72c104731d798fec8a8e). I gave a class called `NeverEqual` an `__eq__` method that always returns `False`. Now I can pass the same instance twice in one case and construct two separate instances in the other. [PyPy passed](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160152824539).

## A hundred runs on each branch

The full local run on Ubuntu had 5,061 passing tests. On GitHub Actions, [a Python 3.10 debugger test](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160152824494) timed out waiting for EOF from a child process. I ran just that test a hundred times on each revision with four workers.

| Python 3.10.22 | Passed | Timed out |
| --- | --- | --- |
| Upstream `083dabb1e` | 99 | 1 |
| PR `1fb1f5d97` | 100 | 0 |

That table alone makes it look as though the timeout went away. But I'd also seen it once on my branch when I ran the debugger test alongside the fixture tests. I [posted the comparison](https://github.com/pytest-dev/pytest/pull/15665#issuecomment-8069655503) and asked for a rerun.

At 11:27 p.m. in Taipei, [the same Python 3.10 job passed on the rerun](https://github.com/pytest-dev/pytest/actions/runs/51803666680/job/160162231733). I hadn't changed any code in between. With [CI green](https://github.com/pytest-dev/pytest/actions/runs/51803666680), [the patch landed on pytest's `main`](https://github.com/pytest-dev/pytest/commit/b252dc21da10c669486b2ace7b052a6b049b7e4b) at 11:34 p.m.
