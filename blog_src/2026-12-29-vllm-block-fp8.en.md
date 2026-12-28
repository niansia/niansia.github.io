---
type: post
title: Why did vLLM want just one scale per row?
date: 2026-12-29
rss_time: 00:17:00+08:00
description: My input had 256 values per row and one scale for every 128 values. Two scales seemed about right. What puzzled me was that the number of outputs had a say in it.
tags: [open source, vLLM, FP8, CUTLASS, Triton]
---

```python
assert scale_a.shape[1] == 1
```

This is the first half of the assertion I hit in [vLLM issue #78522](https://github.com/vllm-project/vllm/issues/78522). I kept counting how many scales I owed it and coming up with two.

With block FP8, each group of values gets its own scale. Say the largest magnitude in the first half of a row is 1 and the largest in the second half is 3. Scaling them separately lets both halves use the full range of an eight-bit number.

I had 256 values per row, in groups of 128. Four rows gave me a perfectly reasonable `(4, 2)` array of scales.

Where did that 1 come from?

## Change only the number of outputs

I kept the input width at 256 and tried two values for `N`, the number of outputs of the linear layer. The weights come in blocks of 128 rows. Neither shape fills the second block.

| Outputs | Rows in the last block | CUTLASS eligible? | Divisible by 16? |
| ---: | ---: | --- | --- |
| 130 | 2 | Yes | No |
| 144 | 16 | Yes | Yes |

Outside the stricter SM12x path, the selector accepted both shapes. But just before the matrix multiply, [the wrapper checks again](https://github.com/vllm-project/vllm/blob/7e8f855cd08588859790d3ba0ae602149aad6999/vllm/_custom_ops.py#L823-L829). Both dimensions have to be multiples of 16.

At 130, the wrapper handed the inputs to the generic `triton_scaled_mm`. That's where [the assertion](https://github.com/vllm-project/vllm/blob/7e8f855cd08588859790d3ba0ae602149aad6999/vllm/model_executor/layers/quantization/compressed_tensors/triton_scaled_mm.py#L216-L221) lives. That function takes a single column of scales. vLLM has a separate Triton implementation for block scales, but we never got there.

In [PR #78523](https://github.com/vllm-project/vllm/pull/78523) I added the same divisibility check to the selector. At 130 it can now move on to the next candidate. I kept **144** in the test because a tempting fix, requiring full blocks of 128 on every device, would rule that one out too.

## Getting 3 and 4 to trade places

My first tests asked whether CUTLASS would accept the shape. [Codex pointed out in review](https://github.com/vllm-project/vllm/pull/78523#discussion_r5075753441) that they said nothing about what the model would produce with the replacement kernel.

With Codex's help I [added a tiny, one-layer OPT model](https://github.com/vllm-project/vllm/pull/78523/commits/bbea9c742e9c268b9fdfa3c6bdcf6e13df0652e1). Its weights are set up for one trick. Give it token `3` and it should predict `4`. Give it `4` and it should predict `3`.

Each token has just two nonzero entries in its embedding, 128 positions apart. One has 1 followed by 3, the other 3 followed by 1. Rows 1 and 130 of the first projection's weight matrix pick up those two positions. The next projection swaps them on the way back. Now the answer depends on the very last row of that two-row block.

I tried a few variations with the Triton interpreter on CPU. Each time I fed in `3` and `4` as two separate prompts, in that order.

| What I changed | Next tokens |
| --- | --- |
| Nothing | `[4, 3]` |
| Zeroed the first weight row | `[4, 4]` |
| Zeroed the last weight row | `[3, 3]` |
| Swapped the two activation scales | `[3, 4]` |

As I mentioned in [my reply](https://github.com/vllm-project/vllm/pull/78523#discussion_r5076045773), I simulated the availability of CUTLASS and block Triton locally. The old selector hit the assertion at the top of this post. With the fix, both prompts passed the next-token log probability checks. I haven't run this on a GPU with CUTLASS block FP8 support yet.

The last row of the table is my favorite. Both scales are there. The matrix multiply finishes. If I'd only checked that the model ran, I'd have missed it echoing both numbers right back at me.
