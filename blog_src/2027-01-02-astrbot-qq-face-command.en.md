---
type: post
title: The bot woke up but missed /help
date: 2027-01-02
rss_time: 16:24:31+08:00
description: A QQ face right after /help let AstrBot wake up but stopped it from matching the command. Move the same face to the front and the bot stays asleep.
tags: [open source, AstrBot, Code Review, QQ, OneBot]
---

`wake=True`, `match=False`. I went back to check the input. The text segment really did contain just `/help`.

Right after it came a QQ face. In a OneBot group message, that's a separate `face` segment, ID 201 in this case. There was no space between the two.

[AstrBot #12359](https://github.com/AstrBotDevs/AstrBot/pull/12359) aims to make QQ faces visible to the language model. [Last time I tested QQ faces](/blog/en/2026-12-29-astrbot-qq-faces/), I followed the message all the way to the model. This time I put a face next to a command to see who else would read it along the way.

## Moving the face to the front

I ran four synthetic group messages through AstrBot's OneBot conversion, wake check and command filter, with `/` as the wake prefix. All four woke the bot and matched their commands on `d7e5b3e`. Here's what I got on `1b4893e`.

| Segments in order | Text after the wake check | Woke up | Matched |
| --- | --- | --- | --- |
| `/help` | `help` | Yes | Yes |
| `/help` then face | `help[表情:201]` | Yes | No |
| Face then `/help` | `[表情:201]/help` | No | No |
| `/stop` then face | `stop[表情:201]` | Yes | No |

The [adapter](https://github.com/AstrBotDevs/AstrBot/blob/1b4893e104e4bb349a58ea2a661fea68c10a044c/astrbot/core/platform/sources/aiocqhttp/aiocqhttp_platform_adapter.py#L477-L480) adds the face to the shared `message_str`. Once the slash is gone, the [command filter](https://github.com/AstrBotDevs/AstrBot/blob/1b4893e104e4bb349a58ea2a661fea68c10a044c/astrbot/core/star/filter/command.py#L254-L257) sees an opening bracket where it expects the command to end or a space to follow. With the face first, the slash is no longer at the start.

In [my review](https://github.com/AstrBotDevs/AstrBot/pull/12359#pullrequestreview-6589020232), I suggested keeping the original command text and adding each `Face` in order when assembling the model input. I attached the offline script and both runs. I stubbed out plugin discovery and stopped at command matching, without connecting to QQ or executing any commands.
