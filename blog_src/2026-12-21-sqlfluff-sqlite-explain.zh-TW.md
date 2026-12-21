---
type: post
title: SQLite 回了七列，SQLFluff 卻說第一個字就錯了
date: 2026-12-21
rss_time: 00:08:00+08:00
description: PRAGMA user_version 單獨寫沒問題，EXPLAIN SELECT 1 也能過。把兩句各取一半，SQLFluff 卻讀不下去了。我在 SQLFluff 的第一個 PR 修好了這個問題，已經合併了。
tags: [開源貢獻, SQLFluff, SQLite, Python, 軟體測試]
---

昨晚我在 Windows 上跑了這句 SQL。

```sql
EXPLAIN PRAGMA user_version;
```

SQLite 3.50.4 回了七列指令。換成 SQLFluff 解析同一個檔案，錯誤訊息指向第一行、第一個字元。我把開頭的 `EXPLAIN` 刪掉，再跑一次。過了。

那 SQLFluff 到底認不認得 `EXPLAIN`？換一句試試。

```sql
EXPLAIN SELECT 1;
```

也過了。

## 兩邊都認得，接起來就不行

`PRAGMA user_version` 可以讀取應用程式存在 SQLite 資料庫裡的版本號。在前面加上 [`EXPLAIN`](https://www.sqlite.org/lang_explain.html)，就能看到 SQLite 準備怎麼讀它。這也是為什麼我會拿到七列，裡頭每一列都是一條虛擬機指令。

SQLFluff 是檢查 SQL 寫法的工具，得先把句子拆成有意義的結構。我在 [Issue #9575](https://github.com/sqlfluff/sqlfluff/issues/9575) 裡又放了第二個例子。

```sql
EXPLAIN QUERY PLAN CREATE TABLE t_new AS SELECT 1 AS id;
```

這次連建表也卡住了。兩句的共同點是，拿掉前面的解釋指令，剩下的 SQL 都能單獨解析。

翻到 [#9249 的審查討論](https://github.com/sqlfluff/sqlfluff/pull/9249#discussion_r4629102214)，線索就在那裡。SQLFluff 的 SQLite 方言已經認得 `EXPLAIN` 和 `EXPLAIN QUERY PLAN` 兩種開頭，接下來卻只從共用的 ANSI 文法裡挑四種寫法。查詢、插入、更新、刪除都有，`PRAGMA` 和建表都沒在其中。

## 名單裡還有它自己

要讓這兩個例子過關，補上兩個選項就夠了。不過，SQLite 方言本來就有一份自己能讀的語句清單。等下次有人替它加新語法，還得記得回來再補一次嗎？

[這次的修改](https://github.com/sqlfluff/sqlfluff/pull/9576/files)直接複用那份清單。這裡有個小細節，**`EXPLAIN` 本身也是一種語句**。所以複製文法時，要把它本身拿掉，避免直接遞迴。

```python
explainable_stmt = StatementSegment.match_grammar.copy(
    remove=[Ref("ExplainStatementSegment")],
)
```

## 最後我看的是縮排

我把原版和修正版各跑了一遍。原版兩次都回傳 `exit 1`，修正版兩次都是 `exit 0`。接著我把輸出裡的行號、位置和其他細節先拿掉，留下這幾行。

```text
explain_statement
    pragma_statement

explain_statement
    create_table_statement
```

縮排告訴我，解析器把「讀版本號」和「建立資料表」分別放進了正確的位置。要是它只認得前面的 `EXPLAIN`，把後面當成一大段文字吞掉，光看程式成功結束還真看不出來。

我用 AI 協助查文法、修改程式、寫測試和整理說明，也在[討論裡](https://github.com/sqlfluff/sqlfluff/pull/9576#issuecomment-7889936223)寫下自己在 Windows 上怎麼核對這兩棵樹。相關的 162 項測試在 Windows 和 Ubuntu 都通過了。

## 12 月 21 日補記

凌晨 2:33，維護者 [vidigoat 留了一句「LGTM!」](https://github.com/sqlfluff/sqlfluff/pull/9576#pullrequestreview-6431812434)。九分鐘後，我第一次送給 SQLFluff 的 [PR #9576](https://github.com/sqlfluff/sqlfluff/pull/9576) 就合併進了 `main`，[原本的 Issue](https://github.com/sqlfluff/sqlfluff/issues/9575#event-40039815325) 也跟著關閉了。

用[合併後的版本](https://github.com/sqlfluff/sqlfluff/commit/07b66c2cb968619be23a8e73b49ee3d4b437fe61)重跑，兩句都過了。第二句的輸出再往下看一行，還有一層縮排。

```text
explain_statement
    create_table_statement
        select_statement
```

最裡面那行就是 `AS SELECT 1 AS id` 裡的查詢。從第一個字就卡住，到連建表裡的查詢都讀得出來，這三行把差別說清楚了。
