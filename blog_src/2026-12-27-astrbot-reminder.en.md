---
type: post
title: I changed the minutes. Where did the extra eight hours come from?
date: 2026-12-27
rss_time: 21:33:00+08:00
description: Two 9 am reminders ended up eight hours apart. AstrBot merged the fix on December 31. I tried it with a date in 1900, when Kolkata’s UTC offset included ten extra seconds.
tags: [open source, AstrBot, Python, JavaScript, time zones]
---

I set two reminders for 9 am. To push them back five minutes, I changed `00` to `05` in each minutes field. I left the hours alone.

After saving, one was due at 9:05 am. The other was due at **5:05 pm**.

This was the example I used in [AstrBot #12241](https://github.com/AstrBotDevs/AstrBot/issues/12241). Both were one-shot reminders in `Asia/Shanghai`. The only difference was the `+08:00` I had typed at the end of the second timestamp. The scheduler initially had both down for 01:00 UTC.

## The hours already differed when the editor opened

I set the editor’s time zone to UTC and recorded the value going into each field and the scheduled time after saving. The last column converts that time back to Shanghai time.

| Time supplied | Editor (UTC) | After saving (UTC) | Shanghai time |
| --- | --- | --- | --- |
| `09:00` | 09:00 | 09:05 | 17:05 |
| `09:00+08:00` | 01:00 | 01:05 | 09:05 |

I’d expected the editor to get the same value twice, since both reminders were due at the same instant. Then I looked at [the code that returns the job](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/astrbot/dashboard/services/cron_service.py#L27-L47). It handed back the original `run_at` string.

Give `2099-01-02T09:00:00` to [the scheduler](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/astrbot/core/cron/manager.py#L407-L417) and it looks up the job’s time zone. Give the same string to [the editor](https://github.com/AstrBotDevs/AstrBot/blob/8a59465f29718e5813bedfebc89f95afcbca1bd9/dashboard/src/views/CronJobPage.vue#L749-L762) and JavaScript’s `new Date(value)` uses the local time zone. Both read nine o’clock. One meant nine in Shanghai, the other nine in UTC.

Changing the minutes sends the whole timestamp back. This time it came back as `09:05Z`. The trailing `Z` made it explicit that I meant nine in UTC. An eight-hour difference I could see in the form was now in the schedule.

## What goes after nine o’clock?

In [PR #12242](https://github.com/AstrBotDevs/AstrBot/pull/12242), I filled in the missing offset when returning a one-shot reminder to the dashboard. The offset comes from the job’s time zone on that date. The reminder with `+08:00` goes through unchanged. Both original strings stay in the database.

I paused APScheduler and compared the next run times using a temporary SQLite database. I ran the Vue component’s time functions in Node. That saved me a wait until 2099. With the change, both reminders moved from 01:00 to 01:05 UTC.

All 103 local scheduling tests passed, as did the [Windows, macOS and Ubuntu jobs on GitHub](https://github.com/AstrBotDevs/AstrBot/actions/runs/52114822871). Then Sourcery [asked about offsets with seconds](https://github.com/AstrBotDevs/AstrBot/pull/12242#discussion_r5066511751), so I moved the date back nearly two hundred years.

I picked January 2, 1900 in `Asia/Kolkata`. Here’s what Python gave me for nine that morning.

```text
1900-01-02T09:00:00+05:21:10
```

The scheduler got 03:38:50 UTC. Feeding that string to the same `new Date(value)` produced `Invalid Date` and an empty field.

To reproduce [the other review comment](https://github.com/AstrBotDevs/AstrBot/pull/12242#discussion_r5066511745), I had to put a time zone of the wrong type directly into SQLite. The regular dashboard form writes a string. Both cases came up after I submitted the first patch.

I went in looking for eight hours. Now I’m keeping an eye on those last ten seconds, too. Dropping them would put nine o’clock ten seconds off.

## December 31 update

AstrBot merged [PR #12242](https://github.com/AstrBotDevs/AstrBot/pull/12242) into `master` this morning and [closed #12241](https://github.com/AstrBotDevs/AstrBot/issues/12241).

In my Kolkata test, I’d let the server look up the offset for that date. What if the stored timestamp already ended in `+05:21:10`? [RC-CHN caught that case before the merge](https://github.com/AstrBotDevs/AstrBot/commit/7ca390d0b7e8841b79bcfab7b0e3d0e3999ddd20) and also covered older reminders that kept the time only in `cron_expression`.

I ran [the merged `serialize_job()`](https://github.com/AstrBotDevs/AstrBot/blob/4bb6524e6040000f62ef0bd659eb67d0950ea7fe/astrbot/dashboard/services/cron_service.py#L30-L82) in isolation and passed the timestamps to Node. With or without the explicit offset, `new Date()` read nine in Kolkata as 03:38:50 UTC. Trimming the ten seconds off the offset would have given me 03:39:00.

I went back to the two Shanghai reminders and changed the minutes to `05` again. [Both landed at 9:05 am](/assets/data/astrbot-reminder-2026-12-31.txt).
