# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-47, Matan B-1097** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open
- [ ] **B-1094 · Terms of service, refund policy, privacy for payments** · Matan, 2026-12-14: Paddle asks for them before it approves a live account. · **How:** `docs/legal/terms.md` and `docs/legal/refunds.md` (Paddle is the reseller; 14-day refund on the first purchase; subscriptions cancel any time and run to the end of the period; a parent or guardian buys for a child), `docs/privacy.md` gains a payments section (card and billing data are held by Paddle, we keep only the plan and its dates). Linked from the Premium screen and Settings. Business name and contact are filled in by Matan. · **Done when:** Matan has approved the texts and they are linked in the game. · **Size:** small · Matan, 2026-12-14 · **Status:** drafts in PR #23 (live), name and email filled in; waits for Matan to approve the texts

- [ ] **B-1095 · Premium numbers in the admin screen** · Matan, 2026-12-14 · **How:** `admin_stats` adds Premium players (monthly / lifetime), new this period, cancellations and refunds, from `entitlements`. · **Done when:** cloud.js mock covers the new numbers. · **Size:** small · Matan, 2026-12-14



- [ ] **B-1048 · AI chord detection (Basic Pitch) next to the current one, switch in Settings** · Matan, 2026-12-11: on several real pianos the mic often misses chords. Apps like Simply Piano and Skoove use a neural network that hears the notes and compares them with the expected ones; Spotify's open-source Basic Pitch (Apache-2.0, tfjs) is such a model. Measured in the cloud browser: one 2 s window takes ~135 ms (tfjs wasm, one thread), notes of a C chord are clear 0.05-0.1 s after the strike, soft (-20 dB) and loud alike. Matan's decision: keep both engines and switch in Settings, then play on real pianos and see. · **How:** Settings > Detection: Classic / AI (`opt.det`, default classic), shown when the mic can be used. AI: a generated bundle `tavi-ai.js` (tfjs core + converter + wasm backend, wasm files and the model as base64, so it also works from `file://`) loaded only when AI is chosen and the mic starts; it runs in a Web Worker (blob) so the frame rate is untouched. The mic audio (ScriptProcessor) is resampled to 22050 Hz and sent to the worker; the worker runs the model on the last 2 s whenever new audio arrived and returns per-note activity and onsets; the main thread turns them into the same chroma, bass and strike the classic judge uses (`det`), so micMatch, the HUD and the mic check work unchanged. Mic check settings (corr, thr) are not used in AI mode. · **Done when:** a browser test plays generated piano chords to the mic in AI mode and needs right chords accepted and wrong/near chords rejected at least as well as `detect.js` does for classic; the frame rate in a run with AI on stays at 60 fps; latency from strike to accept is measured and written in qa.md; Matan tries it on real pianos. · **Size:** large · Matan, 2026-12-11 · **Status:** built in round 7 (PR #18, live in v0.7); generated-audio test, fps and latency done (qa.md); stays open until Matan has played it on real pianos.
- [ ] **B-1047 · micCheck.js timed out once in CI waiting for the "quiet" state** · Claude, 2026-12-11: PR #17 head 5967d2b failed in CI at `until('quiet',3000)` (tests/browser/micCheck.js line 72) after the flat colouring; the next head (77886e9, only a Settings Back button changed) passed in CI and locally. · **How:** find why the check sometimes needs more than 3 s to reach "quiet" on a loaded CI runner (timing vs the step loop), fix the cause rather than only raising the timeout. · **Done when:** the cause is named in the item and micCheck passes 5 CI runs in a row. · **Size:** small · Matan, 2026-12-11

- [ ] **B-1040 · Story roadmap image for the new chapters** · Matan, 2026-12-10 · **How:** merged into B-1042 (Matan, 2026-12-10: the story map itself, made in PixelLab). · **Size:** small · Matan, 2026-12-10


- [ ] **B-46 · Flaky detect case "B-43 first C sign cleared by a strike"** · found in round 4 testing, 2026-12-09 · **Why:** it failed twice in full `npm test` runs on Windows (passing on rerun), probably under CPU load; `npm run deploy` runs `npm test`, so a flake blocks a deploy. · **How:** in `tests/browser/detect.js` find why the first strike is sometimes missed (strike detection timing vs the test clock, warm-up, `ONSET_JUMP` in `src/js/25-mic.js`); fix the test timing, or the detector if a real strike can be missed. · **Done when:** `node tests/browser/detect.js` passes 10 runs in a row, also while another test runs at the same time. · **Size:** small · Bar, 2026-12-09 · **Update 2026-12-11:** CI also failed `detect.js` once on "C played, C/E asked, -24 dB expect nohit ACCEPTED" in PR #17 (passed on rerun, no detection code changed in that PR); check this case under load too.
- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

