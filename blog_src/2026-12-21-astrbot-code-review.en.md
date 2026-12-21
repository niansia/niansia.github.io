---
type: post
title: Two AstrBot code reviews, one stray file and 499,500 visits
date: 2026-12-21
rss_time: 10:10:00+08:00
description: I picked two files in chat A. The second went out with a message in B. In another pull request, I counted how much work AstrBot did to enforce a queue limit I had left unset.
tags: [Open source, AstrBot, Code Review, Testing, Python]
---

The sidebar says Session B. The message says `Only B`. Even the attachment is called `B.txt`. Everything in this screenshot seems to agree.

![Session B just before I hit Send. All I did in this chat was type Only B.](img/astrbot-review/batch-B.png)

There's one detail the screenshot can't show. **I picked both files in A.**

## One selection, two reads of the chat ID

At the end of [last night's post](/blog/en/2026-12-20-astrbot-telegram-stream/), I wrote about an unsent attachment following me from one AstrBot WebChat conversation to another. I filed [#12098](https://github.com/AstrBotDevs/AstrBot/issues/12098) and another contributor opened [PR #12099](https://github.com/AstrBotDevs/AstrBot/pull/12099).

This morning I tried the original steps on `f8cb7cb`. Pick a file in A, switch to B, send a line of text, then go back to A. My file was right where I'd left it. All nine media handling tests passed, too.

Then I selected `A.txt` and `B.txt` together in A and switched to B while the first upload was still running. Once both finished, I sent `Only B`. Here's what the browser sent.

```json
{
  "session_id": "B",
  "message": [
    {"type": "plain", "text": "Only B"},
    {"type": "file", "attachment_id": "upload-B", "filename": "B.txt"}
  ]
}
```

Why the second file? The [file selection loop](https://github.com/AstrBotDevs/AstrBot/blob/f8cb7cb78dce2688ee0b48ef5a87afb20feeac0d/dashboard/src/components/chat/Chat.vue#L2168-L2177) waits for each upload to finish before starting the next. [Each upload reads the current chat ID](https://github.com/AstrBotDevs/AstrBot/blob/f8cb7cb78dce2688ee0b48ef5a87afb20feeac0d/dashboard/src/composables/useMediaHandling.ts#L232-L237) when it starts. By the time the loop reached the second file, I was in B.

In [my review](https://github.com/AstrBotDevs/AstrBot/pull/12099#pullrequestreview-6433908054) I asked if we could capture the destination once, when the user selects the files.

## Which upload finishes first?

A new chat doesn't have an ID yet. That gave me another case to try.

I started uploading `A.txt` in a new chat and sent a line of text while the upload was still pending. That saved the conversation as C. I opened a fresh draft and picked `B.txt` there. Between runs, I changed only the order in which the uploads finished.

| First to finish | Saved chat C | New draft |
| --- | --- | --- |
| A.txt | A.txt | B.txt |
| B.txt | B.txt | A.txt |

![In the second run the fresh draft shows A.txt. The only file I picked here was B.txt.](img/astrbot-review/B-first-blank.png)

Both drafts start out using the empty string `""` as their key. I left that clue for the author along with the two outcomes. I used Playwright to mock the API in Chrome so I could decide which upload finished first. [The five browser traces](/assets/data/astrbot-review/webchat-12099.json) cover the UI and outgoing requests. No files went to a live server.

## Who needs a head count when there's no limit?

The author of [PR #12062](https://github.com/AstrBotDevs/AstrBot/pull/12062#issuecomment-7871381596) wanted to check a queue rule. An idle session has room for one waiting turn. If two turns arrive back to back, should it accept both?

The first turn has been accepted but hasn't started yet. It can take the free execution slot. That makes the second turn the first one that needs to wait.

With a limit of 1, the session took two turns and raised `QueueFull` on the third. With a limit of 2, it rejected the fourth. In both cases the accepted turns ran in order. Then I left the limit unset. [The code still counted the waiting turns on every call](https://github.com/AstrBotDevs/AstrBot/blob/d5e37db28d31424f2c0f61a86ae695b2e95bc433/astrbot/core/agent/runtime.py#L383-L391).

That count [walks the entire set of turns](https://github.com/AstrBotDevs/AstrBot/blob/d5e37db28d31424f2c0f61a86ae695b2e95bc433/astrbot/core/agent/runtime.py#L340-L345). I submitted a burst of calls before the first task started and counted the entries visited just to compute the queue length.

| Calls | `d5e37db` | Limit check first |
| ---: | ---: | ---: |
| 10 | 45 | 0 |
| 100 | 4,950 | 0 |
| 1,000 | 499,500 | 0 |

The set was empty on the first call. It held one turn on the second and 999 on the last. That's **0 + 1 + … + 999 = 499,500** visits. Under these conditions, the total work of counting grows quadratically with the size of the burst.

Locally I moved the count and the idle adjustment inside `if max_pending_turns is not None:`. With no limit, those scans disappeared. The two bounded cases still behaved the same way. [The full test log](/assets/data/astrbot-review/queue-12062.txt) gives operation counts for all three versions. I didn't time the calls or test cancellations.

After [the second review](https://github.com/AstrBotDevs/AstrBot/pull/12062#pullrequestreview-6433985896), there's one step I want to keep for next time. Leave the first operation unfinished. Switch chats while the file is still uploading. Submit another turn before the first one gets a chance to run.

I submitted both reviews on the morning of December 21 and was waiting to hear back from the authors.

That evening I tried the same thing on AstrBot’s settings page. I switched to B before A finished loading, clicked Save and [read A’s wake word back from B’s file](/blog/en/2026-12-21-astrbot-config-switch/).
