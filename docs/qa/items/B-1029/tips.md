# B-1029: the tips and when each shows

A tip shows the first time its thing appears, or again while the player is struggling in that chapter (they lost a story run there; cleared when they win a stage or the boss). Seen tips are in `opt.tips`; "Show the tips again" in Settings clears them. Code: `src/js/85-tips.js`.

| Tip | Where | When it shows |
|---|---|---|
| Story tip slides (24, speaker-less lines such as "Defend 3 times. Then ... play C F G C right on the beat", "A sus chord lifts the stones...", "Seve joins the orchestra!") | the story before a stage or boss, ids `tip.s3` ... `tip.v5` in `src/js/75-story.js` | once per slide; again before a retry in a chapter the player lost; otherwise the slide is left out |
| Stage banner second line (what is new in this stage, e.g. "A sus chord lifts the stones. Resolve it to land them") | start of each story stage, id `stg.<chapter>.<stage>` | once per stage; again after a lost run in that chapter; otherwise it names the world (e.g. "The Sus Peaks") |
| Boss banner second line (what the boss wants, with the chords) | start of a story boss fight, id `bossb.<chapter>` | once per boss; again after a lost run; otherwise "Defend N times" |
| "Play the chord on each sign" / "It gets faster every 4 chords" | practice, library, speed climb, level test, id `run.<mode>` | once per mode; later the banner shows the level and tempo (e.g. "Easy · 70 BPM") |
| Notes under a sign | any run | first 3 times a chord appears in a run, always on Easy, and again for a chord missed twice in this run (only while chord hints are on) |
| Tutorial tips (read the sign, play the chord, keep the beat) | first play of chapter 1 stage 1 | once (B-1038); skip ends it |
| Coach marks | first visit to Story, Practice, Challenges, Progress, Settings | once per screen (B-1038) |

Unchanged on purpose (they answer what just happened, not advice): hit and miss pop-ups, the stage plaque's first line, phase banners in boss fights, the Mino, Seve and Auggie game banners, "Take your time" in the very first stage.
