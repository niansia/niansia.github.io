---
type: post
title: Fixing AstrBot plugin background tools that ran in the foreground
date: 2026-10-18
description: Reported to AstrBot that plugin tools declared as background tasks always run synchronously, and sent a fix PR.
tags: [open source, AstrBot]
---

While working on [#10398](https://github.com/AstrBotDevs/AstrBot/pull/10398) I read the background-task code and found that plugin tools registered with `is_background_task=True` in [AstrBot](https://github.com/AstrBotDevs/AstrBot) never actually run in the background, so I reported it as [#10610](https://github.com/AstrBotDevs/AstrBot/issues/10610). By design, when the model calls such a tool it should get "Background task submitted" right away, and the main agent is woken up with the result once the tool finishes. Since the per-tool permissions in v4.26.0 ([#8693](https://github.com/AstrBotDevs/AstrBot/pull/8693)), every plugin tool is wrapped in `_PermissionGuardedTool`, and that wrapper did not copy `is_background_task`, so the executor always read `False`. Builtin and MCP tools never set the flag, so plugin tools are the ones affected, and with the default setup the flag had no effect at all: a tool that takes 10 seconds made the user wait 10 seconds for a reply. I reproduced it end to end with a minimal plugin, a local fake OpenAI endpoint and a OneBot client standing in for NapCat.

The fix is in [PR #10611](https://github.com/AstrBotDevs/AstrBot/pull/10611): the wrapper now copies `is_background_task` as well. The background run still goes through the wrapper's `call()`, so the permission check still applies, and a denial reaches the main agent as "Permission denied" through the background result. Two tests cover a wrapped plugin tool being sent to the background and a failed permission check that never calls the tool. The PR closed on December 14 without a merge.
