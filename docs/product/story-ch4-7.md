# Story script: chapters 4 to 7

> **What it is:** the approved story for chapters 4–7 (title, what each tier teaches, new party member, boss and its mechanic, every scene line), in the same shape as chapters 1–3 in `src/tavi.tpl.html` (`CHAPTERS`, `ST` and the story arrays). Approved by Matan. Built in backlog items B-1001 to B-1005.
> **Who updates it:** Claude, when the story changes; once a chapter is in the game, the code is the source and this file only keeps the plan.
> **When to read it:** before building or changing chapters 4–7.

## The thread through all four

Static, the former Conductor of Harmonia, froze on the chord before the end at the great concert, was laughed at, and made the whole world silent. Message: it's fine to make mistakes and keep playing.

- **Dimi's arc:** in chapter 4 he cuts the city's power because he's afraid Static will hear. In chapter 5 he is the boss (hiding inside a giant shadow), joins after it, and confesses: his chord was meant to lead Static home at the concert, he got scared and didn't play. In chapter 7 he tells Static.
- **The ending:** Static holds a G7. The kid plays the chord he plays every night (C, so chapter 1's "Every night, the boy played the same chord" pays off), and the whole orchestra plays it with him. Epilogue at home: "And the piano played back", the same line as chapter 1.

## Decisions (approved)

- Chapter 6 teaches **augmented** chords; Auggie joins there. Ground party: Mino (minor), Dimi (dim), Auggie (aug); flying helpers: Seve (7th) and the magnets (sus).
- **Easy plays dominant 7ths from chapter 4 on** (G7, C7, D7 in root position). Today `simplify()` strips every 7th on Easy, so chapter 4 would teach nothing new there (B-26).
- Dimi joins at the **end** of chapter 5 (after his boss), not mid-chapter; the mid-chapter scene is Mino and Dimi.
- Mino is **not** kidnapped (an older plan); the party stays whole.
- No new member mid chapter 7: the healed bosses come back, and the Metronome steadies the beat when Static warps it.
- Optional in-boss line in chapter 7, on the player's first miss: Static "HA! A wrong note! Everyone heard!", Kid "So what? I keep playing."
- Names (Seve, Dimi, Auggie, Static, the bosses) are still temporary.

Placeholders in tips: `{learn}` = the tier's `learn` text, `{seq}` = the boss sequence, `{join}` = the join game's chords (like `cage` in chapter 2). New speakers for `WHO`/`POR`: Seve, Jukebox, Shadow, Auggie, Prism, Static. Image keys are new in-engine scenes (`SCENES`).

---

## Chapter 4: The Sevenths City

A neon city where nothing ever finishes: every traffic light is stuck on yellow. Seve the flying 7 joins in the middle, Dimi cuts the power, and the Stuck Jukebox finally ends its song.

| Field | Value |
|---|---|
| world / boss / bossName | `city` / `jukebox` / THE STUCK JUKEBOX |
| fin · meter | C · NEON |
| learn (Easy / Medium / Hard) | G7 to C · G7 C7 D7, each going home · ii-V-I with m7 and maj7, inversions |
| Stages 1 / 2 / 3 | V7 to I in C · adds C7 to F and D7 to G · mixed, on the beat |
| Join game (Seve) | Seve plays a 7th, you answer with where it goes. Easy: G7 C, C7 F, D7 G. Medium: G7 C, D7 G, E7 Am. Hard: Dm7 G7 Cmaj7, Em7 A7 Dm7 |
| Joins | `help.sev = true`: Seve flies above; a 7th that resolves home hits twice |
| Boss seq (Easy / Medium / Hard) | C F G7 C · Am D7 G7 C · Am7 Dm7 G7 Cmaj7 |
| Boss mechanic | The jukebox loops the last chord of a song; records fly, neon signs fall. When the loop lands on a 7th, play its home chord right on the beat. Last phase: ii V I |
| lose / bossLose / healed | The city is still waiting at the yellow light. · The jukebox is still stuck on the last chord. Try again. · The song is over! |
| Banners | Play the 7th, then send it home · Seve is with you: a 7th that goes home zaps twice · Sevenths and home, on the beat |

**Intro**

| Image | Speaker | Line |
|---|---|---|
| c1 | Narrator | Past the peaks, a city glowed in the dark. Neon signs, tall towers, and not one sound. |
| c1 | Kid | Wow. A whole city... and it is so quiet. |
| c1 | Mino | Listen. It is not quiet. It is holding its breath. |
| c2 | Narrator | Every traffic light was stuck on yellow. Every elevator had stopped between floors. |
| c2 | Blue | Nobody here ever gets anywhere. |
| c2 | Red | That is so sad. Even we got to hug in the end. |
| c3 | Narrator | The boy played a G7. The whole street leaned forward, waiting. |
| c3 | Narrator | Then he played C. The lamps blinked on, all at once. |
| c3 | Kid | It wanted to go home! The 7 pulls, and C is home. |
| c3 | (tip) | A 7th chord pulls toward home. Play it, then the chord it wants, and the street lights up: {learn}. |

**After stage 1: Seve joins, then the blackout**

| Image | Speaker | Line |
|---|---|---|
| c4 | Narrator | On the corner stood an old power pole. Something inside it was buzzing like crazy. |
| c4 | Seve | Bzzt! Finally! Somebody! Get me OUT! I have been waiting FOREVER! |
| c4 | Kid | Who are you? |
| c4 | Seve | Seve! The 7! I pull, I push, I zap! But nothing in this city ever lands, so I just... BUZZ. |
| c4 | Mino | I think he is going to explode. |
| c4 | (tip) | Seve plays a 7th. Answer with the chord it pulls to, and a spark breaks free: {join}. |
| c5 | Seve | Oh. OH. That feels amazing. Is that what landing feels like? |
| c5 | Kid | Every time. Want to come with us? |
| c5 | Seve | Do I WANT to? I am already flying! |
| c5 | (tip) | Seve joins the orchestra! He flies above you. When a 7th goes home, his lightning hits twice. |
| c6 | Narrator | Then every light in the city went out at once. |
| c6 | Dimi | Shhh! Stop it! If the city wakes up, Static will hear! |
| c6 | Kid | Dimi! Why do you keep doing this? |
| c6 | Dimi | B-because he promised. No music. No mistakes. Nothing scary. Just quiet. Bye-bye! |
| c6 | Seve | Did you see his hands? He was shaking. |

**Before the boss**

| Image | Speaker | Line |
|---|---|---|
| c7 | Narrator | In the main square stood a giant jukebox, glowing red. |
| c7 | Jukebox | G7... G7... G7... The song is almost over... almost... almost... |
| c7 | Seve | He has been playing the last chord of one song for a hundred years! |
| c7 | Kid | Then let us help him finish it. |
| c7 | (tip) | Defend 3 times. Then finish his song on the beat: {seq}. Every 7th must go home. |

**End**

| Image | Speaker | Line |
|---|---|---|
| c8 | Jukebox | ...and C. THE END. Oh, what a lovely ending. Thank you! |
| c8 | Narrator | The lights turned green. The elevators went ding. The whole city sighed, and started to dance. |
| c9 | Seve | Hey, hey, look down there! The shadow! |
| c9 | Narrator | Far below, Dimi was running to the edge of the city, where the ground turned purple and wet. |
| c9 | Mino | The swamp. He is scared of something. |
| c9 | Kid | Then we follow him. Not to fight him. To find out why. |
| c9 | Narrator | Chapter 4 complete. |

---

## Chapter 5: The Diminished Swamp

A purple swamp where nothing stands still. A diminished chord is a shaky step that must keep going, and that is Dimi's whole personality. He is the boss, hiding inside a giant shadow, and he joins once he finally "lands".

| Field | Value |
|---|---|
| world / boss / bossName | `swamp` / `shadow` / DIMI'S SHADOW |
| fin · meter | C · FIREFLIES |
| learn (Easy / Medium / Hard) | Bdim to C · dim chords that step up to the next chord · dim7 and m7b5, inversions |
| Stages 1 / 2 / 3 | Bdim to C, G#dim to Am · adds C#dim to Dm, F#dim to G · mixed, on the beat |
| Stage mechanic | A dim sign sinks slowly into the mud. Play it, then the chord a half step up, before it sinks |
| Boss seq (Easy / Medium / Hard) | C F Bdim C · C#dim Dm G#dim Am · Bm7b5 E7 G#dim7 Am |
| Boss mechanic | Shadow claws. Each phase the shadow slides and the signs shift by three keys (a diminished chord is symmetric). Play the dim chord to freeze him, then the step up to land him |
| Joins (after the boss) | `party` adds `dim`: every diminished chord calls Dimi's shadow claws |
| lose / bossLose / healed | The swamp is still sliding. · The shadow is still standing. Try again. · Dimi has landed! |
| Banners | A shaky chord: play it, then step up · The swamp shifts: never stop on a shaky chord · Step up and land, on the beat |

**Intro**

| Image | Speaker | Line |
|---|---|---|
| d1 | Narrator | South of the city, the lights gave up. The ground turned soft, purple and wet. |
| d1 | Narrator | In the Diminished Swamp, nothing stood still. The trees leaned one way, then the other. |
| d1 | Kid | Everything here feels like it is about to fall over. |
| d1 | Seve | Bzz... I do not like it. Nothing wants to stay put. |
| d2 | Narrator | A crooked house stood in the middle of the mud. Its windows were full of shadows. |
| d2 | Dimi | GO AWAY! This is MY swamp! No music here! |
| d2 | Mino | That voice. From the cage. |
| d3 | Narrator | The boy played a diminished chord. It sounded scared, like a question nobody answers. |
| d3 | Narrator | Then he played the chord one step up, and the mud turned solid under his feet. |
| d3 | Kid | It is scary on its own. But it knows exactly where it wants to go. |
| d3 | (tip) | A diminished chord is a shaky step. Play it, then step up to the chord it leads to: {learn}. Do not stop on it. |

**After stage 1: Mino and Dimi**

| Image | Speaker | Line |
|---|---|---|
| d4 | Narrator | The swamp tilted. The fireflies scattered, and the path slid away. |
| d4 | Mino | He locked me in that cage, you know. |
| d4 | Kid | I know. Are you angry? |
| d4 | Mino | I was. But when he locked it, his hands were shaking. Like mine do, before I play. |
| d5 | Dimi | Hee... hee... You think you can fix everything? Nobody can fix ME. |
| d5 | Kid | Nobody said you were broken. |
| d5 | (tip) | The swamp is shifting. Shaky signs sink if you wait. Play the dim chord, then step up, fast. |

**Before the boss**

| Image | Speaker | Line |
|---|---|---|
| d6 | Narrator | The door of the crooked house flew open. A huge shadow rose up, with claws as long as trees. |
| d6 | Shadow | I AM THE SHADOW OF THE SWAMP! TURN BACK! |
| d6 | Seve | Uh... look at the bottom. The shadow is coming out of... him. |
| d6 | Narrator | At its feet stood Dimi. Small, purple, holding the shadow up with both shaking hands. |
| d6 | Kid | Dimi. You do not have to be big to be brave. |
| d6 | (tip) | Defend 3 times. Then show him where he is going: {seq}. Every shaky chord steps up and lands. |

**End: Dimi joins and tells the secret**

| Image | Speaker | Line |
|---|---|---|
| d7 | Narrator | The shadow shrank, and shrank, until it was only Dimi's own little shadow again. |
| d7 | Dimi | That chord... it went somewhere. Did I... land? I never land. |
| d7 | Kid | You just did. With us. |
| d8 | Dimi | Wait. I have to tell you something. About the great concert. |
| d8 | Dimi | Static was conducting. My chord was supposed to lead him home, to the very last chord. |
| d8 | Dimi | But everyone was watching. I got scared. I did not play. |
| d8 | Dimi | Static froze on the chord before the end. Everyone laughed at him. It was my fault. |
| d8 | Mino | So he promised you quiet. Because in the quiet, nobody can make a mistake. |
| d8 | Kid | Then let us go and finish that song. All of us. You too. |
| d8 | (tip) | Dimi joins the orchestra! Every diminished chord now calls his shadow claws. |
| d9 | Dimi | Static is in the volcano. But first we need one more friend. Someone who is still dreaming. |
| d9 | Narrator | Chapter 5 complete. |

---

## Chapter 6: The Crystal Isles

Glass islands floating over the sea, every crystal humming a chord that never settles. An augmented chord grows a crystal bridge toward the next island, and the next chord lands it. Auggie is stuck as three reflections, and the Crystal Prism splits every sound into three.

| Field | Value |
|---|---|
| world / boss / bossName | `isles` / `prism` / THE CRYSTAL PRISM |
| fin · meter | C · SHINE |
| learn (Easy / Medium / Hard) | C, Caug, F · aug chords that grow into the next chord · aug in every key, C Caug C6 C7 F, E+ to Am |
| Stages 1 / 2 / 3 | C Caug F, G Gaug C · adds Daug to G, Eaug to Am · mixed, on the beat |
| Stage mechanic | An aug sign grows a crystal bridge over a gap. The next chord lands it; a wrong chord cracks it (like the sus bridges in chapter 3) |
| Join game (Auggie) | Three Auggies each play a chord. Answer the real one with the same chord. Easy: Caug, Gaug, C. Medium: Caug, Eaug, Am. Hard: Caug, C6, C7 |
| Joins | `party` adds `aug`: every augmented chord calls Auggie's spiral beam |
| Boss seq (Easy / Medium / Hard) | C Caug F C · Gaug C Eaug Am · Caug C6 C7 Fmaj7 |
| Boss mechanic | Each sign appears three times, two of them fake (a wrong chord name). Play the true one. From phase 3 on Hard the fakes look identical and only the sound of the real one tells you |
| lose / bossLose / healed | The islands are still drifting apart. · The Prism is still splitting every sound. Try again. · One clear voice! |
| Banners | An aug chord grows a bridge. The next chord lands it · Auggie is with you: aug chords call his spiral beam · Grow and land, on the beat |

**Intro**

| Image | Speaker | Line |
|---|---|---|
| i1 | Narrator | Past the swamp lay the sea. Above it floated islands made of glass. |
| i1 | Narrator | Every crystal hummed a chord. Not happy, not sad. Just... floating. |
| i1 | Kid | It sounds like a dream right before you wake up. |
| i1 | Dimi | The Crystal Isles. People who come here stay, and dream forever. |
| i2 | Narrator | Between the islands there were no bridges. Only gaps, and the sea far below. |
| i2 | Seve | Cannot zap across that. Cannot hug across it either. |
| i2 | Blue | Hey! We heard that. |
| i3 | Narrator | The boy played an augmented chord. A crystal sprouted from the edge and grew toward the next island. |
| i3 | Narrator | The next chord made it land, with a bright little ping. |
| i3 | Kid | This chord keeps growing! It just needs somewhere to go. |
| i3 | (tip) | An augmented chord grows a crystal bridge. The next chord lands it on the other side: {learn}. |

**After stage 1: Auggie joins**

| Image | Speaker | Line |
|---|---|---|
| i4 | Narrator | On the biggest island, inside a tall crystal, three golden creatures played three golden harps. |
| i4 | Auggie | Are you real? Am I? Which one of us is dreaming the other? |
| i4 | Mino | There are three of him. Which one is the real one? |
| i4 | Dimi | Listen to the chords. Only the real one plays them right. |
| i4 | (tip) | Each Auggie plays a chord. Answer the real one with the same chord, and the reflections fade: {join}. |
| i5 | Auggie | Oh. One of me. Just one. How strange, and how nice. |
| i5 | Auggie | I dreamed so long I forgot how to land. A chord that grows must grow into something, yes? |
| i5 | Kid | Yes. Into the next chord. Come with us, and we will show you. |
| i5 | (tip) | Auggie joins the orchestra! Every augmented chord now calls his spiral beam. |

**Before the boss**

| Image | Speaker | Line |
|---|---|---|
| i6 | Narrator | On the last island turned a giant crystal. Every sound that touched it split into three. |
| i6 | Prism | Three... and three... and three... Which voice is true? I cannot tell anymore. |
| i6 | Auggie | She split my song too. That is how I got lost. |
| i6 | Kid | Then we give her one clear chord. Just one. |
| i6 | (tip) | Defend 3 times. Then the Prism shows each sign three times. Play the true one: {seq}. |

**End**

| Image | Speaker | Line |
|---|---|---|
| i7 | Prism | One voice. One clear voice. I had forgotten how bright that is. |
| i7 | Narrator | Light poured through the crystals, and rainbows bridged every island. |
| i8 | Narrator | But far to the north, the sky had turned grey. A mountain rumbled, and a crackle filled the air. |
| i8 | Static | So. You found them all. The little orchestra. |
| i8 | Static | Come, then. Play for me. And when you miss, everyone will hear. |
| i8 | Kid | ...We are coming. |
| i8 | Narrator | Chapter 6 complete. |

---

## Chapter 7: The Noise Volcano

The finale. Static's grey noise copies every land the kid healed, the healed bosses come back to help, Dimi confesses, and the whole orchestra plays the one chord Static never played.

| Field | Value |
|---|---|
| world / boss / bossName | `volcano` / `static` / STATIC |
| fin · meter | C · HARMONY |
| learn (Easy / Medium / Hard) | Everything you learned · Mixed progressions in three keys · Every chord type in every key |
| Stages 1 / 2 / 3 | Grey meadow and forest: major and minor · Grey peaks and city: sus and 7ths · Grey swamp and isles: dim and aug |
| Party | Everyone: Mino, Dimi, Auggie on the ground, Seve and the magnets in the air |
| Boss seq (Easy / Medium / Hard) | Am F G C · Dm Bdim G7 C · Dm7 G7sus4 G7 Cmaj7 |
| Boss mechanic | One phase per pair of worlds: tempo swings (meadow), call and answer (forest), hold and land (peaks), shaky and growing chords (swamp and isles). Easy plays 2 phases, Medium 3, Hard all 4. Noise covers part of some signs. Finisher: Static holds G7; play C on the beat, then the fortissimo with the whole orchestra |
| Optional in-boss line | On the first miss: Static "HA! A wrong note! Everyone heard!", Kid "So what? I keep playing." |
| lose / bossLose / healed | The volcano is still hissing. · Static is still frozen on his chord. Try again. · The song is finished! |
| Banners | The grey meadow and forest: major and minor · The grey peaks and city: sus and sevenths · The grey swamp and isles: shaky and growing chords |

**Intro**

| Image | Speaker | Line |
|---|---|---|
| v1 | Narrator | The Noise Volcano stood at the edge of Harmonia. Instead of lava, grey static poured down its sides. |
| v1 | Narrator | Every sound that came near it turned into a hiss. |
| v1 | Kid | So this is where all the color went. All the songs. |
| v1 | Dimi | He is at the top. He has stood there since the concert. Not moving. |
| v2 | Narrator | The static rose and took shapes: a meadow, a forest, a city. All grey. All silent. |
| v2 | Mino | He copied every place we healed. Without the music. |
| v2 | Seve | Then we play them all again! Faster! Louder! Bzzt! |
| v2 | (tip) | Everything you learned, all together. Every friend attacks with their own chord. |

**After stage 1: the healed bosses come back**

| Image | Speaker | Line |
|---|---|---|
| v3 | Static | Faster. Slower. Faster. Can you keep up, little conductor? Nobody could keep up with me. |
| v3 | Narrator | The beat wobbled. The signs came too early, then too late. |
| v3 | Narrator | Then, through the noise: tick. Tock. Steady as a heartbeat. |
| v4 | Metronome | TICK. TOCK. I have got your beat, little conductor. |
| v4 | Willow | And I can hear you. I am listening. |
| v4 | Bell | BONNNG! We came to help! |
| v4 | Jukebox | Every song needs an ending. Let us give him one! |
| v4 | (tip) | The friends you healed are here. The Metronome keeps the beat steady. |

**Before the boss**

| Image | Speaker | Line |
|---|---|---|
| v5 | Narrator | At the top stood a tall figure in a torn tailcoat. His black baton was raised, and frozen. |
| v5 | Static | You came all this way to laugh at me. Go on. Everyone else did. |
| v5 | Kid | Nobody is laughing. Who are you? |
| v5 | Static | I was the Conductor of Harmonia. At the great concert, I stopped on the chord before the end. |
| v5 | Static | The hall went silent. Then they laughed. So I made the whole world silent. Silence never laughs. |
| v5 | Dimi | It was not your fault! It was mine! I was supposed to lead you home, and I got scared! |
| v5 | Static | ...You? All this time, I thought it was only me. |
| v5 | Static | It does not matter now. Nothing ends. NOTHING RESOLVES! |
| v5 | (tip) | Defend 3 times in each phase. Then play {seq} on the beat. Noise may cover a sign: keep playing. |

**End and epilogue**

| Image | Speaker | Line |
|---|---|---|
| v6 | Narrator | Static held his chord, and held it, and held it. A G7, waiting a hundred years. |
| v6 | Narrator | The boy lifted his white baton and played the chord he played every night. C. |
| v6 | Narrator | And the whole orchestra played it with him. |
| v7 | Static | ...Home. It was right there all along. One more chord. |
| v7 | Static | I missed it once. And I let one wrong moment stop the whole song. |
| v7 | Kid | I miss notes all the time. You just keep playing. |
| v7 | Static | Keep playing... Yes. From the top, then. All of us. |
| v7 | Narrator | The grey melted into color, and every land of Harmonia sang at once. |
| v8 | Narrator | The boy opened his eyes. He was at his piano, in his pajamas, in his room. |
| v8 | Narrator | On the keys lay a tiny golden note. |
| v8 | Kid | ...Was it a dream? |
| v8 | Narrator | He played the chord he played every night. And the piano played back. |
| v8 | Narrator | The end. Thank you for playing. |
