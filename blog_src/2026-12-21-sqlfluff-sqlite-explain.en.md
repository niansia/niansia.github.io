---
type: post
title: SQLite gave me seven rows. SQLFluff stopped at column one.
date: 2026-12-21
rss_time: 00:08:00+08:00
description: PRAGMA user_version parsed on its own. So did EXPLAIN SELECT 1. Putting the two together led to my first merged pull request in SQLFluff.
tags: [Open source, SQLFluff, SQLite, Python, Testing]
---

Last night I ran this on Windows.

```sql
EXPLAIN PRAGMA user_version;
```

SQLite 3.50.4 gave me seven rows of instructions. SQLFluff stopped at line one, column one of the same file. I took off `EXPLAIN` and tried again. It parsed.

Did SQLFluff recognize `EXPLAIN` at all? I tried a smaller query.

```sql
EXPLAIN SELECT 1;
```

That parsed too.

## Two pieces that worked on their own

`PRAGMA user_version` reads a version number an application can store in a SQLite database. Put [`EXPLAIN`](https://www.sqlite.org/lang_explain.html) in front and you can see how SQLite would read it. Those seven rows were seven instructions for the SQLite virtual machine.

SQLFluff checks SQL for style and other problems. To do that, it first has to work out how the parts of a statement fit together. I put a second example in [issue #9575](https://github.com/sqlfluff/sqlfluff/issues/9575).

```sql
EXPLAIN QUERY PLAN CREATE TABLE t_new AS SELECT 1 AS id;
```

This one failed too. Again, the statement that followed the prefix parsed just fine on its own.

A [review comment on #9249](https://github.com/sqlfluff/sqlfluff/pull/9249#discussion_r4629102214) pointed to the missing piece. SQLFluff's SQLite dialect already knew both ways to start the statement. For what came next, it still looked at just four alternatives in the shared ANSI grammar. Queries, inserts, updates and deletes were covered. Pragmas and table creation were missing.

## One entry to leave out

Adding two more alternatives would get both examples through. But the SQLite dialect already had a list of statements it could parse. Would the next person adding syntax remember to update both lists?

[The patch](https://github.com/sqlfluff/sqlfluff/pull/9576/files) reuses the SQLite list. There was one catch. **`EXPLAIN` is itself a statement.** Leaving it out of the copy avoids direct recursion.

```python
explainable_stmt = StatementSegment.match_grammar.copy(
    remove=[Ref("ExplainStatementSegment")],
)
```

## The indentation was the part I wanted to see

I ran both examples against the original parser and the patched one. The exit codes went from two ones to two zeroes. Stripping the line numbers, positions and other details from the output left me with these lines.

```text
explain_statement
    pragma_statement

explain_statement
    create_table_statement
```

The indentation tells me the parser recognized the operation inside each statement. If it had recognized the prefix and swallowed everything after it as a lump of text, a successful exit code alone wouldn't have told me.

I used AI to help trace the grammar, write the patch and tests, and draft the explanation. I also [wrote up how I checked the two trees on Windows](https://github.com/sqlfluff/sqlfluff/pull/9576#issuecomment-7889936223). The 162 related tests passed on both Windows and Ubuntu.

## December 21 update

At 2:33 a.m. Taipei time, [vidigoat wrote “LGTM!”](https://github.com/sqlfluff/sqlfluff/pull/9576#pullrequestreview-6431812434). Nine minutes later, [#9576](https://github.com/sqlfluff/sqlfluff/pull/9576), my first pull request to SQLFluff, landed on `main`. [The issue closed](https://github.com/sqlfluff/sqlfluff/issues/9575#event-40039815325) a couple of seconds later.

Both examples parsed on [the merged commit](https://github.com/sqlfluff/sqlfluff/commit/07b66c2cb968619be23a8e73b49ee3d4b437fe61). The second example is worth one more line of output.

```text
explain_statement
    create_table_statement
        select_statement
```

That last line is the query in `AS SELECT 1 AS id`. The parser that stopped at the first character can now see all the way down to the query inside the table definition.
