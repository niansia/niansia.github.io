---
type: post
title: One more character left just five in a Telegram reply
date: 2026-12-20
rss_time: 23:21:00+08:00
description: One extra character left just five letters on screen. AstrBot merged the fix on December 22. One of the last tests sent just a newline after character 4,096.
tags: [open source, AstrBot, Telegram, Python, testing]
---

Tonight I had AstrBot say `intro`, then fed it a long string of `x`s. The two runs differed by one character.

```text
intro + 4091 × x    →    4096
intro + 4092 × x    →       5
```

The number on the right is how much text was left in the simulated group chat at the end of the test. Those five characters were exactly `intro`. That gave me a place to start. What happened after the first message went out?

## Where the extra x went

To stream a reply in a Telegram group, AstrBot sends a short message and edits it as the model generates more text. You can watch the answer grow without getting a notification for every few words.

[Telegram caps message text at 4,096 characters](https://core.telegram.org/bots/api#editmessagetext). I gave a local test client the same limit and logged the length of each send and edit. The second call in the [original trace](https://github.com/AstrBotDevs/AstrBot/issues/12100) caught my eye.

```text
send(5) → send(4097) ✗ → edit(4097) ✗ → edit(4097) ✗
```

AstrBot noticed it was out of room and tried to start a new message. It handed Telegram the entire reply, starting with `intro`. Even the last attempt to fall back to plain text still had the same 4,097 characters.

In [PR #12101](https://github.com/AstrBotDevs/AstrBot/pull/12101), I filled the first message and sent just the extra `x` to the same topic. As more text comes in, AstrBot edits that second message.

```text
send(5) → edit(4096) → send(1)
```

## Two spaces at the start of the next message

A length check is easy to fool. Strip off the leading whitespace at every split and every message will still fit. If the next message starts with a line of Python, though, those spaces might be indentation.

For the regression test, I put 😀 in the last spot of the first message, started the second with two spaces and finished the stream with `tail`. That makes 8,198 characters. The test joins the three messages recorded by the client and **compares the result with the original text, character for character**. I tried putting the whitespace stripping back in. The test went red.

The [follow-up patch](https://github.com/AstrBotDevs/AstrBot/pull/12101/commits/952e461a763c4ac897b3ede35008e507417ba6b4) made me think about timeouts, too. If an edit times out, I can try again with the same message ID and text. If a new send times out, the group might already be reading it. A second attempt could give everyone two copies.

## A message that picked up a file

Earlier in the evening, I picked `A.txt` in WebChat conversation A and left it unsent. I switched to B, typed `Only B` and hit Send. The browser's outgoing request had B's conversation ID and A's attachment ID, `upload-A`.

I used Playwright to mock the backend and let the upload finish on either side of the switch. Both runs produced the same request. I posted the screenshot and traces in [Issue #12098](https://github.com/AstrBotDevs/AstrBot/issues/12098). The test stopped at the browser boundary, so it didn't establish what a live server would do with the file.

One reply lost 4,092 characters. The other picked up an extra file. The next time I test a chat box, I'm keeping the test running a little longer after I hit Send, just to see exactly what goes out.

On December 20, the Telegram patch passed [CI on Linux, Windows and macOS](https://github.com/AstrBotDevs/AstrBot/actions/runs/50642063159).

December 21 update. Another contributor's WebChat patch fixed the single-file case. [During review I tried selecting two files](/blog/en/2026-12-21-astrbot-code-review/). This time only the second followed me to B.

## December 22 update

At 9:43 a.m. in Taiwan, AstrBot merged [PR #12101](https://github.com/AstrBotDevs/AstrBot/pull/12101) into `master` and [the original issue](https://github.com/AstrBotDevs/AstrBot/issues/12100) closed.

My extra character was an `x`. [RC-CHN tried a newline](https://github.com/AstrBotDevs/AstrBot/blob/ef178c07a147ba069689fe0b0756884a76e53749/tests/test_telegram_adapter.py#L1282-L1286). The first message had exactly 4,096 characters and ended in `Z`. Borrow that `Z` to give the next message some visible text, and a cancellation between the edit and the send can cost the reader a letter.

The merged version leaves the `Z` where it is and skips the empty follow-up. I reran [all 69 Telegram adapter tests](/assets/data/astrbot-merged-2026-12-22.txt) with a simulated client. They all passed.
