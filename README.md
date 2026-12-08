# Tavi · Piano Chord Adventure

A pixel-art piano chord adventure. Play real chords (MIDI keyboard, microphone or on-screen keys) to bring music back to the world.

**Play:** https://matanshuk.github.io/tavi-game/

## What is in the game

- **Story mode:** three chapters with a boss each (the Major Meadow, the Minor Forest, the Sus Peaks).
- **Practice worlds:** Pop, Blues and Jazz, plus remixes, each with its own chord progressions and groove.
- **Daily run** on a famous chord progression, and **Speed climb** that gets faster as you play.
- **Progression library, level test, badges, streaks** and bonus challenges.
- Four levels (Easy, Medium, Hard, Master), from three-note chords to jazz extensions in every key.
- **Three ways to play:** a MIDI keyboard, a real piano through the microphone, or on-screen keys (a tap/click piano, plus a computer-keyboard mapping).

Game data lives in the player's browser; there is no server.

## Doc map

Every doc file, what it holds and when to read it. Rules for every doc (who updates it, dates only in logs) are in [CLAUDE.md](CLAUDE.md).

| File | What it holds | Read it when |
|---|---|---|
| [README.md](README.md) | This page: what Tavi is, play link, features, doc map | You are new here |
| [CLAUDE.md](CLAUDE.md) | How we work and develop: repo map, build and test, branches and deploy, rounds, QA, agents, conventions | You are about to change anything |
| [LICENSE](LICENSE) | License of our code and original art | You want to reuse something |
| [docs/credits.md](docs/credits.md) | Third-party assets, authors, licenses, and the rule for adding more | You add or replace an asset |
| [docs/product/vision.md](docs/product/vision.md) | Why Tavi exists, for whom, goals, what makes it different, open questions | You decide direction |
| [docs/product/game-design.md](docs/product/game-design.md) | How the game works: modes, chapters, tiers, inputs, detection, streaks and badges, saved data | You change or explain game behaviour |
| [docs/product/roadmap.md](docs/product/roadmap.md) | Milestones (`M-n`): big things wanted eventually, not yet workable | You plan something bigger than a round |
| [docs/tracking/backlog.md](docs/tracking/backlog.md) | Open items (`B-n`) waiting for a round | You start a round or noticed something |
| [docs/tracking/done.md](docs/tracking/done.md) | Finished backlog items with the PR or commit | You ask "was this fixed, and how?" |
| [docs/tracking/tech-debt.md](docs/tracking/tech-debt.md) | Things that work but will cost us later (`T-n`) | You consider a refactor |
| [docs/tracking/progress.md](docs/tracking/progress.md) | One row for every change that lands, newest first | You ask "what changed, when, for whom?" |
| [docs/qa/qa.md](docs/qa/qa.md) | QA passes, newest first, and the real-device list | You prepare a deploy or check quality |
| `docs/qa/shots/` | Screenshots of QA passes, by date or round | You read a QA pass |
| `docs/qa/items/B-n/` | Screenshots and material for one backlog item | You work on that item |
