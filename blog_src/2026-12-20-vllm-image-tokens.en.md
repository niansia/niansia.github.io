---
type: post
title: Why can vLLM read an image token but not score it?
date: 2026-12-20
rss_time: 01:04:00+08:00
description: One image took up four slots in a vLLM prompt. In AstrBot, six images kept a text model from ever seeing a question about 2 + 2.
tags: [open source, vLLM, AstrBot, ARM64]
---

In the prompt `hello <image> world`, the word I kept coming back to was `world`.

Dropping the image from the list of scores would get the code running again. But try lining up those scores with the original prompt. By the time you get to `world`, you're four slots off.

## Image number 32

The tiny LLaVA model in [the vLLM reproducer](https://github.com/vllm-project/vllm/issues/75852) expands that prompt to `[3, 32, 32, 32, 32, 4]`. The two words sit at either end. All four slots in the middle belong to one image.

With `prompt_logprobs` enabled, you can ask how likely each token in the prompt was given what came before it. This model accepts 32 as an image placeholder on the way in. On the way out, it has 32 columns of scores, numbered 0 through 31. When the standalone CPU runner asks `gather` for column 32, it goes out of bounds.

What if we just change 32 to 31? The lookup works, but now the image has someone else's score.

In [PR #75855](https://github.com/vllm-project/vllm/pull/75855), I followed the convention the GPU worker already uses. The lookup gets an in-range index. The result gets the original ID back. All four image slots keep ID 32, with a score of `-inf` and a rank of 33, behind every token the model can produce. That leaves `world` in the sixth slot and the top candidates at each position intact.

I could reproduce the error by calling the scorer directly on x86. The default runner there takes a different path, so I also checked which runner was active on [an ARM64 machine without Triton](https://github.com/niansia/vllm/actions/runs/50507985734/job/155845725508). It was the standalone CPU runner. The new regression test failed before the patch. With the patch, all 12 CPU scoring tests and the LLaVA test with chunked prefill passed. Turning prompt logprobs on and off produced identical generated tokens.

**December 21 update.** [A suggestion on the issue](https://github.com/vllm-project/vllm/issues/75852#issuecomment-7888496379) was to mask the out-of-range IDs and put `None` or `0.0` in those slots. There's a trap in that second choice. A log probability of zero means a probability of one. It would look as though the model were certain to produce a token it can't output. The patch follows the [GPU convention](https://github.com/vllm-project/vllm/pull/66083) in both raw logits and log probability modes, marking the target with `-inf` and keeping its ID and position.

## Six images and two identical estimates

The previous evening, I was [testing fallback models in AstrBot](https://github.com/AstrBotDevs/AstrBot/issues/12049). I put six images in the conversation history and asked `What is 2+2?`. When the primary model failed, AstrBot skipped both backups. Each had a limit of 4,096 tokens. The log showed exactly the same estimate for both, 4,598.

One of those models only takes text. I raised its limit long enough to see what actually reached it. All six images had turned into `[Image]` placeholders. The same counter put the entire request at **20 tokens**.

In [PR #12050](https://github.com/AstrBotDevs/AstrBot/pull/12050), AstrBot converts the messages to the format each fallback accepts before estimating their length. In the test, the vision model still exceeds its limit. The text model gets one call. All six images are still in the original conversation.

The two checks I'd keep are the ones that look past the image itself. Does the next word still line up with its score? After a text model takes over, are the images still there for the next turn? Both bugs could slip past a test that only checked whether the request finished.

As of December 20, both pull requests are open for review.
