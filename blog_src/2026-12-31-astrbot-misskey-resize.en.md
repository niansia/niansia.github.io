---
type: post
title: How did I get the width wrong? I only typed /resize
date: 2026-12-31
rss_time: 17:42:52+08:00
description: Same photo, same command. A Misskey direct message got the default width of 512. In a room, AstrBot rejected the argument before the handler could run.
tags: [open source, AstrBot, Code Review, Misskey, Python]
---

Typing `/resize 640` made the error go away. Unfortunately, the bit I wanted to test was what happened when I left the width out.

I was looking at [AstrBot #12327](https://github.com/AstrBotDevs/AstrBot/pull/12327). A Misskey chat message can carry a single image in `file`. AstrBot had been looking for `files`, plural, so all that made it through was the caption. The patch brought the image back.

What if the caption was a command?

## Both messages had an image

I gave a test command a single parameter, `width: int = 512`. I could skip writing the actual resize code. All I needed to know was what AstrBot would pass to the handler.

On `b43c824` I ran simulated Misskey messages through the adapter and `WakingCheckStage`, catching the replies locally. I used the same `photo.png` in all three cases.

| Where | What I typed | Components | Width |
| --- | --- | --- | --- |
| Direct message | `/resize` | Plain, Image | 512 |
| Room | `/resize` | Plain, Image | Type error |
| Room | `/resize 640` | Plain, Image | 640 |

I took the photo out of the room message and left the command alone. Back to 512.

## What got the first argument?

Alongside the components, [the two converters](https://github.com/AstrBotDevs/AstrBot/blob/b43c8244744dc603f90133e05ebbcac69d9cab8d/astrbot/core/platform/sources/misskey/misskey_adapter.py#L725-L786) also produce a text field called `message_str`. Here’s the direct message followed by the room message.

```text
/resize
/resize 图片[photo.png]
```

AstrBot had added a little label for the image. [The command parser](https://github.com/AstrBotDevs/AstrBot/blob/b43c8244744dc603f90133e05ebbcac69d9cab8d/astrbot/core/star/filter/command.py#L243-L275) removes the command name and splits the rest on spaces. It had a width all right. It was trying to turn `图片[photo.png]` into an integer.

That also explained why typing 640 worked. The label was still there, but the number got the first slot.

I tried letting the new single-image path do what direct messages already did. Keep the `Image` and leave its label out of the command text. I left the existing `files` path alone. All four tests in the PR passed both ways. I attached [the script and the four extra cases to my review](https://github.com/AstrBotDevs/AstrBot/pull/12327#pullrequestreview-6572683123).

I tried `/resize` one last time in the room. The handler got its 512, and the photo was still there.
