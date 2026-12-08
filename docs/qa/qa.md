# QA

> **What it is:** findings from QA passes on the built game, newest first, and the real-device list. Rules and checklist: [CLAUDE.md](../../CLAUDE.md), QA.
> **Who updates it:** the QA agent, after each pass (Claude, for the real-device list).
> **When:** at the end of a round with visible changes, before a deploy, or when Bar asks.
> **Entry format:** one section per pass (template below). When a finding is handled, mark it ✅, or move it to the [backlog](../tracking/backlog.md) as a B item and link it. Screenshots go in `shots/<date or round>/`; material for one backlog item in `items/B-n/`.

<!-- One section per pass:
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
