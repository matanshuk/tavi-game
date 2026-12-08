# Notes for Claude sessions

Read [docs/process/workflow.md](docs/process/workflow.md): it is how we work on this repo. The short version:

- This repo is the single source of truth for the game. There is one version only: the one built here and served at https://matanshuk.github.io/tavi-game/.
- Edit `src/tavi.tpl.html` (and `assets/`, `build/`), never `index.html` directly. Run `python build/build.py` with the pinned Pillow from `requirements.txt`, then commit source + `index.html` together.
- New art: put the PNGs under `assets/` and reference them in `build.py`. Never commit tokens or API keys (PixelLab, Gemini).
- Work on `dev` (push small changes there; PRs target `dev`). `main` is the live site: never push to it by hand; go live with `npm run deploy` from `dev` (end of a round, or a live-site fix).
- Small changes (docs, text, data, a small known-cause fix) go straight to `dev` after `npm test` and `git pull --rebase`; rounds and bigger or riskier changes (detection, audio, build, CI, new screens or modes, refactors) go through a branch and PR. Details: docs/process/workflow.md section 2.
- Every bug fix, feature, refactor or other change adds a row at the top of `docs/tracking/progress.md` in the same commit: date and hour (Israel time, `node -e "console.log(new Date().toLocaleString('sv-SE',{timeZone:'Asia/Jerusalem'}).slice(0,16))"`; plain `date` gets the time zone wrong on Windows), type, what, who asked (Bar / Matan, not Claude), commit/PR/B-n.
- Ideas and small fixes go into `docs/tracking/backlog.md` as numbered items (B-n) and are done in rounds. A remark or a question ("I noticed…", "did you fix…?") means log it or answer it, not start working, unless asked to do it now.
- Big things wanted eventually but not ready (need decisions or a server first) go into `docs/product/roadmap.md` as milestones (M-n), not the backlog. Don't work on a milestone directly; when we start one, break it into backlog items.
- Do mini refactors as you go: tidy only the code a change already touches, with no behaviour change, and give it a `refactor` row in docs/tracking/progress.md. The big split of the game file (T-1) is an option to suggest at the right moment, not something to start.
- QA cares most about loading time, smoothness, and text fitting its box with padding; write the numbers and findings in docs/qa/qa.md.
- Things that work but will cost us later go into `docs/tracking/tech-debt.md` (T-n). Suggest them at a good moment; don't do them unasked.
- Run `npm test` (data check + Playwright smoke test) before pushing; it must print "data ok" and "no page errors". New kinds of game data get a rule in `tests/checks/check-data.js`.
- QA has two kinds (docs/process/workflow.md section 4): automated checks in `npm test` as much as possible (no tokens; anything interactive QA finds that a script could catch becomes a script), and now and then an interactive QA agent (Sonnet) that covers what changed plus 2–3 randomly picked focus areas, findings in `docs/qa/qa.md`.
- Tokens are the bottleneck: Sonnet is the default for real work, Haiku for mechanical work, Opus only after Sonnet failed or for a hard design decision (say why). At most 2–3 agents at once, never two editing `src/tavi.tpl.html` at the same time, and no agent for a tiny edit.
- When we agree on something new about how we work, update docs/process/workflow.md in the same change.
- Game UI text is English.
