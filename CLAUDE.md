# Tavi: how we work and develop

This is the single source for how we work on this repo and how to develop it. Bar and Matan develop only through Claude sessions, so everything a session needs is here. **When we agree on something new about how we work, update this file in the same change.** Dates belong only in the logs (progress, done, QA), not here.

> ## ⚠️ Needs Matan (repo admin): one setting
> **Matan, please do this once:** GitHub → this repo → **Settings → Pages → Build and deployment → Branch: `deploy`, folder `/ (root)` → Save.**
> Why: we work on `main` and publish with `npm run deploy`, which pushes a tested `main` to `deploy` (same as Bar's other app). Until Pages publishes `deploy`, every push to `main` is live at once.
> **Claude:** if `gh api repos/matanshuk/tavi-game/pages --jq .source.branch` still says `main`, remind the person you're working with (especially Matan) about this at the start of the session. When it says `deploy`, delete this box and record it in the progress log.

## 1. What Tavi is

A pixel-art piano chord adventure: the player plays real chords (MIDI keyboard, microphone or on-screen keys) to bring music back to the world. It is a static page with no server. This repo is the single source of truth: there is one version, the one built here and served at https://matanshuk.github.io/tavi-game/. What the game is and how it plays: [docs/product/vision.md](docs/product/vision.md), [docs/product/game-design.md](docs/product/game-design.md).

## 2. Repo map

| Path | What it is |
|---|---|
| `src/tavi.tpl.html` | The game source: HTML, CSS and all JavaScript. **The file you edit.** |
| `index.html` | The built game, one self-contained file (~2.5 MB). Generated: **never edit it by hand**. GitHub Pages serves it from the root of `main`. |
| `build/build.py` | Embeds every asset (webp/png/mp3 as base64) into the template and writes `index.html`. Replaces four placeholders in the template: `/*IMAGES*/` (sprites, webp), `/*META*/` (frame sizes and bounding boxes), `/*UI*/` (UI kit png), `/*SMP*/` (piano samples). |
| `build/pianokeys.py` | Helper for `build.py` (redraws the piano-key band of the ground strip). |
| `assets/` | Every source image and sound the build reads (only files actually used): `aa/` PixelLab characters, boss, world, UI, effects · `fx2/` PixelLab fix pass · `nw/` extra chapter-1 art · `pl/` UI kits, practice worlds, tree boss, boss fx, streak buddy · `sal/` Salamander piano samples (mp3). |
| `tests/checks/` | No-browser checks (`check-data.js`, `check-assets.js`). |
| `tests/browser/` | Playwright tests (`visual.js`, `detect.js`, `layout.js`, `play.js`). Screenshots land in `screens/` (git-ignored). |
| `scripts/deploy.js` | `npm run deploy`: fast-forwards `deploy` (the published branch) to a tested `main`. |
| `.github/workflows/check.yml` | CI. |
| `docs/` | Product, tracking and QA docs; map in [docs/README.md](docs/README.md). |
| `.nojekyll`, `package.json`, `package-lock.json`, `requirements.txt` | Pages config and dependencies. `requirements.txt` pins Pillow. |

## 3. Build and test

- **Build** with the pinned Pillow, in a virtual environment so it stays apart from anything else on the machine (a different Pillow encodes WebP differently and changes all of `index.html`):
  ```
  python -m venv .venv
  .venv\Scripts\pip install -r requirements.txt      (Windows; on Mac/Linux: .venv/bin/pip)
  .venv\Scripts\python build/build.py                (writes index.html)
  ```
  Commit the source and the fresh `index.html` together. Even with the pinned Pillow, a Windows build compresses some UI PNGs differently from a Linux build (same pixels, different bytes; see [T-4](docs/tracking/tech-debt.md)): if your change doesn't touch the game, don't commit a rebuilt `index.html`.
- **`index.html` conflicts:** never fix them by hand. Merge the source files, rebuild, commit the result.
- **New art:** put the PNGs under `assets/` and reference them in `build/build.py`.
- **Open the game** by opening `index.html` in Chrome. Microphone and Web MIDI work from `file://` in Chrome and from the Pages URL (HTTPS), not inside sandboxed previews.
- **Tests** (first time: `npm ci` and `npx playwright install chromium`):
  - `npm run check`: the no-browser checks, about a second. The **data check** reads the chord engine and the game data from the template and verifies that every chord the game can ask for, at every tier (simplified for Easy and Medium, moved to all 12 keys for Hard, coloured for Master), is one the engine knows; the shape of the chapter tables; that what a tier teaches is asked in that tier; that every practice world has art in `build.py`. The **asset check** verifies that every sprite and UI image the code asks for is one `build.py` makes, and that every file under `assets/` is used.
  - `npm test` (about 3 minutes): the checks, then the Playwright tests: smoke run on desktop and phone (must end with "no page errors"), chord detection with generated audio (`detect.js`), layout at several phone and desktop sizes (`layout.js`), and gameplay timing of the first signs (`play.js`). Run it before pushing.
  - **A new kind of data gets a check.** A new table (a chapter, a world list, a mode) gets a rule in `tests/checks/check-data.js` in the same round: data defined but never wired up is easy to miss by playing and cheap for a script to catch.
  - The tests play with injected key presses. They can't test the **microphone**, a **MIDI keyboard**, real audio latency or how it feels on a phone: see the real-device list in section 9.

## 4. Branches and deploy

- **`main` is where all work happens.** Small changes are pushed straight to `main`; PRs target `main`.
- **`deploy` is the live site.** GitHub Pages publishes `deploy` (once Matan switches the setting, see the box at the top), so nobody pushes to it by hand. Go live with `npm run deploy` (`--dry-run` to check only). It refuses unless you are on a clean `main` that matches `origin/main`, `deploy` has nothing that `main` lacks, and `npm test` passes (it runs the tests locally); then it fast-forwards `deploy` to `main` and warns if Pages still publishes another branch. Pages republishes in about a minute.
- **When to deploy:** once at the end of a round, or for a fix to something broken on the live site. Claude deploys at the end of a round when the checks pass, and tells Bar.
- This is the same model as Bar's other app (work on `main`, publish a `deploy` branch).

## 5. Small change or PR

- **Straight to `main`, no PR:** docs, story text and wording, new progression or world data, a small bug fix with a known cause. Before pushing: `npm test` passes, then `git pull --rebase origin main` and `git push origin main`. If the rebase hits a conflict, don't overwrite someone else's change; if it isn't clear what's right, ask.
- **A branch and a PR:** a round of several backlog items (so they land and get tested together); anything touching chord detection, audio, the beat clock, the build, CI or how the site is published; a new screen, mode, boss or chapter; a refactor; anything you are unsure about.
- **CI** (`.github/workflows/check.yml`) builds, warns if `index.html` differs from a fresh build, and runs `npm test`. It skips changes that touch only `.md` files or `docs/`, stops by itself after 15 minutes, and caches the Playwright browser. Whoever owns the change merges the PR when CI is green; it doesn't wait for a second person. Don't hold a low-risk merge for a slow CI run: deploy re-runs `npm test` locally anyway.
- **Progress log:** every bug fix, feature, refactor or other change adds a row at the top of [docs/tracking/progress.md](docs/tracking/progress.md) in the same commit or PR: date and hour in Israel time, type, what, who asked (Bar or Matan, never Claude), and the commit, PR or B-n. Get the time with `node -e "console.log(new Date().toLocaleString('sv-SE',{timeZone:'Asia/Jerusalem'}).slice(0,16))"` (plain `date` gets the zone wrong on Windows). With a PR, fill in the PR number and use the merge time. A change with no row isn't finished.

## 6. Backlog and rounds

- **A remark is a request to write it down, not to start working.** "I noticed that…" or "did you fix X?" means: log it or answer it. Claude starts work only when asked ("do it now", "start a round"). If something looks broken in a way that blocks playing, Claude logs it, says why it looks blocking, and asks whether to fix it now.
- **Backlog** ([docs/tracking/backlog.md](docs/tracking/backlog.md)): a concrete fix or feature that fits in a round, as a numbered item `B-n`: what to change, where (screen and code), how, done when (and how to check), size (small / medium / large), who asked and when. Numbers are never reused, so an agent can be told "do B-12" and read only that item. Each item must make sense without the chat it came from: write any decision from the conversation into the item. Screenshots for an item go in `docs/qa/items/B-n/`.
- **Roadmap** ([docs/product/roadmap.md](docs/product/roadmap.md)): something bigger, or that still needs decisions (accounts, multiplayer), as a milestone `M-n`. Never worked on directly: when we start one, its open questions get answered and it is broken into backlog items.
- **Rounds:** all chosen items are done together: one branch, one build, one run of the checks, one QA pass, one PR. That saves time and usage, and the game is tested once as a whole.
- **Done items** move to [docs/tracking/done.md](docs/tracking/done.md) with the PR or commit (not deleted) and get a progress row.
- **Tech debt** ([docs/tracking/tech-debt.md](docs/tracking/tech-debt.md)): anything that works but will cost us later (duplication, a file everyone edits, manual work) is logged as `T-n`: the problem, what it costs today, the fix, effort, and when it's worth doing. Not urgent: Claude suggests an item at a good moment and says how big it is; Bar or Matan decide; an approved item becomes a backlog item. Don't do them unasked.

## 7. Refactors

- **Mini refactors as we go.** When a change touches code that is hard to read, tidy that code in the same change: name a magic number, pull a repeated block into a function, split a giant line, move a data table next to its siblings. Only code the change already touches or sits next to; no change in behaviour (the checks and the smoke test must pass; one that could change how the game plays or sounds gets a QA look); small (if the tidy-up is bigger than the change, log it as tech debt). It gets its own `refactor` row in the progress log, or is named in the feature's row.
- **The big split of the game file ([T-1](docs/tracking/tech-debt.md)) stays an option, not a plan.** It would block everyone's game work until it's done and costs many tokens; with no active players yet it hurts nobody. Claude keeps it in mind and suggests it when the time is right (before M-1, or when conflicts hurt).

## 8. Agents and models

Every task gets the **cheapest model that does it well**. **Tokens are the bottleneck**, so the bar for Opus is high.

| Model | When | Examples |
|---|---|---|
| **Opus** | **Only** when Sonnet already tried and failed, or the task is a hard design decision where a mistake costs more than the tokens (say why in one sentence). Not for "it touches a lot" or "it's important" alone. | Redesigning chord detection or the beat clock after a Sonnet attempt failed; planning the big split (T-1) |
| **Sonnet** (default for real work) | Features, bugs, refactors, tests, QA in the browser, detection tests and tuning with data, doc rewrites | Every backlog item unless it's mechanical |
| **Haiku** | Mechanical work | Searching the code, running scripts and summing up output, renames, moving files and fixing links |

- No agent for a tiny edit: an agent starts cold and re-reads context; a one-line doc fix is cheaper in the main chat.
- Prefer continuing an agent that already has the context (same file, next item, or one stopped by a limit) over starting a new one.
- The main chat coordinates (decides, splits a round into tasks, checks results); agents do the work. Claude says which model each agent uses and why, in one sentence.
- At most 2–3 agents at once. Almost everything is in one file ([T-1](docs/tracking/tech-debt.md)), so **never two agents editing `src/tavi.tpl.html` at the same time**; parallel agents are fine in different files (docs, checks, assets, `build/`).
- The prompt for an agent points to the item and doesn't copy it: "Read CLAUDE.md and do B-4 and B-6 in docs/tracking/backlog.md". It only adds what isn't in the backlog: decisions from the chat, and what other agents are doing right now (which files not to touch).

## 9. QA

QA cares most about loading time, smoothness, and text fitting its box with padding. Findings and measured numbers go in [docs/qa/qa.md](docs/qa/qa.md).

**1. Automated, as much as possible, because it costs no tokens.** Scripts in `npm test` run on every change and in CI. **Whenever interactive QA finds something a script could catch, that script is added**, so the same problem is caught for free next time (the layout check, detection with generated audio and the gameplay check came this way).

**2. Interactive: a QA agent (Sonnet) plays the game in a browser, now and then, to go deeper.**
- **When:** at the end of a round with visible changes, before a deploy, or when Bar asks. Not on every change.
- **Scope:** what changed in the round and what it touches (always), plus **2–3 focus areas picked at random** from the list below, preferring the ones checked longest ago. The pass says which it picked and why, at the top of its `docs/qa/qa.md` section. Each pass is a new section at the top with screenshots and numbers; real bugs become backlog items.
- **Focus areas:** first load and loading screen · text fit and padding on every screen · smoothness (fps in runs, boss fights, heavy effects) · screen changes and menus · fresh player (empty storage: welcome, level test, first run) · each chapter's stages and boss · practice worlds · daily run and speed climb · progress, badges and streaks · settings and input choice (mic / MIDI / keys) · chord detection sensitivity (soft vs loud playing accepted, wrong chords and noise rejected) · phone portrait and landscape · desktop sizes · audio (piano, backing music, sound effects).
- **Checklist,** at phone widths 320, 375 and 430 (portrait and landscape) and desktop:
  - **Nothing out of bounds:** no text or element sticks out of its button, panel or the screen (chord names on signs, story text, buttons, subtitles, menus); no sideways scroll, cut-off text or text squeezed into a narrow column.
  - **Headroom:** text never touches the border of its button, plank or panel; visible padding on all sides; buttons in the same list are the same height.
  - Long chord names (`Cmaj7#11`, `G7sus4`, `C/E`) fit on signs and in the on-screen keys; the on-screen piano doesn't cover the sign the player has to read; story dialogs and the results board fit on a small phone.
  - A fresh player (empty `localStorage`): first screens, level test, first run; look for extra screens and states that don't match what the player did.
  - **Loading, as a first-time visitor** (empty cache, like incognito), on a normal connection and a throttled phone connection (DevTools "Fast 4G"): time to first paint, to a finished menu, to a run that can start; screenshots every ~200 ms while loading. The player sees a clean loading screen and then the finished menu, never half-styled buttons, missing art or jumping fonts. Budget: something on screen right away, a finished menu within ~2 s on a normal connection.
  - **Smoothness:** a steady 60 fps on a mid-range phone during a run, a boss fight and heavy effects (note drops and when); screen changes react in under ~100 ms; delay from key press to the hit on screen; no stutter when effects or the boss appear.
  - Write the measured numbers in the QA section every time, to see whether they get better or worse between rounds.
- **Real-device list:** every round ends with a short list in `docs/qa/qa.md` of what to try on a real piano or keyboard and on a phone (iPhone Safari especially, for audio). An item touching input or sound isn't done until someone has played it for real.

## 10. Conventions

- Game UI text is English.
- Edit `src/tavi.tpl.html` (and `assets/`, `build/`), never `index.html`.
- Never commit API keys or tokens (PixelLab, Gemini or anything else). Art generation runs outside this repo with the token kept on the generating machine; only the resulting PNGs come here.
- In docs, refer to Bar and Matan by name or "they"; dates only in logs.

## 11. Where each kind of information lives

| What | Where |
|---|---|
| What Tavi is, how to play and build, credits, license | [README.md](README.md) |
| How we work and develop (this file) | `CLAUDE.md` |
| Map of the docs | [docs/README.md](docs/README.md) |
| Concept, audience, goals | [docs/product/vision.md](docs/product/vision.md) |
| How the game works: modes, chapters, tiers, inputs, saved data | [docs/product/game-design.md](docs/product/game-design.md) |
| Big things wanted eventually (milestones) | [docs/product/roadmap.md](docs/product/roadmap.md) |
| Ideas and fixes waiting for a round | [docs/tracking/backlog.md](docs/tracking/backlog.md) |
| Finished backlog items | [docs/tracking/done.md](docs/tracking/done.md) |
| Things that work but will cost us later | [docs/tracking/tech-debt.md](docs/tracking/tech-debt.md) |
| What changed, when, for whom | [docs/tracking/progress.md](docs/tracking/progress.md) |
| QA findings and the real-device list | [docs/qa/qa.md](docs/qa/qa.md) (screenshots in `docs/qa/shots/`, per-item material in `docs/qa/items/`) |
