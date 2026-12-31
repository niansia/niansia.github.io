---
type: post
title: A saturation of 1.25 is wrong. Is 0.75?
date: 2026-12-27
rss_time: 00:45:00+08:00
description: Kornia merged the fix on December 31. All three reds are back. So why did my mask still disagree with the reference on 131 pixels when the maintainer counted just 17?
tags: [open source, Kornia, PyTorch, computer vision, bfloat16]
---

The image I used to reproduce [Kornia #7179](https://github.com/kornia/kornia/issues/7179) has just one row. Start with a very pale red and take two small steps toward white. The last pixel is white.

| RGB | HLS saturation in `bfloat16` |
| --- | --- |
| (255, 250, 250) | 1.25 |
| (255, 252, 252) | 0.75 |
| (255, 254, 254) | 0.00390625 |
| (255, 255, 255) | 0 |

How saturated can a red that pale be?

Hold the hue and lightness fixed. How much further toward red can you go? In each of the first three pixels, the red channel is already at 255. Any further and you'd go out of range. So although the pixels get lighter, **all three should have an HLS saturation close to 1**. Only the white pixel should drop to zero.

I ran `rgb_to_hls` on Windows and passed the result to `in_range` to select reds with saturation between 0.9 and 1. One value was too high and three were too low. I got the mask `[0, 0, 0, 0]`.

What if I just put a `clamp(0, 1)` on saturation? The mask became `[1, 0, 0, 0]`. I got the first pixel back. The second was already between 0 and 1, so the clamp left it alone.

## Where did the 4 come from?

Take that second pixel. After dividing by 255 and converting to `bfloat16`, the largest channel value is 1 and the smallest is `253/256`. Leaving out a tiny `eps` in the denominator, [Kornia's calculation](https://github.com/kornia/kornia/blob/d0a261095a6fbf94b1b07dd26107ec0fe0a2a254/kornia/color/hls.py#L81-L91) for a pixel this bright was

```text
      maxc - minc
S = -----------------
    2 - (maxc + minc)
```

Put 1 in for `maxc` and the numerator and denominator both simplify to `1 - minc`. Multiply each by 256 to make the numbers easier to read.

```python
import torch

m = torch.tensor(252 / 255, dtype=torch.bfloat16)
print(float((1 - m) * 256))        # 3.0
print(float((2 - (1 + m)) * 256))  # 4.0
```

The sum inside the parentheses should be `509/256`. That lands exactly halfway between two consecutive values in `bfloat16`, `508/256` and `510/256`. The tie goes to the even significand, so the sum rounds down to `508/256`. Subtract that from 2 and you have `4/256`. **There's the 0.75 in the table. It's 3 divided by 4.**

For the third pixel the sum rounds up to 2. That leaves a denominator of zero. Kornia substitutes 1 to avoid dividing by zero, so the numerator, `1/256`, goes straight through as the saturation.

## Subtract 1 first

I took the pixels I'd already rounded to `bfloat16` and ran the same code with `x.float()`. All three reds showed up. Converting to `float32` couldn't recover any bits I'd lost, but now there was room for `509/256`.

I worked on this with OpenAI Codex. I ran the reproducer on `main`, and Codex wrote the fix and [the first two regression tests](https://github.com/kornia/kornia/pull/7180/files). The [patch I submitted in #7180](https://github.com/kornia/kornia/pull/7180) changes the denominator for bright pixels to `1 - ((maxc - 1) + minc)`. For all three reds, `maxc` is 1, so the first subtraction gives zero. Back in `bfloat16`, the mask came out `[1, 1, 1, 0]`.

## Five pixels the old code got right

There are 32,896 possible pairs of 8-bit channel maxima and minima, including ties. Make one pixel per pair, `(max, min, min)`, and convert them all to `bfloat16`. How often does the mask disagree with one computed in `float64` on those same rounded inputs?

| Calculation | Saturation above 1 | Mask disagreements |
| --- | ---: | ---: |
| Original | 63 | 228 |
| Original with `clamp` | 0 | 165 |
| PR #7180 | 0 | 131 |

Going from 228 to 131 meant fixing 102 pixels and getting five new ones wrong. One of the five was `(249, 142, 142)`. The reference saturation was about 0.89916. The new code gave 0.8984375. Both are below 0.9. How did the second one get in?

[Yesterday I ran into something similar in pytest.](/blog/en/2026-12-26-pytest-approx/) This time it was my threshold that got rounded. [`in_range` converts the 0.9 in my tuple to `bfloat16` too](https://github.com/kornia/kornia/blob/d0a261095a6fbf94b1b07dd26107ec0fe0a2a254/kornia/filters/in_range.py#L27-L30).

```python
print(float(torch.tensor(0.9, dtype=torch.bfloat16)))
# 0.8984375
```

The lower bound is inclusive. That pixel made it in by a tie.

## December 31 update

[Kornia merged #7180 into `main`](https://github.com/kornia/kornia/commit/c5ff67f796351aaa6ebf3f8bc4f8cacc94e3e496) and [closed the issue](https://github.com/kornia/kornia/issues/7179). Reading [the maintainer’s results](https://github.com/kornia/kornia/pull/7180#pullrequestreview-6573901903) sent me back to that last pixel.

Across the same 32,896 pairs, the maintainer saw all 63 out-of-range values disappear on both CPU and MPS. But the mask disagreements went from 118 to 17. Why did I still have 131?

It came down to where we put 0.9. I passed the bounds straight to `in_range`, so they ended up in `bfloat16` along with the image. The maintainer used `float32` thresholds. The very same 0.8984375 that squeezed into my mask falls just short of that cutoff.

Before the merge I added [a test with complementary colors](https://github.com/kornia/kornia/blob/c5ff67f796351aaa6ebf3f8bc4f8cacc94e3e496/tests/color/test_hls.py#L191-L222) following [the discussion on the issue](https://github.com/kornia/kornia/issues/7179#issuecomment-8183859904). Let `q` be the distance from 1 to the next representable number below it. Pair a nearly white pixel `(1, 1-q, 1-q)` with its nearly black complement `(0, q, q)`. Set `eps` to `q` too, and both saturations should be `q / (q + q)`, exactly one half. Gray should still give zero.

The original four pixels made it into the tests too. They go all the way through `rgb_to_hls` and `in_range`, and the last thing the test checks is the mask I wanted in the first place, `[1, 1, 1, 0]`.
