---
type: post
title: vLLM brought back the second chunk. Where did the first one go?
date: 2026-12-30
rss_time: 00:11:22+08:00
description: Four tokens were already in the CPU cache. Another four made it back. The scheduler still put all nine tokens of B's prompt on the schedule for the next step.
tags: [open source, vLLM, Code Review, KV cache, Python]
---

```text
next step {'id-3': 1, 'id-2': 9}
```

I had to look twice at that `9`. Request B, or `id-2`, had a nine-token prompt. The KV cache for the first eight tokens fit into two chunks of four. The first chunk was already on the CPU. The second had just made it back from the next storage tier.

Why was the scheduler starting B over?

## Four slots should be enough

In the test in [vLLM PR #78809](https://github.com/vllm-project/vllm/pull/78809), A and B each need to bring one chunk back to the CPU. Making room for A could evict the chunk B already had there. The PR lets each promotion see what the other one needs to keep.

I increased the CPU cache from three slots to four and let a third request, C, store a new chunk in the same step. Here's everything that needed to fit.

| Request | Keep on the CPU | Bring in this step |
| --- | --- | --- |
| A | Nothing | First chunk |
| B | First chunk | Second chunk |
| C | Nothing | Newly computed chunk |

At the start of the step, the three slots besides B's first chunk held data none of these requests needed. Evicting those three would have been enough.

## Which write evicted it?

I checked `evicted_keys` as soon as C's `prepare_store()` returned. **B's first chunk was already on the list.** Both promotions were still in the queue.

The [scheduler](https://github.com/vllm-project/vllm/blob/7a45dd7486bff56802c9da31823760c025b8d0e0/vllm/distributed/kv_transfer/kv_connector/v1/offloading/scheduler.py#L2552-L2601) handles C's regular store before `on_schedule_end()`. By the time [the promotion allocator](https://github.com/vllm-project/vllm/blob/7a45dd7486bff56802c9da31823760c025b8d0e0/vllm/v1/kv_offload/tiering/manager.py#L1289-L1313) includes B's first chunk in `extra_protected`, it's gone. Both promotions succeed, but B can't reuse a prefix that starts at the second chunk.

I replayed the step on the CPU with vLLM's scheduler and simulated worker output. Without C, all three chunks for A and B were hits on the next step. Adding C gave me the line at the top of this post with both LRU and ARC. The nine tokens are what the scheduler assigned to B. I didn't run a model on a GPU.

I attached [the test and scheduler replay to my review](https://github.com/vllm-project/vllm/pull/78809#pullrequestreview-6547711322) and asked whether regular stores could account for those pending requests too, or if that would make more sense as a follow-up.
