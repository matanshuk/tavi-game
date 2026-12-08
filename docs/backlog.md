# Backlog: changes for the next round

> Ideas and fixes that come up while playing collect here. **We don't start on them right away.** When we decide to start a round, the chosen items are done together: one branch, one build, one run of the checks, one QA pass, one PR. See [WORKFLOW.md](../WORKFLOW.md#3-backlog-and-rounds).
>
> **Every item has a fixed number** (`B-12`) so an agent can be told "do B-12" and read only that item. **Next number: B-3.** A number is never reused.
>
> **Every item stands on its own, without the chat it came from:** what to change · where (screen and code) · how · done when (and how to check) · size (small / medium / large) · who asked and when.
>
> Screenshots and other material for an item go in `docs/B-12/` and are linked from the item. Done items move to [done.md](done.md) with the PR. Tech debt is kept separately in [tech-debt.md](tech-debt.md).

## Open

<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

- [ ] **B-1 · Image check: every sprite the code draws exists, and every asset is used** · Where: [`tests/check-data.js`](../tests/check-data.js) or a new `tests/check-assets.js`, [`build.py`](../build.py), `src/tavi.tpl.html` · How: collect the image names `build.py` produces (from `put`/`strip`/`single`/`fxsheet` calls, including the ones built in loops, e.g. `w_<world>_sky`, `wp_<world>_<prop>`, `sb*`), and the names the template asks for (`im.x`, `im['x']`, `POR`, sprite tables). Report names the code asks for that the build doesn't make (they silently draw nothing today), and PNGs under `assets/` that the build never reads (the README promises "only files actually used"). Names built at runtime from parts may need a small allow-list; keep it short and explain each entry. · Done when: `npm run check` includes it, it passes on `main`, and renaming one sprite in `build.py` makes it fail with a clear message. · Size: medium · Claude (proposed while adopting the workflow), 2026-12-08

- [ ] **B-2 · Test chord detection with recorded piano audio** · Where: the detector (`det` and `analyse()` in `src/tavi.tpl.html`), a new `tests/detect.js`, a few short recordings under `tests/audio/` · How: the smoke test can't use a microphone, so detection is only tested by hand today. Play a handful of chords (a triad, a 7th, an inversion, a sus, a wrong chord, silence, background noise) through Playwright's fake audio input (Chromium `--use-file-for-fake-audio-capture`) or by feeding the samples straight into the analyser, and check what the game detects. Could use the Salamander samples already in `assets/sal/` instead of new recordings. · Done when: `npm test` plays at least 6 cases and checks the detected chord (or "nothing") for each; a deliberate change to the detection thresholds makes at least one case fail. · Size: medium–large (Opus for the design, Sonnet to write it) · Claude (proposed while adopting the workflow), 2026-12-08
