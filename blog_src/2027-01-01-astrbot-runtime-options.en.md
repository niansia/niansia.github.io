---
type: post
title: I picked model A twice. Why did the last two messages end up together?
date: 2027-01-01
rss_time: 01:23:25+08:00
description: I sent three messages through AstrBot's test runtime. Changing get to pop opened an extra session on the second message and put the third one in it.
tags: [open source, AstrBot, Code Review, Python, AgentRuntime]
---

I sent three messages called `one`, `two` and `three`. I picked model A for the first two and left the third one on the default.

When I checked the session IDs, `one` was on its own. `two` and `three` shared a session. All three had A next to them.

[AstrBot #12330](https://github.com/AstrBotDevs/AstrBot/pull/12330) lets a plugin choose a runtime and pass in settings for an individual message. [The author had just changed session lookup](https://github.com/AstrBotDevs/AstrBot/pull/12330#discussion_r5108874283) so that messages in the same chat could pick up an existing session when their settings matched. I wondered what would happen if the runtime used up one of those settings.

## Take the model out and pass the rest along

I borrowed the PR's in-memory runtime and recorded the model whenever it opened a new session. I ran the same three messages twice, using one of these lines per run.

```python
model = config.get("model", "default")  # first run
model = config.pop("model", "default")  # second run, replacing the line above
```

Both give me A when I ask for it. With `pop`, I can also pass the remaining options along without passing `model` twice.

| Lookup | one, A | two, A | three, empty config |
| --- | --- | --- | --- |
| `get` | Session 1, A | Session 1, A | Session 2, default |
| `pop` | Session 1, A | Session 2, A | Session 2, A |

## One dictionary, read twice

When the first message came in, AstrBot [looked up a session](https://github.com/AstrBotDevs/AstrBot/blob/480a6e65b09576740e014cd0598573d8b659e886/astrbot/core/agent_service.py#L618-L625) using a dictionary that still contained `"model": "A"`. Nothing matched, so it called `open_session()`.

When it came time to [save the new session](https://github.com/AstrBotDevs/AstrBot/blob/480a6e65b09576740e014cd0598573d8b659e886/astrbot/core/agent_service.py#L393-L396), AstrBot calculated the key again. By then `pop` had taken the only field out of the dictionary. Session 1 was filed under the empty config.

The second message looked for A again and missed. Session 2 took the same empty slot. On the third message I finally asked for an empty config and got a perfect match for session 2.

I tried saving the key from the original lookup and using it again when storing the session. Both runs now gave me the first row of the table. The three new tests in the PR passed too.

I attached [the script and the output to my review](https://github.com/AstrBotDevs/AstrBot/pull/12330#pullrequestreview-6576876412). A was just a label I recorded when each session opened. The test didn't call a model.
