# QA

> **What it is:** findings from QA passes on the built game, newest first, and the real-device list. Rules and checklist: [CLAUDE.md](../../CLAUDE.md), QA.
> **Who updates it:** the QA agent, after each pass (Claude, for the real-device list).
> **When:** at the end of a round with visible changes, before a deploy, or when Bar asks.
> **Entry format:** one section per pass (template below). When a finding is handled, mark it ✅, or move it to the [backlog](../tracking/backlog.md) as a B item and link it. Screenshots go in `shots/<date or round>/`; material for one backlog item in `items/B-n/`.

## 2026-12-11: round 8 final pass (v0.8.0: boss grading with the model, hearts, stars, home scene, HUD)
How: headless Chromium in the cloud container, the built `index.html`; no interactive agent pass (the automated suite was extended instead). Focus areas picked: chord detection sensitivity, progress/badges/stars, settings, phone layout (all covered by tests below). The WebKit tests could not run here (no WebKit).
- **B-1050 measured** (`round8.js`, a mic hit played exactly on a beat, the model answering L seconds after the strike): with the old fixed 0.12 s latency the boss graded it perfect at 150 and 250 ms, good at 350 ms, off at 450 and 600 ms; with the strike's real age (`micAge()`) it is PERFECT at every latency from 150 to 600 ms. A sign whose strike the model has not answered yet is not failed (0 misses over 14 s with the answer pending; one miss within 4 s once it is not). Strike to accept in the detector run: median 363 ms, worst 397 ms, model about 185 ms per run.
- **Hearts** (`round8.js`): road stages 3 hearts, Easy 5, boss 5 on every tier in chapters 1 and 7 (stage start, boss after stage 3, boss from the map); the HUD draws `G.maxLives` hearts.
- **First sign** (`round8.js`): missing the first sign costs one heart in 10 modes and stages (ch1, ch3, ch7 stages 1-3, ch7 boss, ch2 boss, party test, daily, speed climb), once with a flower and once with a rock. Cause was the flower branch of `fail()`.
- **Stars**: 0 / 1 / 2 / 3 / 4 / 9 misses give 3 / 2 / 2 / 1 / 1 / 1.
- **Home scene**: the state after quitting while jumping, hurt, in a boss fight and in the finale boss is identical, the run buddy is off.
- `layout.js` found, and this round fixed, a page error that already existed on the merged branch: `mc.cur` was null in the mic check tick when a step was being swapped (100+ errors in the layout run); now guarded. Layout: 21 screens x 11 sizes and the rotate screen on 6 sizes pass.
- Not measured here: frame rate on a phone, a real GPU, WebKit.
- **Real-device list:** (1) on a real piano and an iPhone, play a boss fight on the beat with the mic and see PERFECT come up without playing early; (2) play the first stage with the mic and count the hearts lost (no extra misses from a slow answer); (3) Settings shows "Listening speed: N ms per check": write down N on the phone; (4) quit a run at several moments and check the home screen looks the same with one streak buddy; (5) play ch7 and check hearts (3 on the way, 5 for Static) and that no metronome flies beside the party; (6) play a "sus" practice round and see both sus2 and sus4 come up; (7) the mic check on a real guitar.

## 2026-12-11: the model as the only detector, speed and accuracy (round 8, B-1050..B-1054, B-1061)
How: headless Chromium in the cloud container, generated Salamander piano and synthesized guitar into a stubbed mic (`detect.js`, `detectGuitar.js`, `micCheck.js`).
- Strike-to-accept latency (C chord, `micMatch` true; the judge adds its own .1 s stability on top): **before 466 ms median (323-484), after 350 ms median (316-483)**; one model run 185-210 ms (wasm). Before, the answer came after the run that happened to be going (every 200 ms, 1 or 2 runs after the strike); now one run starts 120 ms after the strike's energy is heard.
- `detect.js`: 25 single cases + 5 B-43 strikes + soft sweep + 2 room-noise sets of 22 cases: no wrong accept (near chords Cmaj7, C7, C6, Cm, Csus2, Csus4 against C; C against Csus2, Csus4, Cmaj7, C7; C against C/E), 0 misses, two runs in a row; the early rule was first tried at 45 ms and wrongly accepted Cmaj7/C7 for C, so a chord must be heard for 110 ms before it counts.
- `detectGuitar.js` (4 pages): 158/162 right chords accepted (97.5%), 66/66 wrong, near and noise rejected (100%). With 1-2 pages the same run gives 96-98%; it is sensitive to machine load.
- Mic check stage: a played chord fills the ring and the step is done 0.85 s after the strike (was 1.5 s fixed); all 11 chords on the first try for piano and for the synthesized guitar; nothing played ends the stage by itself.
- WebGL: software GL here is 1.6-1.7 s a run (8x slower than wasm), so the game keeps wasm; the forced path (`__forceGl=3`) is tested for identical output (diff 0) and for hearing a chord. Not measurable here: a real GPU.
- B-1050 cause (stage feels long, boss loses less health): see backlog item.
- Real device: play on an iPhone and a phone with a GPU; read the model's ms per run; try the boss beats and a quick chord change.

## 2026-12-11: AI detection and the mic check stage (round 7, B-1048, B-1049)
How: headless Chromium in the cloud container (4 cores, busy), generated Salamander piano chords into a stubbed mic (`tests/browser/detect.js ai`), fps over 300 frames in a practice run at 1280x720.
- Basic Pitch alone (bench page): one 2 s window takes ~135 ms (wasm, SIMD, one thread); webgl via software GL ~1.6 s, plain cpu ~2.5 s, so wasm it is. A C chord is clear in the model 0.05-0.1 s after the strike, at normal and at -20 dB alike.
- In the game (worker, game running): ~200-350 ms a run; strike to accept 0.4-0.9 s on this machine (classic: ~0.1-0.2 s). On a phone expect slower: to measure on real devices. Fine with Stop on each chord and the mic check; may feel late in fast story runs.
- `detect.js ai`: all chord cases, B-43 strikes and the room-noise cases pass; soft C accepted down to -36 dB; 3 of 5 full runs had no miss, the other two missed one chord at -30 dB (allowed: up to 2 soft misses).
- fps with the mic on: classic 60 (p95 16.8 ms), AI 60 (p95 16.8 ms, model 210 ms a run in the worker).
- Mic check stage in AI mode: C, Am, F taken on the first try.
- Screenshots of the stage: [docs/qa/items/B-1049/](items/B-1049/). Small phones (568x320): the result panel needs a scroll to reach its buttons.

**Real-device list (round 7):** Settings > Detection > AI, then on two or three real pianos (phone and computer): does it hear chords the classic one missed, how late does it feel in a story run, does a held chord ever count twice, wrong chords rejected? Play the mic check stage once in each mode. iPhone Safari: does AI load (Settings shows no error, the HUD stops saying "Loading the AI detector...")?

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

## 2026-12-11: Round 6 QA (branch `claude/project-thread-nfwj8v`, PR #17, build v0.6, Sonnet QA agent)
How: the built `index.html` in Playwright Chromium (no WebKit here: `npm test`'s last step, `test:webkit`, cannot run on this machine, every Chromium step passed), phones with the iOS shim and touch at 375x812, 320x568, 812x375, 568x320, iPad 768x1024, 1024x768, 1180x820 and desktop 1280x720; deviceScaleFactor 1. Screenshots in [`qa-round6/`](qa-round6/) (re-quantised to 128 colours to keep the repo small). Throwaway scripts, not in the repo.

**Focus:** everything round 6 changed (B-1023 to B-1042 except B-1040) and three areas picked from the list: **first load** (last measured in round 4), **smoothness in runs and every boss fight** (round 4 measured only 5 s of stages, no boss entrance), **text fit on every screen** (last interactive look in round 3). Not repeated: chord detection sensitivity (`detect.js`, `detectGuitar.js` passed in `npm test`), fresh-player flow was looked at only for the new tips.

**Worth fixing**
- [x] 🟡 **Results: the extra buttons stretched** (Back to challenges / Back to practice, Drill my weak chords, Copy result to share, Back to story were the full 532 px of the panel at 768x1024 while Again and Main menu are 280 px): B-1028 only limited `#bRetry` and `#bMenu`. Fixed in `src/style.css` (`#over #oX>button`), plus 6 px padding on the weak-chord chips (4 px). `layout.js` has a new screen `results (run end)` that checks both at 11 sizes (on its first run it flagged the 4 px chip padding at all 11 sizes and a too-narrow "Drill my weak chords" button at 667x375; passes now). `docs/qa/qa-round6/results-768x1024.png` shows the old state.
- [x] 🟡 **Map: the hero marker covers the world banner** (`map-full-fresh.png`, `story-375x812.png`): the first thing a new player sees on the Story map has the hero standing over "Boss: The Broken Metronome". [B-1043](../tracking/backlog.md).
- [x] 🟡 **Story scene on a phone in landscape with the on-screen keys is a thin strip** (`story-scene-ch2-812x375.png`..`ch7`): picture about 520x135, then dialog, then a row of keys that are not used in a scene. [B-1044](../tracking/backlog.md).
- [x] 🟢 **Map art** (opinion below): [B-1045](../tracking/backlog.md). **Polish:** home card labels at 320 px, Test build button, a stage label over a grave pin: [B-1046](../tracking/backlog.md).

**Visual opinion of the new story map** (`map-full-all.png` is the map with everything beaten, `map-full-fresh.png` the first visit; seen at 760 px wide, 1x)
- The idea works: each world has its own ground (meadow, dark forest, snow, city, swamp, water isles, lava), the road is one ribbon, gates mark each boundary, and the pixel style matches the game. The meadow, swamp, crystal isles and snow worlds read well; pins, labels and the road are clear.
- **City (ch 4) is the weak one:** the ground tile is a grey-blue brick pattern at the same scale as the road, so the world reads as a brick wall seen head-on and the tan road looks like dirt smeared on it. Lighter paving or asphalt with a clearly lighter road, or bigger bricks that read as cobbles, would fix it.
- **Forest (ch 2) has too many red specks:** hundreds of small red dots on dark green read as confetti or blood and compete with the pins and the "Stage" labels. Fewer, smaller or a muted colour.
- **Volcano (ch 7):** the orange lava dashes have the same weight as the pins and labels; the lower half is busy. Fewer and dimmer dashes.
- **Clouds:** the cover is one uniform white-lilac blob field; under world 1 it starts with a ruler-straight edge (the other worlds have a ragged fringe), it hides every world below as one white wall and the three gates float in it. A soft top edge and a bluer, darker tone further down, maybe the next world's colour showing through, would look finished.
- **Banners:** the brown world banners (3 lines of 7 to 8 px text) are heavy and cross the gates (ch 2, 5, 6, 7) and the crystal in ch 6; the hero hides part of the first banner (B-1043).
- The transition edges are inconsistent: grass to forest and snow to city have a fringe, meadow to cloud and swamp to water do not.

**Round features checked (all fine unless listed above)**
1. **Home + streak buddy (B-1023, B-1024):** no "Chapters 1 to 7", every card has its own icon, version stamp readable, info line is only the difficulty; the buddy walks in the corner on desktop and stays hidden at 320 px (`ui6.js`; `home-*.png`). At 320 px the card labels sit about 2 px above the border (B-1046).
2. **Settings (B-1025, B-1026):** "Find my level" opens the welcome screen (quick pick plus "Not sure? Take the 1-minute test"); note that its Back button is hidden there, so from Settings you can only leave by picking a level (shown in `settings-findlevel-375x812.png`; fine for now, but a "Cancel" would be kinder). Reset progress: the "Yes, delete everything" button is disabled for empty and "DELE", enabled for "delete" or "DELETE" (also in `settings.js`).
3. **Pause, keys, HUD (B-1027, B-1028):** pause panel has only Resume / Restart / Main menu with the bottom bar visible, no keyboard-letter or octave labels on the keys (note names only, big), COMBO sits on the hearts' line (`run-hud-combo-812x375.png`, `run-pause-568x320.png`). Results buttons: see the fix above.
4. **Story map (B-1031, B-1034, B-1042):** panel Play first, Skip story only after the first play, compact stars; gate animation runs once (`ui6.js`); new gates, clouds and per-world tiles are in (opinion above).
5. **Story dialog and bosses (B-1032, B-1033):** dialog box does not move between narrator and kid (`ui6.js`); Jukebox, Static and the Shadow's creature face the hero and look right in the fights (`boss-*-812x375.png`).
6. **Fresh player (B-1029, B-1038):** empty storage opens Welcome; the story map shows the coach mark "1/2 Tap a stage..." with Skip / Next and a highlight ring on Stage 1; stage 1 shows three short tips (read the sign, play the chord, keep the beat) with "Skip tips" and the notes under the signs lit on the keys (`fresh-*.png`). Tip box fits at 812x375.
7. **Easy ramp, chord stats, eye / stop-on-each-chord, scale practice (B-1030, B-1035 to B-1037):** covered by `check-data.js`, `stats.js`, `practice.js`, `tips.js`, all pass.
8. **Story scenes filling the screen (B-1039):** passes `storyfit.js` at six sizes, but see B-1044 for a phone with Keys input.

**Automated:** `npm test` on this machine: all Chromium steps passed (checks, smoke, detect, detectGuitar 157/162 and 62/66, layout, play, phone, settings, practice, micCheck, extras, bosses, storyfit, ui6, load tap) and the run stops at `test:webkit` only because WebKit is not installed here. After the fix `layout.js` passes again (21 screens x 11 sizes).

**Measured numbers** (headless Chromium, no GPU; the 4x CPU throttle is only a rough stand-in for a mid-range phone)
- **Loading, first visit** (empty cache, 3 runs, median; `load.js` at 1280x720, Fast 4G): first paint 192 ms, finished menu 1138 ms (709 KB transferred), repeat visit 143 ms. Round 4: 196 / 1126 / 87 ms (634 KB). The menu time is the same, 75 KB more is transferred (the new art), the repeat visit varies by machine load (143 vs 87 ms).
- Same at 390x844 touch: no throttle: paint 32 ms, menu 165 ms; Fast 4G: paint 180 ms, menu 1124 ms; **Fast 4G + 4x CPU: paint 228 ms, menu 1339 ms.** Budget (menu within about 2 s) holds.
- **Tap to first stage** (menu already shown, first visit, the late bundle is 2.2 MB and is still arriving): 102 ms with no throttle, **1.9 s on Fast 4G, 2.1 s on Fast 4G + 4x CPU** (a loading screen shows meanwhile, `loadTap.js` passes). Round 4 did not measure this, so this is the baseline.
- **fps over 8 s** (demo input), 6 scenes (stage, bosses of ch 1, 2, 5, 7, a practice world, each from the start so the boss entrance is included) x 2 sizes (1280x720, 812x375): **60.0 fps in all 12, 95th-percentile frame 16.7 to 16.8 ms, longest 16.8 ms, zero frames over 33 ms** (round 4: 60.0 fps, 16.8 ms, but 5 s and no boss start).
- With a **4x CPU throttle** (new, a worst-case check): 47 to 60 fps. Worst: ch 2 boss 47.9 fps at 1280x720 (24 frames over 33 ms, longest 66.7 ms), the ch 1 stage 46.9 fps at 1280x720, the practice world 49.3 fps at 812x375; Shadow and Static bosses 58 to 60. So the Echo Willow fight and the first meadow are the heaviest scenes; worth a look on a real mid-range phone (the first stage's big cloud layers in the painted background are my guess, not profiled).
- Not measurable here: key-to-hit delay, real phone fps, iOS audio.

**Real-device list (round 6)** (iPhone Safari first; an iPad; then a real piano)
- **Home screen:** the streak buddy walks in the top corner with the right number on a phone in portrait and landscape and on an iPad; it never covers the menu panel; the Progress icon is different from Challenges.
- **Story map on a phone:** scroll the whole map with a finger (it is a long strip; no stutter with the new tiles and clouds); the hero marker and the banner (B-1043); the gate opens once after a boss falls and the clouds fly away smoothly, not twice.
- **Settings:** "Find my level" from Settings with the quick pick and with the 1-minute test; typing DELETE on the iPhone keyboard (auto-capitalise on, no autocorrect), then the delete really clears the stars.
- **Run on a phone:** the on-screen piano shows only note names, big enough for a finger; the pause panel buttons do not duplicate the bottom bar; COMBO lines up with the hearts; results buttons the same size on an iPad (768x1024 and 1024x768).
- **Tips for a new player:** with empty storage, the three tips in stage 1 appear on time and can be skipped, tips do not return after Skip, coach marks on each first visit to Story / Practice / Challenges / Progress / Settings; the Easy tier's first stages (single chords, then pairs) feel gentle with the real piano.
- **Practice:** the eye shows the notes of the current chord on the on-screen keys; "Stop on each chord" waits for the real piano (mic) and Skip works; Free practice with a scale only asks chords from that scale; Progress shows verdicts (Mastered / Solid / Shaky / Weak) that match how it felt.
- **Bosses:** play the Echo Willow and the Shadow fight for fps on a mid-range phone (the 4x CPU run above was the slowest there); the mirrored Jukebox and Static face the hero; boss portraits in the story dialog.
- **Story scenes:** landscape with the on-screen keys (B-1044) and with the mic; the new wide scenes have no blurred bands on an iPad.

## 2026-12-09: B-1021 guitar as a mic input (automated checks, real-device list, branch `claude/guitar-mic`)
- `tests/browser/detectGuitar.js` (synthesized steel, nylon and bright guitars, strummed down and up, 11 to 38 ms between strings, soft to hard, detuned up to 15 cents, one strum with room noise; 22 shapes x 7 strums; every probe must be a new strike; 4 pages in parallel, about 100 s): right chord accepted (held at least 100 ms, the game's own stability rule) 157 to 159 of 162 (96.9 to 98.1%, last run 157/162); wrong or near chord and room noise rejected 61 to 62 of 66 (92.4 to 93.9%, last run 62/66); FLIP=1 fails it; thresholds 95% and 90%. Known weak spots (printed as KNOWN, not failing): Dsus4 heard for D, Am for Am7, Em for E, Dsus2 for Dsus4, Cmaj7 for C on one soft strum, C/E heard as Cmaj7 on one loud strum, E7 and Am7 on single strums. A few near-chord cases flip between runs with machine load (printed as MISS, counted in the rates). Piano `detect.js`, `check-micdata.js` and the piano part of `micCheck.js` are unchanged and pass.
- Guitar mic check (`micCheck.js`): 11 strums recorded as good takes, every open chord heard as asked (similarity .87 to .96), result saved as `micG`, piano result untouched, Reset clears only the guitar values.
- These are synthesized strings (Karplus-Strong), so overtones, noise and decay are only a model of a real guitar; the weights were fitted on them. Treat the numbers as a regression guard, not as proof it works on a real guitar.
- **Real-device list:** Matan with a real guitar (acoustic and, if possible, electric through an amp, or a nylon one), phone and laptop mic: Settings, input Mic, Playing: Guitar, run the Mic check (11 strums, the last three soft), then play a practice world and the story. Try open C G Am Em D E A Dm, F and Bm barre, G7 and Cmaj7, slow and fast strums, soft and hard, and C/E or D/F# (low string on the right note). Look for: the right chord accepted within about a quarter second after the strum (the game waits 0.15 s after the last string for the strum to finish); wrong chords (Am for C, Em for G, Dsus4 for D) not accepted; whether it needs the strings to ring or accepts a short chop; a sloppily tuned guitar; the bass note of a slash chord; one strum clearing one sign only (B-43). Use "Copy my mic data" after the check and send it (it says which instrument). On iPhone Safari check that the mic still starts after choosing Guitar. Also confirm that Piano mode behaves as before.

## 2026-12-09: Round 4 QA (branch `round-4`, build v0.4 / bc5da35, Sonnet QA agent)
How: headless Chromium (Playwright) from `file://` and a local gzip server; phones with the iOS shim (`tests/browser/ios.js`), touch, sizes 375x812, 812x375, 320x568, 568x320 (plus 667x375 and 926x428 for the story map), desktop 1280x720; fake mic from generated piano audio. Screenshots in [`shots/round-4/`](shots/round-4/). Scripts were throwaway (not in the repo); the repo's own `phone.js`, `lifecycle.js`, `micCheck.js`, `load.js` were run too.

**Focus:** the round's changes (B-29 to B-43), plus three areas picked because they were checked longest ago: **smoothness** (only a desktop jazz/pop fps number from round 1, never a boss), **each chapter's stages and boss** (never played in an interactive pass), **daily run and speed climb / practice worlds** (last looked at in round 1). Not repeated: settings and text fit (round 3), fresh player and progress (round 2).

**Worth fixing**
- [ ] 🔴 **Story map in landscape on a phone** (667x375, 812x375, 926x428): an empty cream bar covers the top of the map and a dark box about 174x220 px sits in the middle of it (`shots/round-4/story-map-landscape-bug-667x375.png`). Cause: `.jbox .jinfo{display:grid}` overrides `hidden`, and the "Scroll sideways" hint stretches because it is both `sticky;bottom:2px` and `absolute;top:4px`. The map stays usable, but it is the first thing a landscape player sees. Not caught by the layout check. [B-45](../tracking/backlog.md), blocks the release.

**What passed**
1. **Phone menus in both orientations (B-32, B-35):** main menu, Story, Practice, Challenges, Progress, Settings and the level choice at 375x812, 812x375, 320x568, 568x320: no sideways scroll, nothing out of bounds, no rotate screen on any menu, main menu in landscape is one screen with no scroll (`menu-812x375.png`). Settings title is centred (`settings-320x568.png`). The story map's long portrait strip and landscape strip scroll as designed (the "btn clip" hits of my overflow scan are map nodes inside the scroller).
2. **B-37:** `phone.js` passes "no MIDI button, option or Connect line" on the iPhone shim; Settings shows only the note that MIDI keyboards work in Chrome on a computer. Mic and Keys inputs are there.
3. **B-39 / B-40 / B-32 Android lock:** all pass in `phone.js` (keys and stage height after turning equal a toggle; one crisp results title at 667x375 and 568x320; a stage asks for full-screen plus a landscape lock and releases it in the menu).
4. **B-42 (story sides):** a story scene at 812x375 has the blurred, darkened side bands, the picture centred, dialog and Skip inside the screen (`storyscene-812x375.png`).
5. **B-41:** `lifecycle.js` passes: prompt counts 1, 1, 2, 2, 3, 4 (one prompt per run; coming back from another app in a run pauses with "Tap to continue", one tap gives one prompt; menus ask nothing).
6. **B-43 (one strike per sign):** `play.js held` passes (second C sign is not cleared by the C still held).
7. **B-29 / B-30 / B-31:** `micCheck.js` (generated piano audio, about 3 minutes) printed "mic check ok" on its full run (learned values within limits, "Copy my mic data" JSON valid and numbers only, reset, the iOS session switching to play-and-record and back, mic errors worded). Two later reruns, started while other tests were using the machine, printed only their first line within my session, so I did not get a second full pass: if `micCheck.js` hangs for you, it is probably CPU contention, but worth a look. Settings has "Start mic check" at all four sizes; no page errors.
8. **Chapter stages and bosses:** ch 1 stage 2, ch 2 stage 1, ch 3 stage 1, all three bosses, a jazz practice run and the daily run start and run with the demo input at 1280x720 and 812x375 with no page errors or console errors (`run-phone-ch2_boss.png`, `run-desktop-ch3_boss.png`). Boss bar, hearts, HUD buttons and the Echo Willow fit at 812x375.

**Measured numbers** (headless Chromium, no GPU limit, so it shows "no regression", not a phone result)
- **Loading** (`load.js`, Fast 4G emulation, 3 runs, median, ran while another test used the CPU): first paint 196 ms, first-visit menu 1126 ms (634 KB), repeat visit 87 ms. Round 3: 208 / 1178 / 155 ms. The 2 s budget holds (1.1 s).
- **fps over 5 s of a run** (demo input), 16 runs (8 screens x 2 sizes): 60.0 fps in every one, the 95th-percentile and longest frame 16.8 ms. No stutter when the boss appears (measured 3.5 s after the start, so the boss entrance itself is not in the numbers).
- **Not measurable here:** key-to-hit delay, real phone fps, iOS audio.

**Real-device list (round 4)** (iPhone Safari first, then a digital piano through the mic)
- **B-41, mic prompt once per run:** in the home-screen app and in Safari, start a run with the mic: the iPhone asks for the mic once, not again until you start the next run. Switch to another app and back during a run: it pauses with "Tap to continue" and one tap resumes with the mic working (and no second prompt, or at most one). Menus never ask.
- **B-43, same-chord pairs:** play a real piano (or keys) through a sign sequence that has the same chord twice in a row (e.g. C, C): keeping the chord held does not clear the second sign; releasing and playing again does. Check it is not too strict (a quick re-strike counts).
- **B-30 / B-31, mic check flow:** Settings > Start mic check on the real piano: the asked chords (loud, then soft, a quiet moment for the room), the "try again" messages, the free test at the end ("more chords recognised with the new settings"), then "Copy my mic data": paste it in a note and send it to Claude. Check that the learned values make real chords easier, not wrong ones easier (play a wrong chord on purpose).
- **B-29, room noise:** with the TV or a fan on, wrong chords and the room are not accepted; soft playing still is.
- **B-39, rotation:** start a stage upright, turn the phone: keys the same size as after toggling them; turn back and forth a few times.
- **B-32, menus sideways:** every menu in landscape on the phone (main menu without scrolling, Story map, Settings, Progress); the Story map: see B-45 first. Android Chrome: a stage goes full-screen and locks to landscape, and returns to normal in the menu.
- **B-37:** on iPhone no MIDI button or "Connect MIDI" line anywhere; Settings tells you MIDI works in Chrome on a computer. On a computer in Chrome, MIDI still connects.
- **B-35 / B-40 / B-42:** Settings and other titles centred; the results title is one clean line; story scenes in landscape have the blurred sides and nothing cut off.
- **Feel:** key-to-hit delay and fps in a boss fight on a mid-range phone.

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
