# How we work on Tavi

This is everything we have learned and agreed about how to work on the game, so that anyone joining or coming back (people or Claude sessions) doesn't start from zero. The README says what the repo is and how to build it; this file says how we work on it.

> **Rule:** when we agree on something new about how we work, add it here in the same change.

---

## 1. Where things are written

| What | Where |
|---|---|
| What the game is, repo layout, build, test, credits | [`README.md`](../../README.md) |
| How we work (this file) | [`docs/process/workflow.md`](workflow.md) |
| What was done, when (date and hour) and for whom: every bug fix, feature and refactor | [`docs/tracking/progress.md`](../tracking/progress.md) |
| Big things we want eventually, but not yet (milestones like accounts or multiplayer) | [`docs/product/roadmap.md`](../product/roadmap.md) |
| Ideas, fixes and features waiting for the next round | [`docs/tracking/backlog.md`](../tracking/backlog.md) |
| Backlog items that are done | [`docs/tracking/done.md`](../tracking/done.md) |
| Things that work but will cost us later | [`docs/tracking/tech-debt.md`](../tracking/tech-debt.md) |
| Findings from QA passes, and what is left to check on a real device | [`docs/qa/qa.md`](../qa/qa.md) |
| Short rules for Claude sessions | [`CLAUDE.md`](../../CLAUDE.md) (points here) |

Screenshots or recordings that belong to a backlog item go in `docs/qa/items/B-12/` (the item's number) and are linked from the item.

## 2. git and deploys

Edit `src/tavi.tpl.html` (never `index.html`), run `python build/build.py`, commit the source and the fresh `index.html` together. **Two branches** (Bar, 2026-12-08):
- **`dev` is where all work happens.** Small changes are pushed straight to `dev`; PRs target `dev` (pick `dev` as the base on GitHub, which still defaults to `main`).
- **`main` is the live site.** GitHub Pages publishes `main`, so nothing is pushed to `main` by hand. Go live with `npm run deploy` (`--dry-run` to check only): it refuses unless you're on a clean `dev` that matches `origin/dev`, `main` has nothing that `dev` lacks, and `npm test` passes; then it fast-forwards `main` to `dev`.
- **When:** once at the end of a round, or for a fix to something broken on the live site. Claude deploys at the end of a round when the checks pass, and tells Bar.
- **Matan:** please work on `dev` too. A push straight to `main` goes live at once, and the next deploy stops until it's merged into `dev`.
- Why not a separate `deploy` branch for Pages: switching the Pages branch needs repo admin, so `main` stays the published branch and work moved instead.

**Straight to `dev`, no PR**, for small changes: docs (`docs/process/workflow.md`, backlog, QA, progress log), story text and wording, a new progression or world data, a small bug fix with a known cause. Before pushing: `npm test` passes, then
```
git pull --rebase origin dev
git push origin dev
```
If the rebase hits a conflict, don't overwrite someone else's change; if it isn't clear what's right, ask.

**A branch and a PR** (CI runs `npm test` on it before it's live) for:
- a round of several backlog items, so they land and get tested together;
- anything touching chord detection, audio, the beat clock, `build.py`, CI or how the site is published;
- a new screen, mode, boss or chapter, or a refactor;
- anything you're unsure about.

Whoever owns the change merges the PR when CI is green; it doesn't need to wait for a second person.

**Every change updates [`docs/tracking/progress.md`](../tracking/progress.md)** in the same commit (or in the PR): a new row at the top with the date and hour (Israel time), the type (bug, feature, refactor…), what changed, who asked for it, and the commit, PR or backlog item. With a PR, fill in the PR number and use the time it's merged. A change with no row isn't finished.

- **`index.html` conflicts:** never fix them by hand. Merge the source files, run `python build/build.py`, commit the result.
- **Build with the pinned Pillow** (`requirements.txt`). A different Pillow version encodes WebP differently and changes all of `index.html` even when nothing changed. A virtual environment keeps the right version apart from anything else on the machine:
  ```
  python -m venv .venv
  .venv\Scripts\pip install -r requirements.txt      (Windows; on Mac/Linux: .venv/bin/pip)
  .venv\Scripts\python build/build.py
  ```
  Even with the pinned Pillow, a build on Windows compresses some UI PNGs differently from a build on Linux (same pixels, different bytes; see [T-4](../tracking/tech-debt.md)). If your change doesn't touch the game, don't commit a rebuilt `index.html`.

## 3. Backlog and rounds

- **An idea or small fix that comes up while playing is not done right away.** It goes into [`docs/tracking/backlog.md`](../tracking/backlog.md) as a numbered item: what to change, where (screen and code), how, what counts as done and how to check it, size (small / medium / large), who asked and when.
- **Backlog or roadmap?** A concrete fix or feature that fits in a round goes to the backlog. Something bigger, or that still needs decisions before anyone can start (accounts, multiplayer), goes to [`docs/product/roadmap.md`](../product/roadmap.md) as a milestone (M-n). When we start a milestone, its open questions get answered and it is broken into backlog items.
- **Every item has a fixed number** (`B-12`) that is never reused, so an agent can be told "do B-12" and read only that item. The next free number is written at the top of the backlog.
- **Each item must make sense without the chat it came from.** If it needs a decision from the conversation, write the decision into the item.
- **Work happens in rounds.** When we decide to start, all the chosen items are done together: one branch, one build, one run of the checks, one QA pass, one PR (see section 2). That saves time and usage, and the game gets tested once as a whole.
- **A remark is a request to write it down, not to start working.** "I noticed that…" or "did you fix X?" means: log it or answer it. Claude starts work only when asked to ("do it now", "start a round"). If something looks broken in a way that blocks playing, Claude logs it, says why it looks blocking, and asks whether to fix it now.
- **Done items** are moved to [`docs/tracking/done.md`](../tracking/done.md) with the PR or commit, not deleted, and get a row in [`docs/tracking/progress.md`](../tracking/progress.md).

## 4. Checks and QA

### Automatic checks (every change)
- **`npm run check`**: the data check ([`tests/checks/check-data.js`](../../tests/checks/check-data.js)). It reads the chord engine and the game data from the template and checks that every chord the game can ask for, at every tier (simplified for Easy and Medium, moved to all 12 keys for Hard, coloured for Master), is a chord the engine knows. It also checks the shape of the chapter tables, that what a tier teaches is actually asked in that tier, and that every practice world has art in `build.py`. Runs in a second, without a browser or a build.
- **`npm test`**: the data check, then the Playwright smoke test on desktop and phone. It must end with "no page errors". CI runs it on every PR.
- **A new kind of data gets a check.** When we add a new table (a chapter, a world list, a new mode), we add a rule for it to `check-data.js` in the same round. Bugs where data is defined but never wired up are easy to miss by playing and cheap to catch by a script.

### Two kinds of QA (Bar, 2026-12-08)

**1. Automated: as much as possible, because it costs no tokens.** Scripts in `npm test` that run on every change and in CI: the data check, the smoke test, and (as they are added) the layout check (B-5), load-time measurement (B-3), detection with recorded audio (B-2), and one gameplay check per bug we fix (B-9). **Rule: whenever interactive QA finds something a script could catch, that script is added**, so the same problem is caught for free next time.

**2. Interactive: a QA agent (Sonnet) that plays the game in a browser, now and then, to go deeper.**
- **When:** at the end of a round with visible changes, before a deploy, or when Bar asks. Not on every change.
- **Focus, not everything:** each pass covers
  - what changed in the round, and what it touches (always);
  - **2–3 focus areas picked at random** from the list below, preferring the ones checked longest ago. The pass says which areas it picked and why, at the top of its `docs/qa/qa.md` section.
- **Focus areas:** first load and loading screen · text fit and padding on every screen · smoothness (fps in runs, boss fights, heavy effects) · screen changes and menus · fresh player (empty storage: welcome, level test, first run) · each chapter's stages and boss · practice worlds · daily run and speed climb · progress, badges and streaks · settings and input choice (mic / MIDI / keys) · chord detection sensitivity (soft vs loud playing accepted, wrong chords and noise rejected; [B-10](../tracking/backlog.md)) · phone portrait and landscape · desktop sizes (B-7) · audio (piano, backing music, sound effects).
- **Findings** go in a new section at the top of [`docs/qa/qa.md`](../qa/qa.md), with screenshots and the measured numbers. Real bugs become backlog items.
- **The checklist** for whatever is in focus, at phone widths 320, 375 and 430 (portrait and landscape) and desktop:
  - **Nothing out of bounds:** no text or element sticks out of its button, panel or the screen (chord names on signs, story text, buttons, subtitles, menus). No sideways scroll, no cut-off text, no text squeezed into a narrow column.
  - **Headroom:** text never touches the border of its button, plank or panel; there is visible padding on all sides (Bar, 2026-12-08, [B-5](../tracking/backlog.md)). Buttons in the same list are the same height.
  - Long chord names (`Cmaj7#11`, `G7sus4`, `C/E`) fit on signs and in the on-screen keys.
  - The on-screen piano doesn't cover the sign the player has to read.
  - Story dialogs and the results board fit on a small phone.
  - The game still runs smoothly (no stutter when effects or the boss appear).
  - A fresh player (empty `localStorage`): first screens, level test, first run. Look for extra screens and states that don't match what the player did.
  - **Loading, as a first-time visitor** (empty cache, like an incognito window), on a normal connection and on a throttled phone connection (Playwright / DevTools "Fast 4G"): time to first paint, time until the menu looks finished, time until a run can start. Screenshots every ~200 ms while loading: the player should see a clean loading screen and then the finished menu, never half-styled buttons, missing art or fonts jumping. Budget (Bar, 2026-12-08): something on screen right away, a finished menu within ~2 s on a normal connection.
  - **Smoothness:** frame rate during a run, a boss fight and heavy effects (aim for a steady 60 fps on a mid-range phone; note any drops and when they happen); how long screen changes take (menu → map → run should feel instant, under ~100 ms to react); delay from a key press to the hit showing on screen.
  - Write the measured numbers in the QA section every time, so we can see if they get better or worse between rounds.

### What the automatic checks can't see
The smoke test plays with injected key presses. It can't test the **microphone** or a **MIDI keyboard**, real audio latency, or how it feels on a phone. So every round ends with a short **real-device list** in `docs/qa/qa.md`: what to try on a real piano or keyboard and on a phone (iPhone Safari especially, for audio). An item touching input or sound isn't "done" until someone has played it for real.

## 5. Agents and choosing a model

Every task gets the **cheapest model that does it well**. **Tokens are our bottleneck** (Bar, 2026-12-08), so the bar for Opus is high.

| Model | When | Examples in this project |
|---|---|---|
| **Opus** (strongest, most expensive) | **Only** when Sonnet already tried and failed, or the task is a hard design decision where a mistake costs more than the tokens (and say why in one sentence). Not for "it touches a lot" or "it's important" alone | Redesigning chord detection or the beat clock after a Sonnet attempt didn't work; planning the big split (T-1) |
| **Sonnet** (default for real work) | Features, bugs, refactors, tests, QA in the browser, detection tests and tuning with data | Every backlog item, unless it's mechanical |
| **Haiku** (cheap and fast) | Mechanical work | Searching the code, running scripts and summing up the output, doc updates, renames |

- **Don't spawn an agent for a tiny edit.** An agent starts cold and re-reads context; a one-line doc fix is cheaper done in the main chat.
- **Prefer continuing an agent that already has the context** (same file, next item) over starting a new one.
- **The main chat coordinates, agents do the work.** The main chat decides, splits the round into tasks and checks the results.
- **Each agent gets a model on purpose.** Claude says which model it uses for each agent and why, in one sentence.
- **Not too many agents at once:** 2–3 at most, and Opus only by the rule above.
- **Agents mostly can't work in parallel on the game code**, because almost everything is in one file (see [T-1](../tracking/tech-debt.md)). Parallel agents are fine for work in different files (docs, checks, assets, `build.py`); two agents editing `src/tavi.tpl.html` at the same time will conflict.
- **Continue a stopped agent** (for example after hitting a limit) instead of starting a new one, which starts from zero again.
- **The prompt for an agent points to the item, it doesn't copy it:** "Read docs/process/workflow.md and do B-4 and B-6 in docs/tracking/backlog.md". The details live in the item, where they can be read and fixed before starting. The prompt only adds what isn't in the backlog: decisions from the chat, and what other agents are doing right now (which files not to touch).

## 6. Tech debt and refactors

- **Mini refactors as we go** (Bar, 2026-12-08). When a change touches code that is hard to read or work with, tidy *that* code in the same change: name a magic number, pull a repeated block into a function, split a giant line, move a data table next to its siblings. Rules:
  - Only code the change already touches, or right next to it. No sweeping changes across the file.
  - No change in behaviour. The data check and the smoke test must pass, and a refactor that could change how the game plays or sounds gets a QA look.
  - Small: if the tidy-up is bigger than the change itself, log it in tech debt instead.
  - It gets its own `refactor` row in [`docs/tracking/progress.md`](../tracking/progress.md) (or is named in the feature's row).
- **The big refactor stays an option, not a plan.** Splitting the game into several files ([T-1](../tracking/tech-debt.md)) would block everyone's game work until it's done and costs a lot of tokens; with no active players yet it wouldn't hurt anyone. Claude keeps it in mind and suggests it again when the time is right (for example before M-1, or when conflicts start to hurt).

- Anything that works but will cost us later (duplication, a file everyone edits, manual work) goes in [`docs/tracking/tech-debt.md`](../tracking/tech-debt.md) as `T-n`: what the problem is, what it costs today, the fix, the effort, and when it's worth doing.
- It is **not urgent**. When a good moment comes (for example before a feature that touches the same code), Claude suggests handling the item and says how much effort it is. Someone who owns the project decides; an approved item becomes a backlog item.
