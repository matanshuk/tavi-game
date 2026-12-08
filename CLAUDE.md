# Notes for Claude sessions

Read [WORKFLOW.md](WORKFLOW.md): it is how we work on this repo. The short version:

- This repo is the single source of truth for the game. There is one version only: the one built here and served at https://matanshuk.github.io/tavi-game/.
- Edit `src/tavi.tpl.html` (and `assets/`, `build.py`, `tools/`), never `index.html` directly. Run `python build.py` with the pinned Pillow from `requirements.txt`, then commit source + `index.html` together.
- New art: put the PNGs under `assets/` and reference them in `build.py`. Never commit tokens or API keys (PixelLab, Gemini).
- Ideas and small fixes go into `docs/backlog.md` as numbered items (B-n) and are done in rounds. A remark or a question ("I noticed…", "did you fix…?") means log it or answer it, not start working, unless asked to do it now.
- Things that work but will cost us later go into `docs/tech-debt.md` (T-n). Suggest them at a good moment; don't do them unasked.
- Run `npm test` (data check + Playwright smoke test) before pushing; it must print "data ok" and "no page errors". New kinds of game data get a rule in `tests/check-data.js`.
- After a round with visible changes, run a QA pass in a background agent (Sonnet) and write the findings and the real-device list in `docs/QA.md`.
- Give every agent a model on purpose (Opus / Sonnet / Haiku, see WORKFLOW.md section 5), at most 2–3 agents at once, and never two agents editing `src/tavi.tpl.html` at the same time.
- When we agree on something new about how we work, update WORKFLOW.md in the same change.
- Game UI text is English.
