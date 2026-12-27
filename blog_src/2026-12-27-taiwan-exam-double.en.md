---
type: post
title: How did a photo of Earth get paired with rocks on the ocean floor?
date: 2026-12-27
rss_time: 21:15:00+08:00
description: I ran Taiwan Exam twice for each of the seven GSAT papers. The checker flagged 208 pairs of science questions for similar settings. After a fix, one pair remained. I kept both questions.
tags: [Taiwan Exam, GSAT, Question writing, Adaptive practice, Testing]
---

[Last time I ran all seven papers](/blog/en/2026-12-26-taiwan-exam-seven-papers/), I found a C in the denominator on Math B. This time I wanted a second paper to try a few days after finishing the first. I asked the AI to use Taiwan Exam to write forms A and B for each of the seven papers.

The checker flagged **208 pairs of science questions** for similar settings.

I picked question 3 on form B. An astronaut near the Moon has photographed Earth just as it starts to disappear behind the lunar surface. Here are three questions on form A that the checker wanted me to look at alongside it.

| Science A | What's in the question |
| --- | --- |
| 28 | Three stars that look equally bright |
| 29 | A crescent Earth seen from near the Moon |
| 30 | The ages of rocks on either side of a ridge on the ocean floor |

I could see why 29 was there. What was 30 doing on that list?

## Two characters were enough

I opened the records saved when the questions were written. All three had 地科, short for Earth science, in the subject field. A little further down was `domain_family`, one of the fields the checker used to identify the setting of a question. All three said 地科 there too.

Those two characters could pair a single question with several on the other paper. That's how the rocks got to the Moon.

I still wanted to know if both papers had drawn on the same news story. Even the source IDs would have missed the pair I was most interested in. Form A called its source `moon`. Form B called it `earthset`.

The checker now skips a repeated subject label when it looks for a setting. For current events it also looks up the source URL in each paper's own records. That left **question 29 on A and question 3 on B**. The two photographs came from [the same NASA report on the lunar flyby](https://www.nasa.gov/news-release/nasas-artemis-ii-crew-beams-official-moon-flyby-photos-to-earth/).

I kept both. A asks what the light and shadow tell you about the direction of the sunlight and which object is closer. On B you compare the span of Earth's bright arc with the width of the frame to estimate how many degrees Earth takes up in the sky. Even with the answer to one in hand, you have to look at the other photograph again.

## What if I print it twice as large?

To try a variation, paste this into a chat with the [updated Taiwan Exam skill](https://github.com/niansia/taiwan-exam/releases/tag/hosted-2026.12.27.2) installed.

> Write one GSAT science question with a single correct choice. A camera has a horizontal field of view of 6 degrees. One student doubles the size of the whole photograph. Another crops it to the middle half of its width, then enlarges the result to the same width as the first print. Both prints show the entire Moon. Assume angles are proportional to horizontal distances on the original image. Ask how each student should estimate the Moon’s angular diameter. Keep the arithmetic easy. Wait for my answer before explaining each choice.

The line I'd check first is the one that tells me **which image spans 6 degrees from edge to edge**. Leave that out and someone who gets the arithmetic right could still be measuring the wrong frame.

## What comes after a wrong answer?

In a local test of adaptive English practice, I deliberately missed a level 2 question about a radio interview. The next question dropped to level 1 and gave me a library pickup notice. I got that right and went back to level 2. This time a night editor said the online story could still be changed, but the trucks had left at dawn. One more correct answer took me to a level 3 question about a clothing repair event.

All four asked me to infer meaning from context. To try that sequence, open the [GSAT practice studio](https://niansia.com/taiwan-exam/gsat-studio.html), choose 自習與診斷 (practice and diagnostics), then select 英文 (English) and set the starting difficulty to 中 (level 2). The studio has 56 questions across the seven papers. It picks from that set and stops when it runs out. If you're timing yourself on [the two sets of GSAT practice papers for Taiwan’s academic year 116](/exams/116/ab/), the order and difficulty stay fixed throughout the paper.

There are 14 papers, each with a question booklet, worked solutions and a self-study page. Counting subparts separately gives 540 responses. The page can check 416 automatically. For the other 124 you can compare your work with the solutions or scoring criteria. The forms haven't been tried with students yet. I'd use the second one for another round of practice a few days later. It's too early to tell how much of a score change comes from the difference between the papers.
