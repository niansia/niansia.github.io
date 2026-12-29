---
type: post
title: Two QQ emoji went missing. Typing OK brought them back.
date: 2026-12-29
rss_time: 09:03:00+08:00
description: I tested what AstrBot passes along when a follow-up arrives mid-reply. Same photo, same mention, same two emoji. Only one message kept the emoji.
tags: [open source, AstrBot, Code Review, QQ, Python]
---

```text
<Quoted Message>
Photo[Image]
</Quoted Message>
```

That's the entire text I caught on its way into an active AstrBot conversation. The photo belonged to the previous message. I'd replied with two emoji. Both were gone.

The person who filed [issue #12240](https://github.com/AstrBotDevs/AstrBot/issues/12240) had quoted a bot's photo in a QQ group, mentioned the bot and tapped a thumbs-up and a laughing face. Both showed up in AstrBot's message outline. The model got just the mention.

[PR #12244](https://github.com/AstrBotDevs/AstrBot/pull/12244) gives QQ's built-in emoji a place in the text. Whenever the renderer encounters a `Face` in the message chain, it writes the ID at that position. The author's [test](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/tests/test_process_stage_images.py#L1353-L1379) covers two adjacent faces and the same pair with a word in between.

## What if the bot is still answering?

AstrBot can pass a follow-up to an agent that's already working on a reply. I built a group message like the one in the test at `e51dc1a` and sent it through [`try_capture_follow_up()`](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/pipeline/process_stage/follow_up.py#L154-L175). I used a mock to capture the input to `chat.steer()`. No QQ client or model was involved.

Both messages quoted the same photo and caption. Here's what came **before** the three lines at the top of this post.

| Between the two emoji | Text before the quote |
| --- | --- |
| Nothing | Empty |
| `OK` | `@Bot[表情:201]OK[表情:182]` |

In the first run, [the renderer](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/message/mention_render.py#L40-L63) had already returned `@Bot[表情:201][表情:182]`. I followed that string through two checks.

## Empty on the way in, full on the way out

First, [`follow_up_text()`](https://github.com/AstrBotDevs/AstrBot/blob/e51dc1a66bbbff647deec67749a867f44294a82e/astrbot/core/message/mention_render.py#L110-L136) checks whether I typed anything. The mention and the faces have their own entries in the message chain. That leaves the plain text field, `message_str`, empty. So the function skips the text the renderer just assembled.

There's one more chance to recover the faces. If the text is still empty at the end, the function uses the message outline, which has both of them.

In between those two checks, it adds the quote. **The bot's own words now count as enough text to skip the fallback.**

I attached the [script and both outputs to my review](https://github.com/AstrBotDevs/AstrBot/pull/12244#pullrequestreview-6538528612) and asked if a `Face` in the body could count as user input while leaving a bare mention alone.

Afterwards I swapped the thumbs-up and the laughing face. The renderer dutifully swapped the IDs. The text passed to `chat.steer()` was identical, right down to the last line break.

I put `OK` back in. Now I could even tell which came first.

## December 29 update

[The author reproduced it on the same revision](https://github.com/AstrBotDevs/AstrBot/pull/12244#issuecomment-8173584500) and checked [`10e266d`](https://github.com/AstrBotDevs/AstrBot/commit/10e266ddede58b0edf7c83c21082eab303f6bf28) with an offline OneBot replay. A quoted follow-up now keeps its rendered body if it contains a `Face`, even when the user typed nothing. The author added three tests for adjacent faces, faces with `OK` in between and a bare mention. One failed before the change. All three passed afterwards.
