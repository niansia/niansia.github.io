---
type: post
title: Why did sleep(0) make the startup error show up?
date: 2027-01-01
rss_time: 01:20:48+08:00
description: The same AstrBot test adapter logged one error in every run. I changed how I started it and got three different statuses.
tags: [open source, AstrBot, Code Review, Python, asyncio]
---

I added `await asyncio.sleep(0)` just before the adapter recorded an error. The test passed.

I took the line out and ran it again. The error count was still 1. The status had gone from `error` back to `stopped`.

I was looking at [AstrBot #12314](https://github.com/AstrBotDevs/AstrBot/pull/12314). An adapter could finish its `run()` method and still show up as running in the dashboard. The patch marked it as stopped on a clean return. There was one wrinkle. An adapter can record a failure itself and return without raising an exception. I'd want to see that failure in the dashboard.

## Same adapter, three statuses

The PR already had a test for that case. I borrowed its `_StubPlatform(record_error_then_return=True)` and read `get_stats()` after each run.

| How I started it | Status | Error count |
| --- | --- | --- |
| Awaited `_task_wrapper` directly, as in the test | `error` | 1 |
| Called `_start_platform_task` | `stopped` | 1 |
| Called it with webhook mode on | `running` | 1 |

The last row puzzled me. The patch specifically left webhook adapters alone. What had changed the status back to `running`?

## Who gets to run first?

[The startup code](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L61-L69) schedules the adapter first, then the wrapper that tracks its status. My stub recorded the error and returned without ever yielding. When the wrapper got its turn, [one of the first things it did](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L298-L302) was set the status to `RUNNING`.

By the time it [checked whether to set STOPPED](https://github.com/AstrBotDevs/AstrBot/blob/3d85daff457cdb19c2e1cc4f228ea7479e7f9ee9/astrbot/core/platform/manager.py#L325-L330), the error was already gone. The ordinary adapter got marked as stopped. The webhook adapter kept the `running` it had just been given.

That explained the zero-second sleep. It gave the wrapper a turn before the stub recorded the error.

I took the sleep out and tried setting `RUNNING` only if the status was still `PENDING`. Both failures now showed up as `error`. I also let the stub return normally. I still got `stopped` for the ordinary adapter and `running` for the webhook one.

I attached [the script and both sets of results to my review](https://github.com/AstrBotDevs/AstrBot/pull/12314#pullrequestreview-6576850178). All six cases used the PR's stub on a local event loop. No live bot was involved.
