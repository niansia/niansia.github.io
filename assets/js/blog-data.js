window.NIANSIA_BLOG = {
 "ask": "https://forms.gle/yNUw4eLZeeqf3Arb6",
 "posts": {
  "en": [
   {
    "slug": "2027-01-02-admittracetw-exam-room",
    "type": "post",
    "title": "The Exam Room is live! Try page 13.",
    "description": "Two years of the same physics mock exam, but only one has a separate answer key. Here's why both show up when you ask for papers with answers.",
    "date": "2027-01-02",
    "minutes": 2,
    "tags": [
     "Exam Room",
     "AdmitTraceTW",
     "GSAT",
     "Taiwan Exam"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-02-admittracetw-exam-room/"
   },
   {
    "slug": "2027-01-02-admittracetw-tiebreaks",
    "type": "post",
    "title": "The cutoff was 52. Why wasn't 52 enough?",
    "description": "Two 52s appear on the same NTU admissions page. One came from the fine print on a results notice. The other came from a student's own scores.",
    "date": "2027-01-02",
    "minutes": 2,
    "tags": [
     "AdmitTraceTW",
     "GSAT",
     "University admissions",
     "Taiwan"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-02-admittracetw-tiebreaks/"
   },
   {
    "slug": "2027-01-02-astrbot-session-close",
    "type": "post",
    "title": "One session was still closing",
    "description": "I paused one AstrBot session inside close(). Whether its shared runtime was still open when it resumed depended on how the other session finished.",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-02-astrbot-session-close/"
   },
   {
    "slug": "2027-01-02-astrbot-qq-face-command",
    "type": "post",
    "title": "The bot woke up but missed /help",
    "description": "A QQ face right after /help let AstrBot wake up but stopped it from matching the command. Move the same face to the front and the bot stays asleep.",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "QQ",
     "OneBot"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-02-astrbot-qq-face-command/"
   },
   {
    "slug": "2027-01-01-kornia-stitcher",
    "type": "post",
    "title": "I gave Kornia two images and got the left one back",
    "description": "Two 16-pixel images overlap by eight pixels. With four matches I got the left image back. A fifth match gave me all 24 pixels. What did that extra point tell RANSAC?",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "Kornia",
     "PyTorch",
     "computer vision",
     "RANSAC"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-kornia-stitcher/"
   },
   {
    "slug": "2027-01-01-vllm-format-length",
    "type": "post",
    "title": "Why does an eight-character minimum trip up vLLM?",
    "description": "A SecretStr field worked. So did an eight-character minimum on a plain string. Put them together and vLLM said xgrammar couldn't handle the schema. I tried seven characters, then eight.",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "vLLM",
     "Code Review",
     "Python",
     "Pydantic",
     "xgrammar"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-vllm-format-length/"
   },
   {
    "slug": "2027-01-01-vllm-image-retry",
    "type": "post",
    "title": "Why did vLLM ask for the same image twice?",
    "description": "A rejected request contained two images. The engine already had one and had never seen the other. Both entries disappeared from the sender cache.",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "vLLM",
     "Code Review",
     "multimodal",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-vllm-image-retry/"
   },
   {
    "slug": "2027-01-01-astrbot-epub-code",
    "type": "post",
    "title": "AstrBot read the answer as a page number",
    "description": "I put one addition problem in an EPUB. AstrBot kept the headings for the sample input and output, but 123, 234 and 357 all disappeared. So did the closing code fences.",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Python",
     "EPUB",
     "knowledge base"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-astrbot-epub-code/"
   },
   {
    "slug": "2027-01-01-astrbot-runtime-options",
    "type": "post",
    "title": "I picked model A twice. Why did the last two messages end up together?",
    "description": "I sent three messages through AstrBot's test runtime. Changing get to pop opened an extra session on the second message and put the third one in it.",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Python",
     "AgentRuntime"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-astrbot-runtime-options/"
   },
   {
    "slug": "2027-01-01-astrbot-adapter-status",
    "type": "post",
    "title": "Why did sleep(0) make the startup error show up?",
    "description": "The same AstrBot test adapter logged one error in every run. I changed how I started it and got three different statuses.",
    "date": "2027-01-01",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "en",
    "url": "/blog/en/2027-01-01-astrbot-adapter-status/"
   },
   {
    "slug": "2026-12-31-astrbot-qq-welcome",
    "type": "post",
    "title": "Who did the QQ welcome message quote?",
    "description": "The new member hadn’t said a word. I turned on automatic quotes in AstrBot and found a message ID on the way out. Even deleting the event ID left a quote behind.",
    "date": "2026-12-31",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-31-astrbot-qq-welcome/"
   },
   {
    "slug": "2026-12-31-astrbot-misskey-resize",
    "type": "post",
    "title": "How did I get the width wrong? I only typed /resize",
    "description": "Same photo, same command. A Misskey direct message got the default width of 512. In a room, AstrBot rejected the argument before the handler could run.",
    "date": "2026-12-31",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Misskey",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-31-astrbot-misskey-resize/"
   },
   {
    "slug": "2026-12-31-admittracetw",
    "type": "post",
    "title": "AdmitTraceTW is live! Three students scored 43. Which subject got the 15?",
    "description": "Give three applicants a 15 and two 14s on Taiwan's GSAT. Move the 15 from one subject to another and see who still has a tie to break at NTU Finance.",
    "date": "2026-12-31",
    "minutes": 2,
    "tags": [
     "AdmitTraceTW",
     "GSAT",
     "University admissions",
     "Taiwan"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-31-admittracetw/"
   },
   {
    "slug": "2026-12-30-vllm-prefix-eviction",
    "type": "post",
    "title": "vLLM brought back the second chunk. Where did the first one go?",
    "description": "Four tokens were already in the CPU cache. Another four made it back. The scheduler still put all nine tokens of B's prompt on the schedule for the next step.",
    "date": "2026-12-30",
    "minutes": 2,
    "tags": [
     "open source",
     "vLLM",
     "Code Review",
     "KV cache",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-30-vllm-prefix-eviction/"
   },
   {
    "slug": "2026-12-29-vllm-shard-order",
    "type": "post",
    "title": "I renamed a file and vLLM stopped loading the checkpoint",
    "description": "The file I renamed contained one tensor. It had a different name from the weight that showed up twice in the loader output.",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "open source",
     "vLLM",
     "Code Review",
     "safetensors",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-vllm-shard-order/"
   },
   {
    "slug": "2026-12-29-astrbot-gemini-cny",
    "type": "post",
    "title": "Both fields require CNY. Why does the second one ask for an integer?",
    "description": "I reversed the order of two types in a tool declaration. By the time the Gemini SDK built the request, one of the two required fields could no longer take its only valid value.",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-astrbot-gemini-cny/"
   },
   {
    "slug": "2026-12-29-astrbot-compact",
    "type": "post",
    "title": "Four AstrBot messages became half a sentence",
    "description": "I gave AstrBot the same unfinished summary twice. One run left all four messages in SQLite. The other replaced them. Only the reason for stopping had changed.",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "Anthropic",
     "SQLite"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-astrbot-compact/"
   },
   {
    "slug": "2026-12-29-astrbot-qq-faces",
    "type": "post",
    "title": "Two QQ emoji went missing. Typing OK brought them back.",
    "description": "I tested what AstrBot passes along when a follow-up arrives mid-reply. Same photo, same mention, same two emoji. Only one message kept the emoji.",
    "date": "2026-12-29",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-astrbot-qq-faces/"
   },
   {
    "slug": "2026-12-29-astrbot-fts-words",
    "type": "post",
    "title": "Why did SQLite split my words again?",
    "description": "I put two different words in an AstrBot knowledge base. Full-text search returned both documents for either word. The in-memory fallback could tell them apart.",
    "date": "2026-12-29",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "Code Review",
     "SQLite",
     "FTS5"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-astrbot-fts-words/"
   },
   {
    "slug": "2026-12-29-vllm-block-fp8",
    "type": "post",
    "title": "Why did vLLM want just one scale per row?",
    "description": "My input had 256 values per row and one scale for every 128 values. Two scales seemed about right. What puzzled me was that the number of outputs had a say in it.",
    "date": "2026-12-29",
    "minutes": 3,
    "tags": [
     "open source",
     "vLLM",
     "FP8",
     "CUTLASS",
     "Triton"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-29-vllm-block-fp8/"
   },
   {
    "slug": "2026-12-28-astrbot-weixin-quote",
    "type": "post",
    "title": "I quoted myself in WeChat. AstrBot quoted itself.",
    "description": "I sent /help twice, first quoting AAA and then CCC. The first quote was fine. The second had the wrong text and the wrong sender, even though WeChat supplied the right message ID both times.",
    "date": "2026-12-28",
    "minutes": 2,
    "tags": [
     "open source",
     "AstrBot",
     "WeChat",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-28-astrbot-weixin-quote/"
   },
   {
    "slug": "2026-12-27-astrbot-reminder",
    "type": "post",
    "title": "I changed the minutes. Where did the extra eight hours come from?",
    "description": "Two 9 am reminders ended up eight hours apart. AstrBot merged the fix on December 31. I tried it with a date in 1900, when Kolkata’s UTC offset included ten extra seconds.",
    "date": "2026-12-27",
    "minutes": 4,
    "tags": [
     "open source",
     "AstrBot",
     "Python",
     "JavaScript",
     "time zones"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-27-astrbot-reminder/"
   },
   {
    "slug": "2026-12-27-taiwan-exam-double",
    "type": "post",
    "title": "How did a photo of Earth get paired with rocks on the ocean floor?",
    "description": "I ran Taiwan Exam twice for each of the seven GSAT papers. The checker flagged 208 pairs of science questions for similar settings. After a fix, one pair remained. I kept both questions.",
    "date": "2026-12-27",
    "minutes": 4,
    "tags": [
     "Taiwan Exam",
     "GSAT",
     "Question writing",
     "Adaptive practice",
     "Testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-27-taiwan-exam-double/"
   },
   {
    "slug": "2026-12-27-astrbot-fts",
    "type": "post",
    "title": "Why did a search for apricot return pineapple?",
    "description": "I edited the only chunk in an AstrBot knowledge base. The save succeeded and vector search found the new text. After a restart, keyword search could only find it by its old name.",
    "date": "2026-12-27",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "code review",
     "SQLite",
     "FTS5"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-27-astrbot-fts/"
   },
   {
    "slug": "2026-12-27-kornia-hls",
    "type": "post",
    "title": "A saturation of 1.25 is wrong. Is 0.75?",
    "description": "Kornia merged the fix on December 31. All three reds are back. So why did my mask still disagree with the reference on 131 pixels when the maintainer counted just 17?",
    "date": "2026-12-27",
    "minutes": 5,
    "tags": [
     "open source",
     "Kornia",
     "PyTorch",
     "computer vision",
     "bfloat16"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-27-kornia-hls/"
   },
   {
    "slug": "2026-12-26-astrbot-discord-images",
    "type": "post",
    "title": "Why did page 12 go out before page 11?",
    "description": "I switched the last image in an AstrBot Discord test from a URL to a local PNG. All twelve pages made it into the outgoing messages. The ending arrived early.",
    "date": "2026-12-26",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "code review",
     "Discord",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-astrbot-discord-images/"
   },
   {
    "slug": "2026-12-26-astrbot-gemini-address",
    "type": "post",
    "title": "Why did {} count as a billing address?",
    "description": "I gave three addresses the same definition in an AstrBot tool. Only the billing address got away with leaving out the city.",
    "date": "2026-12-26",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "code review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-astrbot-gemini-address/"
   },
   {
    "slug": "2026-12-26-pytest-approx",
    "type": "post",
    "title": "I patched pytest. Still 1 failed, 1 passed",
    "description": "I converted a NumPy 1.0 to a Python 1.0 and a passing test failed. The number getting rounded was on the other side of the comparison.",
    "date": "2026-12-26",
    "minutes": 4,
    "tags": [
     "open source",
     "pytest",
     "NumPy",
     "Python",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-pytest-approx/"
   },
   {
    "slug": "2026-12-26-vllm-plamo3",
    "type": "post",
    "title": "PLaMo3 ranked {} first both times. What did vLLM miss?",
    "description": "I removed three tokens before a weather tool call. The same empty object still came out on top, but now an x could start the arguments too.",
    "date": "2026-12-26",
    "minutes": 5,
    "tags": [
     "open source",
     "vLLM",
     "PLaMo3",
     "XGrammar",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-vllm-plamo3/"
   },
   {
    "slug": "2026-12-26-adk-windows-skills",
    "type": "post",
    "title": "I gave Google ADK two arguments. Why did Python get three?",
    "description": "The opening quote landed in one string and the closing quote in another. Then I renamed the working directory from work to work space, and the script never got to its first line.",
    "date": "2026-12-26",
    "minutes": 4,
    "tags": [
     "open source",
     "Google ADK",
     "Python",
     "Windows",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-adk-windows-skills/"
   },
   {
    "slug": "2026-12-26-astrbot-kb-telegram",
    "type": "post",
    "title": "Why would renaming a knowledge base change how a file gets split?",
    "description": "Two AstrBot reviews. SQLite had the right separator, but the next upload ignored it. In a Telegram group, I said hello to Bob and the bot tried to answer too.",
    "date": "2026-12-26",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "code review",
     "SQLite",
     "Telegram"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-astrbot-kb-telegram/"
   },
   {
    "slug": "2026-12-26-taiwan-exam-seven-papers",
    "type": "post",
    "title": "I ran seven practice exams and found a C in the denominator",
    "description": "On a Taiwan Exam proof, an answer bubble swallowed a corner of a trapezoid. Five questions later, a post could move a lot farther than I had in mind.",
    "date": "2026-12-26",
    "minutes": 4,
    "tags": [
     "Taiwan Exam",
     "GSAT",
     "PDF layout",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-26-taiwan-exam-seven-papers/"
   },
   {
    "slug": "2026-12-25-pytest-cache-review",
    "type": "post",
    "title": "My pytest PR got an approval. PyPy caught a bad assumption in my test.",
    "description": "I needed two distinct objects, so I wrote float(\"nan\") twice. On PyPy, a == b came out False and a is b came out True.",
    "date": "2026-12-25",
    "minutes": 3,
    "tags": [
     "open source",
     "pytest",
     "Python",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-25-pytest-cache-review/"
   },
   {
    "slug": "2026-12-24-astrbot-reply-order",
    "type": "post",
    "title": "I asked A first. Why did AstrBot answer B first?",
    "description": "I turned off streaming and split replies. Each question got one voice message, and the second still arrived three seconds early. How soon could the model start on B if I wanted A to arrive first?",
    "date": "2026-12-24",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "Python",
     "asyncio"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-24-astrbot-reply-order/"
   },
   {
    "slug": "2026-12-22-astrbot-pnpm-windows",
    "type": "post",
    "title": "I had pnpm installed. Why couldn’t Python find it?",
    "description": "I reproduced a Windows command lookup failure while reviewing an AstrBot packaging change. The author asked what would happen if I tried the old command, npm.",
    "date": "2026-12-22",
    "minutes": 2,
    "tags": [
     "Open source",
     "AstrBot",
     "Code Review",
     "Windows",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-22-astrbot-pnpm-windows/"
   },
   {
    "slug": "2026-12-21-astrbot-config-switch",
    "type": "post",
    "title": "AstrBot saved A’s settings to profile B and returned HTTP 200",
    "description": "I clicked Save without typing a thing and B’s wake word changed to /bot-A. AstrBot merged the fix on December 22. Then I tried typing while the save was in flight.",
    "date": "2026-12-21",
    "minutes": 4,
    "tags": [
     "Open source",
     "AstrBot",
     "Vue",
     "Testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-21-astrbot-config-switch/"
   },
   {
    "slug": "2026-12-21-astrbot-code-review",
    "type": "post",
    "title": "Two AstrBot code reviews, one stray file and 499,500 visits",
    "description": "I picked two files in chat A. The second went out with a message in B. In another pull request, I counted how much work AstrBot did to enforce a queue limit I had left unset.",
    "date": "2026-12-21",
    "minutes": 4,
    "tags": [
     "Open source",
     "AstrBot",
     "Code Review",
     "Testing",
     "Python"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-21-astrbot-code-review/"
   },
   {
    "slug": "2026-12-21-sqlfluff-sqlite-explain",
    "type": "post",
    "title": "SQLite gave me seven rows. SQLFluff stopped at column one.",
    "description": "PRAGMA user_version parsed on its own. So did EXPLAIN SELECT 1. Putting the two together led to my first merged pull request in SQLFluff.",
    "date": "2026-12-21",
    "minutes": 3,
    "tags": [
     "Open source",
     "SQLFluff",
     "SQLite",
     "Python",
     "Testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-21-sqlfluff-sqlite-explain/"
   },
   {
    "slug": "2026-12-20-astrbot-telegram-stream",
    "type": "post",
    "title": "One more character left just five in a Telegram reply",
    "description": "One extra character left just five letters on screen. AstrBot merged the fix on December 22. One of the last tests sent just a newline after character 4,096.",
    "date": "2026-12-20",
    "minutes": 3,
    "tags": [
     "open source",
     "AstrBot",
     "Telegram",
     "Python",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-20-astrbot-telegram-stream/"
   },
   {
    "slug": "2026-12-20-pytest-fixture-cache",
    "type": "post",
    "title": "Three pytest cases passed. I ran them backwards and all three failed.",
    "description": "The case labeled True failed on its own and passed if I ran it after 1. A print statement showed me what actually reached the test.",
    "date": "2026-12-20",
    "minutes": 5,
    "tags": [
     "open source",
     "pytest",
     "Python",
     "testing"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-20-pytest-fixture-cache/"
   },
   {
    "slug": "2026-12-20-vllm-image-tokens",
    "type": "post",
    "title": "Why can vLLM read an image token but not score it?",
    "description": "One image took up four slots in a vLLM prompt. In AstrBot, six images kept a text model from ever seeing a question about 2 + 2.",
    "date": "2026-12-20",
    "minutes": 3,
    "tags": [
     "open source",
     "vLLM",
     "AstrBot",
     "ARM64"
    ],
    "lang": "en",
    "url": "/blog/en/2026-12-20-vllm-image-tokens/"
   },
   {
    "slug": "2026-10-21-astrbot-merged",
    "type": "post",
    "title": "An integer, a zip file, and two AstrBot merges",
    "description": "What a tool loses when 20 becomes a string, and what happens when two logs have the same filename.",
    "date": "2026-10-21",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot",
     "Gemini"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-21-astrbot-merged/"
   },
   {
    "slug": "2026-10-19-astrbot-gemini-enum",
    "type": "post",
    "title": "Fixing AstrBot's Gemini provider failing on integer enums",
    "description": "Reported to AstrBot that its native Gemini provider fails every request locally when a tool parameter has an integer enum, and the fix was merged on October 21.",
    "date": "2026-10-19",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-19-astrbot-gemini-enum/"
   },
   {
    "slug": "2026-10-18-astrbot-background-tools",
    "type": "post",
    "title": "Fixing AstrBot plugin background tools that ran in the foreground",
    "description": "Reported to AstrBot that plugin tools declared as background tasks always run synchronously, and sent a fix PR.",
    "date": "2026-10-18",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-18-astrbot-background-tools/"
   },
   {
    "slug": "2026-10-16-now",
    "type": "now",
    "title": "October 2026: open-source fixes, Zerostel, and a game in the works",
    "description": "This month nine of my PRs were merged into AstrBot, kornia and vLLM, Zerostel went public, and I started a first-person web game. Next up is a paper submission in mid-November.",
    "date": "2026-10-16",
    "minutes": 2,
    "tags": [],
    "lang": "en",
    "groups": [
     {
      "title": "Done this month",
      "items": [
       "Seven PRs merged into AstrBot",
       "A kornia fix merged",
       "A vLLM fix merged",
       "Other fixes sent",
       "Zerostel is public",
       "A mock-exam mode for the exam gallery",
       "Yuki on the site",
       "Two papers read"
      ]
     },
     {
      "title": "Next",
      "items": [
       "A paper submission in mid-November",
       "Later submissions",
       "Open source"
      ]
     }
    ],
    "url": "/blog/en/2026-10-16-now/"
   },
   {
    "slug": "2026-10-09-kornia-homography",
    "type": "post",
    "title": "A NaN homography fix for kornia",
    "description": "Reported to the computer vision library kornia that find_homography_dlt returns an all-NaN matrix on exact correspondences, and sent a fix PR, now merged.",
    "date": "2026-10-09",
    "minutes": 1,
    "tags": [
     "open source",
     "kornia",
     "computer vision"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-09-kornia-homography/"
   },
   {
    "slug": "2026-10-08-zerostel-0-3",
    "type": "post",
    "title": "Zerostel 0.3.0: failed tests listed, and guardrails that read commands like the shell",
    "description": "Zerostel 0.3.0 is out. Check results list which tests failed, guardrail rules match a command the way the shell runs it, and the MCP tools say what they do to your machine.",
    "date": "2026-10-08",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agents",
     "open source"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-08-zerostel-0-3/"
   },
   {
    "slug": "2026-10-07-vllm-astrbot-prs",
    "type": "post",
    "title": "Fix PRs for vLLM and AstrBot",
    "description": "My vLLM fix for parsing DeepSeek-V3/V3.1 tool calls is merged. Both fixes sent to AstrBot, for tool calls without arguments dropped in Anthropic streaming and for replies stuck when the summary model is out of quota, are merged.",
    "date": "2026-10-07",
    "minutes": 2,
    "tags": [
     "open source",
     "vLLM",
     "AstrBot"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-07-vllm-astrbot-prs/"
   },
   {
    "slug": "2026-10-06-astrbot-background-log-export",
    "type": "post",
    "title": "A background task warning and log export for AstrBot",
    "description": "Sent PRs for two AstrBot issues: a warning when a background task's result never reaches the user (merged), and log export from the WebUI (merged).",
    "date": "2026-10-06",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-06-astrbot-background-log-export/"
   },
   {
    "slug": "2026-10-05-zerostel",
    "type": "post",
    "title": "Zerostel is public: a flight recorder and time machine for AI agents",
    "description": "My open-source project Zerostel is live. It records every step an AI coding agent takes and puts the files back with one command when the agent breaks something.",
    "date": "2026-10-05",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agents",
     "open source"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-05-zerostel/"
   },
   {
    "slug": "2026-10-04-astrbot-dify-prs",
    "type": "post",
    "title": "Reporting bugs and sending PRs to AstrBot and Dify",
    "description": "Filed two issues with fix PRs to AstrBot, and both fixes are merged; filed two issues with Dify, and sent a fix PR for the webhook 500.",
    "date": "2026-10-04",
    "minutes": 1,
    "tags": [
     "open source",
     "AstrBot",
     "Dify"
    ],
    "lang": "en",
    "url": "/blog/en/2026-10-04-astrbot-dify-prs/"
   },
   {
    "slug": "2026-10-01-siglip2",
    "type": "paper",
    "title": "SigLIP 2: why is a model trained to describe images so good at catching fakes?",
    "description": "Swapping my backbone from CLIP to SigLIP 2 made the score on distorted images jump, more than any trick I had spent days tuning. After reading the paper I have two guesses, the self-supervised losses added late in training and the missing CLS token that made me use patch averages. A good backbone raises the starting point; good training pushes it further.",
    "date": "2026-10-01",
    "minutes": 5,
    "tags": [
     "AI-generated image detection",
     "vision-language models",
     "pretraining",
     "robustness"
    ],
    "lang": "en",
    "paper": "SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features",
    "venue": "arXiv 2025",
    "depth": "deep",
    "url": "/blog/en/2026-10-01-siglip2/"
   },
   {
    "slug": "2026-10-01-ntire2026-report",
    "type": "paper",
    "title": "The NTIRE 2026 challenge report: did the winners win on models or on data?",
    "description": "This report is the exam paper for my project. Reading it, I found that the top two teams had not only bigger models but far bigger and newer training data, including the commercial generators the official training set deliberately kept for testing. The leaderboard gap mixes model, data and compute, and comparisons have to pull them apart.",
    "date": "2026-10-01",
    "minutes": 7,
    "tags": [
     "AI-generated image detection",
     "robustness",
     "competitions",
     "data"
    ],
    "lang": "en",
    "paper": "NTIRE 2026 Challenge on Robust AI-Generated Image Detection in the Wild",
    "venue": "CVPR 2026 NTIRE Workshop",
    "depth": "deep",
    "url": "/blog/en/2026-10-01-ntire2026-report/"
   },
   {
    "slug": "2026-09-30-rine",
    "type": "paper",
    "title": "RINE: do intermediate layers know “fake” better than the last one?",
    "description": "RINE detects generated images from CLIP's intermediate layers, and my own experiments largely agree. Under real-world corruptions, though, the most useful layers change, and the breadth of augmentation matters more than which layer the features come from.",
    "date": "2026-09-30",
    "minutes": 5,
    "tags": [
     "AI-generated image detection",
     "CLIP",
     "robustness"
    ],
    "lang": "en",
    "paper": "Leveraging Representations from Intermediate Encoder-blocks for Synthetic Image Detection",
    "venue": "ECCV 2024",
    "depth": "deep",
    "url": "/blog/en/2026-09-30-rine/"
   },
   {
    "slug": "2026-09-29-now",
    "type": "now",
    "title": "September 2026: new projects and an exam gallery, CVPR prep begins",
    "description": "This month Taiwan Exam, its exam gallery, the in-browser LumiGrid and Adversarial Lab went live, and the site moved to niansia.com. Next up is the CVPR 2027 submission in mid-November.",
    "date": "2026-09-29",
    "minutes": 1,
    "tags": [],
    "lang": "en",
    "groups": [
     {
      "title": "Shipped this month",
      "items": [
       "Taiwan Exam is public",
       "LumiGrid runs in the browser",
       "Adversarial Lab is live",
       "A gallery for Taiwan Exam exams",
       "The site moved to niansia.com",
       "LINE communities for GSAT students"
      ]
     },
     {
      "title": "Next",
      "items": [
       "CVPR 2027",
       "ICCV 2027",
       "COLM 2027"
      ]
     }
    ],
    "url": "/blog/en/2026-09-29-now/"
   },
   {
    "slug": "2026-09-14-reroute",
    "type": "paper",
    "title": "Reroute: can dropped visual tokens come back later?",
    "description": "Reroute turns \"delete the low-scoring visual tokens\" into \"defer them, and let them come back\", with no training, and the harder the compression, the more it recovers. It works on images; after reading it I kept wondering what the same idea would run into on long video.",
    "date": "2026-09-14",
    "minutes": 6,
    "tags": [
     "vision-language models",
     "visual token reduction",
     "grounding",
     "long video"
    ],
    "lang": "en",
    "paper": "Reroute, Don’t Remove: Recoverable Visual Token Routing for Vision-Language Models",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/en/2026-09-14-reroute/"
   },
   {
    "slug": "2026-08-30-swarmworld",
    "type": "paper",
    "title": "SwarmWorld: agents cooperate without talking — is watching their messages enough?",
    "description": "Identical LLM agents dropped into a world that keeps their traces divide the work among themselves with no assigned roles, and mostly learn each other's technology by walking past it. The announcement was dramatic, the paper is far more measured; what I care about most is the security angle — watching only what agents say to each other misses a lot of coordination.",
    "date": "2026-08-30",
    "minutes": 6,
    "tags": [
     "multi-agent systems",
     "LLM agents",
     "AI security",
     "collective intelligence"
    ],
    "lang": "en",
    "paper": "SwarmWorld: Stigmergic technological evolution in societies of language-model agents",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/en/2026-08-30-swarmworld/"
   },
   {
    "slug": "2026-08-06-act2see",
    "type": "paper",
    "title": "Act2See: the model learns to look back — what if you don't have eight A100s?",
    "description": "Act2See lets a video model stop mid-reasoning to fetch a frame from the video, or draw a hypothetical one, and it beats its base model on all five benchmarks. It was trained on eight A100s, though, and I kept asking myself how the same idea would work on a single home GPU.",
    "date": "2026-08-06",
    "minutes": 9,
    "tags": [
     "video understanding",
     "vision-language models",
     "chain of thought",
     "efficiency"
    ],
    "lang": "en",
    "paper": "Act2See: Emergent Active Visual Perception for Video Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/en/2026-08-06-act2see/"
   },
   {
    "slug": "2026-07-31-vtc-r1",
    "type": "paper",
    "title": "VTC-R1: printing the reasoning as images and using them as scratch paper",
    "description": "VTC-R1 renders each finished stretch of reasoning into images, and in the next round the model continues from that \"scratch paper\" alone. Tokens drop 3.4×, speed goes up 1.2–6.6×, and accuracy is mostly higher. It is a lovely idea, but every task is text-only math, nobody measures whether the scratch paper is read back correctly, and video reasoning, where visual tokens are already overflowing, is a different matter.",
    "date": "2026-07-31",
    "minutes": 7,
    "tags": [
     "vision-language models",
     "chain of thought",
     "long reasoning",
     "efficiency"
    ],
    "lang": "en",
    "paper": "VTC-R1: Vision-Text Compression for Efficient Long-Context Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/en/2026-07-31-vtc-r1/"
   },
   {
    "slug": "2026-07-31-visionpulse",
    "type": "paper",
    "title": "VisionPulse: at every step of the reasoning, the model needs to see something different",
    "description": "VisionPulse finds that a model's reliance on the image changes from one reasoning step to the next, so at each step it keeps only the visual tokens needed right then. With 5% kept, accuracy barely moves and the reasoning gets shorter. I love the observation; but it saves compute rather than memory, the experiments are all on images, and the double explosion of long video plus long reasoning is still untouched.",
    "date": "2026-07-31",
    "minutes": 8,
    "tags": [
     "vision-language models",
     "visual token reduction",
     "chain of thought",
     "efficiency"
    ],
    "lang": "en",
    "paper": "VisionPulse: Dynamic Visual Sparsity for Efficient Multimodal Reasoning",
    "venue": "ICML 2026",
    "depth": "deep",
    "url": "/blog/en/2026-07-31-visionpulse/"
   },
   {
    "slug": "2026-07-26-vskip",
    "type": "paper",
    "title": "V-Skip: when you shorten the reasoning, don't cut out what the model saw",
    "description": "Move a text-only chain-of-thought compressor onto a vision-language model and it deletes the words that only the image could supply. The reasoning still reads smoothly, but it has come loose from the picture, and hallucinations follow. The paper calls this Visual Amnesia and it names a real problem; I have reservations about its explanation of the cause and about a few of its numbers.",
    "date": "2026-07-26",
    "minutes": 10,
    "tags": [
     "vision-language models",
     "chain of thought",
     "hallucination",
     "efficiency"
    ],
    "lang": "en",
    "paper": "Chain-of-Thought Compression Should Not Be Blind: V-Skip for Efficient Multimodal Reasoning via Dual-Path Anchoring",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/en/2026-07-26-vskip/"
   }
  ],
  "zh-TW": [
   {
    "slug": "2027-01-02-admittracetw-exam-room",
    "type": "post",
    "title": "考卷室上線了！答案藏在第 13 頁",
    "description": "打開 2026 年的翰林六模物理，題本、解答各有一份。換成 2025 年，怎麼只剩一個檔案？",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "考卷室",
     "AdmitTraceTW",
     "學測",
     "分科測驗",
     "Taiwan Exam"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-02-admittracetw-exam-room/"
   },
   {
    "slug": "2027-01-02-admittracetw-tiebreaks",
    "type": "post",
    "title": "超篩回報上線了！52 級分怎麼沒過？",
    "description": "台大生工的超篩門檻寫著 52，往下看，沒通過的人最高也有 52。兩個數字放在同一頁，哪一個可以拿來試算？",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "AdmitTraceTW",
     "學測",
     "申請入學",
     "超額篩選"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-02-admittracetw-tiebreaks/"
   },
   {
    "slug": "2027-01-02-astrbot-session-close",
    "type": "post",
    "title": "第二個會話還沒關完，runtime 已經關了",
    "description": "我讓 AstrBot 的兩個會話一起收尾，刻意讓第二個停下來。只改第一個會話結束的方式，第二個醒來時，共用的 runtime 就已經關了。",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-02-astrbot-session-close/"
   },
   {
    "slug": "2027-01-02-astrbot-qq-face-command",
    "type": "post",
    "title": "機器人醒了，卻沒認出 /help",
    "description": "在 /help 後面緊接一個 QQ 表情，AstrBot 看得見開頭的斜線，卻找不到指令。把同一個表情移到最前面，連喚醒都沒了。",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "QQ",
     "OneBot"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-02-astrbot-qq-face-command/"
   },
   {
    "slug": "2027-01-01-kornia-stitcher",
    "type": "post",
    "title": "拼完兩張圖，Kornia 只還我左邊那張",
    "description": "兩張圖各寬 16 像素，重疊 8 像素。同一個平移，給四組配對只拿回左圖，多給一組就拼出完整的 24 像素。第五組點到底多告訴了 RANSAC 什麼？",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "Kornia",
     "PyTorch",
     "電腦視覺",
     "RANSAC"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-kornia-stitcher/"
   },
   {
    "slug": "2027-01-01-vllm-format-length",
    "type": "post",
    "title": "vLLM 說會忽略 format，為什麼還擋下了 SecretStr？",
    "description": "SecretStr 可以用，要求字串至少八個字元也可以。把兩個條件寫在同一個欄位，vLLM 卻說 xgrammar 不支援。我拿七個字元和八個字元直接試了一次。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "vLLM",
     "Code Review",
     "Python",
     "Pydantic",
     "xgrammar"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-vllm-format-length/"
   },
   {
    "slug": "2027-01-01-vllm-image-retry",
    "type": "post",
    "title": "同一個 UUID，vLLM 怎麼又要我傳一次圖片？",
    "description": "我把兩張圖放進同一筆被退回的請求。一張引擎早就收到了，另一張還沒送出去。清完快取，兩張的紀錄都沒了。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "vLLM",
     "Code Review",
     "多模態",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-vllm-image-retry/"
   },
   {
    "slug": "2027-01-01-astrbot-epub-code",
    "type": "post",
    "title": "AstrBot 把加法題的答案當成了頁碼",
    "description": "我做了一本只有一道加法題的 EPUB。匯入 AstrBot 後，範例輸入和輸出的標題都在，123、234 和 357 卻一起消失了。連這兩個程式碼區塊的結尾也不見了。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Python",
     "EPUB",
     "知識庫"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-astrbot-epub-code/"
   },
   {
    "slug": "2027-01-01-astrbot-runtime-options",
    "type": "post",
    "title": "前兩句都選了模型 A，怎麼是後兩句接在一起？",
    "description": "我在 AstrBot 的測試裡連發三則訊息。只把讀取模型設定的 get 換成 pop，第二句就另開了對話，第三句反而接了上去。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Python",
     "AgentRuntime"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-astrbot-runtime-options/"
   },
   {
    "slug": "2027-01-01-astrbot-adapter-status",
    "type": "post",
    "title": "加了 sleep(0)，AstrBot 才顯示平台啟動失敗",
    "description": "同一個測試用的介面卡記了一次錯誤。我改用 AstrBot 平常的方式啟動它，錯誤次數還是 1，狀態卻從 error 變成 stopped。開了 webhook，又變成 running。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2027-01-01-astrbot-adapter-status/"
   },
   {
    "slug": "2026-12-31-astrbot-qq-welcome",
    "type": "post",
    "title": "新人還沒說話，QQ 的歡迎詞引用了誰？",
    "description": "我讓 AstrBot 在有人入群時回一句 Welcome。開啟自動引用後，送出前的請求多了一個訊息編號。把入群事件的編號拿掉，還是有。",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-31-astrbot-qq-welcome/"
   },
   {
    "slug": "2026-12-31-astrbot-misskey-resize",
    "type": "post",
    "title": "我只打了 /resize，怎麼會填錯寬度？",
    "description": "同一張 photo.png 配上同一句指令，私訊拿到預設的 512，到了 Misskey 聊天室卻連指令都沒跑起來。拿掉照片，或多打三個數字，兩種做法都讓錯誤消失了。",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Misskey",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-31-astrbot-misskey-resize/"
   },
   {
    "slug": "2026-12-31-admittracetw",
    "type": "post",
    "title": "AdmitTraceTW 上線了！台大財金同樣 43 級分，15 級分在哪一科有差嗎？",
    "description": "把國文、英文、數 A 的 15、14、14 換個位置，三張成績單加起來都是 43。拿去對照 115 學年度台大財金的一階門檻，為什麼只有兩張要比超篩？",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "AdmitTraceTW",
     "學測",
     "申請入學",
     "超額篩選"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-31-admittracetw/"
   },
   {
    "slug": "2026-12-30-vllm-prefix-eviction",
    "type": "post",
    "title": "vLLM 把後半段搬回來了，前半段去哪了？",
    "description": "B 的提示詞只有 9 個 token，前 4 個已經在 CPU 快取裡。後面 4 個也搬回來了，排程器卻把 9 個全排進了下一輪。",
    "date": "2026-12-30",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "vLLM",
     "Code Review",
     "KV cache",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-30-vllm-prefix-eviction/"
   },
   {
    "slug": "2026-12-29-vllm-shard-order",
    "type": "post",
    "title": "把 aaa 改成 zzz，vLLM 怎麼就報錯了？",
    "description": "同一份權重讀了兩次。我改了另一個檔案的名字，再讀一次，這回載入器直接報錯。那個檔案裡根本沒有這份權重。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "vLLM",
     "Code Review",
     "safetensors",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-vllm-shard-order/"
   },
   {
    "slug": "2026-12-29-astrbot-gemini-cny",
    "type": "post",
    "title": "同樣只能填 CNY，為什麼第二格要填整數？",
    "description": "兩個必填欄位只差型別的排列順序。我把 Gemini SDK 送出前的 JSON 印出來，第二格連 CNY 這三個字母都不見了。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-astrbot-gemini-cny/"
   },
   {
    "slug": "2026-12-29-astrbot-compact",
    "type": "post",
    "title": "AstrBot 把四則對話換成了半句話",
    "description": "同一句沒寫完的摘要，一次讓四則原文都留了下來，一次卻取代了它們。我在 SQLite 裡看到的差別，來自模型停筆的原因。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Anthropic",
     "SQLite"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-astrbot-compact/"
   },
   {
    "slug": "2026-12-29-astrbot-qq-faces",
    "type": "post",
    "title": "在兩個 QQ 表情中間加個 OK，表情就回來了",
    "description": "我模擬了兩則追加給 AstrBot 的訊息。引用同一張照片，傳同一對表情，只差兩個字母。一次收到兩個表情，一次只剩下引文。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-astrbot-qq-faces/"
   },
   {
    "slug": "2026-12-29-astrbot-fts-words",
    "type": "post",
    "title": "AstrBot 分好詞，SQLite 怎麼又拆了？",
    "description": "我把兩個印地語詞放進同一個知識庫。用 FTS5，搜哪個詞都會找到兩筆。換成記憶體裡的 BM25，兩次都只找到我要的那一筆。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "SQLite",
     "FTS5"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-astrbot-fts-words/"
   },
   {
    "slug": "2026-12-29-vllm-block-fp8",
    "type": "post",
    "title": "vLLM 拿到兩個縮放值，怎麼只肯收一個？",
    "description": "輸入有 256 個數，每 128 個共用一個縮放值。算出兩個剛剛好。奇怪的是，決定 vLLM 肯不肯收下它們的，竟然是輸出有幾個。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "vLLM",
     "FP8",
     "CUTLASS",
     "Triton"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-29-vllm-block-fp8/"
   },
   {
    "slug": "2026-12-28-astrbot-weixin-quote",
    "type": "post",
    "title": "我在微信引用了自己，AstrBot 也引用了自己",
    "description": "我先後引用自己傳的 AAA 和 CCC，送出同一句 /help。第一則對了，第二則的原文和發話人都換了。兩次引用裡，微信給的訊息 ID 都對得上。",
    "date": "2026-12-28",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "微信",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-28-astrbot-weixin-quote/"
   },
   {
    "slug": "2026-12-27-astrbot-reminder",
    "type": "post",
    "title": "只改了五分鐘，提醒怎麼晚了八個鐘頭？",
    "description": "兩個早上九點的提醒，改完分鐘卻差了八小時。12 月 31 日，AstrBot 合併了這個修正。我又拿 1900 年的加爾各答試了一次，這回要看的是最後十秒。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Python",
     "JavaScript",
     "時區"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-27-astrbot-reminder/"
   },
   {
    "slug": "2026-12-27-taiwan-exam-double",
    "type": "post",
    "title": "地球被月球遮住了，怎麼會和海底的石頭撞題？",
    "description": "Taiwan Exam 一次排了 116 學測七科的 A、B 卷。光是自然科，程式就列出 208 組相似情境。修好之後剩下一組，我把兩題都留了下來。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "Taiwan Exam",
     "學測",
     "命題",
     "適性練習",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-27-taiwan-exam-double/"
   },
   {
    "slug": "2026-12-27-astrbot-fts",
    "type": "post",
    "title": "搜尋 apricot，怎麼找到的是 pineapple？",
    "description": "AstrBot 的知識庫裡只有一個文字區塊。我把它改成 pineapple，儲存成功，向量搜尋也找得到。重開之後，關鍵字搜尋卻只認得舊的 apricot。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "SQLite",
     "FTS5"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-27-astrbot-fts/"
   },
   {
    "slug": "2026-12-27-kornia-hls",
    "type": "post",
    "title": "飽和度 1.25 一看就錯，0.75 呢？",
    "description": "Kornia 在 12 月 31 日合併了修正。三個淡紅色都找回來了。不過，同一批像素，我的遮罩跟參考值有 131 格不同，維護者怎麼只剩 17 格？",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "Kornia",
     "PyTorch",
     "電腦視覺",
     "bfloat16"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-27-kornia-hls/"
   },
   {
    "slug": "2026-12-26-astrbot-discord-images",
    "type": "post",
    "title": "第 12 張圖怎麼跑到第 11 張前面了？",
    "description": "我在 AstrBot 的 Discord 測試裡，只把最後一張圖從網址換成本機 PNG。十二張一張都沒少，最後兩頁卻得倒著看。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Discord",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-astrbot-discord-images/"
   },
   {
    "slug": "2026-12-26-astrbot-gemini-address",
    "type": "post",
    "title": "帳單地址不能省，填個 {} 卻可以？",
    "description": "我在 AstrBot 裡試了三個地址。明明共用同一份格式，只有帳單地址拿掉城市以後，還能通過檢查。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-astrbot-gemini-address/"
   },
   {
    "slug": "2026-12-26-pytest-approx",
    "type": "post",
    "title": "改完 pytest，還是 1 failed, 1 passed",
    "description": "我把 NumPy 的 1.0 轉成 Python 的 1.0，測試就失敗了。被捨入的是等號另一邊的 1.0004。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "pytest",
     "NumPy",
     "Python",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-pytest-approx/"
   },
   {
    "slug": "2026-12-26-vllm-plamo3",
    "type": "post",
    "title": "兩次都是 {}，vLLM 漏了什麼？",
    "description": "我讓 PLaMo3 呼叫一個不用填城市的天氣工具。拿掉三個 token，可選的開頭從 4 個變成 107,520 個。連 x 都在裡面。",
    "date": "2026-12-26",
    "minutes": 3,
    "tags": [
     "開源貢獻",
     "vLLM",
     "PLaMo3",
     "XGrammar",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-vllm-plamo3/"
   },
   {
    "slug": "2026-12-26-adk-windows-skills",
    "type": "post",
    "title": "傳給 Google ADK 兩個參數，Python 怎麼收到三個？",
    "description": "我讓一支 Python 腳本印出收到的參數。兩個單引號分別跑到不同的字串裡。再把工作目錄從 work 換成 work space，這次連第一行都沒跑到。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "Google ADK",
     "Python",
     "Windows",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-adk-windows-skills/"
   },
   {
    "slug": "2026-12-26-astrbot-kb-telegram",
    "type": "post",
    "title": "改個知識庫的名字，怎麼連文件都切得不一樣了？",
    "description": "這次看了 AstrBot 的兩支 PR。一邊是 SQLite 明明存了三個短橫線，上傳時卻沒用到。另一邊是我在 Telegram 跟 Bob 打招呼，機器人也想回話。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "SQLite",
     "Telegram"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-astrbot-kb-telegram/"
   },
   {
    "slug": "2026-12-26-taiwan-exam-seven-papers",
    "type": "post",
    "title": "跑完七科學測模擬卷，我在分母裡找到一個 C",
    "description": "Taiwan Exam 試跑七科，數 B 第 14 題的作答圈套住了梯形的頂點。翻到第 19 題，還有一根柱子可以搬得比我想像中遠。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "Taiwan Exam",
     "學測",
     "PDF 排版",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-26-taiwan-exam-seven-papers/"
   },
   {
    "slug": "2026-12-25-pytest-cache-review",
    "type": "post",
    "title": "pytest 的 PR 核准了，PyPy 卻讓我改了測試",
    "description": "我想測兩個不同的物件，在程式裡寫了兩次 float(\"nan\")。結果在 PyPy 上，a == b 是 False，a is b 卻是 True。",
    "date": "2026-12-25",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "pytest",
     "Python",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-25-pytest-cache-review/"
   },
   {
    "slug": "2026-12-24-astrbot-reply-order",
    "type": "post",
    "title": "我先問 A，怎麼先收到 B 的語音？",
    "description": "我把 AstrBot 的分段和串流都關了，兩個問題各回一條語音。第二條還是比第一條早了三秒。要讓它照順序說話，下一題得等多久才能開始想？",
    "date": "2026-12-24",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Python",
     "非同步"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-24-astrbot-reply-order/"
   },
   {
    "slug": "2026-12-22-astrbot-pnpm-windows",
    "type": "post",
    "title": "pnpm 明明裝好了，Python 怎麼還說找不到檔案？",
    "description": "我在 Windows 上重現了 AstrBot 打包時可能碰到的 WinError 2。送出 Code Review 後，作者問我，換回原本的 npm 會怎樣？",
    "date": "2026-12-22",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "Windows",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-22-astrbot-pnpm-windows/"
   },
   {
    "slug": "2026-12-21-astrbot-config-switch",
    "type": "post",
    "title": "AstrBot 回了 HTTP 200，B 的設定檔裡卻寫著 A 的喚醒詞",
    "description": "我選了 B，一個字都沒改就按儲存。重新讀取 B，喚醒詞卻變成了 /bot-A。12 月 22 日，AstrBot 合併了這個修正。我又試了在儲存途中繼續打字。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Vue",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-21-astrbot-config-switch/"
   },
   {
    "slug": "2026-12-21-astrbot-code-review",
    "type": "post",
    "title": "兩次 AstrBot Code Review，從第二個附件到 499,500 次走訪",
    "description": "我在對話 A 一次選了兩個檔案，第二個卻跟著 B 的訊息送出去。另一個 PR 裡，光是問「有幾個任務在等」，程式就把同一批任務數了好幾遍。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Code Review",
     "軟體測試",
     "Python"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-21-astrbot-code-review/"
   },
   {
    "slug": "2026-12-21-sqlfluff-sqlite-explain",
    "type": "post",
    "title": "SQLite 回了七列，SQLFluff 卻說第一個字就錯了",
    "description": "PRAGMA user_version 單獨寫沒問題，EXPLAIN SELECT 1 也能過。把兩句各取一半，SQLFluff 卻讀不下去了。我在 SQLFluff 的第一個 PR 修好了這個問題，已經合併了。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "SQLFluff",
     "SQLite",
     "Python",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-21-sqlfluff-sqlite-explain/"
   },
   {
    "slug": "2026-12-20-astrbot-telegram-stream",
    "type": "post",
    "title": "多打一個字，Telegram 群組裡卻只剩五個字",
    "description": "先送出 intro，再補 4,091 個 x，一切正常。多補一個 x，整段回覆就只剩開頭。12 月 22 日，AstrBot 合併了這個修正。維護者還試了把多出來的 x 換成換行。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Telegram",
     "Python",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-20-astrbot-telegram-stream/"
   },
   {
    "slug": "2026-12-20-pytest-fixture-cache",
    "type": "post",
    "title": "pytest 順著跑全過，倒著跑全錯",
    "description": "只跑 True 這一筆，測試就失敗。把整數 1 排在它前面，它居然過了。我在測試裡多印了一行，才看見 pytest 實際傳了什麼進來。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "pytest",
     "Python",
     "軟體測試"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-20-pytest-fixture-cache/"
   },
   {
    "slug": "2026-12-20-vllm-image-tokens",
    "type": "post",
    "title": "圖片可以當輸入，為什麼 vLLM 查不到它的分數？",
    "description": "在 vLLM 的測試裡，一張圖占了四個位置。在 AstrBot 裡，六張圖讓備用模型連「2 加 2 等於多少」都收不到。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "開源貢獻",
     "vLLM",
     "AstrBot",
     "ARM64"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-12-20-vllm-image-tokens/"
   },
   {
    "slug": "2026-10-21-astrbot-merged",
    "type": "post",
    "title": "兩個 AstrBot PR 合併後，回頭看一個數字和一包日誌",
    "description": "工具收到的 20 到底是數字還是字串？兩個同名的日誌檔又該怎麼裝進同一個 zip？記下兩次合併裡最容易漏掉的細節。",
    "date": "2026-10-21",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Gemini"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-21-astrbot-merged/"
   },
   {
    "slug": "2026-10-19-astrbot-gemini-enum",
    "type": "post",
    "title": "替 AstrBot 修正 Gemini 遇到整數 enum 就全部失敗的問題",
    "description": "向 AstrBot 回報 Gemini 原生提供商在工具參數含整數 enum 時，每個請求都在本地失敗，修正已於 10 月 21 日合併。",
    "date": "2026-10-19",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-19-astrbot-gemini-enum/"
   },
   {
    "slug": "2026-10-18-astrbot-background-tools",
    "type": "post",
    "title": "替 AstrBot 修正插件後台工具被同步執行的問題",
    "description": "向 AstrBot 回報插件宣告為後台任務的工具總是被同步執行，並送出修正 PR。",
    "date": "2026-10-18",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-18-astrbot-background-tools/"
   },
   {
    "slug": "2026-10-16-now",
    "type": "now",
    "title": "2026 年 10 月：開源貢獻、Zerostel，還有一款製作中的遊戲",
    "description": "這個月在 AstrBot、kornia 和 vLLM 有九個 PR 合併，Zerostel 正式公開，也開始做一款第一人稱的網頁遊戲；接下來的重心是 11 月中的論文投稿。",
    "date": "2026-10-16",
    "minutes": 1,
    "tags": [],
    "lang": "zh-TW",
    "groups": [
     {
      "title": "這個月做完的",
      "items": [
       "AstrBot 合併 7 個 PR",
       "kornia 的修正合併",
       "vLLM 的修正合併",
       "其他送出的修正",
       "Zerostel 正式公開",
       "考卷分享區多了模擬考模式",
       "網站上的 Yuki",
       "讀了兩篇論文"
      ]
     },
     {
      "title": "接下來",
      "items": [
       "11 月中的論文投稿",
       "之後的投稿",
       "開源"
      ]
     }
    ],
    "url": "/blog/zh-tw/2026-10-16-now/"
   },
   {
    "slug": "2026-10-09-kornia-homography",
    "type": "post",
    "title": "替 kornia 回報 homography 估計回傳 NaN 的問題並送修正",
    "description": "向電腦視覺函式庫 kornia 回報 find_homography_dlt 在完全正確的對應點上回傳全 NaN 的問題，並送出修正 PR，已合併。",
    "date": "2026-10-09",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "kornia",
     "電腦視覺"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-09-kornia-homography/"
   },
   {
    "slug": "2026-10-08-zerostel-0-3",
    "type": "post",
    "title": "Zerostel 0.3.0：列出失敗的測試，護欄照 shell 的方式讀指令",
    "description": "Zerostel 發布 0.3.0：檢查結果會列出哪些測試失敗，護欄規則改成照 shell 實際執行的方式比對指令，MCP 工具也標明會對電腦做什麼。",
    "date": "2026-10-08",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agent",
     "開源"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-08-zerostel-0-3/"
   },
   {
    "slug": "2026-10-07-vllm-astrbot-prs",
    "type": "post",
    "title": "替 vLLM 和 AstrBot 送修正 PR",
    "description": "向 vLLM 送出的 DeepSeek-V3/V3.1 工具呼叫解析修正已合併；向 AstrBot 送出的兩個修正（Anthropic 串流模式下無參數的工具呼叫被丟掉、摘要模型額度用完時回覆卡住）都已合併。",
    "date": "2026-10-07",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "vLLM",
     "AstrBot"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-07-vllm-astrbot-prs/"
   },
   {
    "slug": "2026-10-06-astrbot-background-log-export",
    "type": "post",
    "title": "替 AstrBot 補上背景任務警告和日誌匯出",
    "description": "針對 AstrBot 的兩個 issue 送出 PR：背景任務的結果沒送到使用者時補上警告日誌（已合併），以及在 WebUI 加上日誌匯出（已合併）。",
    "date": "2026-10-06",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-06-astrbot-background-log-export/"
   },
   {
    "slug": "2026-10-05-zerostel",
    "type": "post",
    "title": "Zerostel 正式公開：AI agent 的行車紀錄器和時光機",
    "description": "我的開源專案 Zerostel 正式上線：記錄 AI 寫程式工具的每一步，改壞東西時一個指令就能復原。",
    "date": "2026-10-05",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agent",
     "開源"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-05-zerostel/"
   },
   {
    "slug": "2026-10-04-astrbot-dify-prs",
    "type": "post",
    "title": "替 AstrBot 和 Dify 回報 bug、送 PR",
    "description": "向 AstrBot 提交了兩個 issue 和修正 PR，兩個修正都已合併；向 Dify 提交了兩個 issue，其中 Webhook 回傳 500 的問題附上修正 PR。",
    "date": "2026-10-04",
    "minutes": 1,
    "tags": [
     "開源貢獻",
     "AstrBot",
     "Dify"
    ],
    "lang": "zh-TW",
    "url": "/blog/zh-tw/2026-10-04-astrbot-dify-prs/"
   },
   {
    "slug": "2026-10-01-siglip2",
    "type": "paper",
    "title": "SigLIP 2：為什麼一個「看圖說話」的模型特別會抓假圖？",
    "description": "把骨幹從 CLIP 換成 SigLIP 2，干擾圖的分數一下子跳了一大截，比我花好幾天調的任何技巧都有效。讀完論文，我有兩個猜測：一是它後段加入的自監督目標，二是它沒有 CLS token、我改用 patch 平均。好的骨幹提高起點，好的訓練方法把起點推得更遠。",
    "date": "2026-10-01",
    "minutes": 4,
    "tags": [
     "AI 生成圖偵測",
     "視覺語言模型",
     "預訓練",
     "穩健性"
    ],
    "lang": "zh-TW",
    "paper": "SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features",
    "venue": "arXiv 2025",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-10-01-siglip2/"
   },
   {
    "slug": "2026-10-01-ntire2026-report",
    "type": "paper",
    "title": "NTIRE 2026 比賽報告：冠軍贏在模型，還是贏在資料？",
    "description": "這份報告是我專題的「考卷」。讀完才發現，前兩名除了模型大，訓練資料也大得多、新得多，甚至涵蓋了官方訓練集刻意留給測試集的商用生成器。排行榜的差距同時混了模型、資料和運算，比較時要拆開來看。",
    "date": "2026-10-01",
    "minutes": 5,
    "tags": [
     "AI 生成圖偵測",
     "穩健性",
     "比賽",
     "資料"
    ],
    "lang": "zh-TW",
    "paper": "NTIRE 2026 Challenge on Robust AI-Generated Image Detection in the Wild",
    "venue": "CVPR 2026 NTIRE Workshop",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-10-01-ntire2026-report/"
   },
   {
    "slug": "2026-09-30-rine",
    "type": "paper",
    "title": "RINE：中間層真的比最後一層更懂「假」嗎？",
    "description": "RINE 用 CLIP 中間層的特徵偵測生成圖，和我自己的實驗結論大致相同；但在「野外干擾」下，最有用的層會換人，增強的廣度也比從哪一層拿特徵更關鍵。",
    "date": "2026-09-30",
    "minutes": 4,
    "tags": [
     "AI 生成圖偵測",
     "CLIP",
     "穩健性"
    ],
    "lang": "zh-TW",
    "paper": "Leveraging Representations from Intermediate Encoder-blocks for Synthetic Image Detection",
    "venue": "ECCV 2024",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-09-30-rine/"
   },
   {
    "slug": "2026-09-29-now",
    "type": "now",
    "title": "2026 年 9 月：作品與考卷分享區上線，開始準備 CVPR",
    "description": "這個月把 Taiwan Exam、考卷分享區、LumiGrid 網頁版和 Adversarial Lab 放上線，網站也搬到 niansia.com；接下來的重心是 11 月中的 CVPR 2027 投稿。",
    "date": "2026-09-29",
    "minutes": 1,
    "tags": [],
    "lang": "zh-TW",
    "groups": [
     {
      "title": "這個月做完的",
      "items": [
       "Taiwan Exam 正式公開",
       "LumiGrid 可以直接在瀏覽器試",
       "Adversarial Lab 上線",
       "Taiwan Exam 考卷分享區",
       "網站搬到 niansia.com",
       "LINE 學測社群"
      ]
     },
     {
      "title": "接下來",
      "items": [
       "CVPR 2027",
       "ICCV 2027",
       "COLM 2027"
      ]
     }
    ],
    "url": "/blog/zh-tw/2026-09-29-now/"
   },
   {
    "slug": "2026-09-14-reroute",
    "type": "paper",
    "title": "Reroute：丟掉的視覺 token，晚點還能撿回來嗎？",
    "description": "Reroute 把「刪掉低分的視覺 token」改成「先延後，之後還能回來」，不用訓練，壓得越狠救回越多。它處理的是圖片；我讀完一直在想，同樣的想法放到長影片上會碰到什麼。",
    "date": "2026-09-14",
    "minutes": 4,
    "tags": [
     "視覺語言模型",
     "視覺 token 壓縮",
     "定位",
     "長影片"
    ],
    "lang": "zh-TW",
    "paper": "Reroute, Don’t Remove: Recoverable Visual Token Routing for Vision-Language Models",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-09-14-reroute/"
   },
   {
    "slug": "2026-08-30-swarmworld",
    "type": "paper",
    "title": "SwarmWorld：AI agent 不講話也能合作，那只監控對話還夠嗎？",
    "description": "一群一模一樣的 LLM agent 放進會留下痕跡的世界，不指派角色也會自己分工，而且大多是「路過看到」別人的成品才學會的。推文講得很震撼，論文本身克制得多；我最在意的是它對 AI 安全的意思：只看 agent 之間的對話，會漏掉很多協調。",
    "date": "2026-08-30",
    "minutes": 5,
    "tags": [
     "多智能體",
     "LLM agent",
     "AI 安全",
     "集體智慧"
    ],
    "lang": "zh-TW",
    "paper": "SwarmWorld: Stigmergic technological evolution in societies of language-model agents",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-08-30-swarmworld/"
   },
   {
    "slug": "2026-08-06-act2see",
    "type": "paper",
    "title": "Act2See：模型學會回頭看影片，那沒有 8 張 A100 的人呢？",
    "description": "Act2See 讓影片模型想到一半時，自己回影片裡找畫面、或畫出假設的畫面，五個基準都贏過原模型。但它用 8 張 A100 訓練，我讀完一直在想：同樣的想法，放到一張家用顯卡上要怎麼做？",
    "date": "2026-08-06",
    "minutes": 6,
    "tags": [
     "影片理解",
     "視覺語言模型",
     "思考鏈",
     "輕量化"
    ],
    "lang": "zh-TW",
    "paper": "Act2See: Emergent Active Visual Perception for Video Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-08-06-act2see/"
   },
   {
    "slug": "2026-07-31-vtc-r1",
    "type": "paper",
    "title": "VTC-R1：把推理過程印成圖片，當成模型的草稿紙",
    "description": "VTC-R1 讓模型每想完一段，就把那段推理印成圖片，下一輪只看「圖片草稿」接著想：token 少了 3.4 倍，速度快 1.2 到 6.6 倍，準確率大多還更高。點子很漂亮，但它測的全是純文字的數學題，草稿讀得準不準也沒有量；換成本來就塞滿視覺 token 的影片推理，又是另一回事。",
    "date": "2026-07-31",
    "minutes": 4,
    "tags": [
     "視覺語言模型",
     "思考鏈",
     "長推理",
     "輕量化"
    ],
    "lang": "zh-TW",
    "paper": "VTC-R1: Vision-Text Compression for Efficient Long-Context Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-07-31-vtc-r1/"
   },
   {
    "slug": "2026-07-31-visionpulse",
    "type": "paper",
    "title": "VisionPulse：推理的每一步，要看的畫面都不一樣",
    "description": "VisionPulse 發現模型推理時對影像的依賴會一步一步變化，於是每一步只留下當下需要的視覺 token，只留 5% 準確率幾乎不掉，推理還變短。我很喜歡這個觀察；但它省的是計算不是記憶體，實驗也都是圖片，「長影片加長推理鏈」這個雙重爆炸，還沒有人正面處理。",
    "date": "2026-07-31",
    "minutes": 5,
    "tags": [
     "視覺語言模型",
     "視覺 token 壓縮",
     "思考鏈",
     "輕量化"
    ],
    "lang": "zh-TW",
    "paper": "VisionPulse: Dynamic Visual Sparsity for Efficient Multimodal Reasoning",
    "venue": "ICML 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-07-31-visionpulse/"
   },
   {
    "slug": "2026-07-26-vskip",
    "type": "paper",
    "title": "V-Skip：把推理鏈壓短，別連「看到的東西」一起刪掉",
    "description": "把純文字的推理鏈壓縮法直接搬到視覺語言模型上，會刪掉「看圖才說得出來」的詞，推理鏈照樣通順，卻和原圖斷了線，開始出現幻覺。論文把這叫 Visual Amnesia，問題抓得很準；不過它對原因的解釋和幾個數字，我讀完有些保留。",
    "date": "2026-07-26",
    "minutes": 6,
    "tags": [
     "視覺語言模型",
     "思考鏈",
     "幻覺",
     "輕量化"
    ],
    "lang": "zh-TW",
    "paper": "Chain-of-Thought Compression Should Not Be Blind: V-Skip for Efficient Multimodal Reasoning via Dual-Path Anchoring",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-tw/2026-07-26-vskip/"
   }
  ],
  "zh-CN": [
   {
    "slug": "2027-01-02-admittracetw-exam-room",
    "type": "post",
    "title": "考卷室上线了！答案藏在第 13 页",
    "description": "打开 2026 年的翰林六模物理，题本、解答各有一份。换成 2025 年，怎么只剩一个文件？",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "考卷室",
     "AdmitTraceTW",
     "学测",
     "分科测验",
     "Taiwan Exam"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-02-admittracetw-exam-room/"
   },
   {
    "slug": "2027-01-02-admittracetw-tiebreaks",
    "type": "post",
    "title": "超筛回报上线了！52 级分怎么没过？",
    "description": "台大生工的超筛门槛写着 52，往下看，没通过的人最高也有 52。两个数字放在同一页，哪一个可以拿来试算？",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "AdmitTraceTW",
     "学测",
     "申请入学",
     "超额筛选"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-02-admittracetw-tiebreaks/"
   },
   {
    "slug": "2027-01-02-astrbot-session-close",
    "type": "post",
    "title": "第二个会话还没关完，runtime 已经关了",
    "description": "我让 AstrBot 的两个会话一起收尾，刻意让第二个停下来。只改第一个会话结束的方式，第二个醒来时，共用的 runtime 就已经关了。",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-02-astrbot-session-close/"
   },
   {
    "slug": "2027-01-02-astrbot-qq-face-command",
    "type": "post",
    "title": "机器人醒了，却没认出 /help",
    "description": "在 /help 后面紧接一个 QQ 表情，AstrBot 看得见开头的斜线，却找不到指令。把同一个表情移到最前面，连唤醒都没了。",
    "date": "2027-01-02",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "QQ",
     "OneBot"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-02-astrbot-qq-face-command/"
   },
   {
    "slug": "2027-01-01-kornia-stitcher",
    "type": "post",
    "title": "拼完两张图，Kornia 只还我左边那张",
    "description": "两张图各宽 16 像素，重叠 8 像素。同一个平移，给四组配对只拿回左图，多给一组就拼出完整的 24 像素。第五组点到底多告诉了 RANSAC 什么？",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "Kornia",
     "PyTorch",
     "电脑视觉",
     "RANSAC"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-kornia-stitcher/"
   },
   {
    "slug": "2027-01-01-vllm-format-length",
    "type": "post",
    "title": "vLLM 说会忽略 format，为什么还挡下了 SecretStr？",
    "description": "SecretStr 可以用，要求字符串至少八个字符也可以。把两个条件写在同一个字段，vLLM 却说 xgrammar 不支持。我拿七个字符和八个字符直接试了一次。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "vLLM",
     "Code Review",
     "Python",
     "Pydantic",
     "xgrammar"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-vllm-format-length/"
   },
   {
    "slug": "2027-01-01-vllm-image-retry",
    "type": "post",
    "title": "同一个 UUID，vLLM 怎么又要我传一次图片？",
    "description": "我把两张图放进同一笔被退回的请求。一张引擎早就收到了，另一张还没送出去。清完缓存，两张的纪录都没了。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "vLLM",
     "Code Review",
     "多模态",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-vllm-image-retry/"
   },
   {
    "slug": "2027-01-01-astrbot-epub-code",
    "type": "post",
    "title": "AstrBot 把加法题的答案当成了页码",
    "description": "我做了一本只有一道加法题的 EPUB。导入 AstrBot 后，范例输入和输出的标题都在，123、234 和 357 却一起消失了。连这两个代码区块的结尾也不见了。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Python",
     "EPUB",
     "知识库"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-astrbot-epub-code/"
   },
   {
    "slug": "2027-01-01-astrbot-runtime-options",
    "type": "post",
    "title": "前两句都选了模型 A，怎么是后两句接在一起？",
    "description": "我在 AstrBot 的测试里连发三则消息。只把读取模型设置的 get 换成 pop，第二句就另开了对话，第三句反而接了上去。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Python",
     "AgentRuntime"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-astrbot-runtime-options/"
   },
   {
    "slug": "2027-01-01-astrbot-adapter-status",
    "type": "post",
    "title": "加了 sleep(0)，AstrBot 才显示平台启动失败",
    "description": "同一个测试用的适配器记了一次错误。我改用 AstrBot 平常的方式启动它，错误次数还是 1，状态却从 error 变成 stopped。开了 webhook，又变成 running。",
    "date": "2027-01-01",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Python",
     "asyncio"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2027-01-01-astrbot-adapter-status/"
   },
   {
    "slug": "2026-12-31-astrbot-qq-welcome",
    "type": "post",
    "title": "新人还没说话，QQ 的欢迎词引用了谁？",
    "description": "我让 AstrBot 在有人入群时回一句 Welcome。打开自动引用后，送出前的请求多了一个消息编号。把入群事件的编号拿掉，还是有。",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-31-astrbot-qq-welcome/"
   },
   {
    "slug": "2026-12-31-astrbot-misskey-resize",
    "type": "post",
    "title": "我只打了 /resize，怎么会填错宽度？",
    "description": "同一张 photo.png 配上同一句指令，私讯拿到默认的 512，到了 Misskey 聊天室却连指令都没跑起来。拿掉照片，或多打三个数字，两种做法都让错误消失了。",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Misskey",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-31-astrbot-misskey-resize/"
   },
   {
    "slug": "2026-12-31-admittracetw",
    "type": "post",
    "title": "AdmitTraceTW 上线了！台大财金同样 43 级分，15 级分在哪一科有差吗？",
    "description": "把国文、英文、数 A 的 15、14、14 换个位置，三张成绩单加起来都是 43。拿去对照 115 学年度台大财金的一阶门槛，为什么只有两张要比超筛？",
    "date": "2026-12-31",
    "minutes": 1,
    "tags": [
     "AdmitTraceTW",
     "学测",
     "申请入学",
     "超额筛选"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-31-admittracetw/"
   },
   {
    "slug": "2026-12-30-vllm-prefix-eviction",
    "type": "post",
    "title": "vLLM 把后半段搬回来了，前半段去哪了？",
    "description": "B 的提示词只有 9 个 token，前 4 个已经在 CPU 缓存里。后面 4 个也搬回来了，调度器却把 9 个全排进了下一轮。",
    "date": "2026-12-30",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "vLLM",
     "Code Review",
     "KV cache",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-30-vllm-prefix-eviction/"
   },
   {
    "slug": "2026-12-29-vllm-shard-order",
    "type": "post",
    "title": "把 aaa 改成 zzz，vLLM 怎么就报错了？",
    "description": "同一份权重读了两次。我改了另一个文件的名字，再读一次，这回加载器直接报错。那个文件里根本没有这份权重。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "vLLM",
     "Code Review",
     "safetensors",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-vllm-shard-order/"
   },
   {
    "slug": "2026-12-29-astrbot-gemini-cny",
    "type": "post",
    "title": "同样只能填 CNY，为什么第二格要填整数？",
    "description": "两个必填字段只差类型的排列顺序。我把 Gemini SDK 送出前的 JSON 印出来，第二格连 CNY 这三个字母都不见了。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-astrbot-gemini-cny/"
   },
   {
    "slug": "2026-12-29-astrbot-compact",
    "type": "post",
    "title": "AstrBot 把四则对话换成了半句话",
    "description": "同一句没写完的摘要，一次让四则原文都留了下来，一次却取代了它们。我在 SQLite 里看到的差别，来自模型停笔的原因。",
    "date": "2026-12-29",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Anthropic",
     "SQLite"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-astrbot-compact/"
   },
   {
    "slug": "2026-12-29-astrbot-qq-faces",
    "type": "post",
    "title": "在两个 QQ 表情中间加个 OK，表情就回来了",
    "description": "我仿真了两则追加给 AstrBot 的消息。引用同一张照片，传同一对表情，只差两个字母。一次收到两个表情，一次只剩下引文。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "QQ",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-astrbot-qq-faces/"
   },
   {
    "slug": "2026-12-29-astrbot-fts-words",
    "type": "post",
    "title": "AstrBot 分好词，SQLite 怎么又拆了？",
    "description": "我把两个印地语词放进同一个知识库。用 FTS5，搜哪个词都会找到两笔。换成内存里的 BM25，两次都只找到我要的那一笔。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "SQLite",
     "FTS5"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-astrbot-fts-words/"
   },
   {
    "slug": "2026-12-29-vllm-block-fp8",
    "type": "post",
    "title": "vLLM 拿到两个缩放值，怎么只肯收一个？",
    "description": "输入有 256 个数，每 128 个共用一个缩放值。算出两个刚刚好。奇怪的是，决定 vLLM 肯不肯收下它们的，竟然是输出有几个。",
    "date": "2026-12-29",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "vLLM",
     "FP8",
     "CUTLASS",
     "Triton"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-29-vllm-block-fp8/"
   },
   {
    "slug": "2026-12-28-astrbot-weixin-quote",
    "type": "post",
    "title": "我在微信引用了自己，AstrBot 也引用了自己",
    "description": "我先后引用自己传的 AAA 和 CCC，送出同一句 /help。第一则对了，第二则的原文和发话人都换了。两次引用里，微信给的消息 ID 都对得上。",
    "date": "2026-12-28",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "微信",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-28-astrbot-weixin-quote/"
   },
   {
    "slug": "2026-12-27-astrbot-reminder",
    "type": "post",
    "title": "只改了五分钟，提醒怎么晚了八个钟头？",
    "description": "两个早上九点的提醒，改完分钟却差了八小时。12 月 31 日，AstrBot 合并了这个修正。我又拿 1900 年的加尔各答试了一次，这回要看的是最后十秒。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Python",
     "JavaScript",
     "时区"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-27-astrbot-reminder/"
   },
   {
    "slug": "2026-12-27-taiwan-exam-double",
    "type": "post",
    "title": "地球被月球遮住了，怎么会和海底的石头撞题？",
    "description": "Taiwan Exam 一次排了 116 学测七科的 A、B 卷。光是自然科，程序就列出 208 组相似情境。修好之后剩下一组，我把两题都留了下来。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "Taiwan Exam",
     "学测",
     "命题",
     "适性练习",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-27-taiwan-exam-double/"
   },
   {
    "slug": "2026-12-27-astrbot-fts",
    "type": "post",
    "title": "搜索 apricot，怎么找到的是 pineapple？",
    "description": "AstrBot 的知识库里只有一个文本区块。我把它改成 pineapple，保存成功，矢量搜索也找得到。重开之后，关键字搜索却只认得旧的 apricot。",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "SQLite",
     "FTS5"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-27-astrbot-fts/"
   },
   {
    "slug": "2026-12-27-kornia-hls",
    "type": "post",
    "title": "饱和度 1.25 一看就错，0.75 呢？",
    "description": "Kornia 在 12 月 31 日合并了修正。三个淡红色都找回来了。不过，同一批像素，我的遮罩跟参考值有 131 格不同，维护者怎么只剩 17 格？",
    "date": "2026-12-27",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "Kornia",
     "PyTorch",
     "电脑视觉",
     "bfloat16"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-27-kornia-hls/"
   },
   {
    "slug": "2026-12-26-astrbot-discord-images",
    "type": "post",
    "title": "第 12 张图怎么跑到第 11 张前面了？",
    "description": "我在 AstrBot 的 Discord 测试里，只把最后一张图从网址换成本机 PNG。十二张一张都没少，最后两页却得倒着看。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Discord",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-astrbot-discord-images/"
   },
   {
    "slug": "2026-12-26-astrbot-gemini-address",
    "type": "post",
    "title": "帐单地址不能省，填个 {} 却可以？",
    "description": "我在 AstrBot 里试了三个地址。明明共用同一份格式，只有帐单地址拿掉城市以后，还能通过检查。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Gemini",
     "JSON Schema"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-astrbot-gemini-address/"
   },
   {
    "slug": "2026-12-26-pytest-approx",
    "type": "post",
    "title": "改完 pytest，还是 1 failed, 1 passed",
    "description": "我把 NumPy 的 1.0 转成 Python 的 1.0，测试就失败了。被舍入的是等号另一边的 1.0004。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "pytest",
     "NumPy",
     "Python",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-pytest-approx/"
   },
   {
    "slug": "2026-12-26-vllm-plamo3",
    "type": "post",
    "title": "两次都是 {}，vLLM 漏了什么？",
    "description": "我让 PLaMo3 调用一个不用填城市的天气工具。拿掉三个 token，可选的开头从 4 个变成 107,520 个。连 x 都在里面。",
    "date": "2026-12-26",
    "minutes": 3,
    "tags": [
     "开源贡献",
     "vLLM",
     "PLaMo3",
     "XGrammar",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-vllm-plamo3/"
   },
   {
    "slug": "2026-12-26-adk-windows-skills",
    "type": "post",
    "title": "传给 Google ADK 两个参数，Python 怎么收到三个？",
    "description": "我让一支 Python 脚本印出收到的参数。两个单引号分别跑到不同的字符串里。再把工作目录从 work 换成 work space，这次连第一行都没跑到。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "Google ADK",
     "Python",
     "Windows",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-adk-windows-skills/"
   },
   {
    "slug": "2026-12-26-astrbot-kb-telegram",
    "type": "post",
    "title": "改个知识库的名字，怎么连文档都切得不一样了？",
    "description": "这次看了 AstrBot 的两支 PR。一边是 SQLite 明明存了三个短横线，上传时却没用到。另一边是我在 Telegram 跟 Bob 打招呼，机器人也想回话。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "SQLite",
     "Telegram"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-astrbot-kb-telegram/"
   },
   {
    "slug": "2026-12-26-taiwan-exam-seven-papers",
    "type": "post",
    "title": "跑完七科学测仿真卷，我在分母里找到一个 C",
    "description": "Taiwan Exam 试跑七科，数 B 第 14 题的作答圈套住了梯形的顶点。翻到第 19 题，还有一根柱子可以搬得比我想像中远。",
    "date": "2026-12-26",
    "minutes": 2,
    "tags": [
     "Taiwan Exam",
     "学测",
     "PDF 排版",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-26-taiwan-exam-seven-papers/"
   },
   {
    "slug": "2026-12-25-pytest-cache-review",
    "type": "post",
    "title": "pytest 的 PR 核准了，PyPy 却让我改了测试",
    "description": "我想测两个不同的对象，在程序里写了两次 float(\"nan\")。结果在 PyPy 上，a == b 是 False，a is b 却是 True。",
    "date": "2026-12-25",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "pytest",
     "Python",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-25-pytest-cache-review/"
   },
   {
    "slug": "2026-12-24-astrbot-reply-order",
    "type": "post",
    "title": "我先问 A，怎么先收到 B 的语音？",
    "description": "我把 AstrBot 的分段和串流都关了，两个问题各回一条语音。第二条还是比第一条早了三秒。要让它照顺序说话，下一题得等多久才能开始想？",
    "date": "2026-12-24",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Python",
     "异步"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-24-astrbot-reply-order/"
   },
   {
    "slug": "2026-12-22-astrbot-pnpm-windows",
    "type": "post",
    "title": "pnpm 明明装好了，Python 怎么还说找不到文件？",
    "description": "我在 Windows 上重现了 AstrBot 打包时可能碰到的 WinError 2。送出 Code Review 后，作者问我，换回原本的 npm 会怎样？",
    "date": "2026-12-22",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "Windows",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-22-astrbot-pnpm-windows/"
   },
   {
    "slug": "2026-12-21-astrbot-config-switch",
    "type": "post",
    "title": "AstrBot 回了 HTTP 200，B 的设置档里却写着 A 的唤醒词",
    "description": "我选了 B，一个字都没改就按保存。重新读取 B，唤醒词却变成了 /bot-A。12 月 22 日，AstrBot 合并了这个修正。我又试了在保存途中继续打字。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Vue",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-21-astrbot-config-switch/"
   },
   {
    "slug": "2026-12-21-astrbot-code-review",
    "type": "post",
    "title": "两次 AstrBot Code Review，从第二个附件到 499,500 次走访",
    "description": "我在对话 A 一次选了两个文件，第二个却跟着 B 的消息送出去。另一个 PR 里，光是问「有几个任务在等」，程序就把同一批任务数了好几遍。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Code Review",
     "软件测试",
     "Python"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-21-astrbot-code-review/"
   },
   {
    "slug": "2026-12-21-sqlfluff-sqlite-explain",
    "type": "post",
    "title": "SQLite 回了七列，SQLFluff 却说第一个字就错了",
    "description": "PRAGMA user_version 单独写没问题，EXPLAIN SELECT 1 也能过。把两句各取一半，SQLFluff 却读不下去了。我在 SQLFluff 的第一个 PR 修好了这个问题，已经合并了。",
    "date": "2026-12-21",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "SQLFluff",
     "SQLite",
     "Python",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-21-sqlfluff-sqlite-explain/"
   },
   {
    "slug": "2026-12-20-astrbot-telegram-stream",
    "type": "post",
    "title": "多打一个字，Telegram 群组里却只剩五个字",
    "description": "先送出 intro，再补 4,091 个 x，一切正常。多补一个 x，整段回复就只剩开头。12 月 22 日，AstrBot 合并了这个修正。维护者还试了把多出来的 x 换成换行。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Telegram",
     "Python",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-20-astrbot-telegram-stream/"
   },
   {
    "slug": "2026-12-20-pytest-fixture-cache",
    "type": "post",
    "title": "pytest 顺着跑全过，倒着跑全错",
    "description": "只跑 True 这一笔，测试就失败。把整数 1 排在它前面，它居然过了。我在测试里多印了一行，才看见 pytest 实际传了什么进来。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "pytest",
     "Python",
     "软件测试"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-20-pytest-fixture-cache/"
   },
   {
    "slug": "2026-12-20-vllm-image-tokens",
    "type": "post",
    "title": "图片可以当输入，为什么 vLLM 查不到它的分数？",
    "description": "在 vLLM 的测试里，一张图占了四个位置。在 AstrBot 里，六张图让备用模型连「2 加 2 等于多少」都收不到。",
    "date": "2026-12-20",
    "minutes": 2,
    "tags": [
     "开源贡献",
     "vLLM",
     "AstrBot",
     "ARM64"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-12-20-vllm-image-tokens/"
   },
   {
    "slug": "2026-10-21-astrbot-merged",
    "type": "post",
    "title": "两个 AstrBot PR 合并后，回头看一个数字和一包日志",
    "description": "工具收到的 20 到底是数字还是字符串？两个同名的日志档又该怎么装进同一个 zip？记下两次合并里最容易漏掉的细节。",
    "date": "2026-10-21",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Gemini"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-21-astrbot-merged/"
   },
   {
    "slug": "2026-10-19-astrbot-gemini-enum",
    "type": "post",
    "title": "替 AstrBot 修正 Gemini 遇到整数 enum 就全部失败的问题",
    "description": "向 AstrBot 回报 Gemini 原生提供商在工具参数含整数 enum 时，每个请求都在本地失败，修正已于 10 月 21 日合并。",
    "date": "2026-10-19",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-19-astrbot-gemini-enum/"
   },
   {
    "slug": "2026-10-18-astrbot-background-tools",
    "type": "post",
    "title": "替 AstrBot 修正插件后台工具被同步运行的问题",
    "description": "向 AstrBot 回报插件声明为后台任务的工具总是被同步运行，并送出修正 PR。",
    "date": "2026-10-18",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-18-astrbot-background-tools/"
   },
   {
    "slug": "2026-10-16-now",
    "type": "now",
    "title": "2026 年 10 月：开源贡献、Zerostel，还有一款制作中的游戏",
    "description": "这个月在 AstrBot、kornia 和 vLLM 有九个 PR 合并，Zerostel 正式公开，也开始做一款第一人称的网页游戏；接下来的重心是 11 月中的论文投稿。",
    "date": "2026-10-16",
    "minutes": 1,
    "tags": [],
    "lang": "zh-CN",
    "groups": [
     {
      "title": "这个月做完的",
      "items": [
       "AstrBot 合并 7 个 PR",
       "kornia 的修正合并",
       "vLLM 的修正合并",
       "其他送出的修正",
       "Zerostel 正式公开",
       "考卷分享区多了仿真考模式",
       "网站上的 Yuki",
       "读了两篇论文"
      ]
     },
     {
      "title": "接下来",
      "items": [
       "11 月中的论文投稿",
       "之后的投稿",
       "开源"
      ]
     }
    ],
    "url": "/blog/zh-cn/2026-10-16-now/"
   },
   {
    "slug": "2026-10-09-kornia-homography",
    "type": "post",
    "title": "替 kornia 回报 homography 估计回传 NaN 的问题并送修正",
    "description": "向电脑视觉函数库 kornia 回报 find_homography_dlt 在完全正确的对应点上回传全 NaN 的问题，并送出修正 PR，已合并。",
    "date": "2026-10-09",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "kornia",
     "电脑视觉"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-09-kornia-homography/"
   },
   {
    "slug": "2026-10-08-zerostel-0-3",
    "type": "post",
    "title": "Zerostel 0.3.0：列出失败的测试，护栏照 shell 的方式读指令",
    "description": "Zerostel 发布 0.3.0：检查结果会列出哪些测试失败，护栏规则改成照 shell 实际运行的方式比对指令，MCP 工具也标明会对电脑做什么。",
    "date": "2026-10-08",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agent",
     "开源"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-08-zerostel-0-3/"
   },
   {
    "slug": "2026-10-07-vllm-astrbot-prs",
    "type": "post",
    "title": "替 vLLM 和 AstrBot 送修正 PR",
    "description": "向 vLLM 送出的 DeepSeek-V3/V3.1 工具调用解析修正已合并；向 AstrBot 送出的两个修正（Anthropic 串流模式下无参数的工具调用被丢掉、摘要模型额度用完时回复卡住）都已合并。",
    "date": "2026-10-07",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "vLLM",
     "AstrBot"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-07-vllm-astrbot-prs/"
   },
   {
    "slug": "2026-10-06-astrbot-background-log-export",
    "type": "post",
    "title": "替 AstrBot 补上背景任务警告和日志导出",
    "description": "针对 AstrBot 的两个 issue 送出 PR：背景任务的结果没送到用户时补上警告日志（已合并），以及在 WebUI 加上日志导出（已合并）。",
    "date": "2026-10-06",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-06-astrbot-background-log-export/"
   },
   {
    "slug": "2026-10-05-zerostel",
    "type": "post",
    "title": "Zerostel 正式公开：AI agent 的行车纪录器和时光机",
    "description": "我的开源项目 Zerostel 正式上线：记录 AI 写程序工具的每一步，改坏东西时一个指令就能复原。",
    "date": "2026-10-05",
    "minutes": 1,
    "tags": [
     "Zerostel",
     "AI agent",
     "开源"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-05-zerostel/"
   },
   {
    "slug": "2026-10-04-astrbot-dify-prs",
    "type": "post",
    "title": "替 AstrBot 和 Dify 回报 bug、送 PR",
    "description": "向 AstrBot 提交了两个 issue 和修正 PR，两个修正都已合并；向 Dify 提交了两个 issue，其中 Webhook 回传 500 的问题附上修正 PR。",
    "date": "2026-10-04",
    "minutes": 1,
    "tags": [
     "开源贡献",
     "AstrBot",
     "Dify"
    ],
    "lang": "zh-CN",
    "url": "/blog/zh-cn/2026-10-04-astrbot-dify-prs/"
   },
   {
    "slug": "2026-10-01-siglip2",
    "type": "paper",
    "title": "SigLIP 2：为什么一个「看图说话」的模型特别会抓假图？",
    "description": "把骨干从 CLIP 换成 SigLIP 2，干扰图的分数一下子跳了一大截，比我花好几天调的任何技巧都有效。读完论文，我有两个猜测：一是它后段加入的自监督目标，二是它没有 CLS token、我改用 patch 平均。好的骨干提高起点，好的训练方法把起点推得更远。",
    "date": "2026-10-01",
    "minutes": 4,
    "tags": [
     "AI 生成图侦测",
     "视觉语言模型",
     "预训练",
     "稳健性"
    ],
    "lang": "zh-CN",
    "paper": "SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features",
    "venue": "arXiv 2025",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-10-01-siglip2/"
   },
   {
    "slug": "2026-10-01-ntire2026-report",
    "type": "paper",
    "title": "NTIRE 2026 比赛报告：冠军赢在模型，还是赢在数据？",
    "description": "这份报告是我专题的「考卷」。读完才发现，前两名除了模型大，训练数据也大得多、新得多，甚至涵盖了官方训练集刻意留给测试集的商用生成器。排行榜的差距同时混了模型、数据和运算，比较时要拆开来看。",
    "date": "2026-10-01",
    "minutes": 5,
    "tags": [
     "AI 生成图侦测",
     "稳健性",
     "比赛",
     "数据"
    ],
    "lang": "zh-CN",
    "paper": "NTIRE 2026 Challenge on Robust AI-Generated Image Detection in the Wild",
    "venue": "CVPR 2026 NTIRE Workshop",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-10-01-ntire2026-report/"
   },
   {
    "slug": "2026-09-30-rine",
    "type": "paper",
    "title": "RINE：中间层真的比最后一层更懂「假」吗？",
    "description": "RINE 用 CLIP 中间层的特征侦测生成图，和我自己的实验结论大致相同；但在「野外干扰」下，最有用的层会换人，增强的广度也比从哪一层拿特征更关键。",
    "date": "2026-09-30",
    "minutes": 4,
    "tags": [
     "AI 生成图侦测",
     "CLIP",
     "稳健性"
    ],
    "lang": "zh-CN",
    "paper": "Leveraging Representations from Intermediate Encoder-blocks for Synthetic Image Detection",
    "venue": "ECCV 2024",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-09-30-rine/"
   },
   {
    "slug": "2026-09-29-now",
    "type": "now",
    "title": "2026 年 9 月：作品与考卷分享区上线，开始准备 CVPR",
    "description": "这个月把 Taiwan Exam、考卷分享区、LumiGrid 网页版和 Adversarial Lab 放上线，网站也搬到 niansia.com；接下来的重心是 11 月中的 CVPR 2027 投稿。",
    "date": "2026-09-29",
    "minutes": 1,
    "tags": [],
    "lang": "zh-CN",
    "groups": [
     {
      "title": "这个月做完的",
      "items": [
       "Taiwan Exam 正式公开",
       "LumiGrid 可以直接在浏览器试",
       "Adversarial Lab 上线",
       "Taiwan Exam 考卷分享区",
       "网站搬到 niansia.com",
       "LINE 学测社群"
      ]
     },
     {
      "title": "接下来",
      "items": [
       "CVPR 2027",
       "ICCV 2027",
       "COLM 2027"
      ]
     }
    ],
    "url": "/blog/zh-cn/2026-09-29-now/"
   },
   {
    "slug": "2026-09-14-reroute",
    "type": "paper",
    "title": "Reroute：丢掉的视觉 token，晚点还能捡回来吗？",
    "description": "Reroute 把「删掉低分的视觉 token」改成「先延后，之后还能回来」，不用训练，压得越狠救回越多。它处理的是图片；我读完一直在想，同样的想法放到长视频上会碰到什么。",
    "date": "2026-09-14",
    "minutes": 4,
    "tags": [
     "视觉语言模型",
     "视觉 token 压缩",
     "定位",
     "长视频"
    ],
    "lang": "zh-CN",
    "paper": "Reroute, Don’t Remove: Recoverable Visual Token Routing for Vision-Language Models",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-09-14-reroute/"
   },
   {
    "slug": "2026-08-30-swarmworld",
    "type": "paper",
    "title": "SwarmWorld：AI agent 不讲话也能合作，那只监控对话还够吗？",
    "description": "一群一模一样的 LLM agent 放进会留下痕迹的世界，不指派角色也会自己分工，而且大多是「路过看到」别人的成品才学会的。推文讲得很震撼，论文本身克制得多；我最在意的是它对 AI 安全的意思：只看 agent 之间的对话，会漏掉很多协调。",
    "date": "2026-08-30",
    "minutes": 5,
    "tags": [
     "多智能体",
     "LLM agent",
     "AI 安全",
     "集体智能"
    ],
    "lang": "zh-CN",
    "paper": "SwarmWorld: Stigmergic technological evolution in societies of language-model agents",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-08-30-swarmworld/"
   },
   {
    "slug": "2026-08-06-act2see",
    "type": "paper",
    "title": "Act2See：模型学会回头看视频，那没有 8 张 A100 的人呢？",
    "description": "Act2See 让视频模型想到一半时，自己回视频里找画面、或画出假设的画面，五个基准都赢过原模型。但它用 8 张 A100 训练，我读完一直在想：同样的想法，放到一张家用显卡上要怎么做？",
    "date": "2026-08-06",
    "minutes": 6,
    "tags": [
     "视频理解",
     "视觉语言模型",
     "思考链",
     "轻量化"
    ],
    "lang": "zh-CN",
    "paper": "Act2See: Emergent Active Visual Perception for Video Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-08-06-act2see/"
   },
   {
    "slug": "2026-07-31-vtc-r1",
    "type": "paper",
    "title": "VTC-R1：把推理过程印成图片，当成模型的草稿纸",
    "description": "VTC-R1 让模型每想完一段，就把那段推理印成图片，下一轮只看「图片草稿」接着想：token 少了 3.4 倍，速度快 1.2 到 6.6 倍，准确率大多还更高。点子很漂亮，但它测的全是纯文本的数学题，草稿读得准不准也没有量；换成本来就塞满视觉 token 的视频推理，又是另一回事。",
    "date": "2026-07-31",
    "minutes": 4,
    "tags": [
     "视觉语言模型",
     "思考链",
     "长推理",
     "轻量化"
    ],
    "lang": "zh-CN",
    "paper": "VTC-R1: Vision-Text Compression for Efficient Long-Context Reasoning",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-07-31-vtc-r1/"
   },
   {
    "slug": "2026-07-31-visionpulse",
    "type": "paper",
    "title": "VisionPulse：推理的每一步，要看的画面都不一样",
    "description": "VisionPulse 发现模型推理时对图像的依赖会一步一步变化，于是每一步只留下当下需要的视觉 token，只留 5% 准确率几乎不掉，推理还变短。我很喜欢这个观察；但它省的是计算不是内存，实验也都是图片，「长视频加长推理链」这个双重爆炸，还没有人正面处理。",
    "date": "2026-07-31",
    "minutes": 5,
    "tags": [
     "视觉语言模型",
     "视觉 token 压缩",
     "思考链",
     "轻量化"
    ],
    "lang": "zh-CN",
    "paper": "VisionPulse: Dynamic Visual Sparsity for Efficient Multimodal Reasoning",
    "venue": "ICML 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-07-31-visionpulse/"
   },
   {
    "slug": "2026-07-26-vskip",
    "type": "paper",
    "title": "V-Skip：把推理链压短，别连「看到的东西」一起删掉",
    "description": "把纯文本的推理链压缩法直接搬到视觉语言模型上，会删掉「看图才说得出来」的词，推理链照样通顺，却和原图断了线，开始出现幻觉。论文把这叫 Visual Amnesia，问题抓得很准；不过它对原因的解释和几个数字，我读完有些保留。",
    "date": "2026-07-26",
    "minutes": 6,
    "tags": [
     "视觉语言模型",
     "思考链",
     "幻觉",
     "轻量化"
    ],
    "lang": "zh-CN",
    "paper": "Chain-of-Thought Compression Should Not Be Blind: V-Skip for Efficient Multimodal Reasoning via Dual-Path Anchoring",
    "venue": "arXiv 2026",
    "depth": "deep",
    "url": "/blog/zh-cn/2026-07-26-vskip/"
   }
  ]
 }
};
