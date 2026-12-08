# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: B-19.** Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->





- [ ] **B-13 · Faster first load: move images and piano samples out of the 2.5 MB inline script** · Found in round 1 (B-3): with the new loading screen nothing looks broken, but on a Fast 4G connection the menu still takes ~2.0 s, because everything is base64 inside one 2.5 MB `index.html` that can't be cached separately. · **How:** have `build.py` write the sprites, UI kit and samples as separate files (or one or two bundles) next to `index.html`, loaded in parallel and cached between visits; self-host the three fonts. Goes well with B-8's deploy branch and T-2 (build in CI). · **Done when:** Fast 4G first visit shows the finished menu in clearly under 2 s, and a repeat visit is near-instant (numbers in `docs/qa/qa.md`). · **Size:** medium · Claude (B-3), 2026-12-08

- [ ] **B-15 · Phone in portrait: the game area is tiny** · Found by interactive QA, round 1 (screenshot `docs/qa/shots/round-1/QA-*`): at 375×667 portrait the stage is ~210 px tall with big empty bands above and below; HUD and signs are small, and the Jazz world's title banner overlaps the stage. Today there is a "rotate your phone" hint (`#rot`). · **Decided (Bar, 2026-12-08): phones play in landscape only.** In portrait, show a clear full-screen "rotate your phone" screen (pixel-art, game palette) instead of the small game; pause a run while it shows. · **Done when:** at 320–430 px portrait the rotate screen fills the screen and nothing else shows; rotating back resumes; desktop and tablets unaffected; checked by `tests/browser/layout.js` and screenshots. · **Size:** small · Claude (QA), 2026-12-08

- [ ] **B-17 · App icon for "Add to Home Screen"** · Bar, 2026-12-08: adding the site to the iPhone home screen from Safari shows a plain "T" instead of an icon. · **How:** a pixel-art icon (for example the hero's face, or a piano key with a note) in the game's palette, crisp at small sizes; `apple-touch-icon` 180×180 PNG, favicon (32 and 16), and a small web app manifest (192 and 512 icons, `name`/`short_name` "Tavi", `display: standalone`, theme colour) so Android and desktop get it too; `apple-mobile-web-app-title` "Tavi" and full-screen launch on iOS. Icon source under `assets/`, wired in through `build/build.py` (inline or next to `index.html`; the asset check must still pass). · **Done when:** on an iPhone, Add to Home Screen shows the icon and the name "Tavi" and opens without Safari's address bar; the browser tab shows the favicon; checked on a real iPhone (real-device list in `docs/qa/qa.md`). · **Size:** small · Bar, 2026-12-08

- [ ] **B-18 · Main menu polish: alignment and a tidier info line** · Bar, 2026-12-08, on an iPhone (screenshot [iphone-menu.png](../qa/items/B-18/iphone-menu.png)). Cosmetic fixes to the main menu (hub) in `src/tavi.tpl.html`: (1) the tagline ("A piano chord adventure…") isn't centred vertically between the TAVI title and the Story button; (2) inside the Story button, "Story" and "Chapters 1 to 3" aren't aligned (with each other and within the button next to the book icon); (3) remove the line "Your browser will ask first." under the MIDI hint (the menu is already packed; no new text in its place); (4) the info line ("Today 1/40 chords · Level: Medium · Input: Auto · Tempo: Auto (80 BPM)") wraps as one sentence and breaks mid-setting ("Input:" / "Auto"): lay it out so each setting stays whole, e.g. fixed-width cells or a small grid of label/value pairs, never splitting a pair. · **Done when:** at 320, 375 and 430 px and desktop (and in landscape, given B-15) the tagline has equal space above and below, the Story texts are aligned, the browser line is gone, and no setting splits across lines; `tests/browser/layout.js` gets a check that no label/value pair wraps. · **Size:** small · Bar, 2026-12-08
