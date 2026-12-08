# Backlog: changes for the next round

> Ideas and fixes that come up while playing collect here. **We don't start on them right away.** When we decide to start a round, the chosen items are done together: one branch, one build, one run of the checks, one QA pass, one PR. See [WORKFLOW.md](../WORKFLOW.md#3-backlog-and-rounds).
>
> **Every item has a fixed number** (`B-12`) so an agent can be told "do B-12" and read only that item. **Next number: B-6.** A number is never reused.
>
> **Every item stands on its own, without the chat it came from:** what to change · where (screen and code) · how · done when (and how to check) · size (small / medium / large) · who asked and when.
>
> Screenshots and other material for an item go in `docs/B-12/` and are linked from the item. Done items move to [done.md](done.md) with the PR. Tech debt is kept separately in [tech-debt.md](tech-debt.md).

## Open

<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

- [ ] **B-1 · Image check: every sprite the code draws exists, and every asset is used** · Where: [`tests/check-data.js`](../tests/check-data.js) or a new `tests/check-assets.js`, [`build.py`](../build.py), `src/tavi.tpl.html` · How: collect the image names `build.py` produces (from `put`/`strip`/`single`/`fxsheet` calls, including the ones built in loops, e.g. `w_<world>_sky`, `wp_<world>_<prop>`, `sb*`), and the names the template asks for (`im.x`, `im['x']`, `POR`, sprite tables). Report names the code asks for that the build doesn't make (they silently draw nothing today), and PNGs under `assets/` that the build never reads (the README promises "only files actually used"). Names built at runtime from parts may need a small allow-list; keep it short and explain each entry. · Done when: `npm run check` includes it, it passes on `main`, and renaming one sprite in `build.py` makes it fail with a clear message. · Size: medium · Claude (proposed while adopting the workflow), 2026-12-08

- [ ] **B-2 · Test chord detection with recorded piano audio** · Where: the detector (`det` and `analyse()` in `src/tavi.tpl.html`), a new `tests/detect.js`, a few short recordings under `tests/audio/` · How: the smoke test can't use a microphone, so detection is only tested by hand today. Play a handful of chords (a triad, a 7th, an inversion, a sus, a wrong chord, silence, background noise) through Playwright's fake audio input (Chromium `--use-file-for-fake-audio-capture`) or by feeding the samples straight into the analyser, and check what the game detects. Could use the Salamander samples already in `assets/sal/` instead of new recordings. · Done when: `npm test` plays at least 6 cases and checks the detected chord (or "nothing") for each; a deliberate change to the detection thresholds makes at least one case fail. · Size: medium–large (Opus for the design, Sonnet to write it) · Claude (proposed while adopting the workflow), 2026-12-08

- [ ] **B-3 · First load: fast, and a clean loading screen instead of the page building itself in pieces** · Reported by Bar, 2026-12-08: opening the live site in an incognito window, loading wasn't instant, and the page appeared progressively in an ugly way. · **What's known from reading the code (not measured yet):**
  - `index.html` is one 2.5 MB file. The menu markup and CSS come first (`src/tavi.tpl.html` lines 1–294) and the browser shows them while the ~2.5 MB script block (all sprites, UI kit and piano samples as base64) is still downloading. The game only becomes usable when the script has arrived and `ready` (line 329) has decoded every image.
  - The UI kit images (`UIK`) are applied from the script, so buttons and panels probably show unstyled first and get their art later.
  - Three Google Fonts load with `display=swap` (line 9), so text appears in a fallback font and then jumps.
  · **How (to decide in the round):** first measure on the live site as a first-time visitor (empty cache), on a normal connection and a throttled phone connection: time to first paint, time until the menu looks finished, time until it can be played, and screenshots every ~200 ms to see what "ugly" is. Then likely: a small loading screen that is the only thing shown until everything is ready (logo + progress), with the menu revealed at once; fonts preloaded or self-hosted (`font-display: block` or swap only after the loading screen); possibly loading the piano samples after the menu is up, or splitting the base64 data out of `index.html` so it can be cached separately. · **Done when:** a first-time visitor sees only the loading screen and then the finished menu, with no unstyled flashes or font jumps (checked with screenshots over time); the measured times are written in `docs/QA.md` before and after; the menu is ready within the budget in [WORKFLOW.md](../WORKFLOW.md#4-checks-and-qa). · **Size:** medium · Bar, 2026-12-08

- [ ] **B-4 · README lists 3 of the 5 `localStorage` keys** · Where: `README.md`, "Game data lives in the player's browser" · How: the game also uses `tavi-free` and `tavi-sk` (found 2026-12-08 while looking at storage for M-1); add them with one line on what each holds. · Done when: the README lists every key the template reads or writes. · Size: small · Claude, 2026-12-08

- [ ] **B-5 · Text out of bounds and touching borders, across the whole game** · Reported by Bar, 2026-12-08, on the Welcome (level choice) screen: [screenshot](B-5/welcome-overflow.png). **Do in the same round as B-3**, so layout and loading are measured and checked together.
  - **What the screenshot shows:**
    - **Out of bounds:** the "Not sure? Take the 1-minute test" button's subtitle ("Play a chord at your own pace, we pick the level for you") is squeezed into a one-word-wide column outside the button's right edge, past the panel's frame. That button is also much taller than the others, and its title wraps onto a second line that touches the frame.
    - **No headroom:** in "I know some chords" (the selected one) the title fills the button from frame to frame, and its subtitle is cramped on the right. In "New to chords" and "I play chords well" the text sits on the plank's top edge.
    - The panel shows a horizontal scrollbar at the bottom, so something is wider than the panel.
  - **Where:** the welcome / level-choice panel and its buttons in `src/tavi.tpl.html` (button styles with title + subtitle), then every other screen.
  - **How:**
    1. Fix the welcome screen: subtitle under the title (not beside it) or hidden on narrow widths; buttons the same height; text sized to fit; inner padding so text never touches the art's border (at least ~8 px, or the art's inner edge from the UI-kit 9-slice).
    2. Then **sweep the whole game** for the same two problems, at 320, 375, 430 (portrait and landscape) and desktop: every menu, settings, map, practice/world picker, daily and speed, progress and badges, streak screen, results board, story dialogs, pause, level test, signs and HUD on the canvas.
    3. Add an **automatic layout check** to the smoke test, so this doesn't come back: on each screen and width, fail if an element's text is wider or taller than its box (`scrollWidth > clientWidth` / `scrollHeight > clientHeight`), if a child sticks out of its button or panel, if text is closer than the minimum padding to its box's edge, or if the page scrolls sideways. Canvas text (signs, HUD) can't be checked this way: that stays in the QA screenshots.
  - **Done when:** the welcome screen fits with padding at every width; the sweep's findings are fixed or logged, with before / after screenshots in `docs/QA.md`; the layout check runs in `npm test` and fails on the old welcome screen.
  - **Size:** medium–large (the sweep and the check are most of it) · Bar, 2026-12-08
