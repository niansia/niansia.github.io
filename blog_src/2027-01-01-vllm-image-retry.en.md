---
type: post
title: Why did vLLM ask for the same image twice?
date: 2027-01-01
rss_time: 21:19:31+08:00
description: A rejected request contained two images. The engine already had one and had never seen the other. Both entries disappeared from the sender cache.
tags: [open source, vLLM, Code Review, multimodal, Python]
---

I got two HTTP 400s in a row. I was expecting the first one.

I sent vLLM an image with a `uuid`, then sent just the `uuid` to make sure it could reuse the image. That worked. I added `logprobs=true` and `top_logprobs=50`, which exceeded the test server’s limit of 20. There's the first 400.

I took both options out and repeated the request that had just worked. This time vLLM wanted the image back.

```text
Cache miss for image at index 0 but data is not provided.
```

I ran the same sequence with `tiny-random/qwen3-vl` on CPU. The last request returned 200 on `main` at `01fe3ae` and 400 on [vLLM PR #76715](https://github.com/vllm-project/vllm/pull/76715) at `60756f8`.

## What if the request has two images?

The frontend can mark an image as sent while preparing the request. If the request gets rejected before it reaches the engine, the frontend might leave the image data out next time. The engine would be looking for an image it never received. That's the case the PR sets out to fix.

I put both cases in a single request. A (`warm`) had gone through earlier, so this time it came in by UUID alone. B (`fresh`) was new and had its image data with it. I checked the sender's LRU cache after the rejection and after draining the pending invalidations.

| Image | Merge base | PR | What I expected |
| --- | --- | --- | --- |
| A, already at the engine | Kept | Removed | Kept |
| B, new to this request | Kept | Removed | Removed |

[`extract_mm_hashes`](https://github.com/vllm-project/vllm/blob/60756f8e293cd51b2b37ba5b2b5f6482d5701965/vllm/v1/engine/input_processor.py#L55-L72) returns both hashes. By the time you have that list, you can't tell which image was about to make its first trip to the engine.

I tried skipping cache hits that carried no image data. Only `warm` remained in the cache. I got that result with A alone, B alone and both images together.

I attached [both repros and a small diff to my review](https://github.com/vllm-project/vllm/pull/76715#pullrequestreview-6583555895) and asked about putting a hit and a miss in the same test. To pass it, the sender would have to remember A's UUID and still send the pixels for B.
