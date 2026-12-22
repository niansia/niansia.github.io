---
type: post
title: I had pnpm installed. Why couldn’t Python find it?
date: 2026-12-22
rss_time: 22:55:00+08:00
description: I reproduced a Windows command lookup failure while reviewing an AstrBot packaging change. The author asked what would happen if I tried the old command, npm.
tags: [Open source, AstrBot, Code Review, Windows, Python]
---

“[Could you try npm and see if it has the same problem?](https://github.com/AstrBotDevs/AstrBot/pull/12126#issuecomment-7949665578)”

The author asked me that after [my review of AstrBot PR #12126](https://github.com/AstrBotDevs/AstrBot/pull/12126#pullrequestreview-6458292657). I’d tested pnpm, the tool the PR was switching to. I hadn’t tried dropping the first p.

## I couldn’t even get a version number

With `ASTRBOT_BUILD_DASHBOARD=1`, the [packaging script](https://github.com/AstrBotDevs/AstrBot/blob/f2a2a5b54c5bfabd97a525d9b72bd973d9571dc8/scripts/hatch_build.py#L47-L62) installs frontend dependencies if needed, then builds the dashboard. The proposed change passed `"pnpm"` directly to Python’s `subprocess.run` for both steps.

I already had pnpm installed. I used an empty temporary directory as `dashboard` and replaced the install and build arguments with `--version` to see if Python could start the command at all.

```python
import shutil
import subprocess

subprocess.run(["pnpm", "--version"])  # FileNotFoundError: [WinError 2]
```

Changing the first argument got me a version number.

```python
subprocess.run([shutil.which("pnpm"), "--version"])  # 11.25.0
```

On my Windows 11 machine, `shutil.which("pnpm")` found the full path to `pnpm.CMD` on `PATH`. I attached [the original output](https://github.com/user-attachments/files/36708543/verification.txt) to my review and suggested following [#12128](https://github.com/AstrBotDevs/AstrBot/pull/12128) by looking up the path once and using it for both steps.

## What happens if I drop the first p?

After the author’s question, I ran each tool twice with the same Python 3.13.13 interpreter and working directory.

| Command | Command name alone | Full path from `shutil.which()` |
| --- | --- | --- |
| `pnpm --version` | `WinError 2` | `pnpm.CMD` printed `11.25.0` |
| `npm --version` | `WinError 2` | `npm.CMD` printed `10.9.8` |

**Switching back to npm gave me the same error.** The [old script](https://github.com/AstrBotDevs/AstrBot/blob/a40a715924592903f4e605b84cdbc590d7456491/scripts/hatch_build.py#L47-L62) already called `"npm"` directly. The author’s question gave me the comparison I’d missed in my review.

The [full script and output](/assets/data/astrbot-review/windows-cli-12126.txt) cover command lookup and startup on this machine. I didn’t install dependencies, build the dashboard or package AstrBot.

By the evening of December 22, [the last revision of #12126](https://github.com/AstrBotDevs/AstrBot/blob/f5c9a0fa9b221dd1b458b769d0735b1931079b5b/scripts/hatch_build.py#L47-L72) checked for pnpm and used the resolved path for both calls. The PR closed without merging.

I wrote about [two other AstrBot reviews involving a stray file and 499,500 visits](/blog/en/2026-12-21-astrbot-code-review/) the day before.
