# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-47, Matan B-1043** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] **B-1039 · Story scene images fit each screen** · Matan, 2026-12-10: scene images are blurred at the sides on some screens. · **How:** wider PixelLab versions of each scene (Matan agreed, 2026-12-10), made on Matan's PC, so there are no blurred side bands, without hurting what the player sees in the run. · **Size:** medium · Matan, 2026-12-10
- [ ] **B-1040 · Story roadmap image for the new chapters** · Matan, 2026-12-10 · **How:** merged into B-1042 (Matan, 2026-12-10: the story map itself, made in PixelLab). · **Size:** small · Matan, 2026-12-10
- [ ] **B-1041 · Crystal isles world in PixelLab art** · Matan, 2026-12-10: the crystal world is still drawn in code. · **How:** on Matan's PC (PixelLab MCP): generate options, Matan picks, then replace the code-drawn parts. · **Size:** medium · Matan, 2026-12-10
- [ ] **B-1042 · Story map art from PixelLab** · Matan, 2026-12-10: the map is drawn fully in code. · **How:** on Matan's PC: PixelLab gates, clouds and ground tiles per world; options first, Matan picks, then they replace the code drawings (B-1011 map). · **Size:** medium–large · Matan, 2026-12-10


- [ ] **B-46 · Flaky detect case "B-43 first C sign cleared by a strike"** · found in round 4 testing, 2026-12-09 · **Why:** it failed twice in full `npm test` runs on Windows (passing on rerun), probably under CPU load; `npm run deploy` runs `npm test`, so a flake blocks a deploy. · **How:** in `tests/browser/detect.js` find why the first strike is sometimes missed (strike detection timing vs the test clock, warm-up, `ONSET_JUMP` in `src/js/25-mic.js`); fix the test timing, or the detector if a real strike can be missed. · **Done when:** `node tests/browser/detect.js` passes 10 runs in a row, also while another test runs at the same time. · **Size:** small · Bar, 2026-12-09
- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

