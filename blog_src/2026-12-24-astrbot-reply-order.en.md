---
type: post
title: I asked A first. Why did AstrBot answer B first?
date: 2026-12-24
rss_time: 11:02:00+08:00
description: I turned off streaming and split replies. Each question got one voice message, and the second still arrived three seconds early. How soon could the model start on B if I wanted A to arrive first?
tags: [open source, AstrBot, Python, asyncio]
---

I asked AstrBot for four sentences in reply to A and just one for B. I waited until the model had finished writing A and the speech synthesizer had started before I sent B.

| Elapsed time | What happened in one private chat |
| --- | --- |
| 0.00 s | I sent A |
| 0.77 s | I sent B while A was being converted to speech |
| 2.56 s | I received the voice message for B |
| 5.61 s | I received the voice message for A |

Someone had already reported [pieces of two answers arriving interleaved](https://github.com/AstrBotDevs/AstrBot/issues/10722). I turned off both streaming and segmented replies so each question would get a single voice message. B still arrived 3.05 seconds ahead of A.

I ran this locally on Windows 11 with Python 3.13.13. I simulated the model, the speech service and a OneBot v11 client without connecting to QQ. The speech service took longer for longer text, so I could reliably get B ready first. I attached the script and the run log to [issue #12173](https://github.com/AstrBotDevs/AstrBot/issues/12173).

## How soon can the model start on B?

When I started working on this on December 23, the row I kept coming back to was 0.77 seconds. The model had already finished writing A. Making it wait until 5.61 seconds to start on B would cost nearly five seconds in this run.

In [PR #12174](https://github.com/AstrBotDevs/AstrBot/pull/12174), which I opened the next morning, the built-in agent takes a place in the delivery queue for that chat as soon as it submits a turn. The model can work on B while A is being converted to speech. Even if B is ready first, it waits for A to finish sending. Other chats can send independently.

I tried segmented replies and the streaming fallback separately. Each letter below is a message the client received. In the last two runs, A had four parts and B had three.

| Mode | Before (`f20d7008a`) | After |
| --- | --- | --- |
| Speech only | `BA` | `AB` |
| Segmented replies | `ABABAAB` | `AAAABBB` |
| Streaming fallback | `ABABABA` | `AAAABBB` |

## What if I type `/stop`?

By then, B might already be written. Stopping the model does nothing to a finished reply waiting for its turn to go out.

I added a check for the stop signal just before B gets to send. That uncovered a much smaller window. If B was still writing the conversation history, returning early let cleanup cancel the write. Even the question I had just asked could disappear from the conversation.

I ended up waiting for the write to finish. With `/stop`, the completed turn can stay in the history. With `/reset`, the history gets cleared after the write finishes, so old messages can't reappear. I posted [the checks for both cases](https://github.com/AstrBotDevs/AstrBot/pull/12174#discussion_r5041346373) in the review.

I tried `/stop`, `/reset` and `/new` in separate runs, each time with A on its way and B already written. A still arrived, B never did, and I got an answer to my next question, C.

[GitHub Actions](https://github.com/AstrBotDevs/AstrBot/actions/runs/51495946742) passed 510 tests on each of Ubuntu, macOS and Windows. As of December 25, all five review threads are resolved and the PR is awaiting approval.
