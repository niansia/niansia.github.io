---
type: post
title: I gave Kornia two images and got the left one back
date: 2027-01-01
rss_time: 22:05:30+08:00
description: Two 16-pixel images overlap by eight pixels. With four matches I got the left image back. A fifth match gave me all 24 pixels. What did that extra point tell RANSAC?
tags: [open source, Kornia, PyTorch, computer vision, RANSAC]
---

```text
4 ransac 16 True
5 ransac 24 False
4 vanilla 24 False
```

I ran [the example from #7272](https://github.com/kornia/kornia/issues/7272) on Kornia's `main`. That first `True` came from calling `torch.equal` on the panorama and the left image. **I sent in two images and got every pixel of the left one back, unchanged.**

Each image was 16 pixels wide. I had the matcher supply the four corners of the overlap directly. Move each point in the right image eight pixels to the right and it lines up with its partner in the left image. That should give me a panorama 24 pixels wide.

All I added for the second line was one more example of the same shift. The point `(3, 8)` on the right matches `(11, 8)` on the left.

## Four points to fit, one more to check

Those four corners determine the homography in this example. The `vanilla` estimator fits it directly, which explains the 24 on the third line.

The default estimator, RANSAC, also has to decide whether to trust the fit. If you use four matches to fit a model and check it against the same four matches, who else agrees with it? [Kornia requires more inliers than the number of points in the sample](https://github.com/kornia/kornia/blob/cc30560c662fa6ff2ec8c095c8d0c072feb883c8/kornia/geometry/ransac.py#L800-L806).

With no consensus, RANSAC returned a zero matrix and an all-false inlier mask. [The stitcher discarded the mask](https://github.com/kornia/kornia/blob/cc30560c662fa6ff2ec8c095c8d0c072feb883c8/kornia/contrib/image_stitching.py#L104-L114) and used the matrix to warp the right image. The call finished without an error. Nothing from the right image made it into the panorama.

## Give it a bad fifth match

Raising the minimum to five would still let both of these cases through.

| Five matches | Fifth match | Result |
| --- | --- | --- |
| The four corners shift eight pixels | Also shifts eight pixels | A 24-pixel panorama |
| The four corners stay put | Pairs `(30, 45)` with `(80, 16)` | No consensus |

[Draft PR #7273](https://github.com/kornia/kornia/pull/7273) leaves RANSAC's decision alone. The stitcher checks the mask before warping and reports which sample failed. In the batch test the second pair of images fails, so the message has to name `sample 1`.

Codex also ran SIFT on two crops of a synthetic texture. All four matches had the same displacement of `(64, 0)`. Before the fix the default stitcher returned the 192-pixel left crop. With `vanilla`, all 256 pixels of the original were there.

I reran the opening example and filed the issue and draft PR. Codex helped find the bug, write the fix and run the tests. All 61 stitcher tests passed on CPU with both PyTorch 2.14.0 and 2.5.1.
