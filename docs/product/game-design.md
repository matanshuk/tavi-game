# Game design

> **What this is:** how the game works today, in plain words, built from the game's data tables in `src/tavi.tpl.html` (`TIERS`, `CHAPTERS`, `PWORLDS`, `FAMOUS`, `BADGES`, `BONUS`, `SPEED_LV`, `PLACE`) and the README. **Who updates it:** Claude, in the same change as any change to the things below. **When it is wrong, the code wins**; fix this file. Gaps are listed as open questions at the bottom.

## Modes

| Mode | What it is |
|---|---|
| **Story** | Three chapters, each a few stages of chord signs ending in a boss fight. Each chapter has three stage-sets (what it teaches is in the table below) and **bonus challenges**. Stars (up to 3) are saved per chapter and level. |
| **Practice worlds** | Free play in nine themed worlds with their own progressions and groove (table below). |
| **Daily run** | One famous progression a day, 3 hearts. A daily goal (chords per day, default 40) feeds the streak. |
| **Speed climb** | Chords from a pool that widens with the level (`triads`, `all keys + 7ths`, `jazz 7ths`, `extended chords`, `IMPOSSIBLE`); every 4 right chords the tempo goes up by 4 BPM. |
| **Progression library** | The 12 famous progressions (below), playable one by one. |
| **Level test** | 12 chords, from beginner triads to 7ths, an inversion and a diminished chord (`C G Am F Dm E G7 Cmaj7 Dm7 C/E Bdim A7`); places a new player. Can be retaken from Settings ("Ask my level again"). |
| **Bonus challenges** | In every chapter, one star each: *Clean run* (12 chords, one heart), *Up-tempo* (16 chords, 20% faster, 3 hearts), *Boss, one heart* (beat the boss without a single hit). |

## Levels (tiers)

| Level | What it is | BPM |
|---|---|---|
| Easy | Three-note chords, slow | 70 |
| Medium | More chords, a bit faster | 80 |
| Hard | All 12 keys, 7ths, m7b5, dim7, fast, no hints (a progression is moved to a random key) | 104 |
| Master | Jazz chords (9, 6, add9) in every key, very fast; progressions are coloured. Unlocked by progress (badge *Maestro*) | 124 |

Easy and Medium use simplified chords; Hard moves progressions to other keys; Master also upgrades the chords.

## Story chapters

| Chapter | World | Boss | What it teaches (Easy / Medium / Hard) |
|---|---|---|---|
| 1 · The Major Meadow | meadow | The Broken Metronome | C F G · with Am Dm Em · 7ths and inversions |
| 2 · The Minor Forest | forest | The Echo Willow | Am Dm Em · minor and major together · minor 7ths and inversions |
| 3 · The Sus Peaks | peaks | The Giant Bell | Csus4 to C · sus2 and sus4 · 7sus4 and inversions |

A boss has 6 HP (scaled by level), phases and a sequence the player must play; harder levels shorten the timing window, speed it up and make parts fade.

## Practice worlds

| World | Style | Level group |
|---|---|---|
| Pop Festival, Bayou Dawn, Rooftop Sunset | four-chord pop, folk and country, slow ballads | 0 |
| Blues Street, Festival Midnight, City Bayou | 12-bar blues in 7ths, minor-key pop, soul and gospel with 7ths | 1 |
| Jazz Rooftop, Ember Rooftops, Storm Bayou | ii-V-I in every key, neo-soul, minor jazz (m7b5, dim7) | 2 |

## Famous progressions (daily run and library)

The Pop Axis · The 50s Progression · The Sad Axis · The Canon · The Andalusian Walk · Jazz ii-V-I · The 12-Bar Blues · The Major-Minor Twist · The Rise and Fall · The Royal Road · The Dorian Groove · The Turnaround. Each lists a few songs it is heard in; chords only, no melodies.

## Inputs

- **Microphone:** the game listens to a real piano. After a moment of quiet calibration it compares what it hears with the chord asked and shows "Hearing: <chord>"; a match needs a similarity of at least 0.74 and no other chord clearly better. Tested with generated piano audio (`tests/browser/detect.js`); known limits are in the backlog.
- **MIDI keyboard:** Web MIDI (Chrome; not in sandboxed previews).
- **On-screen keys:** a piano on the screen, for phones and desktops.
- **Hints** (chord names and keys) are on by default and off on Hard and Master.

## Streaks, goals and badges

The daily goal is a number of chords a day (default 40). A streak counts days the goal was met; **it forgives one missed day** (the streak buddy freezes) and goes out after two missed days in a row. Badges: First chord · 100 chords · 1,000 chords · On fire (combo 25) · Unstoppable (combo 50) · Clean run (16+ chords, no mistakes) · 3-day streak · 7-day streak · Every key (all 12 roots) · Jazz hands (25 chords with 7ths or more) · Fast fingers (120 BPM in Speed climb) · Lightning (150 BPM) · Hard worker (3 stars on a Hard run) · Maestro (unlock Master) · Storyteller (finish chapter 3) · Star collector (3 stars on chapters 1 to 3).

## Saved data

Everything lives in the player's browser (`localStorage`); there is no server.

| Key | What |
|---|---|
| `tavi-ch1` | Settings: input, level, hints, tempo, mute, onboarding done, daily goal |
| `tavi-ch1-prog` | Progress: chapter stars, badges, daily log, streak, library |
| `tavi-stats` | Per-chord right and wrong counts (weak-chord practice) |
| `tavi-free` | The last free-practice choices |
| `tavi-sk` | Test-only flag: automated browsers skip the streak screen unless it is set |

## Build placeholders

`build/build.py` fills four placeholders in the template: `/*IMAGES*/` (sprites, webp), `/*META*/` (frame sizes and bounding boxes), `/*UI*/` (UI kit png), `/*SMP*/` (piano samples). Everything else in the template is hand-written code. The repo map is in [CLAUDE.md](../../CLAUDE.md).

## Open questions

- Scoring: how points, combos and stars are earned is not written down here (stars per stage and the score formula need reading the run code).
- Exactly when the Master level unlocks (the *Maestro* badge says "unlock the Master level"), and what the three level groups of the practice worlds (0, 1, 2) unlock.
- The beat and timing rules: how signs are timed to the beat, and the allowed early or late window per level.
- Stage counts per chapter and what separates stages within a chapter.
- Detection details beyond the one paragraph above (noise handling, inversions): see the open items in the backlog.
