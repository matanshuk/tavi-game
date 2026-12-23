# Game design

> **What it is:** how the game works today, in plain words, built from the game's data tables in `src/js/35-data.js` (`TIERS`, `CHAPTERS`, `PWORLDS`, `FAMOUS`, `SPEED_LV`, `PLACE`) and `src/js/40-game.js` (`BADGES`). Why it exists and for whom: [vision.md](vision.md).
> **Who updates it:** Claude.
> **When:** in the same change as any change to the things below. When this file is wrong, the code wins; fix this file.
> **Entry format:** one section per topic, tables for lists. Gaps go under "Open questions" at the bottom.

## Modes

| Mode | What it is |
|---|---|
| **Story** | Three chapters, each a few stages of chord signs ending in a boss fight. Each chapter has three stage-sets (what it teaches is in the table below) and no side challenges. Stars (up to 3) are saved per chapter and level: no mistakes in the run = 3 stars, 1-2 mistakes = 2, 3 or more = 1. Hearts: the stages on the way give 3 hearts (Easy: 5), the boss fight gives 5; a missed sign always costs a heart, a flower too. **In the current build every stage and boss is open from the start** (no unlocking on the story map; it used to say so on the screen). **The story map is a world map:** one winding road through the 7 chapter worlds, each painted in its own look, with a gate after each boss (closed until that chapter's boss is beaten, open after), clouds over the worlds not reached yet (a tap on them says what hides there and offers "Visit anyway"), the hero marking where the player is (the map scrolls there on open), and small music decorations beside the road (notes carved on stones, instruments on the grass, records as stepping stones, bells swinging on trees, notes fluttering like butterflies, a cello stuck in the ground). |
| **Practice worlds** | Free play in nine themed worlds with their own progressions and groove (table below). |
| **Daily run** | One famous progression a day, 3 hearts. A daily goal (chords per day, default 40) feeds the streak. |
| **Speed climb** | Chords from a pool that widens with the level (`triads`, `all keys + 7ths`, `jazz 7ths`, `extended chords`, `IMPOSSIBLE`); every 4 right chords the tempo goes up by 4 BPM. |
| **Progression library** | The 12 famous progressions (below), playable one by one. |
| **Level test** | 12 chords, from beginner triads to 7ths, an inversion and a diminished chord (`C G Am F Dm E G7 Cmaj7 Dm7 C/E Bdim A7`); places a new player. Can be retaken from Settings ("Ask my level again"). |

## Levels (tiers)

| Level | What it is | BPM |
|---|---|---|
| Easy | Three-note chords, slow | 70 |
| Medium | More chords, a bit faster | 80 |
| Hard | All 12 keys, 7ths, fast, no hints (a progression is moved to a random key) | 104 |
| Master | Jazz chords (9, 6, add9) in every key, very fast; progressions are coloured. Unlocked by progress (badge *Maestro*) | 124 |

Easy and Medium use simplified chords; Hard moves progressions to other keys; Master also upgrades the chords.

## Story chapters

| Chapter | World | Boss | What it teaches (Easy / Medium / Hard) |
|---|---|---|---|
| 1 · The Major Meadow | meadow | The Broken Metronome | C F G · with Am Dm Em · 7ths and inversions |
| 2 · The Minor Forest | forest | The Echo Willow | Am Dm Em · minor and major together · minor 7ths and inversions |
| 3 · The Sus Peaks | peaks | The Giant Bell | Csus4 to C · sus2 and sus4 · 7sus4 and inversions |
| 4 · The Sevenths City | city | The Stuck Jukebox | G7 to C · G7 C7 D7, each going home · ii-V-I with m7 and maj7, inversions |
| 5 · The Diminished Swamp | swamp | Dimi's Shadow | Bdim to C · dim chords that step up to the next chord · dim7 and m7b5, inversions |
| 6 · The Crystal Isles | isles | The Crystal Prism | C, Caug, F · aug chords that grow into the next chord · aug in every key, C Caug C6 C7 F, E+ to Am |
| 7 · The Noise Volcano | volcano | Static | Everything you learned · mixed progressions in three keys · every chord type in every key |

Chapter 4 details: Easy keeps plain dominant 7ths (G7, C7, D7, root position) from this chapter on; chapters 1 to 3 and practice still strip 7ths on Easy. After stage 1, Seve (the flying 7) is stuck in a power pole: he plays a 7th and the player answers with the chord it pulls to; each right answer snaps a cable. Then Dimi cuts the power (scene), and Seve joins: from then on a 7th that resolves home hits twice. The city is dark until the colour meter (NEON) fills. The boss loops a stuck 7th: records fly low and neon signs fall; after 3 defends the core opens and the player finishes the song on the beat (7th, then home); the last phase asks for ii V I. The full script is in [story-ch4-7.md](story-ch4-7.md).

Chapter 5 details: a dim sign is a stone that sinks into the mud as it comes (the sign goes down with it): play the dim chord, then the chord a half step up (Bdim to C, G#dim to Am; with m7b5 the step is up a fourth to its dominant, Bm7b5 to E7), before it is gone; a sign that sinks unplayed is a miss ("It sank!"). A resolved pair pays double like a 7th going home. The swamp is dark and murky, with eyes blinking in the trees, until the FIREFLIES meter fills and fireflies light up. Seve and the magnets are already with the player; Mino fights with them. The boss, Dimi's Shadow, is a huge shadow with tree-long claws (swinging claws, dark wisps) holding up little Dimi at its feet: after the defends the core opens and the player plays the sequence on the beat; every dim chord freezes the shadow and the step up lands it. Each phase the shadow slides and the signs shift by three keys (Medium and Hard; Easy keeps the key), which suits a diminished chord because it is symmetric. Dimi joins after the boss: from chapter 6 on the party includes him and every diminished chord (dim, dim7, m7b5) calls his shadow claws. The full script is in [story-ch4-7.md](story-ch4-7.md).

Chapter 6 details: an aug sign is a crystal that grows a bridge over a gap (the sus-peaks gap code): play it, then the chord it grows into (up a fourth: Caug to F, Gaug to C, Daug to G, Eaug to Am; on Hard also in place into its 6th or 7th, the line cliche C Caug C6 C7); the next chord lands the bridge with a ping, a wrong chord cracks it and it stays dull. The isles are a dim twilight until the SHINE meter fills, then sparkles and light shafts appear. After stage 1 Auggie is stuck as three reflections in a tall crystal: each plays a chord (heard and shown on a sign), the real one glows steady and the reflections flicker; the player copies the real one's chord (Easy Caug, Gaug, C; Medium Caug, Eaug, Am; Hard Caug, C6, C7) and the reflections fade. Auggie then joins (from chapter 7 the party includes him from the start): every aug chord calls his spiral beam. The boss, the Crystal Prism, is a giant turning crystal that splits every sound into three: each attack (rainbow swipe, split note) and each step of the core sequence shows its sign three times, stacked, with two fake names (the true one is solid, the fakes ghosted; fakes never share the notes of the true chord). From phase 3 on Hard the three copies look alike (all show a question mark) and the true chord sounds when its copies appear; with the microphone the game stays silent, so the copies then keep their different names. The full script is in [story-ch4-7.md](story-ch4-7.md).

Chapter 7 details (the finale, script in [story-ch4-7.md](story-ch4-7.md#chapter-7-the-noise-volcano)): the whole orchestra is in the party (Mino, Dimi, Auggie on the ground, Seve and the magnets in the air), and every chord quality calls its own friend. The three stages are grey copies of the lands the kid healed: stage 1 the grey meadow and forest (major and minor), stage 2 the grey peaks and city (sus and sevenths), stage 3 the grey swamp and isles (dim and aug). Each land is drawn desaturated with static noise and regains its colour as the HARMONY meter fills (a hit still splashes colour from the spot); halfway through a stage the scene changes to its second land with a burst of static. In stage 1 Static warps the tempo a little with every sign (about 9 percent either way); after stage 1 the healed bosses come back (Metronome, Willow, Bell, Jukebox), the Metronome steadies the beat for good (a small Metronome ticks in the corner and the beat bar shows from stage 2) and the warp stops. The boss, **Static** (the Conductor frozen on the chord before the end, drawn in code on the volcano), has one phase per pair of lands: 1 the beat swings faster and slower before each count-in, 2 call and answer (he plays his phrase, the player echoes it, like the willow), 3 hold and land (a chord that wants home is held, the next one lands it), 4 shaky and growing chords (signs shake, aug signs swell). Easy plays the first 2 phases, Medium 3, Hard all 4; the chords he throws come from the pair of lands of his phase. From phase 2 on, noise may cover half of a sign while it is far away (it clears for the last second and flickers). On the first miss of the fight he says "HA! A wrong note! Everyone heard!" and the kid answers "So what? I keep playing." The finisher: Static holds G7 (a four-beat count-in), the player plays C on the beat, and the whole orchestra plays the fortissimo together. The story ends with Static healed, the epilogue back in the kid's room and a clear "The End, thank you for playing" card, then the results and the way back to the menu. Finishing it earns the *Storyteller* badge.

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

The daily goal is a number of chords a day (default 40). A streak counts days the goal was met; **it forgives one missed day** (the streak buddy freezes) and goes out after two missed days in a row. Badges: First chord · 100 chords · 1,000 chords · On fire (combo 25) · Unstoppable (combo 50) · Clean run (16+ chords, no mistakes) · 3-day streak · 7-day streak · Every key (all 12 roots) · Jazz hands (25 chords with 7ths or more) · Fast fingers (120 BPM in Speed climb) · Lightning (150 BPM) · Hard worker (3 stars on a Hard run) · Maestro (unlock Master) · Storyteller (finish chapter 7, the ending) · Star collector (3 stars on chapters 1 to 7).

## The new layer (preview, admins only)

Off for players until `META_LIVE` (page) and `meta_live()` (server) are both true. An admin turns it on with **New: off / on** on the main menu.

- **XP:** 1 / 1.5 / 2 / 2.5 per right chord (Easy to Master) times the tempo (0.8 to 1.5); a stage 20, a boss 50, the first 3 stars 20. The same stage again on one day pays 100 / 50 / 25%. Level n to n+1 costs 60 + 20(n-1) XP and pays 50 coins.
- **Quests and box:** three a day, one swap, 20 XP each; all three open a box with 20 to 40 coins, 12% a streak freeze (up to 3 kept), 8% a look. Premium has a second box a day.
- **Shop:** hero looks 150 to 600 coins, note effects 300 and 600; one item a day is 20% off. One look comes only from a box, one only from bringing a friend.
- **Duel:** two heroes face each other, both get the same chords, each on their own level. Every right chord hits the other hero. Playing fast hits harder, every 5th in a row is a heavy hit (double), and whoever is nearly out hits harder too, so it stays open to the end. No health left = K.O.; after 60 seconds the healthier one wins. A wrong chord costs only time. A harder level and the mic hit a bit harder, so players of different levels can meet. By link at any time, live in a room, or with whoever is searching; an automatic opponent joins when nobody does, and its strength follows the player (about 6 wins in 10). Numbers: `DUEL` in `src/js/36-meta.js`.
- **Attacks of the looks:** every hero look attacks in its own way (ice, leaves, moon, light, bats, hearts). It only looks different: speed and damage are the same for everybody, so nothing bought helps to win.
- **Little text (Matan):** these screens explain themselves by pictures: no sentences under titles, no hints. The one text kept behind a "?" is what the box can hold. The same goes for Practice, Free practice, Ear training and Challenges. No phone emoji anywhere: small pictures are pixel art (`pxIcon`).
- **League:** weekly, up to 15 in a group, the top 3 move up, nobody moves down; leaving is one tap.

## Saved data

Everything lives in the player's browser (`localStorage`); there is no server.

| Key | What |
|---|---|
| `tavi-ch1` | Settings: input, level, hints, tempo, mute, onboarding done, daily goal |
| `tavi-ch1-prog` | Progress: chapter stars, badges, daily log, streak, library |
| `tavi-stats` | Per-chord right and wrong counts (weak-chord practice) |
| `tavi-free` | The last free-practice choices |
| `tavi-sk` | Test-only flag: automated browsers skip the streak screen unless it is set |

## Open questions

- Unlocking stages in order (and when Master unlocks): **not now** (Bar, 2026-12-08). While the game is in development every stage stays open; decide before sharing it widely.

- Scoring: how points, combos and stars are earned is not written down here (stars per stage and the score formula need reading the run code).
- Exactly when the Master level unlocks (the *Maestro* badge says "unlock the Master level"), and what the three level groups of the practice worlds (0, 1, 2) unlock.
- The beat and timing rules: how signs are timed to the beat, and the allowed early or late window per level.
- Stage counts per chapter and what separates stages within a chapter.
- Detection details beyond the one paragraph above (noise handling, inversions): see the open items in the backlog.

### Discussion: backing music while playing with the microphone (Bar and Matan to decide)
- **The problem:** with the mic as input, the phone's or computer's speaker plays the game's music into the same mic that listens for chords. Today the backing music is **off in mic mode** (only a soft tick), because in a round-3 test the drums alone made the detector fire often and pushed false chords over the match bar. But a run with no music feels empty, and Bar heard it as "the music is very quiet". With headphones there's no problem, and with MIDI or on-screen keys the music plays normally.
- **The trade-off:** louder music = better experience but more missed and false chords; no music = reliable detection but a flat experience.
- **Ideas to weigh:**
  1. Keep it off in mic mode (today).
  2. A "Music with mic" switch, off by default, with a note that recognition may suffer; on automatically when headphones are detected, if the browser can tell.
  3. Mic-safe music: quiet, no drums or hi-hats, only notes of the chord currently asked (so leaking into the mic can't make a *wrong* chord), and ducking (fading out) when a sign is near.
  4. Echo cancellation: ask the browser to cancel its own output from the mic (`echoCancellation`); needs testing per device, and on some phones it also damages the piano sound.
  5. Subtract what we play: the game knows exactly which notes it is playing, so the detector can ignore them or lower their weight.
- **Before deciding:** measure each idea with the detection tests (false chords and missed chords with music on), and try it on a real phone with speakers.

