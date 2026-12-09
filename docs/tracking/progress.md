# Progress log

> **What it is:** one row for every bug fix, feature, refactor or other change that lands, newest first. Rows before 2026-12-08 15:16 were filled in from the git history; changes made in Matan's Claude sessions are listed under Matan.
> **Who updates it:** Claude, in the same commit or PR as the change (see [CLAUDE.md](../../CLAUDE.md), Small change or PR).
> **When:** every change; a change with no row isn't finished.
> **Entry format:** a table row `When | Type | What | Who | Ref`.
> - **When:** date and time it landed, Israel time (`YYYY-MM-DD HH:MM`).
> - **Type:** `feature` · `bug` · `refactor` · `content` (progressions, story, worlds) · `art` · `sound` · `tests` · `workflow` (docs, process, CI).
> - **Who:** who asked for it or owns it (Bar or Matan); Claude writes the row but is not the "who".
> - **Ref:** the PR (`#12`) and the backlog or tech-debt item (B-n, T-n) if there is one. A change pushed straight to `main` can't hold its own commit hash, so it shows `direct` (find it in `git log` by the time).

| When | Type | What | Who | Ref |
|---|---|---|---|---|
| 2026-12-09 10:42 | fix | Story map sideways on a phone: hidden info card no longer drawn, scroll hint one line high; `layout.js` checks both | Bar | B-45, PR #14 |
| 2026-12-09 10:40 | tests | Round 4 interactive QA pass (menus both orientations, lifecycle, mic check, chapter stages and bosses, fps and load numbers); found the landscape story map bug | Bar | B-45 |
| 2026-12-09 09:50 | feature | Mic check v2: asks 11 chords (all 12 notes, 3 soft) and learns this piano and mic (gate, SNR, margin, threshold, per-note correction, safe limits), free test old vs new, Reset; `micCheck.js` with generated quiet and coloured audio | Bar | B-30 |
| 2026-12-09 09:50 | feature | "Copy my mic data" button (numbers-only JSON), `tests/tools/mic-summary.js`, sample files and `check-micdata.js` | Bar | B-31 |
| 2026-12-09 09:50 | feature | Each sign needs its own strike: the same chord twice in a row is no longer cleared by one strike (keys: a new press; mic: a new attack); `play.js held` and `detect.js` cases | Bar | B-43 |
| 2026-12-09 09:50 | feature | Mic gate by "stands out from the room" (SNR, default gate .0025 to .0004) instead of a fixed volume; `detect.js` soft-chord and room-noise matrix | Bar | B-29 |
| 2026-12-09 09:15 | bug | On-screen keys height now follows the screen after turning the phone (a stage started upright no longer keeps tall keys) | Bar | PR round-4, B-39 |
| 2026-12-09 09:15 | bug | Results title no longer drawn twice (global h1 shadow removed on the board title) | Bar | PR round-4, B-40 |
| 2026-12-09 09:15 | bug | Story picture sides filled with a blurred copy of the frame instead of black bands | Bar | PR round-4, B-42 |
| 2026-12-09 09:15 | bug | Screen titles centred on every menu screen; on narrow upright phones the title sits under the Menu button | Bar | PR round-4, B-35 |
| 2026-12-09 09:15 | bug | No MIDI button, option or hint where Web MIDI is missing (iPhone Safari) | Bar | PR round-4, B-37 |
| 2026-12-09 09:15 | feature | Menus work in both orientations (two-column main menu, horizontal story strip, compact screens); only stages ask for landscape; Android locks landscape in full-screen during a run | Bar | PR round-4, B-32 |
| 2026-12-09 00:15 | bug | Fewer microphone prompts on iPhone home-screen app: the mic is not restarted when the app comes back; menus hold no mic; a mic run pauses with "Tap to continue" and the tap restarts it. iOS shim: app hidden then shown ends the mic and counts prompts; new `lifecycle.js` test | Bar | B-41, PR round-4 |
| 2026-12-08 23:55 | refactor | B-33: the game file is split. `src/tavi.tpl.html` became `src/page.html`, `src/style.css` and 18 files in `src/js/` that `build.py` joins into the same single script block (built `index.html` identical); the level test, bonus and speed-climb data moved into `35-data.js`; `check-data.js` loads the two pure files directly; new `check-src.js`; CLAUDE.md repo map and the one-agent-per-file rule updated. Closes T-1 and T-3 | Bar | B-33, T-1, T-3, PR round-4 |
| 2026-12-08 23:30 | tests | CI hang fix: every browser test has a hard timeout that names the step (`guard.js`); `phone.js` and `micCheck.js` skip in WebKit on every OS until verified (B-44); WebKit runs only screens and layout | Bar | #12, B-38, B-44 |
| 2026-12-08 22:50 | tests | B-38: iOS shim for the phone tests (mic refused in the 'playback' session, mic and audio only after a tap, AudioContext suspended by rotating or hiding, no Permissions API for mic/MIDI, no Web MIDI, no keyboard); phone, mic-check, layout and smoke tests also run in Playwright WebKit (`npm run test:webkit`, in `npm test` and CI) | Bar | ios-tests, B-38 |
| 2026-12-08 22:48 | docs | B-43 decided: each same-chord sign needs its own strike | Bar | B-43 |
| 2026-12-08 22:47 | docs | B-42 (story picture narrower than the text) and B-43 (one strike clears two same-chord signs; decision) logged | Bar | B-42, B-43 |
| 2026-12-08 22:42 | docs | B-41 logged: mic permission asked again after every app switch (iPhone home-screen app) | Bar | B-41 |
| 2026-12-08 22:41 | docs | B-40 logged: results title drawn twice | Bar | B-40 |
| 2026-12-08 22:35 | docs | B-39 logged: on-screen piano too big at stage start on phones | Bar | B-39 |
| 2026-12-08 22:35 | docs | B-38 logged: iPhone-like automated tests (WebKit + iOS shim); started now at Bar's request | Bar | B-38 |
| 2026-12-08 22:29 | bug | B-36: mic refused on iPhone without a prompt: iOS audio session was left in 'playback' (from B-22); now 'play-and-record' while the mic is on; clear error messages; version shows patch (v0.3.1) | Bar | B-36 |
| 2026-12-08 22:27 | docs | B-36 (mic check says blocked without asking, iPhone) and B-37 (no MIDI button on iPhone) logged | Bar | B-36, B-37 |
| 2026-12-08 22:17 | docs | Working together section in CLAUDE.md: per-person number ranges (Bar 1–999, Matan 1001+), pull before writing, lessons log; note to Matan about B-26..B-30 on Matan's branch | Bar | CLAUDE.md |
| 2026-12-08 22:07 | release | Round 3 merged and deployed as v0.3 (B-18 to B-28, B-34, noise gate) | Bar | PR #9 |
| 2026-12-08 22:20 | bug | B-34: results board on a landscape phone is two columns (board left, buttons right), so Play again and Main menu show without scrolling at 844x390, 667x375, 568x320; check added to phone.js | Bar | PR #9, B-34 |
| 2026-12-08 21:55 | tests | Round 3 interactive QA pass: phone flow with orientation changes (chords still count after each step), overflow scan at 320/375/430; logged B-34 (results board in landscape phone), B-35 | Bar | direct (round-3) |
| 2026-12-08 21:40 | bug | Mic noise gate: broadband noise (clap, fan, rain) lit most semitones and reached chord similarity .75 (dim7/aug7 shapes) in 30 seeded noise runs, enough to show "Hearing: ..." and risk accepting a dim7/aug chord; frames where over 60 % of semitones are lit now count as noise (`NOISE_FLAT`). `detect.js` noise is seeded (5 fixed seeds incl. the worst two; `NOISE_SWEEP=30` runs the sweep); soft-playing limit unchanged (0.015) | Bar | B-11 |
| 2026-12-08 21:28 | docs | B-33 (split the game file, first in round 4); M-5 central backend; players = anyone with basic chords; stage unlocking deferred | Bar | B-33, M-5, T-1 |
| 2026-12-08 21:20 | feature | B-26: version label "v0.3 · <short commit>" at the top of the main menu and in Settings; `build.py` writes it from `package.json` and git (the commit is the parent of the one carrying `index.html`); CLAUDE.md section 4 gets the rule | Bar | B-26 |
| 2026-12-08 21:20 | bug | B-25: welcome title headroom; Hard subtitle shortened and settings buttons get bottom padding; "Start mic check" no longer wraps tight; Progress "Needs practice" lists only chords under 80 % and hides the heading when none | Bar | B-25 |
| 2026-12-08 21:20 | bug | B-24: tapping Play before the late bundle has loaded shows the loading screen at once and ignores further taps; new `tests/browser/loadTap.js` (late bundle held back 2 s) in `npm test` | Bar | B-24 |
| 2026-12-08 21:20 | feature | B-23: the three fonts are self-hosted (`assets/fonts/` from the `@fontsource` npm packages, copied to `fonts/` by `build.py`, `@font-face` written into the page); no request to Google Fonts; OFL noted in credits | Bar | B-23 |
| 2026-12-08 21:20 | bug | B-19: Story map: title centred and level with Menu, labels placed clear of the dotted path and pins, info line shows only the difficulty (all-stages-open fact moved to game-design.md), scroll hint, no sideways scroll; layout check for labels vs path | Bar | B-19 |
| 2026-12-08 21:20 | bug | B-18: main menu: tagline spacing, Story card texts aligned, "Your browser will ask first." removed, info line as whole label/value pairs; logo redrawn once the UI kit is decoded; layout check | Bar | B-18 |
| 2026-12-08 21:19 | docs | B-32 (fewer rotations: menus in both orientations) and M-4 (Tavi as an app) logged | Bar | B-32, M-4 |
| 2026-12-08 21:15 | docs | M-3 decided: numbers only, no audio | Bar | M-3 |
| 2026-12-08 21:13 | docs | B-29 (room-relative mic gate), B-30 (mic check v2, labelled chords), B-31 (copy mic data) logged; M-3 updated (no central store today, audio vs numbers); music-with-mic discussion in game-design | Bar | B-29, B-30, B-31, M-3 |
| 2026-12-08 21:03 | bug | B-27: rotate rule now treats everything inside a stage or boss (story scenes, results board, pause, chord help) as landscape; only menu screens want portrait; `tests/browser/phone.js` covers both turns (touch emulation) | Bar | B-27 |
| 2026-12-08 21:03 | bug | B-28: audio re-armed after iOS suspends/interrupts it: `AudioContext.resume()` on every tap and when the page returns, mic stream restarted if it ended, and a "Tap to turn the sound on" button while the context is not running; phone.js plays chords from a fake mic after a story scene, a turn and a suspend | Bar | B-28 |
| 2026-12-08 21:03 | bug | B-21: on-screen keys (and a computer keyboard) now count while the input is Auto/mic (matching used the mic only); phone.js presses the sign's chord with three simultaneous touches | Bar | B-21 |
| 2026-12-08 21:03 | bug | B-20: `touch-action: manipulation` on every element (no double-tap zoom, pinch and scrolling stay), no long-press callout or tap highlight; keys keep `touch-action: none` | Bar | B-20 |
| 2026-12-08 21:03 | feature | B-22: backing groove on its own bus and boosted (RMS .010-.015 to .031-.046 against a piano chord at .09), master volume and music volume sliders in Settings (saved, live), mic-mode ticks louder, iOS audio session set to playback (silent switch) | Bar | B-22 |
| 2026-12-08 20:51 | docs | B-28 logged: no chord recognised after the story text; round 3 started with the whole backlog | Bar | B-28 |
| 2026-12-08 19:58 | docs | B-27 logged: story scenes ask for portrait mid-run (regression from B-15) | Bar | B-27 |
| 2026-12-08 19:54 | docs | B-26 logged: version number on screen; backlog next number fixed to B-27 | Bar | B-26 |
| 2026-12-08 19:21 | release | Round 2 merged and deployed (B-9, B-10, B-11, B-12, B-13, B-15, B-17) | Bar | PR #7 |
| 2026-12-08 19:30 | feature | App icon: hero face icon, apple-touch-icon, favicons, web app manifest, iOS full-screen tags | Bar | B-17 |
| 2026-12-08 19:30 | feature | Phones: rotate screen (menus portrait, runs landscape, run pauses while wrong way round); layout.js covers both directions | Bar | B-15 |
| 2026-12-08 19:30 | feature | Faster first load: images, worlds/bosses and piano moved out of index.html into cached scripts; menu on Fast 4G 2.2 s to 1.2 s | Bar | B-13 |
| 2026-12-08 19:00 | docs | B-19: map must scroll up and down only | Bar | B-19 |
| 2026-12-08 18:59 | docs | Rounds: items raised during a running round go to the next round unless said otherwise (B-21, B-22 wait for round 3) | Bar | CLAUDE.md |
| 2026-12-08 18:58 | docs | B-21 (on-screen keys don't play on iPhone) and B-22 (music too quiet, volume slider) logged | Bar | B-21, B-22 |
| 2026-12-08 18:55 | docs | B-20 logged: no double-tap zoom on phones | Bar | B-20 |
| 2026-12-08 18:53 | docs | B-19 updated (title position, difficulty only); B-15 changed: phones portrait in menus, landscape in gameplay | Bar | B-15, B-19 |
| 2026-12-08 18:52 | docs | B-19 logged: story map screen polish | Bar | B-19 |
| 2026-12-08 18:51 | docs | B-18 logged: main menu alignment and info line | Bar | B-18 |
| 2026-12-08 19:00 | feature | Mic check in Settings: 5 chord takes (confirmed yes/no) and 3 s of quiet fit a per-player chord-match threshold (.68 to .74) and noise gate (.0025 to .02), saved in `localStorage` with "Reset to default"; no check = defaults .74 / .0025; new test `tests/browser/micCheck.js` in `npm test`, card checked at 320 px; the mic is released when the check ends or Settings is left | Bar | B-10|
| 2026-12-08 18:35 | feature | "MIDI" option in "How do you play?" (asks for MIDI once, then plays with the keyboard only); fits at 320 px || B-12 |
| 2026-12-08 18:35 | bug | Microphone: inversions (C/E) accepted by checking the lowest pitch; extended chords (9, 11, 13) need a clearer match before the HUD names them; noise no longer shows as a chord; detection test has no `known` cases and now calls the game's own `micMatch` || B-11 |
| 2026-12-08 18:35 | bug | A chord already held when its sign arms now clears the sign (keys, MIDI, mic); `play.js held` is part of `npm test` || B-9 |
| 2026-12-08 18:25 | docs | Rounds take every ready item;(mic check) joins round 2 | Bar | CLAUDE.md |
| 2026-12-08 18:21 | docs |becomes a mic check in settings (tune to the player's piano); B-15 decided: phones landscape only; M-3 detection stats from many players added to the roadmap | Bar | backlog, roadmap |
| 2026-12-08 18:04 | workflow | Docs reorganised, one purpose per file: README is intro + doc map, new LICENSE and docs/credits.md, docs/README.md removed, vision and game-design de-duplicated, same header block on every tracking doc || direct |
| 2026-12-08 17:55 | workflow | Back to the same model as Bar's other app: work on `main`, `npm run deploy` publishes to a `deploy` branch; `dev` removed; CLAUDE.md asks Matan to switch Pages to `deploy` || #6 |
| 2026-12-08 17:48 | workflow | Logged B-17 (app icon for Add to Home Screen) || direct |
| 2026-12-08 17:43 | workflow | Repo restructured: `build/`, `tests/checks` + `tests/browser`, docs split into product / tracking / qa; CLAUDE.md is now the single how-we-work doc; new README, docs map, vision and game-design; CI: 15 min limit, docs-only skip, `npm ci`, Playwright cache || #5, B-14, B-16 |
| 2026-12-08 17:27 | workflow | Work moves to `dev`; `main` stays the live site and `npm run deploy` fast-forwards it to a checked `dev` (no admin needed); CI runs on `dev` too || #4 |
| 2026-12-08 17:18 | workflow | Logged B-16 (CI time limit, faster browser install); B-11 note: C/E result flips between machines || direct |
| 2026-12-08 16:48 | bug | B-5: 236 text-fit problems fixed (welcome cards, buttons, grids at 320 px, map labels); shared button padding and subtitle style (refactor) || #3 |
| 2026-12-08 16:48 | feature | B-7: the world fills any screen size around the same play area, no stretching || #3 |
| 2026-12-08 16:48 | feature | B-3: clean loading screen until images, UI kit and fonts are ready (first paint 0.50 s → 0.12 s on 4G, no unstyled flash) || #3 |
| 2026-12-08 16:48 | feature | B-6: MIDI permission asked only via "Connect MIDI piano" (or if already allowed) || #3 |
| 2026-12-08 16:48 | tests | B-1 asset check, B-2 mic detection test (real piano samples), B-5 layout test (14 screens × 5 sizes), B-9 gameplay test; all in `npm test` || #3 |
| 2026-12-08 16:48 | workflow | B-8: `npm run deploy` pushes a checked `main` to the `deploy` branch (live once Matan switches Pages to `deploy`); stricter Opus rule; B-4 README lists all storage keys || #3 |
| 2026-12-08 15:54 | workflow | Logged(tune mic detection threshold with data, after B-2); detection sensitivity added to QA focus areas | Bar | direct |
| 2026-12-08 15:52 | workflow | Logged B-9 (C recognised but sign not cleared, blocking); QA split into automated checks and interactive passes with 2–3 random focus areas || direct |
| 2026-12-08 15:49 | workflow | Logged B-8 (deploy branch, `npm run deploy`; needs Matan to switch the Pages branch) || direct |
| 2026-12-08 15:45 | workflow | Logged B-6 (MIDI permission only when the player picks MIDI) and B-7 (fill any screen size without stretching) || direct |
| 2026-12-08 15:43 | workflow | Logged B-5 (text out of bounds / touching borders, app-wide sweep and automatic layout check, same round as B-3); QA checks text fit and padding on every screen || direct |
| 2026-12-08 15:41 | workflow | Mini refactors as we go (big split T-1 kept as an option); QA now measures loading and smoothness every pass; logged B-3 (first load and loading screen) and B-4 || direct |
| 2026-12-08 15:29 | workflow | Roadmap for big future milestones (`docs/product/roadmap.md`): M-1 accounts with Google sign-in and cloud saves, M-2 multiplayer || direct |
| 2026-12-08 15:22 | workflow | Small changes go straight to `main`, PRs only for rounds and bigger or riskier changes; this progress log, updated with every change || direct |
| 2026-12-08 15:16 | workflow | WORKFLOW.md, backlog / done / tech-debt / QA docs, and the game-data check (`npm run check`, first step of `npm test`) || #2 (`7cc5f78`) |
| 2026-12-08 13:21 | workflow | Full game source, assets, build script, smoke test and README in the repo | Matan | #1 (`2d8b33e`) |
| 2026-12-08 12:08 | art | PixelLab boss effects (metronome crack, tree sing, new bell sprite) and buddy reactions for each stage | Matan | `30fe93e` |
| 2026-12-08 12:02 | feature | Tree boss sprites in chapter 2; streak fire buddy (streak screen, follows the hero, grows, freezes, goes out) | Matan | `9d30b6e` |
| 2026-12-08 11:49 | feature | Practice shows only your level's worlds; the others behind a toggle | Matan | `a39a7a7` |
| 2026-12-08 11:47 | bug | Signs fit long chord names, spacing guard, readable chapter title | Matan | `5dd8a1e` |
| 2026-12-08 11:36 | feature | Long journey map, harder boss phases, real piano floor, speed levels, Impossible | Matan | `ed94e5c` |
| 2026-12-08 11:24 | feature | Real Hard level, Master level, 9 practice worlds, badges | Matan | `e6f4d72` |
| 2026-12-08 11:00 | bug | Echo Willow boss stands on the ground | Matan | `9346797` |
| 2026-12-08 10:59 | bug | Countdown digits centred | Matan | `d1f5a2b` |
| 2026-12-08 10:56 | feature | Centred logo, level choice in Daily and Speed, reset confirmation | Matan | `95f7385` |
| 2026-12-08 00:21 | sound | Backing music: bass and light drums only, no piano | Matan | `e88e0c2` |
| 2026-12-08 00:06 | art | PixelLab UI kit 2: dialog box, portraits, results board, hit effects, map, foregrounds | Matan | `828e9de` |
| 2026-12-07 23:52 | feature | Level test, progress screen, streaks, bonus challenges, real piano sound, phone layout | Matan | `55b72be` |
| 2026-12-07 23:43 | feature | Tavi web build (first version) | Matan | `d18fa30` |
