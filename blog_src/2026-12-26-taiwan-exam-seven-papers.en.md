---
type: post
title: I ran seven practice exams and found a C in the denominator
date: 2026-12-26
rss_time: 01:51:00+08:00
description: On a Taiwan Exam proof, an answer bubble swallowed a corner of a trapezoid. Five questions later, a post could move a lot farther than I had in mind.
tags: [Taiwan Exam, GSAT, PDF layout, testing]
---

Take a look at question 14 on the Math B paper. Can you find the top right corner of the trapezoid?

![In the first proof, the C at the top right corner sits inside the answer bubble marked 14-4. The line under the bubble cuts through the trapezoid.](img/taiwan-exam-seven-papers/b14-before.png)

It's inside the bubble marked 14-4.

For this update to [Taiwan Exam](/notes/en/taiwan-exam-design/), I had the local AI skill run all the way from writing questions and working out solutions to producing the PDFs. I ran it for all seven papers in the 116 academic year GSAT practice set. Chinese reading, Chinese writing, English, Math A, Math B, social studies and science came to 132 pages including solutions. This image came from one of the proofs.

## How tall is a line of text?

Open the diagram on its own and C is right where it belongs. Open the four answer bubbles on their own and they look fine too.

The trouble starts when you put them on the same page. The fraction bar sits roughly halfway up the line of text. The denominator extends well below it. The layout code started the next figure too high up the page.

I tightened the wording so the given dot product and its value fit on the same line. The layout code now also reserves space for the lower half of the answer grid before placing the figure.

![The revised proof leaves a gap below the denominator. D, the length 3 and C are all legible above the trapezoid.](img/taiwan-exam-seven-papers/b14-after.png)

This made for a small regression test. Lay out a fraction grid followed by a solid rectangle, render an actual PDF, then read the positions of the two images back out. If the top of the rectangle touches the bottom of the grid, the test should fail. The rectangle doesn't even need a C.

## How far can you move a post?

Five questions later, the paper asks about a perspective drawing of a corridor. Two equally tall posts, A and B, stand along a wall. In the drawing they're 12 and 8 cm tall. Place a third post of the same height exactly halfway between them. Do their heights in the drawing form an arithmetic progression?

Here's how the first draft continued, translated from Chinese.

> If not, how should you move the middle post to make the heights form an arithmetic progression?

I had 12, 10, 8 in mind. The review turned up a good question. Who says the middle post still has to be in the middle after you move it?

Take it past B and you can get 12, 8, 4 from nearest to farthest. Take it past A and you can get 16, 12, 8. “The middle post” tells you which one to move. The revised question asks for a direction and a distance, with the post required to stay along the wall between A and B.

Both mistakes came down to where something could go. You can spot the first by opening the PDF. To catch the second, it helps to take the wording very literally.

## After you hand it in

I also added an offline practice page. Click a question number to see the original page of the paper. After submitting, jump to the corresponding page of solutions. You can retry anything you missed, skipped or flagged, including a lucky guess you happened to get right. For translations and essays, you can compare your own work against the scoring notes.

Each paper got a second pass with the answers removed, within the same AI context. I haven't had students try the papers yet. The one I'd most like to watch people work through is the first Chinese writing task. It's about roadkill surveys. How much difference is there between a stretch of road where nobody filed a report and one where someone went out, looked and reported finding nothing?

If you could send out just one survey crew, would you start where the most reports came in, or where there were few reports but a model predicted high risk? What could they find that would change your mind?

All seven papers and their solutions are now in the [GSAT study room](https://niansia.com/exams/116/). To try the two problems in this post, open Math B (數學 B) and select question 14 or 19. Choose 下載自習檔 to practice offline.

This post covers a local preview. The [Taiwan Exam repository](https://github.com/niansia/taiwan-exam) has installation instructions for the public version.
