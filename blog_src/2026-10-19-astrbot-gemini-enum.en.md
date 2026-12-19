---
type: post
title: Fixing AstrBot's Gemini provider failing on integer enums
date: 2026-10-19
description: Reported to AstrBot that its native Gemini provider fails every request locally when a tool parameter has an integer enum, and the fix was merged on October 21.
tags: [open source, AstrBot]
---

While reading [AstrBot](https://github.com/AstrBotDevs/AstrBot)'s source I found that with the native Gemini provider, a single tool parameter with an integer enum makes every conversation fail, so I reported it as [#10634](https://github.com/AstrBotDevs/AstrBot/issues/10634). Such parameters are common: FastMCP turns `Literal[10, 20, 50]` into `{"type": "integer", "enum": [10, 20, 50]}`. `ToolSet.google_schema()` copied the enum as is, but google-genai's `Schema.enum` only takes strings, so building `types.Tool` raised a `ValidationError` locally. The request was never sent, the user only saw "All chat models failed", and every other tool in the same set became unusable too. I reproduced it end to end with a FastMCP tool, a local fake Gemini endpoint and a OneBot client standing in for NapCat.

The fix is in [PR #10635](https://github.com/AstrBotDevs/AstrBot/pull/10635). Turning the values into strings is not enough, because the Gemini API only allows an enum on string fields and answers 400 otherwise; turning the field into a string does not work either, because the model would send `"20"` and a tool that expects an integer rejects it. So string fields keep their enum, while other fields keep their type, drop the enum and list the allowed values in the description: the model still sends an integer and the tool's own validation still applies. A `null` in the enum becomes `nullable`, and the tool's own schema is left untouched. The tests cover integer, boolean and nullable string enums and build a real `types.Tool` to confirm it no longer fails. The PR was merged on October 21.
