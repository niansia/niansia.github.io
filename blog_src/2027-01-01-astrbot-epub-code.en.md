---
type: post
title: AstrBot read the answer as a page number
date: 2027-01-01
rss_time: 01:42:46+08:00
description: I put one addition problem in an EPUB. AstrBot kept the headings for the sample input and output, but 123, 234 and 357 all disappeared. So did the closing code fences.
tags: [open source, AstrBot, Python, EPUB, knowledge base]
---

I put `42` on a line by itself at the end of a little ebook. I wanted AstrBot to throw it away. A few lines earlier I had another number, `357`, that I wanted it to keep.

Either one could pass for a page number. The difference was that `357` sat inside a code block. It was the answer to the only addition problem in the book.

## What was left of the exercise?

I ran the EPUB through the parser AstrBot uses for knowledge base imports. It finished without an error. Under each of the two headings, `Input` and `Expected output`, I found a single line of backticks.

I took the same file back one step and checked what MarkItDown had read.

| Example | Fresh out of MarkItDown | After EPUB cleanup |
| --- | --- | --- |
| Sample input | 123 and 234 on separate lines | Both gone |
| Expected output | 357 | Gone |
| Two copies of `print("hi")` | Two lines | One line |
| Literal HTML entities | `&lt;div&gt;` | `<div>` |

The `42` at the end was gone too. That was the one number I wanted to lose.

## Where did the closing fence go?

I followed [the cleanup loop in EpubParser](https://github.com/AstrBotDevs/AstrBot/blob/41835b120a26d9927dd8aa849dd380e1d2649e3a/astrbot/core/knowledge_base/parsers/epub_parser.py#L134-L164) through the sample input. It skips lines containing just one to three digits. Once 123 and 234 were gone, the opening and closing lines of backticks were identical, with nothing left between them.

The next check drops repeated lines. There went the closing fence.

Letting numbers through would bring back page 42, and I'd still be missing the second `print("hi")`. Some examples could get lost even earlier. A literal `[1](#ref1)` in a Markdown tutorial looks just like a footnote to the link cleaner.

## Two copies of 123

In [PR #12339](https://github.com/AstrBotDevs/AstrBot/pull/12339) I set the fenced blocks aside before cleaning the surrounding prose. I put `123` in the regression test twice, once inside an example and once on a line of its own in the body of the book. Only the first copy should survive.

I then ran the book through `KBHelper.upload_document` and intercepted the two sets of strings headed for storage. One contained the chunks to save, the other the inputs prepared for the embedding model. Both went from zero intact examples to four. I stopped there without calling a model or writing to a database.

I attached the book, the script and the original output to [issue #12338](https://github.com/AstrBotDevs/AstrBot/issues/12338). All 82 related tests passed locally. The PR was still open when I wrote this.

I checked the last page again. No 42. Still 357.
