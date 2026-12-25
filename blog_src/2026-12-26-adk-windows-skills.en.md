---
type: post
title: I gave Google ADK two arguments. Why did Python get three?
date: 2026-12-26
rss_time: 01:58:40+08:00
description: The opening quote landed in one string and the closing quote in another. Then I renamed the working directory from work to work space, and the script never got to its first line.
tags: [open source, Google ADK, Python, Windows, testing]
---

A few days ago I couldn't even get a version number out of [pnpm when AstrBot tried to launch it on Windows](/blog/en/2026-12-22-astrbot-pnpm-windows/). This time, with Google ADK, the program ran. It was the output that caught my eye.

I put a tiny Python script in a skill.

```python
import sys
print(sys.argv[1:])
```

I passed `["hello world", "last"]` to `RunSkillScriptTool`. With the script name out of the way, Python printed three arguments.

```text
["'hello", "world'", 'last']
```

Look just inside the first string. There's an opening single quote. Its partner is at the end of the second string.

## Putting a space in the directory name

[The original code](https://github.com/google/adk-python/blob/229e79b64a74cfabbec5672c37380e4289f97979/src/google/adk/tools/skill_toolset.py#L2030-L2047) calls `shlex.join`. In a POSIX shell the quotes around `'hello world'` keep the two words together. On my Windows 11 machine, `LocalEnvironment` runs the command through `cmd.exe`. Both quotes made it all the way into Python.

The same code quotes the path in a `cd` command to get into the skill directory. I changed just the workspace name.

```text
'work' 0 ["'hello", "world'", 'last']
Script at expected path: True
'work space' 1 The filename, directory name, or volume label syntax is incorrect.
Script at expected path: True
```

The file was there both times. The second run failed before it could change directories. On Python 3.13.13 I got this result five times on version 2.17.1 from PyPI and five times on `main`. I put the [full reproducer in #8950](https://github.com/google/adk-python/issues/8950).

## On Python 3.11 even the True changed

That extra line was just a sanity check. On 3.11.15 it printed `False` for both runs. I went looking for `show.py` and found the workspace path repeated inside itself.

Here's the part I could reproduce on Windows without importing ADK.

```python
import os
from pathlib import Path, PurePosixPath

p = PurePosixPath("C:/work/skills/demo")
print(Path(p).is_absolute())
print(Path(os.fspath(p)).is_absolute())
```

| Python | `Path(p)` | Via `os.fspath` |
| --- | --- | --- |
| 3.11.15 | `False` | `True` |
| 3.13.13 | `True` | `True` |

On 3.11 the first conversion gave me `C:work\skills\demo`. With the backslash after `C:` missing, ADK treated the path as relative and prepended the workspace again. Fixing the quotes alone still left Python 3.11 looking in the wrong place.

In [PR #8951](https://github.com/google/adk-python/pull/8951) I [get the filesystem string first](https://github.com/google/adk-python/blob/17c3d25cd5e0144b772a395591e58585bc3fb6a9/src/google/adk/environment/_local_environment.py#L245-L257). There's another decision to make [when building the command](https://github.com/google/adk-python/blob/17c3d25cd5e0144b772a395591e58585bc3fb6a9/src/google/adk/tools/skill_toolset.py#L1841-L1854). ADK can run on a Windows laptop while the script runs in a remote POSIX environment. Only a local Windows `LocalEnvironment` gets `cd /d` and Windows quoting.

For the next run I took `python3` off PATH. A virtual environment may have only `python.exe`, so the script now uses the interpreter running ADK, via `sys.executable`. Both Python versions printed the same four lines.

```text
'work' 0 ['hello world', 'last']
Script at expected path: True
'work space' 0 ['hello world', 'last']
Script at expected path: True
```

## A different list lost an entry

I also filed [#8948](https://github.com/google/adk-python/issues/8948) that day. This time the missing item was a tool call in an evaluation case.

I kept the actual conversation fixed. It never checked stock. Then I added `check_stock` to the expected calls. The conversation failed, as it should. Just saving and reloading the case gave it a perfect score.

I first used `data.tool_uses.append(call)`. For the last run I assigned the whole list with `data.tool_uses = [call]`. I saved and reloaded the case after each edit.

| Step | Expected | Score |
| --- | --- | ---: |
| Before saving | `check_stock` | 0.0 |
| Reload (append) | Empty list | 1.0 |
| Reload (assign) | `check_stock` | 0.0 |

The file contained `"intermediate_data": {}`. Appending to the default list left `tool_uses` out of Pydantic's `model_fields_set`, and [the writer](https://github.com/google/adk-python/blob/229e79b64a74cfabbec5672c37380e4289f97979/src/google/adk/evaluation/local_eval_sets_manager.py#L339-L344) uses `exclude_unset=True`. No model ran in this experiment. The answer key changed on the way to disk.

[Someone asked about picking up #8948](https://github.com/google/adk-python/issues/8948#issuecomment-8071569752). I [let them know I wasn't working on a fix](https://github.com/google/adk-python/issues/8948#issuecomment-8071653449). The PR I sent was for the Windows issue.

At submission time, 38 focused tests passed on each interpreter. The full `test_skill_toolset.py` file still had seven failures on 3.11 and six on 3.13. I checked the failing names against the original revision. In both runs, the one test that went from failing to passing was `test_run_skill_script_environment_quotes_shell_metacharacters`. I put the before and after counts in [the PR](https://github.com/google/adk-python/pull/8951) and left the box for all new and existing tests passing unchecked.
