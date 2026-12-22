---
type: post
title: AstrBot saved A’s settings to profile B and returned HTTP 200
date: 2026-12-21
rss_time: 22:32:00+08:00
description: I clicked Save without typing a thing and B’s wake word changed to /bot-A. AstrBot merged the fix on December 22. Then I tried typing while the save was in flight.
tags: [Open source, AstrBot, Vue, Testing]
---

[This morning I switched chats](/blog/en/2026-12-21-astrbot-code-review/) while a file was still uploading. Tonight I tried the same thing on AstrBot’s settings page. I selected A, then picked B before A finished loading.

B’s wake word appeared in the form. I watched the last letter of `/bot-B` change to an A all by itself.

![The selector still says Profile B. The wake word is /bot-A and the reply prefix belongs to A too.](img/astrbot-config-switch/profile-b.png)

I had two temporary profiles to play with, so **I clicked Save without changing a thing.**

## What made it into B’s file?

I used Playwright in Chrome to mock the reads. I held A’s response until I could see B in the form, then let A through. That gave me a repeatable test regardless of how fast I clicked.

The browser sent A’s wake word and reply prefix to `/api/v1/config-profiles/B`. I captured the request body before and after the fix and replayed each one unchanged through AstrBot’s FastAPI route. I stubbed out dashboard identity, lifecycle and connectivity checks. For each run I checked the JSON on disk and loaded B again with a fresh `AstrBotConfig`.

| Version | Saving B | B’s wake word on reload | Reply prefix |
| --- | --- | --- | --- |
| Before | HTTP 200 | `/bot-A` | `[Bot A]` |
| After | HTTP 200 | `/bot-B` | `[Bot B]` |

The server wrote exactly what it received both times. A test that checked just the status code would have passed before the fix. [The write and reload log](/assets/data/astrbot-config-switch/persist.txt) also shows that A’s file stayed intact.

## What if the late response is also for B?

For the A to B switch I reported in [issue #12124](https://github.com/AstrBotDevs/AstrBot/issues/12124), checking the selected profile ID would have been enough to discard A’s response. Then I tried selecting B twice.

Here’s the sequence in [the regression test](https://github.com/AstrBotDevs/AstrBot/blob/33af87a7bb96d48fe257094e60bf1c368ebb5239/dashboard/tests/configProfileLoading.test.mjs#L28-L54).

1. Select B → A → B and let the last request for B finish first.
2. Edit the wake word to `/edited`.
3. Let the first B request return `/old`, release A’s response, then save.

I tried checking just the profile ID. The test sent `/old`. Both requests had the right ID for B, and I’d lost the edit.

[Each load now gets a sequence number](https://github.com/AstrBotDevs/AstrBot/blob/33af87a7bb96d48fe257094e60bf1c368ebb5239/dashboard/src/views/ConfigPage.vue#L562-L586). Only the most recently issued request gets to fill in the form. This time B received `/edited`.

## Two more places to switch profiles

Review turned up two more places where the user might switch profiles while waiting. [Refreshing the menu after a rename](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002419327) could take the form down along with an unsaved draft. And if [saving A was waiting for two-factor confirmation](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002419340), switching to B needed to dismiss A’s prompt.

I added three tests. All three failed against my first patch. After [the follow-up](https://github.com/AstrBotDevs/AstrBot/pull/12125/commits/33af87a7bb96d48fe257094e60bf1c368ebb5239), those three and the original two passed. [My local test log](/assets/data/astrbot-config-switch/verification.txt) includes the requests the browser sent.

One last question came up in review. Did CI pick up tests under the dashboard directory? I found all five by name in [the Dashboard job](https://github.com/AstrBotDevs/AstrBot/actions/runs/50821393989/job/156844743528) and [linked the run in my reply](https://github.com/AstrBotDevs/AstrBot/pull/12125#discussion_r5002636952).

By the evening of December 21, all three review threads were resolved. All 146 Dashboard tests passed on that revision.

## December 22 update

At 2:53 p.m. in Taiwan, AstrBot merged [PR #12125](https://github.com/AstrBotDevs/AstrBot/pull/12125) into `master` and closed [issue #12124](https://github.com/AstrBotDevs/AstrBot/issues/12124).

[RC-CHN caught another timing issue before the merge](https://github.com/AstrBotDevs/AstrBot/pull/12125#issuecomment-7940171798). If I keep typing after clicking “Save and switch,” which edits did the server actually save?

I added a local test. I set A’s wake word to `/first` and chose to save and switch to B. Once the request went out, I typed `/second`. Only then did I let the mock server report success.

My earlier patch switched to B and lost `/second`. [The merged version](https://github.com/AstrBotDevs/AstrBot/blob/454ad18f77dc7c490a1499b54935f132d2e2116a/dashboard/src/views/ConfigPage.vue#L636-L645) remembers that it sent `/first`. It stays on A with `/second` still in the form and marked as unsaved.

The merge changed just the settings page. I ran the five tests from review alongside this extra case locally. [All six passed](/assets/data/astrbot-merged-2026-12-22.txt).
