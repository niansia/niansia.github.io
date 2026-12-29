---
type: post
title: Why did {} count as a billing address?
date: 2026-12-26
rss_time: 21:54:00+08:00
description: I gave three addresses the same definition in an AstrBot tool. Only the billing address got away with leaving out the city.
tags: [open source, AstrBot, code review, Gemini, JSON Schema]
---

Delete `billing` and validation fails. Put it back, leave it empty, and the same check passes.

While reviewing [AstrBot PR #12168](https://github.com/AstrBotDevs/AstrBot/pull/12168), I made up a tool called `ship` and gave it three addresses. Ship to Rome, send the bill to Oslo, and put the office in Paris. To keep things simple, the only field you had to fill in for an address was the city.

```json
{
  "shipping": {
    "city": "Rome",
    "billing": {"city": "Oslo"}
  },
  "office": {"city": "Paris"}
}
```

AstrBot converts the tool's parameter schema for Gemini. I ran the same validator locally on both the original schema and the converted one. Both accepted the data above. Then I started over with all three cities each time and changed one thing.

| Change | Before | After |
| --- | --- | --- |
| Set `office` to `{}` | Fail | Fail |
| Drop the shipping city | Fail | Fail |
| Drop `billing` | Fail | Fail |
| Set `billing` to `{}` | Fail | Pass |

It was the last two rows that caught my eye. AstrBot still knew to ask for a billing address. It had forgotten what went in one.

## What's different about Oslo and Paris?

All three addresses use `$ref` to point to the same `Address` definition. The office can use it as is. The shipping address has one extra requirement. Along with the city, I want a billing address. I added that requirement right next to the `$ref` on `shipping`.

```python
ref = {"$ref": "#/$defs/Address"}

properties = {
    "office": ref,
    "shipping": {
        **ref,
        "properties": {
            "billing": ref,
        },
        "required": ["billing"],
    },
}
```

If an `Address` itself contained another `Address`, you could keep expanding it forever. The author had already handled that case in [an earlier round of review](https://github.com/AstrBotDevs/AstrBot/pull/12168#discussion_r5035846678). When the converter sees a reference it's already following, it keeps just the type.

But my `Address` only has a `city`. If every address came with a billing address of its own, why didn't I need one for the office in Paris?

## Which comes first, merging or expanding?

[This line](https://github.com/AstrBotDevs/AstrBot/blob/63a1e971882549f305c866490c3dcd7f26827317/astrbot/core/agent/tool.py#L212) merges the fields from `Address` with the ones I added to `shipping`, then expands the result. By the time the converter reaches `billing`, it can no longer tell who put it there. It's in the middle of expanding `Address` and here comes another `Address`. All that's left of the second one is `{"type": "object"}`.

I tried reversing the order locally. When expanding `Address`, I add it to the list of references I'm following. For the fields that belong to `shipping` itself, I use the list I came in with. Then I merge the results.

```python
return merge(
    inline(target, (*chain, ref)),
    inline(siblings, chain),
)
```

Now all four edits in the table failed validation. Putting Oslo back made the example pass again. The 14 existing tests in `test_tool_google_schema.py` passed both ways.

I attached [the script and both sets of output to my review](https://github.com/AstrBotDevs/AstrBot/pull/12168#pullrequestreview-6514842350). The script only goes as far as `ToolSet.google_schema()`, then checks both schemas with the same validator. It never sends a request to Gemini.

You can leave Oslo out of the reproduction. Just make sure to keep the braces.

## December 29 update

[The author added these addresses to the test suite](https://github.com/AstrBotDevs/AstrBot/pull/12168#issuecomment-8122797336). In [`a700acb`](https://github.com/AstrBotDevs/AstrBot/commit/a700acb04c9e0678e02bb1553d18f0d831390bf3), only the expansion of the `$ref` target adds that reference to the chain. Sibling fields get the original chain, so reusing the address definition for `shipping.billing` no longer looks recursive. The author reported that the new case failed on the earlier revision and all 15 tests in the file passed after the change.
