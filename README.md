# niansia.github.io

Personal academic portfolio built with [Quarto](https://quarto.org/) and deployed through GitHub Pages.

The public site has three language editions:

- English: `/`
- Traditional Chinese: `/zh-tw/`
- Simplified Chinese: `/zh-cn/`

## Papers, paper pages and the one-page brief

- **Papers** live in `assets/js/publications-data.js` and appear in the terminal as `papers.bib`, in the one-page brief, and (with `page: true`) as a static project page at `/paper/<id>/`. Status runs from `in-prep` to `published`; `anonymous: true` keeps the title, authors and links hidden everywhere while a double-blind review is running. Longer sections for a paper page go in `papers_src/<id>.en.md` and `papers_src/<id>.zh-TW.md` (zh-CN is converted). Figures go in `assets/publications/`.
- `draft: true` keeps an entry out of every list and the sitemap: its page is built with `noindex` and a preview banner, and the terminal shows it only with `?papers=preview`. The field list is at the top of `publications-data.js`.
- Manuscripts in preparation come from `assets/js/submissions-data.js` (venue and deadline only; the research topic stays private).
- **One-page brief** (`/brief/`, `/brief/zh-tw/`, `/brief/zh-cn/`) is a fast, printable page for professors and interviewers, generated from the same data as the terminal (profile copy, CV data, projects, papers, notes). It is linked from the phone menu, the home screen, the no-JavaScript fallback, the palette and the `brief` command.

`python tools/build_static.py --og-missing` rebuilds the static pages (notes, log, statement, project pages, brief, papers) and renders only the Open Graph images that do not exist yet.

## Project pages (`/p/<id>/`) and showcases

Each project's long-form part (architecture, a replay of real runs, measured results) is written once, as a showcase in `assets/js/showcases.js` with its styles in `assets/css/showcases.css`. The terminal loads both when a project detail is opened or a project link is hovered or focused, so the home screen does not download them.

The terminal's project views are `#hash` routes that search engines do not index, so every project also has a static page in three languages, and the terminal's project rows are real links to them (a plain click still opens the project in the terminal). After changing a showcase or its data, read the showcases back and rebuild:

```powershell
quarto render                        # the extractor reads the terminal from _site/
python tools/project_pages.py        # -> projects_src/showcase.json (headings, text, lists, tables; never raw HTML)
python tools/build_static.py --no-og # -> p/<id>/index.html (+ zh-tw/, zh-cn/)
quarto render
```

Interactive parts (replays, sliders, galleries) are listed in `WIDGETS` in `tools/project_pages.py` and become a link to the interactive version.

## Adversarial Lab (`/lab/adversarial/`)

An in-browser attack playground under the AI-security research direction, listed as a project (`adversarial-lab`). Its source, training and evaluation live in **[niansia/adversarial-lab](https://github.com/niansia/adversarial-lab)**; this site hosts the published page (`lab/adversarial/`) and its files (`assets/advlab/`: the JavaScript engine, the decision-map worker, float16 weights, `robustness.json`, sample digits). To update it, retrain or change the page in that repository and copy `web/*` into `assets/advlab/` (the page itself goes to `lab/adversarial/index.html` with absolute asset paths).

## Project deep dives

Each project can have a question, short story, three annotated steps, a technical explanation and a limitation in `projects_src/dive-*.json`. Edit the English and Traditional Chinese source once. `tools/build_static.py --public-content` builds the standalone pages and the Simplified Chinese edition. `quarto render` then shares exactly those localized sections with the terminal via `_site/assets/js/project-dives.js`. Use `dive` to browse questions or `dive lumigrid` to open a project. New projects without an article retain their regular description.

## Seasons and hidden commands

The window control, clock and phone menu open the same scene. `season` and `weather` also accept a preview name. Seasons follow the northern calendar and the visitor's clock. Weather is illustrative and uses no location or external service. The preview lasts for this tab. The background motion switch, system reduced motion and tab visibility control the animation loop. The three engineering puzzles are accessible from the home logo or `eggs` and store progress locally.

## Knowledge map and word cloud

Publishing to `main` rebuilds the public feeds, checks their atlas links and renders the site. Open [the map](https://niansia.com/zh-tw/#atlas) to switch between constellations and the word cloud. Both read the same feeds on page load. Each changed file gets a new cache key.

- Add projects as usual to `assets/js/portfolio-data.js` in each language. The category, name, optional tags and description inform classification.
- Add papers to `assets/js/publications-data.js`. Public, non-anonymous entries with `published`, `accepted` or `preprint` status qualify. The map uses the localized paper page, a paper or arXiv link, or the publications tab in that order.
- Notes use `notes_src/<slug>.en.md` and `notes_src/<slug>.zh-TW.md`. Blog posts use `blog_src/<slug>.zh-TW.md` with optional English. Only `post` and `paper` (reading notes) enter the map. Keep unpublished Markdown marked `draft: true`. Use assets available to the build runner and keep personal photos out of Git.
- Optional `tags: [WebGPU, RAG, computer vision]` in Markdown or `topics` on a paper help name new subjects. Keep parallel translations of tags in the same order. Untagged items use their public metadata, titles and summaries. No separate atlas entry is required.

The six subjects stay fixed. The classifier in `assets/js/atlas-data.js` weighs category, keywords, project references, title and summary to select a primary subject. Shares count each item once in the selected collection. Keywords can overlap, but each contributes at most one count per item. The map connects two subjects when their current items have a keyword in common. The keyword picker includes terms that do not fit on the current screen.

For a local rebuild use `python tools/build_static.py --public-content`, `node --test tools/atlas.test.cjs`, then `quarto render`. This CI mode reuses the already sanitized log and statement. Use the regular local build when editing those sources.

## The "Recently" card on the blog

The card on top of `blog/` and the *Up next* panel need no upkeep. `assets/js/recent.js` counts the last 30 days when the page opens: posts and notes from the published feeds, and releases and upstream pull requests (merged and in review) from `assets/data/github-activity.json`. The Pages workflow refreshes that file on every push and four times a day. After a quiet stretch the window widens to 60, 90, 180 and 365 days. Topic chips use a post's first specific tag, so put the project name right after `open source`.

A handwritten `type: now` post is optional. For 31 days it gets a link on the card and its second section fills *Up next*; afterwards both go back to the automatic version. Test with `node --test tools/recent.test.cjs` and `python tools/test_github_activity.py`.

## Navigation and style

The terminal shares one router between the desktop explorer and the phone tabs. The sidebar button saves its collapsed state. On phones, **More** opens a native dialog with the remaining pages and actions. The paw button (on phones, **More → Companion**) shows or hides the draggable Yuki. Her portrait opens chat directly.

The directory searches names, descriptions, categories and evidence alongside its category filter. Browser Back restores the reading pane and search. The home screen takes its articles from the blog, notes and log feeds. Update featured project IDs in `homeScreen`, captions in `terminal-copy.js` and optimized WebP covers in `assets/desk/`. The night illustration follows the selected theme. Interface fonts are hosted locally with their licenses in `assets/fonts/`. Quarto loads `theme.scss`, which imports the main stylesheet. The responsive layout lives in `assets/css/desktop.css`. The post-render hook derives all six script-free project lists from `portfolio-data.js`.

- **Command palette**: Ctrl+K / ⌘K, the search pill in the top bar, or `palette [text]`. One fuzzy search over pages, projects, papers, notes, actions, styles and commands (`>` lists commands, `?` asks Yuki). Arrowing onto a style previews it; Enter keeps it. Recently used items come first (`assets/js/command-palette.js`).
- **Style picker**: each of the 13 styles is shown as a miniature of the terminal drawn with that style's own tokens (`[data-theme-scope]` in `styles.scss`). Hovering or arrowing previews the whole page; a click keeps it.
- **Transitions**: moving between files slides the reading pane in the direction of travel, and a project's title morphs between its directory row and its page (View Transitions; keyboard moves stay instant, and paused or reduced motion turns them off). The static pages cross-fade between each other and the terminal, and a note's title morphs from its card into the page heading.
- **Yuki's tour** (`assets/js/yuki-tour.js`): three routes (research, builder, fun) with a spotlight and a card that follows the page. Start it from the home card, the palette, `tour [route]`, by asking Yuki ("show me around", 「帶我逛逛」), or with `?tour=research`. The introductory offer appears in chat when Yuki is docked.
- **The sky** follows the visitor's clock: `paintSky` in `lab-terminal.js` sets `<html data-daypart>` (dawn, morning, noon, afternoon, dusk, evening, night) and a `.day-sky` layer washes the desk around the terminal, mostly the strip above it: a sunrise glow, a dusk horizon, then a moon, stars and the odd shooting star. The clock shows a sun or a moon. `sky <part>` previews another time for the visit, `sky auto` follows the clock again. Twinkling and shooting stars follow the *background & interface* motion switch.

## Yuki, the desktop companion

Yuki lives on the terminal's command line (`assets/js/yuki-pet.js`). Visitors can drag and drop her, rub her head, feed her, play yarn ball, send her to bed or ask her to lie down for pats. She keeps fullness, mood and energy in `localStorage`, nudges visitors who ignore her, and greets returning visitors. The pointer companion, trails (hearts, paw prints, stars, petals) and click bursts are in `assets/js/cursor-fx.js`. The theme picker offers thirteen styles.

**Actions and levels.** Patting brings a hand down to stroke her head; feeding holds a snack to her mouth that she eats in three bites; lying down puts her head on a school desk; play is in place (juggling a yarn ball), and she only runs after a ball across the floor when *stay in place* is off. The feather wand is the visitor's: the feather follows the pointer or finger anywhere and stays where it is left, she stalks, pounces, jumps and swats at it, and it ends only when it is put away (the button or Escape). With *stay in place* on she walks back to her spot afterwards. Performances are a spin, a dance, a toy-piano tune or a violin piece, played with a small Web Audio synth (public-domain melodies; music is off until the visitor turns it on in the settings tab). Every level from 2 to 50 unlocks something (see below). The props and the synth are in `assets/js/yuki-props.js`; the menu has four tabs (play, levels, outfits, settings) so it keeps one height.

**The fifty-level journey.** `assets/js/yuki-journey.js` holds the curve, ten chapters of five levels, 74 rewards, titles, diary pages, the three daily wishes and the visiting streak. Levels 1 to 12 cost exactly what they always did and no save loses a level; after 50, every 600 XP adds a star. To add or move a reward, edit that file and run `node --test tools/yuki-journey.test.cjs`, which also checks that each reward leads to a real drawing, sheet or action, that no id shadows something visitors already had, and that all copy exists in three languages.

- `yuki-atelier.js` draws headwear, back pieces, snacks and scenes as SVG; `yuki-acts.js` runs the later games and performances (bubbles, the 20-second bug hunt, sparklers, a snowman, fireworks, magic, the terminal show, the concert); `yuki-panels.js` builds the journey, daily, diary and wardrobe panels, the milestone card and the instant-photo booth (photos are drawn on a local canvas and never uploaded). Styles are in `assets/css/yuki-journey.css`.
- The eight milestone outfits and seven cosplay outfits are repainted from existing sheets by `python tools/build_yuki_variants.py` (list in `assets/lab/yuki/variants.json`); the cat's coats come from `python tools/build_cat_coats.py`.
- On localhost only, the settings tab has a **preview level** slider that shows any level without touching the save.

She has a wardrobe of 39 looks, 15 of them unlocked by levels, and 22 head-anchored accessories (`assets/js/yuki-wardrobe.js`; see `tools/outfits/README.md` for how looks are built). Hats and headbands rest on the crown, the top of the hair between the cat ears, which `tools/build_yuki_assets.py` measures for every frame (`python tools/build_yuki_assets.py --anchors` re-measures the hoodie and all outfits in place). On Taiwan holidays (`assets/js/festivals.js`: lunar dates via the browser's Chinese calendar, long weekends and compensatory days included) the whole page switches to a festival skin, Yuki changes into the matching look and accessory, and `festival list` shows the calendar.

**Cat form.** A button in her menu (or `meow`) turns her into a cat in a puff of smoke, and back; the choice is remembered, and the catgirl stays the default. The cat is drawn from three generated sprite sheets (`tools/cat/README.md` has the prompts and poses; put them in `art/cat/` and run `python tools/build_cat.py`, which writes `assets/lab/yuki/cat/`). `assets/js/yuki-cat.js` maps the catgirl's poses onto the cat's frames and adds what one painting per pose cannot show (breathing, a trot, kicking paws on her back, a roll-over flip, the smoke); as a cat she rolls over to play, shows her belly when acting cute, sits for pats and dances instead of playing an instrument. The cat has a wardrobe of her own: 14 head pieces, 9 neck pieces (bell collar, bow tie, bandana, scarf, lucky-cat collar, Dragon Boat sachet…) and 10 themed looks, placed per frame by `YukiCat.wear()` / `dress()` so they tilt with her head; festivals dress her too. The wardrobe panel has a tab for each form, and picking from the other form's tab makes her change into it; each form keeps its own choices.

**Study companion** (`assets/js/study-buddy.js`, on `/exams/`): the cat sits in the corner of the exam gallery; tapping her opens the days left to the GSAT (then the AST; official CEEC dates in the script), a 25/5 or 50/10 focus timer that survives reloads and background tabs, and today's count. She naps while you focus and rolls on her back during breaks. A switch in the panel swaps her for an exam proctor (an original character, `assets/study/README.md`): same timers and rules, cram-school lines, and he also calls you out when you leave the page during a focus round. Coming back from another tab (an exam strike, or leaving a running focus round) plays the jeep: an army jeep drives in from the right, the companion is lifted into the back seat ("你作弊！吉普車在外面等你。"), and it drives off to the left before the usual dialog.

**What she knows about the page.** Opening a project, she says one real number from it (lines `proj-<id>` in `tools/yuki_brain_data.py`: keep them in step with the project's data); on papers.bib she counts down to the next deadline, on blog/ she names the newest post. Showcases tell her about moments through `niansia:showcase` events (`moment()` in `assets/js/showcases.js`): a replay finding a failure, a gate saying BLOCK or SHIPPABLE, a cutoff moving, the first drag of a before/after slider. Each line (`sc-<id>-<key>`) is said once per visit. After 23:00 she yawns more, plays less and once suggests going to bed. Regenerate the lines with `python tools/train_yuki_brain.py --lines-only` (no retraining).

Her chat runs a small on-device model (`assets/js/yuki-brain.js`, weights in `assets/yuki/brain.json`, about 110 KB). Hashed character and word n-grams feed 16-d int8 embeddings, attention pooling and an MLP that picks one of 43 intents. Entity slots (project, language, style) and TF-IDF retrieval over the project texts ground the answers. Typed text never leaves the browser, and any line that isn't a command, typed into the terminal, is answered by Yuki.

Regenerate the assets after editing their sources:

```powershell
python tools/build_yuki_assets.py   # sprite layers from assets/lab/yuki-sprites.png
python tools/train_yuki_brain.py    # model + assets/js/yuki-lines.js (needs torch, opencc)
```

Dialogue and training utterances live in `tools/yuki_brain_data.py`. Edit that file, not the generated `yuki-lines.js`.

### Full-size Yuki (optional, WebGPU)

`tools/llm/` fine-tunes Qwen2.5-1.5B-Instruct with QLoRA (`make_dataset.py`, `train_qlora.py`), evaluates it on hand-written held-out questions (`eval_llm.py`: 79% fully correct vs 40% for the base model) and packages 4-bit q4f16_1 weights for WebLLM (`export_mlc.py`, using `q4f16.py`, a byte-exact reimplementation of MLC's quantiser). Portfolio facts stay in the prompt (`assets/yuki/llm-prompt.json`), so editing a project needs no retraining. Visitors opt in from the chat panel. The card stays hidden until `PUBLISHED_URL` in `assets/js/yuki-llm.js` points to the uploaded weights (a Hugging Face model repo).

## Local preview

```powershell
quarto preview
```

The published site is available at <https://niansia.com> (niansia.github.io redirects there).
