# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-47, Matan B-1023** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open


- [ ] **B-1022 · Play in portrait on a phone (and fix the broken sky on tall screens)** · Matan, 2026-12-10 (social thread) · **Why:** the game plays only in landscape: a phone held upright gets the full-screen "Turn your phone sideways" prompt as soon as a stage or boss starts (`syncRot`, `wantsLandscape` in `src/js/70-viewport.js`). Most players who come from TikTok/Reels will open the link on a phone held upright and may leave instead of turning it; portrait play also lets the social videos show the game full screen, as a player sees it. While checking, a bug showed up: on a tall screen without touch (desktop window 390x844, Chapter 4 boss), the canvas fills the extra height with scenery and the top of the sky draws as solid black skyline shapes (the painted background does not reach that high). Screenshot: `docs/qa/items/B-1022/portrait-desktop.png`. · **How:** design a portrait layout for stages and boss fights (play area at full width in the middle third, HUD above, beat bar and on-screen keys below; story frames and results board fitted to portrait), then drop the rotate prompt for portrait-ready screens. Fill the extra sky height properly (extend or tile the top of each painted background, or a gradient to the sky colour). Decide with Matan whether portrait replaces the rotate prompt everywhere or is an option. · **Done when:** a full stage and a boss fight play on a 390x844 touch phone in portrait with no rotate prompt, nothing out of bounds and text with padding (`layout.js` and `phone.js` cover portrait play); no black shapes in the sky at any tall size (a `layout.js` screenshot check). Real iPhone check on the real-device list. · **Size:** large · Matan, 2026-12-10
- [ ] **B-46 · Flaky detect case "B-43 first C sign cleared by a strike"** · found in round 4 testing, 2026-12-09 · **Why:** it failed twice in full `npm test` runs on Windows (passing on rerun), probably under CPU load; `npm run deploy` runs `npm test`, so a flake blocks a deploy. · **How:** in `tests/browser/detect.js` find why the first strike is sometimes missed (strike detection timing vs the test clock, warm-up, `ONSET_JUMP` in `src/js/25-mic.js`); fix the test timing, or the detector if a real strike can be missed. · **Done when:** `node tests/browser/detect.js` passes 10 runs in a row, also while another test runs at the same time. · **Size:** small · Bar, 2026-12-09
- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

