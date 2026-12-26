---
type: post
title: Why would renaming a knowledge base change how a file gets split?
date: 2026-12-26
rss_time: 01:58:30+08:00
description: Two AstrBot reviews. SQLite had the right separator, but the next upload ignored it. In a Telegram group, I said hello to Bob and the bot tried to answer too.
tags: [open source, AstrBot, code review, SQLite, Telegram]
---

I uploaded the same line twice.

```text
alpha---beta
```

The first upload sent one chunk to the knowledge base. The second sent two, `alpha` and `beta`. I hadn't edited the file or changed the separator between uploads. All I did was call `refresh_kb()`.

## The rename request didn't even include a separator

AstrBot [PR #12194](https://github.com/AstrBotDevs/AstrBot/pull/12194) lets you choose where to split an import. Two short FAQ entries can easily fit in a single chunk. Look up the first one and you get the second one too. With this change you can put `---` between them and have the importer split there first.

I wondered what would happen if one person renamed the knowledge base just as someone else saved a new separator. Which setting would the next upload use?

I ran the requests concurrently ten times and saw nothing unusual. Then I used a temporary SQLite database on `ba04870bc` and picked the order myself.

1. Let the rename read the original settings. There was no separator yet. Pause it there.
2. Save `---` in a second request and wait for it to finish.
3. Resume the rename. The only field in that request was `kb_name`.

Both requests succeeded. SQLite had `---` exactly where I expected it. But the helper returned by `get_kb()` still had `None` for `chunk_separator`.

The rename [reads a whole record up front](https://github.com/AstrBotDevs/AstrBot/blob/ba04870bc78bfc221ee706ff06b06b9dacafb148/astrbot/core/knowledge_base/kb_mgr.py#L245-L268). After committing, it [hands that whole record back to the in-memory helper](https://github.com/AstrBotDevs/AstrBot/blob/ba04870bc78bfc221ee706ff06b06b9dacafb148/astrbot/core/knowledge_base/kb_mgr.py#L298-L308). The helper now has an old copy of a field the rename never touched.

I left the separator override blank in both uploads and recorded what reached `insert_batch`.

| Upload | Chunks |
| --- | --- |
| After the rename | `["alpha---beta"]` |
| After refresh | `["alpha", "beta"]` |

I [posted the script and output in my review](https://github.com/AstrBotDevs/AstrBot/pull/12194#pullrequestreview-6508958166) and asked whether updates to the same `kb_id` could wait until the previous request had updated both SQLite and the helper before reading the record.

## I was talking to Bob

[PR #12198](https://github.com/AstrBotDevs/AstrBot/pull/12198) tackles a familiar group chat problem. Ask one bot a question and two bots answer. AstrBot should be able to keep the message in the group history and let the person or bot you mentioned take this turn.

I simulated a Telegram supergroup locally and set the proactive reply probability to 100% to take chance out of the comparison.

Both messages made it into the group history. I counted how many times each one triggered `request_llm`.

| Message | Entity | Calls |
| --- | --- | ---: |
| `hello @bob_test` | `mention` | 0 |
| `hello Bob` | `text_mention` | 1 |

Bob in the second row is a mention too. Even when Bob has no username, Telegram can identify him by the user ID in `entity.user.id`.

On `f07c148`, the [group chat code](https://github.com/AstrBotDevs/AstrBot/blob/f07c14841ced64f4e7152c8ebe0b8fe35b680c41/astrbot/builtin_stars/astrbot/group_chat_context.py#L110-L123) looks for an `At` component pointing at someone else. I went back one step to the [Telegram adapter](https://github.com/AstrBotDevs/AstrBot/blob/f07c14841ced64f4e7152c8ebe0b8fe35b680c41/astrbot/core/platform/sources/telegram/tg_adapter.py#L630-L657). Only `mention` took the branch that built an `At`. By the time the second message reached the group chat code, all it had was plain text.

I [posted the test and output on #12198](https://github.com/AstrBotDevs/AstrBot/pull/12198#pullrequestreview-6509499191) and suggested we build an `At` from the user ID for `text_mention` too, keeping Bob as the display name. That change could go into a separate adapter PR.

Had I started the test by constructing an `At` for Bob, both messages would probably have passed. The part I wanted to see was whether Bob ever made it that far.

**December 26, evening update** [The author of #12194](https://github.com/AstrBotDevs/AstrBot/pull/12194#issuecomment-8082663861) reproduced the problem with my script and [made settings updates to the same knowledge base run one at a time](https://github.com/AstrBotDevs/AstrBot/commit/9becb0d321131954d43b036dde366de1807a0ac6). [The author of #12198](https://github.com/AstrBotDevs/AstrBot/pull/12198#issuecomment-8086798884) [added support for Telegram’s `text_mention`](https://github.com/AstrBotDevs/AstrBot/commit/35d6813f4d13a13a8166aeab4ba4ffef2729831a) and tried both greetings again. Both went into the group history, and neither triggered `request_llm`. A plain `hello` still got a reply.
