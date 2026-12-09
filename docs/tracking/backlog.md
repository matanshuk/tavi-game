# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-46, Matan B-1001** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] **B-45 · Story map sideways on a phone: empty white bar and a tall dark box on top of the map** · found by the round 4 QA pass, 2026-12-09 (screenshot `docs/qa/shots/round-4/story-map-landscape-bug-667x375.png`) · **Blocks the round 4 release** (every phone player in landscape sees it on the Story screen; the map is still usable). · **What:** Story at 667x375, 812x375, 926x428 (landscape phone; desktop is fine). (1) An empty cream bar sits over the top of the map: `.jbox .jinfo{display:grid}` (style.css, landscape block ~line 296) beats the `hidden` attribute, so the hidden stage-info card is drawn at 20 px high. (2) The "Scroll sideways" hint (`.scrHint`) is a dark box 174 px wide and 219 to 272 px tall with no readable text, in the middle of the map: `.jbox .scrHint` (absolute, `top:4px`) still has the base rule's `position:sticky;bottom:2px`, so it stretches top to bottom. · **How:** add `.jbox .jinfo[hidden]{display:none}`; for the hint set `bottom:auto;height:auto` (or position it at the bottom) so it is one line high; add a layout check (`layout.js` or `phone.js`) that at 812x375 the story map's `.jinfo[hidden]` has a zero box and `.scrHint` is under 40 px high. · **Done when:** the landscape map shows only the map and a one-line hint, and the new check passes. · **Size:** small · Bar (QA), 2026-12-09

- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->














