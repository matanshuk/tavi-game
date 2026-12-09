# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-47, Matan B-1022** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] **B-1021 · Guitar as a mic input ("Playing: Piano / Guitar")** · Matan, 2026-12-09 12:02, clarified 12:13: the app should also listen to a guitar playing the chords (mic detection), not play guitar sounds. · **How:** in Settings, with input Mic/Auto, a "Playing: Piano / Guitar" choice (opt.play); in guitar mode tune `src/js/25-mic.js` (Bar's v2 detector: SNR gate, strikes, mic check v2) for a guitar: low E (MIDI 40) bass from raw FFT bins, harmonic subtraction without the octave, chroma settling for strums, a short hold after the strum, near chords (Dsus4 vs D) compared with the HUD penalty, non-root lowest notes ignored except for slash chords; a guitar mic check. A first version was built on the old detector (commit f35a729 on branch claude/project-thread-nfwj8v: `tests/browser/guitar.js` Karplus-Strong fake guitar, `tests/browser/detectGuitar.js` 22 shapes x 7 strums, 98% accepted / 94% rejected) and has to be ported to the new detector; piano mode must stay identical. · **Done when:** detectGuitar.js passes on top of the new detector, detect.js and micCheck.js unchanged, Matan tried a real guitar. · **Size:** medium · Matan, 2026-12-09

- [ ] **B-46 · Flaky detect case "B-43 first C sign cleared by a strike"** · found in round 4 testing, 2026-12-09 · **Why:** it failed twice in full `npm test` runs on Windows (passing on rerun), probably under CPU load; `npm run deploy` runs `npm test`, so a flake blocks a deploy. · **How:** in `tests/browser/detect.js` find why the first strike is sometimes missed (strike detection timing vs the test clock, warm-up, `ONSET_JUMP` in `src/js/25-mic.js`); fix the test timing, or the detector if a real strike can be missed. · **Done when:** `node tests/browser/detect.js` passes 10 runs in a row, also while another test runs at the same time. · **Size:** small · Bar, 2026-12-09
- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

