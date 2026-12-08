# Tavi · Piano Chord Adventure

A pixel-art piano chord adventure. Play real chords (MIDI keyboard, microphone or on-screen keys) to bring music back to the world.

**Play:** https://matanshuk.github.io/tavi-game/

## What is in the game

- **Story mode:** three chapters with a boss each (the Major Meadow, the Minor Forest, the Sus Peaks).
- **Practice worlds:** Pop, Blues and Jazz, plus remixes, each with its own chord progressions and groove.
- **Daily run** on a famous chord progression, and **Speed climb** that gets faster as you play.
- **Progression library, level test, badges, streaks** and bonus challenges.
- Four levels (Easy, Medium, Hard, Master), from three-note chords to jazz extensions in every key.

Game data lives in the player's browser; there is no server.

## Run and build locally

Open `index.html` in Chrome to play. To rebuild it after editing `src/tavi.tpl.html` (Python 3.10+, Node 22):

```bash
pip install -r requirements.txt     # Pillow is pinned: the build is byte-for-byte reproducible
python build/build.py               # writes index.html (~2.5 MB)
npm ci && npx playwright install chromium
npm test                            # checks + browser tests (~3 min); npm run check is the quick part
```

The repo layout, branches and deploys, tests, QA and the rules for working with Claude are in [CLAUDE.md](CLAUDE.md). The docs (product, backlog, progress log, QA) are mapped in [docs/README.md](docs/README.md).

## Asset credits and licenses

- **Piano sound:** [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, licensed **CC BY 3.0** (attribution required; the game shows it in Settings).
- **Pixel art:** generated with [PixelLab](https://pixellab.ai) for this project (characters, bosses, worlds, UI kit, effects), plus art drawn in code inside the template (painted worlds, story scenes, logo lettering).
- **Third-party free assets:** none yet. Any added later must be CC0 or explicitly allow commercial use, and must be listed here with author, link and license.

## License

Code and original art: all rights reserved by the repository owner. The repository is public only so GitHub Pages can serve the game; that does not grant reuse rights.
