---
type: post
title: One session was still closing
date: 2027-01-02
rss_time: 16:38:50+08:00
description: I paused one AstrBot session inside close(). Whether its shared runtime was still open when it resumed depended on how the other session finished.
tags: [open source, AstrBot, Code Review, Python, asyncio]
---

I paused the second session inside `close()`. Before I let it continue, I checked on the task that was supposed to shut everything down. `unregister_runtime()` had already finished.

[AstrBot #12329](https://github.com/AstrBotDevs/AstrBot/pull/12329) lets plugins unregister their runtimes on unload or reload. An [earlier review](https://github.com/AstrBotDevs/AstrBot/pull/12329#discussion_r5108872094) pointed out that a session failing to close could cause AstrBot to skip `runtime.close()`. The author moved that call into a [`finally` block](https://github.com/AstrBotDevs/AstrBot/blob/16b36e5abb24d1cd868faafb847b6e9c14a199e2/astrbot/core/agent_service.py#L387-L395).

That got me wondering what the other sessions were doing when that block ran.

## Keeping the second session on hold

I registered a small test runtime with AstrBot's `AgentService` and opened two sessions. The first could only finish once the second was waiting on an `asyncio.Event`. I checked both runs at the same point, just before releasing the second session.

| First session | `unregister_runtime()` | Shared runtime |
| --- | --- | --- |
| Returned normally | Still waiting | Open |
| Raised `RuntimeError` | Already reported the error | Closed |

By default, `asyncio.gather()` propagates the first exception it encounters. The caller can reach `finally` while another session is still running. If that session needs a shared resource for one last write, it could be gone by then.

## Reporting the error at the end

I kept the `finally` block and tried `return_exceptions=True` on the call that waits for the sessions to close. Once all the results came back, I raised the first exception. The second session now finished with the runtime open, and the caller still received the error.

I attached the script and both sets of results to [my review](https://github.com/AstrBotDevs/AstrBot/pull/12329#pullrequestreview-6589073101). The `flush` in the log just checks whether the runtime is open. The test doesn't write to external storage.
