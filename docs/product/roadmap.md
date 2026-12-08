# Roadmap: what we want eventually, but not yet

> **What it is:** big directions that aren't ready to work on: they still need decisions, or something else has to exist first. **Nothing here is worked on directly.**
> **Who updates it:** Claude, when a big idea comes up; Bar and Matan decide.
> **When:** a new idea bigger than one round, or that still needs decisions, comes here (a concrete fix or feature goes to the [backlog](../tracking/backlog.md)); when a milestone starts or ends.
> **Entry format:** `M-n · title` with: what and why · depends on · open questions · order ("not before …"), not dates. Numbers are never reused. **Next number: M-4.**
> **Starting a milestone:** answer its open questions, break it into backlog items (B-n) and do them in rounds; link the items here; each piece gets its row in [progress.md](../tracking/progress.md) when it lands. **When it's done:** mark it ✅ with the date and the items or PRs, and keep it here.

## Not started

### M-1 · Accounts: sign in with Google, progress saved in the cloud
- **What and why:** players sign in with Google, and their progress (chapters and stars, streaks, badges, chord stats, settings) is saved to their account. Then it follows them between phone and computer, and isn't lost when the browser's storage is cleared. It's also the base for M-2.
- **Depends on:** a server. Today Tavi has none: everything is in the player's browser (`localStorage`: `tavi-ch1`, `tavi-ch1-prog`, `tavi-stats`) and the site is a static page on GitHub Pages.
- **Open questions:**
  - Which backend? Supabase (auth + database, already used in Bar's math app) is the obvious candidate.
  - Does the game still work without signing in? (Probably yes: play as a guest and sign in to save.)
  - What happens to progress a player already has in their browser when they first sign in: upload it, merge it with the account, ask?
  - Offline play: keep saving locally and sync later?
  - Hosting: stay on GitHub Pages and call the backend from the page, or move to a host with a build step (related to [T-2](../tracking/tech-debt.md))?
  - Privacy: what we store about players, a privacy note, and whether children play (age rules for accounts).
- **Order:** first of the two.

### M-2 · Multiplayer
- **What and why:** playing with or against other people, to make practice social and give a reason to come back.
- **Depends on:** M-1 (accounts and a server).
- **Open questions:**
  - What kind? Options, roughly from easiest to hardest:
    - leaderboards (daily run, speed climb);
    - asynchronous challenges ("beat my score on this progression");
    - live races where both players play the same chords at the same time;
    - playing together, like a band with each player on their own part.
  - For live play: how to keep timing fair when players have different network delays and different input delays (microphone vs MIDI vs on-screen keys).
  - Matching players: friends only (invite link), or strangers by level?
  - Cheating: on-screen keys and MIDI are easier than the microphone; do scores from different inputs go on the same leaderboard?
- **Order:** not before M-1 is done.

### M-3 · Detection stats from many players
- **What and why:** Bar, 2026-12-08: pianos, rooms, phones and playing styles differ, so one fixed detection threshold won't suit everyone. With the mic check (B-10) each player already produces labelled takes (chord asked, what was heard, similarity and loudness, "was it right?"). Sending those numbers from many players lets us see where detection fails and pick better defaults.
- **Depends on:** B-10 (the mic check that produces the takes); a small server or analytics store (could be shared with M-1, but doesn't need accounts).
- **Open questions:**
  - Consent: opt-in only, with a clear note; never audio, only numbers (chroma, loudness, scores, device type).
  - Where to store it and what it costs (a free tier: a simple database or form endpoint).
  - Children may play: no personal data, no IDs that track a person.
  - How we read the data: a script that suggests thresholds per device type.
- **Order:** after B-10; independent of M-1 and M-2.

## In progress

(none)

## Done

(none)
