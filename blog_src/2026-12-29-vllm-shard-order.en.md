---
type: post
title: I renamed a file and vLLM stopped loading the checkpoint
date: 2026-12-29
rss_time: 23:42:34+08:00
description: The file I renamed contained one tensor. It had a different name from the weight that showed up twice in the loader output.
tags: [open source, vLLM, Code Review, safetensors, Python]
---

The only number in `aaa.safetensors` was `3.0`. Both copies of the weight I was looking for were in the other two files.

In [vLLM issue #73786](https://github.com/vllm-project/vllm/issues/73786), two shards contained a weight with the same name. The copy full of zeros loaded last. The model finished loading and the problem showed up during generation. [PR #78573](https://github.com/vllm-project/vllm/pull/78573) picks up [#54230](https://github.com/vllm-project/vllm/pull/54230) and checks individual tensors against the checkpoint's `weight_map`.

I made each tensor small enough to print as a single number.

| File | Contents | What the index assigns to it |
| --- | --- | --- |
| `model-1.safetensors` | `main.weight = 1.0` | `main.weight` |
| `model-2.safetensors` | `main.weight = 0.0`, `ple.weight = 2.0` | `ple.weight` |
| `aaa.safetensors` | `extra.weight = 3.0` | No entry |

## How did the third file get in?

With the default file selection I got just `1.0` and `2.0`, exactly as the index specified.

Some models supply their own filename patterns. I borrowed [the one from HYV4DFlyForCausalLM](https://github.com/vllm-project/vllm/blob/87c9dfc20d6b57b89ade4acef1a2a44b430b3f3e/vllm/models/hy_v4/nvidia/dfly.py#L519-L524) and set `allow_patterns_overrides=["*.safetensors"]` on the source. All three files matched.

In my test directory, `glob` returned `aaa.safetensors` first. Here's what the loader yielded, in order.

```text
extra.weight  3.0
main.weight   1.0
main.weight   0.0
ple.weight    2.0
```

I renamed `aaa.safetensors` to `zzz.safetensors`. It came last this time. The loader stopped when it got there.

```text
ValueError: Safetensors shard 'zzz.safetensors' is not present in the checkpoint index
```

## Two ways out of the loop

The [loop that decides whether to filter tensors](https://github.com/vllm-project/vllm/blob/87c9dfc20d6b57b89ade4acef1a2a44b430b3f3e/vllm/model_executor/model_loader/weight_utils.py#L644-L653) returns `None` as soon as it finds a file outside the index. That turns off filtering for both indexed shards too.

If the loop reaches the second shard before the unlisted file, it spots the extra copy of `main.weight` and returns the entire lookup table. Now the loader expects an entry for every file, including the third one.

Renaming a file won't necessarily move it on another filesystem. So I ran a second check that **kept all three filenames and changed only the order returned by `glob`**. Both `lazy` and `eager` loading reproduced the same two outcomes.

I attached [both scripts and their output to my review](https://github.com/vllm-project/vllm/pull/78573#pullrequestreview-6547315216) and asked about filtering the two indexed shards while loading the extra file as is. Where the `3.0` shows up shouldn't decide whether the `0.0` gets through.
