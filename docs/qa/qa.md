# QA

> **What it is:** findings from QA passes on the built game, newest first, and the real-device list. Rules and checklist: [CLAUDE.md](../../CLAUDE.md), QA.
> **Who updates it:** the QA agent, after each pass (Claude, for the real-device list).
> **When:** at the end of a round with visible changes, before a deploy, or when Bar asks.
> **Entry format:** one section per pass (template below). When a finding is handled, mark it ✅, or move it to the [backlog](../tracking/backlog.md) as a B item and link it. Screenshots go in `shots/<date or round>/`; material for one backlog item in `items/B-n/`.

<!-- One section per pass:

## 2026-12-08: round 3 load numbers (B-23, B-24; round 3 branch)
How: `tests/browser/load.js`, Fast 4G emulation, 3 runs, median, headless Chromium on a dev PC. The sandbox had no route to Google Fonts, so the "before" run shows the page without the web fonts (it fell back after the error), not the real cost of two extra connections.
- Before (HEAD of round 3, Google Fonts links): first paint 216 ms, first-visit menu 1181 ms (622 KB), repeat visit 157 ms.
- After (self-hosted fonts, 5 woff2 files, 44 KB in total): first paint 208 ms, first-visit menu 1178 ms (625 KB), repeat visit 155 ms. The menu now always renders with the real fonts, with no third-party connection; on a real phone the saving is the DNS, TLS and CSS round trips to two Google hosts (check on a phone).
- B-24: with `tavi-late.js` held back 2 s, the loading screen shows within 100 ms of tapping Play and a second tap is ignored (`tests/browser/loadTap.js`).

**Interactive QA pass (Sonnet QA agent, round 3):** headless Chromium, iPhone UA, touch, 390x844 / 844x390 and 320, 375, 430 widths, fake mic (generated piano audio), real taps; screenshots in [`shots/round-3/`](shots/round-3/). Focus: the round's phone flow, plus two areas not in the last two sections: **settings and input choice** and **text fit on every screen**.
- Flow (menu -> Story card -> map -> stage 1 node -> "Play with story" -> story scene -> stage -> pause -> results -> Main menu -> map -> Skip story -> stage), turning the phone at every step: no sideways scroll at any step, rotate screen asked for the right orientation each time (story, stage, pause, results: landscape; menus: portrait). Chords counted after each step: mic at stage start, mic after a portrait round trip, on-screen keys by real multi-touch (input keys), mic again in a second run after returning to the menu. No page errors. `phone.js` also passes (suspended AudioContext button, 3-finger keys, volume sliders).
- Overflow scan of menu, settings, practice, challenges, progress and story map at 320, 375 and 430: nothing out of its panel, no sideways scroll. Settings with the new volume controls looks fine at 320.
- ✅ (fixed in this round, done.md) Results board did not fit a landscape phone (buttons ~170 px below the screen, reachable only by scrolling): [B-34](../tracking/backlog.md). Cosmetic: Settings title not centred: [B-35](../tracking/backlog.md).
- Not covered (needs a real device): iOS audio, real mic latency, real fps.

**Real-device list (B-1015 to B-1020, branch `claude/project-thread-nfwj8v`):** iPhone Safari (listen, B-1017): the four synthesized music tracks (menu, map, story scenes, end card) start after the first tap, are not harsh or too loud next to the piano, follow the Music volume slider, crossfade when the screen changes, fade out when a stage starts and come back after; no music in stages or boss fights; no crackle or dropouts while the screen changes. WAV previews of each track: `/mnt/project-files/tavi/music/`. Real piano: Crystal Prism on Hard, echo phases (the named copy is the one to play); Static on all three levels (storm phase, healed bosses cheering, final hit). Rock-break sound is quieter than the bloom sound. Badge toast at 320 px does not cover the sign.

**Real-device list (round 3):** iPhone Safari: menu shows "v0.3 · commit" at the top and in Settings; main menu logo draws with its scroll emblem (it was blank on one iPhone); Story map scrolls only vertically, labels clear of the path, scroll hint shows; Play right after the menu appears on mobile data shows the loading screen; fonts look the same as before.

## YYYY-MM-DD: what was checked (commit abc1234, round / PR)
How: browsers and widths, what was played.

**Worth fixing**
- [ ] 🔴/🟡 finding · where (screen, device, width) · what happened vs what we expected · screenshot

**Polish**
- [ ] 🟢 ...

**What passed**
1. ...

**Still to check on a real device** (microphone, MIDI keyboard, iPhone Safari audio, feel)
- ...
-->

## 2026-12-09: B-1021 guitar as a mic input (automated checks, real-device list)
- `tests/browser/detectGuitar.js` (synthesized steel, nylon and bright guitars, strummed down and up, 11 to 38 ms between strings, soft to hard, detuned up to 15 cents, one strum with room noise; 4 pages in parallel, about 95 s): right chord accepted (held at least 100 ms, the game's own stability rule) 159 of 162 (98.1%) over 22 shapes (open C G Am Em D E A Dm, F and Bm barre, G7 D7 E7 A7, Cmaj7 Am7, sus2 and sus4, C/E, D/F#) x 7 strums; wrong or near chord and room noise rejected 62 of 66 (93.9%). Known weak spots (printed as KNOWN, not failing): Dsus4 heard for D, Am for Am7, Em for E, E7 on one soft nylon strum, Am7 on one fast up-strum. Softest strum of C still accepted: a tenth of a normal strum. Piano `detect.js` is unchanged and passes.
- These are synthesized strings (Karplus-Strong), so overtones, noise and decay are only a model of a real guitar; the weights were fitted on them. Treat the numbers as a regression guard, not as proof it works on a real guitar.
- Real-device list: Matan with a real guitar (acoustic and, if possible, electric through an amp or a nylon one), phone and laptop mic: Settings, input Mic, Playing: Guitar, run the Mic check (it asks for 5 strums), then play a practice world and the story. Try open C G Am Em D E A Dm, F and Bm barre, G7 and Cmaj7, slow and fast strums, soft and hard, and C/E or D/F# (low string on the right note). Look for: right chord accepted within about a quarter second after the strum; wrong chords (Am for C, Em for G, Dsus4 for D) not accepted; whether it needs the strings to ring or accepts a short chop; a sloppily tuned guitar; the bass note of a slash chord. On iPhone Safari check that the mic still starts after choosing Guitar. Also confirm that Piano mode behaves as before.

## 2026-12-08: round 2 interactive QA pass (branch `round-2`, Sonnet QA agent)
How: headless Chromium (Playwright) from `file://` and a local http server; phone sizes 320x568, 375x667, 430x932 with touch and mobile emulation; screenshots in [`shots/round-2/`](shots/round-2/).

**Focus:** the round's changes (B-9, B-10, B-11, B-12, B-13, B-15, B-17), plus two areas not looked at in earlier passes: **fresh player** (empty storage: welcome, first menu) and **progress, badges and streaks** (seeded data: 9-day streak, stats, badges, stars). Picked because neither appears in any earlier section of this file.

**Worth fixing**
- [ ] 🟡 Tapping Play right after the menu appears: the menu sits unchanged until `tavi-late.js` has loaded (1.7 s on Fast 4G, 8.5 s at 1.6 Mbit), no loading state, so it looks frozen. Nothing was missing once the run started (story stage 1 and the jazz world, from file:// and http; no page errors). Logged as [B-24](../tracking/backlog.md).

**Polish** (all in [B-25](../tracking/backlog.md))
- [ ] 🟢 Welcome title flush left at the top of the panel at 320 px (`shots/round-2/fresh-320-first.png`).
- [ ] 🟢 Settings at 320: Hard button subtitle touches the bottom edge, "Start mic check" label tight (`settings-320.png`, `settings-input-320.png`).
- [ ] 🟢 Progress "Needs practice" lists C/E 90 % and C 93 % (`progress-seeded-320-a.png`).

**What passed**
1. Held chords (B-9): `play.js held` and the default `play.js` run pass (first 4 signs cleared early, on time, late; second C sign while C is held). The mic path can't be tested here.
2. Mic check card (B-10): present in Settings, fits at 320/375/430 with no sideways overflow; `micCheck.js` covers the takes.
3. MIDI option (B-12): the input grid shows Auto, Mic, MIDI, Keys, Demo; five buttons fit at 320. Choosing MIDI in headless (permission denied) shows the "MIDI is blocked, how to allow it" text, no errors.
4. Split bundles (B-13): index.html, the favicons, apple-touch-icon, the manifest and its 192/512 icons all return 200 over http, no failed requests. Starting story stage 1 and the jazz world right after the menu shows (http at Fast 4G and 1.6 Mbit, and file://) works, no page errors; the run starts 1.7 s (Fast 4G) and 8.6 s (1.6 Mbit) after the tap.
5. Rotate screen (B-15) at 320, 375, 430: menu in landscape shows "Turn your phone upright", a run in portrait shows "Turn your phone sideways", turning back removes it, no page errors (`rot-*.png`, `run-landscape-*.png`).
6. Fresh player: first screen is the Welcome level choice at all three widths; no sideways scroll, nothing out of bounds (script checks every element's box).
7. Progress with seeded data at 320 and 375: streak, today bar, 14-day chart, chips, stars and badges fit, no overflow.
8. Load numbers are in the B-13 section below (not re-measured).

**Still to check on a real device**
- The list in the section below, plus: tap Play straight after the menu on a slow mobile connection (B-24).

## 2026-12-08: round 2, loading (B-13), rotate screen (B-15), app icon (B-17) (branch `round-2`, by the round agent, not a full QA pass)

### B-13 · Load time, Fast 4G (9 Mbit/s, 150 ms), fresh context, 1280x720, local server with gzip, ETag and max-age 600 like Pages (`node tests/browser/load.js`, median of 3 to 5 runs)
| | first paint | first visit: finished menu | transferred | repeat visit (cached) |
|---|---|---|---|---|
| Before (one 2.5 MB `index.html`) | 0.22 s | 2.19 s | 1819 KB | 0.23 s |
| After (`index.html` 217 KB + `tavi-core.js` 685 KB; late 1364 KB and piano 256 KB load after the menu shows) | 0.21 s | 1.17 s | 620 KB | 0.17 s |

Fonts still come from Google Fonts in both (B-23). The repeat visit here is within the 10 min Pages cache time; after that the browser revalidates (small 304 replies). Slow 3G-like connections now pay only for core before the menu.

### B-15 · Rotate screen
`tests/browser/layout.js` checks at 320x568, 375x667, 430x932 (phones) and 1024x768, 768x1024, 1280x720 (never shown): menu portrait ok, menu landscape shows "turn upright", run portrait shows "turn sideways" and pauses, turning resumes, leaving the run in portrait shows the menu. Screenshots: `items/B-15/`.

### B-17 · Icon
`apple-touch-icon.png`, favicons, manifest written by `build.py`. Looked at the 180 px icon only; not tried on a device.

**Still to check on a real device**
- iPhone Safari: Add to Home Screen shows the hero icon and the name "Tavi" and opens without the address bar; Android Chrome install prompt shows the icon.
- Phone: turn the phone in the menu and in a run (rotate screen appears, run pauses and resumes, the music and notes behave); on iOS the rotate lock may keep it from rotating at all, check the screen is still usable.
- Phone on a mobile connection: finished menu time, and that nothing in the first world is missing while the late bundle loads (start a boss or practice world right after the menu shows).

## 2026-12-08: round 1 (branch `round-1`)

**Focus:** loading (B-3), MIDI prompt (B-6), screen sizes (B-7), text fit (B-5).

### B-3 · First load (measured by the B-3 agent, fresh browser context, 1280×720)
| | first paint | what the player sees | menu finished | ready to play |
|---|---|---|---|---|
| Before (live site), Fast 4G | 0.50 s | unstyled menu with empty image boxes until 2.0 s | 2.0 s | 2.1 s |
| After, Fast 4G (local server with gzip, like Pages) | 0.12 s | loading screen only | 2.0 s, shown at once | 1.9 s |
| Before (live site), unthrottled | 0.45 s | same unstyled menu | 0.65 s | 0.65 s |
| After, unthrottled (local server, not like-for-like) | 0.07 s | loading screen only | 0.39 s | 0.15 s |

Screenshots: [`shots/round-1/`](shots/round-1/) (`B-3-before-*`, `B-3-after-*`). The 2.5 MB inline script is still what limits the 2 s on 4G (see backlog).

### B-7 · Screen sizes (B-7 agent, screenshots checked)
No black bars and no stretching at 1920×1080, 1366×768, 2560×1440, 3440×1440 (21:9), iPad 1024×768 and 768×1024, phone 844×390: the world is drawn wider/taller around the same 640×360 play area. Screenshots `B-7-*`. Left: story cutscenes are still 16:9 on black; tall screens get a flat dark band under the ground; scale isn't whole-number (same as before); no fps measurement on 4K yet.

### B-5 · Text fit (new `tests/browser/layout.js`: 14 screens × 5 sizes)
Before: **236 problems** (39 on the welcome screen): subtitles beside titles sticking out of buttons, unequal heights, text under 6 px from edges on hub cards and buttons, input/difficulty grids overflowing at 320 px, map labels pushing the Story panel sideways. After: 0. Shared button padding and subtitle style instead of per-screen copies; welcome cards with subtitle under the title; 2-column grids on phones. Screenshots `B-5-*` (before/after). Canvas text (signs, HUD) is not measured by the test.

### B-9 · Gameplay test (`tests/browser/play.js`)
First 4 signs of chapter 1 played on time, early and late with keys: all cleared. **Reproduced the bug with a held chord** (see B-9 in the backlog).


### Interactive QA (Sonnet)
**Focus areas:** what changed this round (B-3, B-5, B-6, B-7), plus two picked at random: **practice worlds** and **daily run and speed climb**.
**How:** throwaway Playwright script (Chromium, `file://` build, localStorage seeded like `tests/browser/visual.js`, `__m` helpers), with `navigator.requestMIDIAccess` stubbed to count calls. Sizes 1280×720, 3440×1440, 375×667 portrait, 844×390 landscape (fps also at 2560×1440). Screenshots `shots/round-1/QA-*` (menu, practice, challenges, settings, story, onboarding, daily, speed, jazz with on-screen keys, pop/jazz/blues/free worlds). Not done: throttled-network load timing (B-3 agent already measured it), boss fight, results board, 320/430 widths (covered by `tests/browser/layout.js`).

**Worth fixing**
- [ ] 🟡 Settings, difficulty cards at 375 px: the card text is squeezed into a narrow column ("THREE-" / "NOTE" / "CHORDS, SLOW" on Easy), and Hard's six-line description touches the card edges. This is the "no text squeezed into a narrow column" case from the checklist, and the layout test didn't flag it. `QA-settings-375x667.png`
- [ ] 🟡 Settings, "Test build: unlock Master now" button at 375 px: the text almost touches the left and right borders. `QA-settings-375x667.png`
- [ ] 🟡 Welcome / level choice (1280 and 375): the small subtitle under each card title starts right at the left border and its first letter sits on the ornate corner ("I WANT", "I CAN PLAY"). The title is also tight to the left. The B-5 headroom rule isn't met horizontally. `QA-fresh-welcome-1280.png`
- [ ] 🟡 Phone portrait (375×667) run: the play area is about 375×210 px in the middle of a tall screen with large empty dark bands above and below. Signs, HUD text and the Jazz title banner are tiny, and the banner overlaps the play area. B-7 filled the width, but portrait is hard to play. `QA-jazz-keys-375x667.png`

**Polish**
- [ ] 🟢 At 3440×1440 the HUD pause / settings buttons (bottom left) stay about 22 px, tiny next to the scaled-up world; the score and "COLOR 0%" scale. `QA-daily-3440x1440.png`
- [ ] 🟢 At 3440×1440 there is a blank wooden sign on the house at the left of the swamp world (looks unfinished).
- [ ] 🟢 Landscape 844×390: HUD buttons are large and crowd the bottom-left of the stage; the BPM text is small.

**What passed**
1. B-6: zero `requestMIDIAccess` calls on load (fresh and seeded); the "Connect MIDI piano" button shows in the menu and in settings.
2. B-7: no black bars, no sideways scroll on any screen at any of the 4 sizes; the world fills 3440×1440 and 844×390.
3. Daily run and speed climb start and run with no page errors at every size; the signs, hearts and chord letters are readable at 844×390 and 3440×1440.
4. Practice worlds pop, jazz, blues and free start and run at 1280 and 375 with no console errors; the on-screen keys don't cover the sign at 844×390.
5. Practice, challenges and story screens: no overflow at 375 or 844.
6. Loading screen to menu: no half-styled flash seen over `file://` (load is too fast there to catch the loading screen; it's covered by the B-3 shots).

**Measured fps** (headless Chromium, requestAnimationFrame over 5 s, demo play): 1280×720 pop 60.2, jazz 60.2; 2560×1440 pop 60.2, jazz 60.4. Longest frame 17 ms everywhere. Headless GPU-less rendering is capped at 60, so this shows no regression, not a phone result.

**Still to check on a real device**
- Microphone detection with a real piano (soft and loud, wrong chords, noise).
- A real MIDI keyboard: the "Connect MIDI piano" button, the browser's prompt only after a tap, a reconnect after reload.
- iPhone Safari: audio unlock and latency, 100vh/safe-area on the portrait world, loading screen over a mobile connection.
- fps on a mid-range phone in the jazz world and at 4K.
