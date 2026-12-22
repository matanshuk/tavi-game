# Credits and asset licenses

> **What it is:** who made the third-party assets Tavi uses, and under which license. The license of our own code and art is in [LICENSE](../LICENSE).
> **Who updates it:** Claude. **When:** whenever an asset from someone else is added or replaced.
> **Entry format:** one bullet per asset kind: what it is, author, link, license.

## Credits

- **Piano sound:** [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed **CC BY 3.0** (attribution required; the game shows it in Settings).
- **AI chord detection (B-1048):** [Basic Pitch](https://github.com/spotify/basic-pitch-ts) model by Spotify and [TensorFlow.js](https://github.com/tensorflow/tfjs) 3.21 (core, converter, wasm backend) by Google, both **Apache-2.0**; files in `assets/ai/`, bundled into `tavi-ai.js`.
- **Fonts:** [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), [Silkscreen](https://fonts.google.com/specimen/Silkscreen) and [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), licensed **SIL Open Font License 1.1** (free for commercial use; the fonts are not sold on their own). The digits (and Z) of Pixelify Sans are redrawn by us (`build/fix-digits.py`), under the same license. Self-hosted as woff2 files from the npm packages `@fontsource/press-start-2p`, `@fontsource/silkscreen`, `@fontsource/pixelify-sans` (copies in `assets/fonts/`, published in `fonts/`).
- **Pixel art:** generated with [PixelLab](https://pixellab.ai) for this project (characters, bosses and their attacks, the Giant Bell's holder, worlds, UI kit, effects), plus art drawn in code inside the template (painted worlds, story scenes, logo lettering and small effects such as sparks, glows and static noise).

## Rule for third-party assets

**Third-party free assets: none yet.** Any added later must be CC0 or explicitly allow commercial use, and must be listed here with author, link and license.
