---
type: post
title: Both fields require CNY. Why does the second one ask for an integer?
date: 2026-12-29
rss_time: 23:07:14+08:00
description: I reversed the order of two types in a tool declaration. By the time the Gemini SDK built the request, one of the two required fields could no longer take its only valid value.
tags: [open source, AstrBot, Code Review, Gemini, JSON Schema]
---

I gave two currency fields the same answer, `"CNY"`. Both passed. I tried `"USD"` and then the integer `1`. Both fields rejected both answers.

I was looking at [AstrBot PR #12284](https://github.com/AstrBotDevs/AstrBot/pull/12284), which carries constant tool arguments over to Gemini. If a currency must be `"CNY"`, the idea is to give the model a list with just that one choice.

I used Pydantic's `primitive_type_array` format and added `const` through `json_schema_extra`. With the titles left out, here are the two properties.

```json
{
  "first":  {"type": ["string", "integer"], "const": "CNY"},
  "second": {"type": ["integer", "string"], "const": "CNY"}
}
```

Those first three checks used a JSON Schema validator. Either type list allows a string or an integer. The constant narrows both down to one possible answer.

## What went into the request?

[Last time I looked at an address field in Gemini](/blog/en/2026-12-26-astrbot-gemini-address/), I stopped at `ToolSet.google_schema()`. This time I wanted to see what survived once the SDK serialized the tool declaration.

I passed the two type lists directly to the converter and caught the request locally with `httpx.MockTransport`. No model call was needed. Here's what came through in `properties`.

```json
{
  "first":  {"enum": ["CNY"], "type": "STRING"},
  "second": {"type": "INTEGER"}
}
```

Both fields were still in `required`. **The second field had to be filled in, and its only valid answer no longer fit.**

The [converter on `a0846de`](https://github.com/AstrBotDevs/AstrBot/blob/a0846dedd3da7e5943945df9a28da2d684ab692c/astrbot/core/agent/tool.py#L358-L416) picks the first non-null type in the list. By the time it checks the constant in the second field, the only question left is whether `"CNY"` is an integer. It fails that check and the converter leaves out the enum.

I tried a local change. When there's a `const`, try the declared types in order and pick the first one that accepts the value. Keep the old fallback if none do. The six existing tests still passed, and the two new ones went from red to green.

I attached [both outputs to my review](https://github.com/AstrBotDevs/AstrBot/pull/12284#pullrequestreview-6546845408). Side by side, the first field looks exactly the same. The second one finally gets its list of one.
