---
type: post
title: Four AstrBot messages became half a sentence
date: 2026-12-29
rss_time: 22:54:57+08:00
description: I gave AstrBot the same unfinished summary twice. One run left all four messages in SQLite. The other replaced them. Only the reason for stopping had changed.
tags: [open source, AstrBot, Code Review, Anthropic, SQLite]
---

```text
The remaining tasks are
```

Which tasks? That's where the summary ended.

I was trying `/compact --all` in [AstrBot PR #12278](https://github.com/AstrBotDevs/AstrBot/pull/12278). The command summarizes completed turns in a conversation. If the next turn picks up from that half sentence, there's no way to tell what still needs doing.

## Start with four messages

I used the PR's test fixtures to put four messages in an isolated SQLite database. After running the command, I read the conversation back and compared it with the original, message by message.

I built synthetic replies with the Anthropic SDK and let AstrBot's own adapter parse them. That let me stop at exactly the same word twice and change only `stop_reason`. I also tried a complete summary to make sure it could be saved.

| Stop reason | Message count | What I read back |
| --- | --- | --- |
| `end_turn` | 4 → 2 | Complete summary and acknowledgment |
| `max_tokens` | 4 → 4 | All four original messages |
| `model_context_window_exceeded` | 4 → 2 | Half a sentence and an acknowledgment |

By the numbers alone, the first and third runs look equally successful. **The middle row caught my eye.** AstrBot already had a way to keep the original messages when a summary ended early.

## How far did the stop reason get?

[On the revision I tested](https://github.com/AstrBotDevs/AstrBot/blob/6a76e25cd55903a13d41dd3caea9ca44d8f77058/astrbot/core/provider/entities.py#L703-L707), `is_truncated` checked for `length` and `max_tokens`. The third stop reason, `model_context_window_exceeded`, made it all the way to `finish_reason`. It missed that check. Running out of context halfway through the sentence left AstrBot free to save it.

I posted [the script and all three results in my review](https://github.com/AstrBotDevs/AstrBot/pull/12278#pullrequestreview-6546671411) and asked if the original messages could stay in this case too.

Later that evening, the author added context exhaustion to the truncation check in [`efed4ef`](https://github.com/AstrBotDevs/AstrBot/commit/efed4ef2acf5ad13b262b13ae80c724b7333fe90). The new [regression case](https://github.com/AstrBotDevs/AstrBot/blob/efed4ef2acf5ad13b262b13ae80c724b7333fe90/tests/unit/test_conversation_restart.py#L500-L541) pairs that stop reason with `--all` and checks that the conversation survives.

The table above is from before that change. [The author repeated the three cases](https://github.com/AstrBotDevs/AstrBot/pull/12278#issuecomment-8191016408) and confirmed that a complete summary still saves. When the text stops at “The remaining tasks are,” hitting either limit now leaves all four original messages in SQLite.
