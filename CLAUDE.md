# Notes for Claude sessions

- This repo is the single source of truth for the game. There is one version only: the one built here and served at https://matanshuk.github.io/tavi-game/.
- Edit `src/tavi.tpl.html` (and `assets/`, `build.py`, `tools/`), never `index.html` directly. Run `python build.py`, then commit source + `index.html` together.
- New art: put the PNGs under `assets/` and reference them in `build.py`. Never commit tokens or API keys (PixelLab, Gemini).
- Run `npm test` (Playwright smoke test) before pushing; it must print "no page errors".
- Game UI text is English.
