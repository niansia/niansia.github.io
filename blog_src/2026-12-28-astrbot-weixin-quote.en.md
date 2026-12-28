---
type: post
title: I quoted myself in WeChat. AstrBot quoted itself.
date: 2026-12-28
rss_time: 22:57:00+08:00
description: I sent /help twice, first quoting AAA and then CCC. The first quote was fine. The second had the wrong text and the wrong sender, even though WeChat supplied the right message ID both times.
tags: [open source, AstrBot, WeChat, Python]
---

I long-pressed my own `CCC` message in WeChat, tapped Quote, and sent `/help`. Then I opened the AstrBot log to see what had arrived.

> No chat model available.

I knew that line. I hadn't set up a model for this test, so the bot sent me that message in Chinese every time I typed an ordinary message. This time it was **in the quote attached to `/help`**, with the bot listed as the sender.

## Try the same two messages in reverse

I'd sent `AAA`, `BBB`, and `CCC` in the same chat. When I quoted `AAA` and sent `/help`, the log showed me as the sender of `AAA`. Quoting `CCC` gave me the bot's line.

I scrolled back to the original messages without sending them again. This time I quoted `CCC` first, then `AAA`. Only `CCC` came back wrong, just as before.

Neither reference in that second round included the original text. Both had a field called `ref_msg.message_item.msg_id`. I checked those values against the messages in the chat. **Both IDs were right.**

So how did AstrBot pick something somebody else had said?

## Closer by 424 milliseconds

When the quoted text is missing, this version of the [WeChat adapter](https://github.com/AstrBotDevs/AstrBot/blob/a7b6d1967b1f8a458325d2fe883b52c7b09b11c5/astrbot/core/platform/sources/weixin_oc/weixin_oc_adapter.py#L1442-L1475) looks back through recent messages. It passes the chat ID and the timestamp from the reference to [the matching function](https://github.com/AstrBotDevs/AstrBot/blob/a7b6d1967b1f8a458325d2fe883b52c7b09b11c5/astrbot/core/platform/sources/weixin_oc/weixin_oc_adapter.py#L1349-L1371). The message ID never makes it into that call.

Taking `create_time_ms` from the reference as zero puts the two candidates on opposite sides of it.

| Message in the chat | Relative to the reference timestamp |
| --- | ---: |
| The bot's reply to `BBB` | 1,188 ms earlier |
| My `CCC` | 1,612 ms later |

The bot's reply was closer by 424 milliseconds. Once AstrBot picked that entry, it took both the text and the sender from it. I still can't tell from the log why the timestamp in the reference was 1,612 milliseconds off.

## What if I give it the ID for AAA?

I attached the [reproducer and its output to AstrBot issue #12267](https://github.com/AstrBotDevs/AstrBot/issues/12267). The offline replay keeps the observed time differences but substitutes new IDs, absolute times, and bot replies. All three runs below use the same chat history. Each of the last two changes one field from the first row.

| ID in the reference | Reference timestamp | What AstrBot picked |
| --- | --- | --- |
| ID of `CCC` | Unchanged | The bot's reply to `BBB` |
| ID of `AAA` | Unchanged | The bot's reply to `BBB` |
| ID of `CCC` | Set to the time of `CCC` | My `CCC` |

The second row is the one I keep coming back to. On my phone, quoting `AAA` worked twice. In the replay, swapping in that same message's ID made no difference. The timestamp alone was enough to get the first quote right.
