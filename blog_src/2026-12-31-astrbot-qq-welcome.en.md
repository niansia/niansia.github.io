---
type: post
title: Who did the QQ welcome message quote?
date: 2026-12-31
rss_time: 17:46:07+08:00
description: The new member hadn’t said a word. I turned on automatic quotes in AstrBot and found a message ID on the way out. Even deleting the event ID left a quote behind.
tags: [open source, AstrBot, Code Review, QQ, Python]
---

Someone joins a QQ group and the bot says `Welcome`. If I’ve told the bot to quote the original message, what can it quote?

[AstrBot #12328](https://github.com/AstrBotDevs/AstrBot/pull/12328) lets plugins receive join and leave notifications from the official QQ bot adapter. The author had already given welcome messages their own send sequence. The new member might not have written anything yet.

## I took the ID out

I used the PR’s test events, called the join event `join-1` and gave the plugin a plain text reply. With automatic quotes off, the SDK had no quote to send. I turned on `reply_with_quote` and ran it again. Both `msg_id` and `event_id` were empty. A little farther down the request I found this.

```json
{
  "message_reference": {
    "message_id": "join-1"
  }
}
```

I switched to a leave event. The value followed it to `leave-1`.

Then I removed the ID from the join event altogether. A UUID appeared in its place. It matched the one AstrBot had just generated locally for the notice.

## How did plain text pick up a quote?

[Last time I looked at QQ emoji](/blog/en/2026-12-29-astrbot-qq-faces/), I followed a message on its way in. This time I followed the bot’s reply on its way out.

`ResultDecorateStage` added a `Reply` component to `Welcome`. By the time `RespondStage` handed it to the QQ adapter, the adapter knew to use the proactive sequence for a membership notice. [A few lines later](https://github.com/AstrBotDevs/AstrBot/blob/fd3d74b04c715769e0fd068043653bd0122ec401/astrbot/core/platform/sources/qqofficial/qqofficial_message_event.py#L625-L654), it found that `Reply` in the chain and copied its ID into the quote field.

I tried skipping `QQGroupMemberNotice` at that point too. The join, the leave and the join with no ID all came through without a quote. Then I switched to an ordinary group message. Its `REFIDX_1` was still there.

I attached [the script and both sets of results to my review](https://github.com/AstrBotDevs/AstrBot/pull/12328#pullrequestreview-6572708901). I caught the request just before the SDK would have sent it. No welcome message went out to QQ, so I can’t tell how QQ would display that quote.
