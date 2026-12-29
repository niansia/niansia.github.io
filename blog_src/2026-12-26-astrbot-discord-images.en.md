---
type: post
title: Why did page 12 go out before page 11?
date: 2026-12-26
rss_time: 22:18:00+08:00
description: I switched the last image in an AstrBot Discord test from a URL to a local PNG. All twelve pages made it into the outgoing messages. The ending arrived early.
tags: [open source, AstrBot, code review, Discord, Python]
---

Imagine a twelve-page comic arriving in two Discord messages. You have to wait for the second message to read page eleven. Unfortunately, the ending went out with the first ten pages.

I was reviewing [AstrBot PR #12155](https://github.com/AstrBotDevs/AstrBot/pull/12155). Sending twelve image URLs at once used to exceed py-cord's limit of ten embeds per message. The whole send failed, including the text at the top. The author split the images into batches and added [a test](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/tests/test_discord_adapter.py#L569-L596) that collected the URLs across all the calls to check their order.

I ran that test on `1802ff5`. It passed. Then I changed just the source of the last image.

| Image sources | First message | Second message |
| --- | --- | --- |
| All URLs | 1–10 | 11, 12 |
| Local PNG for page 12 | 1–10, 12 | 11 |

Twelve images, two messages, both times. And if I collected just the URLs in the second case, I'd still get the numbers 1 through 11 in perfect order.

## Twelfth in line, first in the file list

As AstrBot [walks the message chain](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/astrbot/core/platform/sources/discord/discord_platform_event.py#L323-L362), it puts image URLs in `embeds` and local images in `files`. By the time [the batching loop](https://github.com/AstrBotDevs/AstrBot/blob/1802ff586850ed89d2a761c4f8545e329af41506/astrbot/core/platform/sources/discord/discord_platform_event.py#L97-L109) gets the second example, it has two lists. Here's what they look like if I write down the page numbers.

```text
embeds = [1, 2, …, 10, 11]
files  = [12]
```

The first pass takes up to ten items from each list. Page twelve is the first item in `files`, so it goes straight into the first message. That leaves page eleven on its own.

I ran this locally with py-cord 2.7.1 and mocked the outgoing Discord calls to record which images went into each one. I got the same result for a regular channel and an interaction follow-up. Each case used one call to `DiscordPlatformEvent.send()`. None of the images referenced each other. All I needed to know was which message carried each page, regardless of how Discord lays out images within a message.

I [attached the script and output to my review](https://github.com/AstrBotDevs/AstrBot/pull/12155#pullrequestreview-6514938780) and asked whether we could build the batches as we walk the original chain. When we reach the eleventh image URL, all ten embed slots are full. Start the next message with page eleven and the local PNG that follows it goes into that message too.

## Moving the PNG one place at a time

After posting the review, I tried one more thing. I kept the eleven URLs in order and inserted the same local PNG in every possible position. First before the first URL, then between the first and second, all the way to the end.

I tried all twelve positions on both send paths. **Twelve arrangements, one way of splitting them.** The first message always got the first ten URLs and the PNG. The second always got the last URL on its own.

Putting the PNG first and putting it last handed the `for` loop exactly the same two lists. How could changing the slices inside that loop ever tell those cases apart?

## December 29 update

[The author followed up](https://github.com/AstrBotDevs/AstrBot/pull/12155#issuecomment-8158991620) with [`806bad6`](https://github.com/AstrBotDevs/AstrBot/commit/806bad6bf59379a17c8d80939a0d54c7201b5470). Both the channel and the interaction follow-up now walk the original message in order. A new batch starts when the next item would put the message over the file or embed limit. By the time the loop gets to the PNG, it still knows where the image belongs.
