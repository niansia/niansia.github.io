---
type: post
title: An integer, a zip file, and two AstrBot merges
date: 2026-10-21
description: What a tool loses when 20 becomes a string, and what happens when two logs have the same filename.
tags: [open source, AstrBot, Gemini]
---

AstrBot merged two of my pull requests on October 21. One adds a log download to the dashboard. The other fixes a Gemini request that could fail before it ever reached the network. Looking at the two changes together, the interesting part in each was deciding what had to survive a change of format.

## What happens to 20?

Imagine a tool that asks how many results to fetch. You can pick 10, 20 or 50. A person reading a menu knows what to do. The tool may accept `20` and reject `"20"`.

In [#10635](https://github.com/AstrBotDevs/AstrBot/pull/10635), Gemini only accepts an enum on a string field, while the tool expects an integer. I kept the integer type and put the choices in the description the model reads. The tool still validates the result. There is a tradeoff here. The model can still pick 30, and the tool has to catch it.

That is why the test goes one step past inspecting the converted JSON. It builds an actual SDK object from the result. That constructor was where the original request fell apart.

## Two files named astrbot.log

The [log export in #10418](https://github.com/AstrBotDevs/AstrBot/pull/10418) runs into a similar question. Two directories can each have a file called `astrbot.log`. Flatten the paths and the names collide. Keep the absolute paths and a bug report now includes a map of someone's machine.

Files under the data directory keep their relative paths. Other files go under `external/`, with a numbered subdirectory for a collision. A `manifest.json` tells the person reading the archive which files made it in and which ones were unreadable when the archive was built.

One last detail matters when reporting a bug. The log text itself can still contain conversations or other private information. I would open the archive and read through it before attaching it to a public issue.
