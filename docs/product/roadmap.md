# Roadmap: what we want eventually, but not yet

> **What it is:** big directions that aren't ready to work on: they still need decisions, or something else has to exist first. **Nothing here is worked on directly.**
> **Who updates it:** Claude, when a big idea comes up; Bar and Matan decide.
> **When:** a new idea bigger than one round, or that still needs decisions, comes here (a concrete fix or feature goes to the [backlog](../tracking/backlog.md)); when a milestone starts or ends.
> **Entry format:** `M-n · title` with: what and why · depends on · open questions · order ("not before …"), not dates. Numbers are never reused. **Next number: Bar M-6, Matan M-1007.**
> **Starting a milestone:** answer its open questions, break it into backlog items (B-n) and do them in rounds; link the items here; each piece gets its row in [progress.md](../tracking/progress.md) when it lands. **When it's done:** mark it ✅ with the date and the items or PRs, and keep it here.

## Not started

- **M-1006 · Ear training versus: online rounds, sometimes with bots** · Matan, 2026-12-18: the ear training of B-1138 as a race (the same chord or progression for everyone, the fastest right answer gets the point), as Matan played it with friends. Decided: not on one shared screen; it waits for an online mode, where bots can fill a room when there are not enough players. · **Depends on:** accounts (Supabase) and a realtime channel for rooms. · **Open questions:** matchmaking or invite links, how bots answer (speed and accuracy per level), rewards, Premium or free. · **Not before:** B-1138 has been used for a while.


### M-2 · Multiplayer
- **Preview built (Matan, 2026-12-22), only for admins:** B-1143 (challenge link) and B-1144 (live race, automatic opponents).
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

### M-3 · Detection data from many players (central store)
- **What and why:** Bar, 2026-12-08: pianos (real, digital), speakers, rooms and phones differ, so detection tuned on one setup fails on another. **Today there is no central database**: Tavi is a static page with no server, so nothing a player does reaches us. With the mic check (B-10, B-30) each player produces labelled takes (chord asked, what was heard, scores, loudness, "was it right?"). Collecting those from many players shows where detection fails and lets us pick defaults that suit most setups. B-31 is the stop-gap (testers copy their data by hand).
- **Depends on:** B-30 (good labelled takes); a small always-on store (a free-tier database or form endpoint; could be shared with M-1, but doesn't need accounts).
- **Open questions:**
  - **Decided (Bar, 2026-12-08): numbers only, no audio.** Piano sounds can be found in public recordings, so players' audio adds little and is personal data. Note: public recordings are clean studio sound; what varies per player is the phone mic, speaker and room, which the numbers (levels, noise floor, learned corrections, device type) still capture. For our own offline tests we record our own pianos (Bar's, Matan's).
  - **Idea to revisit (Bar, 2026-12-08):** home videos of people playing covers on YouTube are recorded on phones in real rooms, on many kinds of pianos — close to what our players have. They could serve as a large test set for detection (does it hear the right chords in a known song?). Not explored yet; check copyright and terms of use before using any.
  - Consent: opt-in, a clear note on what is sent; no personal data, no IDs that track a person (children may play).
  - Where to store it and what it costs.
  - How we use it: a script that suggests defaults per device type and flags chords that are often confused.
- **Order:** after B-30; independent of M-1 and M-2.

### M-1003 · Daily quests with a reward box
- **What and why:** Matan, 2026-12-17 (retention review, Duolingo): three small daily tasks (play 20 chords, 3 stars on a stage, drill a weak chord) that open a box when all are done; brings players back every day and adds variety.
- **Preview built (Matan, 2026-12-22), only for admins:** B-1141.
- **Depends on:** M-1002 (what a box holds).
- **Order:** with or after M-1002.

### M-1004 · Reminders outside the game ("your streak is in danger")
- **What and why:** Matan, 2026-12-17: Duolingo's first big win was the streak-saver notification. On the web this needs Web Push, which iPhone allows only for a site added to the home screen (B-1113), a push subscription saved in Supabase and a scheduled job that sends; email for signed-in players is the other channel. Rule from Duolingo: few messages, or players turn them off for good.
- **Depends on:** B-1113 (installed on the home screen), real players.
- **Order:** after B-1113 and once there are daily players.

### M-1005 · Weekly league (leaderboard)
- **What and why:** Matan, 2026-12-17: Duolingo's strongest lever (+17% learning time, 3x highly engaged learners): weekly groups ranked by XP, the top move up a league.
- **Preview built (Matan, 2026-12-22), only for admins:** B-1145.
- **Depends on:** a few hundred weekly active players (a league of 3 is empty); M-1001 XP; accounts.
- **Order:** not before there are a few hundred weekly players.

### M-1002 · Skin shop, game coins and reward boxes
- **What and why:** Matan, 2026-12-15: players buy game coins with real money and spend them on skins; coins are also earned by playing; reward boxes (which also hold streak freezes, replacing the dropped B-1103) are earned in the game, like Brawl Stars' Starr Drops and pass. More income on top of Premium.
- **Preview built (Matan, 2026-12-22), only for admins:** B-1142 (shop and coins; packs are a test button without payment). Before players see it: his legal review, then `META_LIVE` and `meta_live()`.
- **Decided so far:** skins cost a fixed coin price, never random; boxes are earned by playing or come with Premium and are never sold for money (paid random boxes are banned in Belgium for all ages, need published odds in the app stores, and were behind the FTC's 2025 settlement with HoYoverse; the audience includes children). Premium works like a pass: more boxes and rewards.
- **Depends on:** real players first (Matan and Claude agreed: build after a few hundred active players); B-1093 Premium; art for many skins (PixelLab); M-1001 XP, decided together.
- **Open questions:**
  - Coin packs and prices: show the real-money value next to coin prices and sell packs that match skin prices (no forced leftovers), as EU consumer authorities ask for virtual currencies.
  - The wallet lives on the server (Supabase), bought through Paddle one-time products; refunds of coins already spent.
  - How many coins playing earns, what a box can hold, which skins first (hero, party, piano).
  - Parent controls or limits for young players.
- **Order:** not before the game has a few hundred active players.

### M-4 · Tavi as an app (App Store / Google Play)
- **What and why:** Bar, 2026-12-08: eventually ship Tavi as an installable app, not only a web page. Among other things it solves rotation: an app can lock the screen to landscape during a stage and portrait in menus, which a website can't do on an iPhone (B-32 only reduces how often players must turn the phone).
- **Depends on:** nothing technical; a good time is once the game is stable and has players.
- **Open questions:** (early stage, not explored yet)
  - How: wrap the web game (e.g. Capacitor) or rebuild natively.
  - What else it could fix: reliable mic and audio on iPhone, MIDI keyboards on iPhone (Safari has no Web MIDI), offline play, push reminders for streaks.
  - Cost: developer accounts, store review, keeping web and app in step.
- **Order:** not soon; after the game is stable.


## In progress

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
- **Now in progress:** [B-1074](../tracking/done.md) (sign in, merge, background save) and [B-1077](../tracking/done.md) (privacy note, delete my cloud data). Settings (`opt`) are not synced, only progress and chord stats.

### M-5 · A central backend (like the math app)
- **What and why:** Bar, 2026-12-08: Tavi has no server, so we can't see whether anyone plays, where players stop, or how detection does on their pianos. Bar's math app already uses **Supabase** (hosted Postgres with built-in sign-in, free tier) behind a static site. One such backend would serve several needs at once: usage numbers (visits, runs started and finished, where players drop off; anonymous), detection data (M-3), and later accounts and cloud progress (M-1).
- **Depends on:** nothing; it's the base for M-1 and M-3.
- **Open questions:**
  - Same provider as the math app (Supabase) to reuse what Bar knows, or something else.
  - What we count, with no personal data and children in mind; a short privacy note.
  - Who owns the account (Bar or Matan) and its keys (never committed, per CLAUDE.md).
- **Order:** before M-1 and M-3; can start small (usage counts only).
- **Now in progress:** [B-1075](../tracking/done.md) (play statistics), [B-1076](../tracking/done.md) (admin screen) and the database in `db/schema.sql`; the Supabase project itself and the keys in `src/js/17-cloud.js` come from Matan.


## Done

(none)

- **M-1001 · XP and rewards for harder settings** · Matan and Bar, brainstorm 2026-12-09; Matan, 2026-12-10: decide together with cosmetics and rewards. · Harder settings (difficulty, tempo) should earn more: XP, better drop rates. The game has no XP today, so this needs a design (what XP buys, levels, how it shows) before backlog items.
