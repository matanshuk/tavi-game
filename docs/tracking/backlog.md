# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-38, Matan B-1001** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] **B-37 · No "Connect MIDI piano" on iPhone** · Seen by Claude in Bar's B-36 screenshot: Settings on an iPhone shows "Have a MIDI piano? Tap 'Connect MIDI piano'" and the button, but Safari on iPhone has no Web MIDI, so it can't work there (the MIDI line also breaks mid-name). · **How:** hide the MIDI button, hint and the MIDI input option where `navigator.requestMIDIAccess` is missing (or show one short line: "MIDI keyboards work in Chrome on a computer"). · **Done when:** iPhone Safari shows no MIDI button; desktop Chrome unchanged; layout check passes. · **Size:** small · Claude, 2026-12-08

- [ ] **B-35 · Settings title is not centred** · Found by round 3 QA (320 px: "Settings" sits right next to the Menu button; the Story title is centred), cosmetic; see [settings-320.png](../qa/shots/round-3/settings-320.png). Apply the same centring as the other screens. · small.
- [ ] **B-33 · Split the game file (T-1, with T-3) — first in round 4** · Bar, 2026-12-08: do the big split as early as possible, since it makes everything after it more efficient. Why: everything is in `src/tavi.tpl.html` (~1,800 dense lines), so agents can't work on the game in parallel (round 3 had to run its two agents one after the other), each agent reads a lot to find its spot, and Bar and Matan would conflict. · **How:** Opus plans the cut (a hard design decision, per CLAUDE.md section 8), one Sonnet agent does it, nobody else edits the game meanwhile. Split into a handful of source files (e.g. data tables, chord engine and detection, audio, input, rendering, screens/UI, story text, CSS, HTML shell) that `build/build.py` joins back into the same output; no behaviour change. Data tables become a module both the game and `tests/checks/check-data.js` load (T-3). Update CLAUDE.md's repo map and section 8's rule about one agent per file. Then round 4's other items run as parallel agents on different files. · **Done when:** the built game is the same (`npm test` passes, screenshots identical), the checks load data from the module, and the repo map lists each file's purpose. · **Size:** large · Bar, 2026-12-08


- [ ] **B-29 · Mic detection: gate on "stands out from the room", not on a fixed volume** · Bar, 2026-12-08: on a digital piano heard through the iPhone mic, keys must be pressed very hard before a chord counts; Matan's real piano seems fine. Goal: works for every piano, room and device with no setup. Today a chord must pass a fixed loudness (.0025) before it is judged, so quiet sources fail regardless of how clean they are. · **How:** in `analyse()` / `det` (`src/tavi.tpl.html`) track the room's noise floor continuously (e.g. a slow running low percentile of frame level while no chord is played) and accept a frame when its level is a set ratio above that floor (SNR), with an absolute minimum far below today's; keep chroma level-normalised so soft and loud chords score alike; keep the .74 / .025 match rules. MIDI input skips all of this (already true). · **Done when:** `detect.js` gets soft-chord cases (the same chords at -12, -18 and -24 dB) that are accepted, while noise, wrong chords and the game's own sounds are still rejected; Bar confirms soft playing on their digital piano through the iPhone works. · **Size:** medium · Bar, 2026-12-08

- [ ] **B-30 · Mic check v2: learn the player's piano from labelled chords** · Bar, 2026-12-08: the B-10 check asks chords and "was that right?" but only nudges a threshold (.68–.74) and can only make the loudness gate stricter, so it can't help a quiet piano. Bar's intended design: the game asks for a chord ("play A minor"), the player plays it, and the game uses that sound **knowing** it is A minor; after a few chords it has tuned itself to tell the chords apart on this piano. · **How:** after B-29. 6–8 asked chords that together cover all 12 notes (e.g. C, Am, F, G, Dm, E, B♭, F♯m), each played normally and once softly, plus a few seconds of silence. Learn from them: (1) the gate from the softest real chord vs the room noise; (2) a per-note correction for how this piano + speaker + mic colour the sound (e.g. weak bass), applied to the chroma before matching, so it carries over to every chord in every key; (3) the match threshold and margin from how well the learned chords separate from their nearest rivals. End with a short free test ("play any of these") showing hits with the old vs new settings. Saved in `localStorage`, "Reset to default", safe limits so a bad check can't make wrong chords pass. Replaces the B-10 card's logic (keep its UI where it fits). Takes are kept for B-31 / M-3. · **Done when:** with generated "coloured" audio (bass cut, treble cut, quiet) the check measurably raises accepted right chords without accepting wrong ones (test in `npm test`); on Bar's digital piano, normal-strength playing is recognised after the check. · **Size:** medium to large · Bar, 2026-12-08

- [ ] **B-31 · Send us your mic data (before we have a server)** · Bar, 2026-12-08: we have no central database, so we can't see how detection does on other people's pianos. Until M-3, a button at the end of the mic check, "Copy my mic data", copies the takes as compact JSON (per take: chord asked, what was heard, scores, levels, noise floor, the learned corrections; device and browser type; **numbers only, no audio**) so testers (Bar, Matan, friends) can paste it to us; a script in `tests/` reads pasted files and prints a summary. · **Done when:** the button copies valid JSON on iPhone Safari and desktop Chrome; the script summarises two sample files. · **Size:** small · Bar, 2026-12-08

- [ ] **B-32 · Fewer rotations on phones** · Bar, 2026-12-08: the rotate screen shows every time the player moves between a menu (portrait) and a stage (landscape), which gets tiring. A website can't rotate an iPhone (only an App Store app can, see M-4), so we minimise how often the player must turn it. **Decided:** menus work in **both** orientations with no prompt; only stages and bosses need landscape. A player holding the phone sideways never sees the rotate screen; one in portrait is asked once, when a stage starts, and can stay sideways from then on. On Android, lock landscape automatically during a run (`screen.orientation.lock` in full-screen), where the browser allows it. · **How:** landscape layouts for the main menu, story map (the tall map needs a sideways layout: e.g. a horizontal path or two columns), practice/challenge lists, settings and progress, in `src/tavi.tpl.html`; change B-15's rule so menus never prompt. · **Done when:** at phone sizes (320–430 px short side) every menu fits in both orientations with nothing cut or overlapping (`tests/browser/layout.js` and `phone.js`); the only prompt is "turn sideways" when a stage starts in portrait; Android locks landscape during a run. · **Size:** medium · Bar, 2026-12-08

<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->














