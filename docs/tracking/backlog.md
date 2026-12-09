# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-45, Matan B-1001** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08


- [ ] **B-43 · Two signs in a row with the same chord: one strike clears both** · Bar, 2026-12-08: when the same chord comes twice in a row (C then C), playing it once clears both signs. This comes from B-9 (round 2), which made a chord that is still held (keys, MIDI) or still ringing (mic) count for the next sign. **Decided (Bar, 2026-12-08): each sign needs its own strike** (try it and adjust after playing), as in real music where you play the chord again each bar: keys/MIDI need a new press (of any note of the chord) after the previous sign was cleared; the mic needs a new attack (a jump in loudness) after it. To keep B-9's original complaint fixed, the strike counts anywhere inside the sign's timing window, not only within 0.5 s. · **How:** in `keysMatch` (`src/js/30-input.js`) / `matchNow` (`src/js/50-loop.js`): remember when the previous sign was cleared; accept the next only with a press or mic onset after that; update `play.js held` to expect "held does not count, a re-press does"; mic cases in `detect.js` with generated audio: strike and hold (one hit), strike twice (two hits), a soft second strike while the first still rings. · **Done when:** C then C needs two strikes with keys, MIDI and mic; a re-strike anywhere in the window counts; tests cover both. · **Size:** small · Bar, 2026-12-08

- [ ] **B-41 · Fewer microphone prompts on iPhone (home-screen app)** · Bar, 2026-12-08, iPhone, Tavi added to the home screen: every switch to another app and back asks for microphone permission again, though it was allowed and the app wasn't closed. · **Why (as far as we know):** iOS stops a web app's microphone when it goes to the background, and a home-screen web app can't keep "always allow" (that setting exists only for sites in a Safari tab: aA → Website Settings → Microphone). Our B-28 fix then restarts the mic as soon as the app returns, which shows the prompt each time, even in menus. · **How:** don't restart the mic on return; restart it only when it's needed (a run or the mic check, on the player's next tap), and stop it when leaving a run so menus never prompt; pause a mic run on return with "Tap to continue" so the prompt comes from that tap. Check whether newer iOS versions keep the permission for home-screen apps; note the Safari-tab workaround in the game's help if prompts can't be avoided. Add the "app hidden then shown" case to the iPhone shim (B-38). · **Done when:** on a real iPhone home-screen app, switching apps from a menu brings no prompt, and from a run at most one prompt when the player continues. · **Size:** small · Bar, 2026-12-08






- [ ] **B-29 · Mic detection: gate on "stands out from the room", not on a fixed volume** · Bar, 2026-12-08: on a digital piano heard through the iPhone mic, keys must be pressed very hard before a chord counts; Matan's real piano seems fine. Goal: works for every piano, room and device with no setup. Today a chord must pass a fixed loudness (.0025) before it is judged, so quiet sources fail regardless of how clean they are. · **How:** in `analyse()` / `det` (`src/js/25-mic.js`) track the room's noise floor continuously (e.g. a slow running low percentile of frame level while no chord is played) and accept a frame when its level is a set ratio above that floor (SNR), with an absolute minimum far below today's; keep chroma level-normalised so soft and loud chords score alike; keep the .74 / .025 match rules. MIDI input skips all of this (already true). · **Done when:** `detect.js` gets soft-chord cases (the same chords at -12, -18 and -24 dB) that are accepted, while noise, wrong chords and the game's own sounds are still rejected; Bar confirms soft playing on their digital piano through the iPhone works. · **Size:** medium · Bar, 2026-12-08

- [ ] **B-30 · Mic check v2: learn the player's piano from labelled chords** · Bar, 2026-12-08: the B-10 check asks chords and "was that right?" but only nudges a threshold (.68–.74) and can only make the loudness gate stricter, so it can't help a quiet piano. Bar's intended design: the game asks for a chord ("play A minor"), the player plays it, and the game uses that sound **knowing** it is A minor; after a few chords it has tuned itself to tell the chords apart on this piano. · **How:** after B-29. 6–8 asked chords that together cover all 12 notes (e.g. C, Am, F, G, Dm, E, B♭, F♯m), each played normally and once softly, plus a few seconds of silence. Learn from them: (1) the gate from the softest real chord vs the room noise; (2) a per-note correction for how this piano + speaker + mic colour the sound (e.g. weak bass), applied to the chroma before matching, so it carries over to every chord in every key; (3) the match threshold and margin from how well the learned chords separate from their nearest rivals. End with a short free test ("play any of these") showing hits with the old vs new settings. Saved in `localStorage`, "Reset to default", safe limits so a bad check can't make wrong chords pass. Replaces the B-10 card's logic (keep its UI where it fits). Takes are kept for B-31 / M-3. · **Done when:** with generated "coloured" audio (bass cut, treble cut, quiet) the check measurably raises accepted right chords without accepting wrong ones (test in `npm test`); on Bar's digital piano, normal-strength playing is recognised after the check. · **Size:** medium to large · Bar, 2026-12-08

- [ ] **B-31 · Send us your mic data (before we have a server)** · Bar, 2026-12-08: we have no central database, so we can't see how detection does on other people's pianos. Until M-3, a button at the end of the mic check, "Copy my mic data", copies the takes as compact JSON (per take: chord asked, what was heard, scores, levels, noise floor, the learned corrections; device and browser type; **numbers only, no audio**) so testers (Bar, Matan, friends) can paste it to us; a script in `tests/` reads pasted files and prints a summary. · **Done when:** the button copies valid JSON on iPhone Safari and desktop Chrome; the script summarises two sample files. · **Size:** small · Bar, 2026-12-08


<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->














