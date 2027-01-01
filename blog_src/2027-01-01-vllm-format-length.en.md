---
type: post
title: Why does an eight-character minimum trip up vLLM?
date: 2027-01-01
rss_time: 21:28:36+08:00
description: A SecretStr field worked. So did an eight-character minimum on a plain string. Put them together and vLLM said xgrammar couldn't handle the schema. I tried seven characters, then eight.
tags: [open source, vLLM, Code Review, Python, Pydantic, xgrammar]
---

```python
value: SecretStr = Field(min_length=8)
```

I could get vLLM to accept that line two ways. Drop `Field(min_length=8)`, or change `SecretStr` to a plain `str`.

I was reading [vLLM PR #78347](https://github.com/vllm-project/vllm/pull/78347). When Pydantic turns a `SecretStr` field into JSON Schema, it adds `"format": "password"`. The PR lets the xgrammar backend treat a string with an unfamiliar format as a plain string.

So could I give it the same length limit I'd put on any other string?

## Seven characters, then eight

On `488cd08`, I selected xgrammar explicitly and passed the schema from that field to vLLM's validator. It told me the schema used features xgrammar didn't support. I got the same error with a `bytes` field and `max_length=16`.

I took the individual string schemas straight to xgrammar 0.2.9 to see which strings it would accept.

| Format and length limit | Input | Accepted? |
| --- | --- | --- |
| password, at least 8 | `1234567` | No |
| password, at least 8 | `12345678` | Yes |
| binary, at most 16 | 16 copies of x | Yes |
| binary, at most 16 | 17 copies of x | No |
| email, at least 20 | `a@b.co` | Yes |

That last row is why I'd keep the check for formats xgrammar knows. It recognized `email` and let a six-character address through. For the two unfamiliar formats, a single character on either side of the limit made the difference.

## Two checks on the same field

In [vLLM's validator](https://github.com/vllm-project/vllm/blob/488cd089f024e0cb69971f8b8ca0a82e1ea6260b/vllm/v1/structured_output/backend_xgrammar.py#L380-L396), the warning says the format will be ignored. A few lines later, [the length check](https://github.com/vllm-project/vllm/blob/488cd089f024e0cb69971f8b8ca0a82e1ea6260b/vllm/v1/structured_output/backend_xgrammar.py#L336-L339) still sees a `format` key. That's enough to reject the field.

I tried dropping the ignored format from a local copy of the schema during validation. Both fields passed. The validator still rejected `email` and `pattern` paired with length limits.

The combination already failed on `main`. I attached [the repro, output and a small Python diff to my review](https://github.com/vllm-project/vllm/pull/78347#pullrequestreview-6583598679) and asked about adding that first line to the tests. I saw a similar check in the Rust frontend. I only ran the Python side.
