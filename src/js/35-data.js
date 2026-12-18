// 35-data.js (story/data): Game data: tiers, chapters, practice worlds, famous progressions, the level test, the speed climb. PURE: definitions only, nothing runs at load (tests/checks/check-data.js loads this file on its own).
// ---------- difficulty, chapters, worlds ----------
// three tiers: same story and art, only the chords and the tempo change
const TIERS=[{name:'Easy',desc:'Three-note chords, slow',bpm:70},{name:'Medium',desc:'More chords, a bit faster',bpm:80},{name:'Hard',desc:'All 12 keys, 7ths, fast, no hints',bpm:104},{name:'Master',desc:'Jazz chords (9, 6, add9) in every key, very fast',bpm:124}];
const tdx=t=>Math.min(t,2);
// B-1012: level buttons carry only the name; this short text is shown after a level is chosen
const tierText=i=>TIERS[i].name+': '+TIERS[i].desc+' ('+TIERS[i].bpm+' BPM).';
// B-1007: practice worlds of this level and up (every chord type already known) play each round in one random key of the 12
const KEYED_LVL=2;
const keyLabel=k=>SP[k];// plain letters: the pixel fonts have no flat or sharp sign
const tiersOpen=()=>prog&&prog.master?[0,1,2,3]:[0,1,2];
// Hard and Master: move a progression to a random key; Master also colours the chords (9ths, 6ths, add9)
const UPG={'':['maj7','6','add9','maj9'],'m':['m7','m9','m6'],'7':['9','7'],'m7':['m9','m7'],'maj7':['maj9','maj7','6'],'dim':['dim7'],'sus4':['7sus4']};
function upgrade(n){const [mn,bs]=n.split('/');const m=/^([A-G][#b]?)(.*)$/.exec(mn);const u=UPG[m[2]];return u?m[1]+u[Math.random()*u.length|0]:n;}
function harden(list,tier){if(tier<1)return list;const k=Math.random()*12|0;let out=list.map(x=>trans(x,k));if(tier>=3)out=out.map(x=>Math.random()<.75?upgrade(x):x);return out;}
const tierBpm=()=>opt.bpm||TIERS[opt.tier].bpm;
// B-1009: a tempo slider with its easy / medium / hard stripe; the limits are the tier tempos (Medium's and Hard's BPM)
const TEMPO_ZONES=[TIERS[1].bpm,TIERS[2].bpm];
function tempoSlider(min,max){const sl=document.createElement('input');sl.type='range';sl.className='tempo';sl.min=min;sl.max=max;sl.step=2;sl.setAttribute('aria-label','Tempo in BPM');
 sl.style.setProperty('--za',((TEMPO_ZONES[0]-min)/(max-min)*100).toFixed(1)+'%');sl.style.setProperty('--zb',((TEMPO_ZONES[1]-min)/(max-min)*100).toFixed(1)+'%');return sl;}
// gap between obstacles in beats, per tier and stage
const GB=[[[4],[4],[3]],[[4],[3],[3,3,2]],[[3],[3,2],[2]]];
// B-1030: Easy's gentle start. In the Easy tier's first chapter the signs come one at a time with a rest (6 beats), then in pairs, and only the third stage has three in a row; tempo is unchanged.
// A run = signs that follow each other closely (a gap of EASY_CLOSE beats or less). Later chapters use GB as before.
const EASY_GB1=[[6],[4,6],[4,4,6]];
const EASY_CLOSE=4;
const gbFor=(tier,i,ch)=>tier==0&&ch==1?EASY_GB1[i]:GB[tdx(tier)][i];
function maxRun(gb){if(gb.every(g=>g<=EASY_CLOSE))return Infinity;let best=1,run=1;for(let k=0;k<gb.length*2;k++){if(gb[k%gb.length]<=EASY_CLOSE){run++;best=Math.max(best,run);}else run=1;}return best;}
// strip what a tier cannot play yet: Easy has no 7ths or inversions, Medium has no inversions.
// B-1001: from chapter 4 on (ch = the story chapter) Easy keeps plain dominant 7ths (G7, C7, D7; root position, no m7 or maj7)
function simplify(n,tier,ch=0){if(tier>=2)return n;n=n.split('/')[0];if(tier==1)return n;if(ch>=4&&/^[A-G][#b]?7$/.test(n))return n;return n.replace(/maj7$/,'').replace(/m7$/,'m').replace(/7sus4$/,'sus4').replace(/7$/,'');}
const qc=c=>c.q=='m'||c.q=='m7'?'min':c.q=='dim'||c.q=='dim7'||c.q=='m7b5'?'dim':c.q=='aug'?'aug':/sus/.test(c.q)?'sus':c.q=='7'?'sev':'maj';

const CHAPTERS={
 1:{n:1,title:'The Major Meadow',world:'meadow',boss:'metro',bossName:'THE BROKEN METRONOME',fin:'C',
  learn:['C F G','C F G with Am Dm Em','7ths and inversions'],
  pools:[
   [[['C','F','G','C'],['C','G','F','C'],['F','G','C','C'],['G','F','C','G']]],
   [[['C','F','G','C'],['C','G','F','C']],[['C','Am','F','G'],['C','F','G','C'],['Am','F','C','G']],[['C','Am','Dm','G'],['C','Em','F','G'],['F','G','Am','C']]],
   [[['C','Am','F','G'],['C','G/B','Am','F']],[['C','C/E','F','G'],['F/A','G/B','C','C'],['C','Am7','Dm7','G7']],[['Cmaj7','Am7','Dm7','G7'],['Fmaj7','G7','C','C/E'],['C','G/B','Am7','Fmaj7']]]],
  seq:[['C','F','G','C'],['C','Am','F','G'],['C','Am7','Dm7','G7']],
  imp:[0,.4,.45],flower:[.35,.25,.2]},
 2:{n:2,title:'The Minor Forest',world:'forest',boss:'willow',bossName:'THE ECHO WILLOW',fin:'Am',
  learn:['Am Dm Em','Minor and major together','Minor 7ths and inversions'],
  pools:[
   [[['Am','Dm','Em','Am'],['Am','Em','Dm','Am'],['Dm','Em','Am','Am']],[['Am','Dm','Am','Em'],['Em','Am','Dm','Am']],[['Am','C','Dm','Am'],['C','Am','Em','Am'],['Am','F','G','Am']]],
   [[['Am','Dm','Em','Am'],['Am','F','G','Am']],[['Am','Dm','E','Am'],['Am','G','F','E'],['Dm','Am','E','Am']],[['C','Am','Dm','E'],['Am','F','C','G'],['F','G','Am','Am']]],
   [[['Am','Dm','E','Am'],['Am7','Dm7','Am','E']],[['Am','Am/G','F','E'],['Dm7','G7','Cmaj7','Am7']],[['Am/C','Dm/F','E7','Am'],['Fmaj7','E7','Am','Am/G'],['Am7','Dm7','E7','Am']]]],
  seq:[['Am','Dm','Em','Am'],['Am','Dm','E','Am'],['Am7','Dm7','E7','Am']],
  cage:[['Am','Dm','Em'],['Am','Dm','E'],['Am7','Dm7','E7']],
  imp:[.25,.4,.45],flower:[.3,.25,.2]},
 3:{n:3,title:'The Sus Peaks',world:'peaks',boss:'bell',bossName:'THE GIANT BELL',fin:'C',gaps:true,
  learn:['Csus4 to C','sus2 and sus4','7sus4 and inversions'],
  pools:[
   [[['Csus4','C','F','G'],['Gsus4','G','C','C'],['C','F','Csus4','C']],[['Csus4','C','Gsus4','G'],['F','Csus4','C','G']],[['Am','Gsus4','G','C'],['Csus4','C','Am','F'],['Gsus4','G','Csus2','C']]],
   [[['Csus4','C','Am','G'],['Gsus4','G','F','C']],[['Csus2','C','Dsus2','Dm'],['Asus2','Am','Gsus4','G']],[['Am','F','Gsus4','G'],['Dsus4','Dm','Csus2','C'],['Fsus2','F','Gsus4','G']]],
   [[['Gsus4','G','Am7','Fmaj7'],['Csus4','C/E','F','G']],[['G7sus4','G7','C','C/E'],['Dm7','G7sus4','G7','Cmaj7']],[['Fmaj7','Gsus4','G','C/E'],['Am7','Dsus4','D7','G'],['Csus4','C','G7sus4','G7']]]],
  seq:[['Csus4','C','Gsus4','G'],['Asus2','Am','Gsus4','G'],['Csus4','C/E','G7sus4','G7']],
  imp:[.25,.35,.4],flower:[.25,.2,.15]},
 // chapter 4: dominant 7ths that go home. Easy keeps plain dominant 7ths (see simplify). join = the call and answer chains of the Seve game (every neighbouring pair is one round); last = the ii V I of the last boss phase
 4:{n:4,title:'The Sevenths City',world:'city',music:'jazz',boss:'jukebox',bossName:'THE STUCK JUKEBOX',fin:'C',
  learn:['G7 to C','G7 C7 D7, each going home','ii-V-I with m7 and maj7, inversions'],
  pools:[
   [[['G7','C','G7','C'],['C','G7','C','C'],['F','G7','C','C']],[['C7','F','G7','C'],['D7','G','C7','F'],['G7','C','D7','G']],[['C','F','G7','C'],['G7','C','C7','F'],['D7','G','G7','C']]],
   [[['G7','C','G7','C'],['C','G7','C','Am'],['Dm','G7','C','C']],[['C7','F','G7','C'],['D7','G','D7','G'],['C','C7','F','D7'],['E7','Am','D7','G']],[['C','C7','F','G7'],['G','D7','G','C7'],['Am','D7','G7','C'],['E7','Am','D7','G7']]],
   [[['Dm7','G7','Cmaj7','Cmaj7'],['Dm7','G7','Cmaj7','Am7'],['Cmaj7','Am7','Dm7','G7']],[['Em7','A7','Dm7','G7'],['Dm7','G7/B','Cmaj7','Cmaj7'],['Fmaj7','G7','Cmaj7/E','Am7']],[['Am7','Dm7','G7','Cmaj7'],['Dm7/F','G7','Cmaj7','Cmaj7/E'],['Em7','A7','Dm7','G7/B']]]],
  seq:[['C','F','G7','C'],['Am','D7','G7','C'],['Am7','Dm7','G7','Cmaj7']],
  last:[['Dm','G7','C','C'],['Dm','G7','C','C'],['Dm7','G7','Cmaj7','Cmaj7']],
  join:[[['G7','C'],['C7','F'],['D7','G']],[['G7','C'],['D7','G'],['E7','Am']],[['Dm7','G7','Cmaj7'],['Em7','A7','Dm7']]],
  imp:[.25,.35,.4],flower:[.2,.15,.1]},
 // chapter 5: dim chords that step up. sink = a dim sign sinks into the mud while it comes (see drawObs); the boss shifts the signs by three keys each phase (see bossPhase)
 5:{n:5,title:'The Diminished Swamp',world:'swamp',music:'cine',boss:'shadow',bossName:"DIMI'S SHADOW",fin:'C',sink:1,
  learn:['Bdim to C','dim chords that step up to the next chord','dim7 and m7b5, inversions'],
  pools:[
   [[['Bdim','C','Bdim','C'],['C','Bdim','C','C'],['F','Bdim','C','G7']],[['Bdim','C','G#dim','Am'],['G#dim','Am','Bdim','C'],['Am','G#dim','Am','F']],[['C','F','Bdim','C'],['Am','G#dim','Am','G7'],['G#dim','Am','Bdim','C']]],
   [[['Bdim','C','Bdim','C'],['G#dim','Am','G#dim','Am'],['Dm','Bdim','C','C'],['F','G#dim','Am','Am']],[['C#dim','Dm','F#dim','G'],['Dm','C#dim','Dm','G'],['G','F#dim','G','C'],['Bdim','C','C#dim','Dm']],[['C#dim','Dm','G#dim','Am'],['F#dim','G','Bdim','C'],['Am','G#dim','Am','F'],['Bdim','C','F#dim','G']]],
   [[['G#dim7','Am','Am','F'],['Bdim7','C','Bdim7','C'],['C#dim7','Dm','G7','C']],[['Bm7b5','E7','Am7','Am7'],['F#dim7','G','C#dim7','Dm'],['Bm7b5','E7','G#dim7','Am']],[['G#dim7/B','Am/C','Bm7b5','E7/G#'],['C#dim7','Dm7','F#dim7','G7'],['Bm7b5','E7','G#dim7','Am']]]],
  seq:[['C','F','Bdim','C'],['C#dim','Dm','G#dim','Am'],['Bm7b5','E7','G#dim7','Am']],
  imp:[.2,.3,.3],flower:[.2,.15,.1]},
 // chapter 6: aug chords grow a crystal bridge over a gap (gaps, like the sus peaks); mirror = the chord each real Auggie plays in his join game; the boss shows every sign three times (see drawPrism)
 6:{n:6,title:'The Crystal Isles',world:'isles',music:'peaks',boss:'prism',bossName:'THE CRYSTAL PRISM',fin:'C',gaps:true,
  learn:['C, Caug, F','aug chords that grow into the next chord','aug in every key, C Caug C6 C7 F, E+ to Am'],
  pools:[
   [[['C','Caug','F','C'],['G','Gaug','C','C'],['F','C','Caug','F']],[['C','Caug','F','C'],['G','Daug','G','C'],['C','Eaug','Am','F'],['G','Gaug','C','C']],[['C','Caug','F','G'],['Gaug','C','Eaug','Am'],['F','G','Daug','G'],['Am','F','Gaug','C'],['C','F','G7','C']]],
   [[['C','Caug','F','C'],['G','Gaug','C','Am'],['F','C','Caug','F']],[['Dm','Daug','G','C'],['C','Eaug','Am','F'],['G','Gaug','C','Em'],['Am','F','Caug','F']],[['Gaug','C','Eaug','Am'],['C','Caug','F','G'],['Am','Dm','Daug','G'],['Em','Am','Eaug','Am']]],
   [[['Caug','C6','C7','Fmaj7'],['C','Caug','C6','C7'],['Gaug','Cmaj7','Am7','Dm7']],[['Daug','Gmaj7','Eaug','Am7'],['Faug','Bb','Bbaug','Eb'],['C','Caug','C6','C7']],[['Caug','C6','C7','Fmaj7'],['Aaug','D','Eaug','Am7'],['Bbaug','Eb','Abaug','Db'],['Gaug','C','Caug','F']]]],
  seq:[['C','Caug','F','C'],['Gaug','C','Eaug','Am'],['Caug','C6','C7','Fmaj7']],
  mirror:[['Caug','Gaug','C'],['Caug','Eaug','Am'],['Caug','C6','C7']],
  imp:[.2,.3,.3],flower:[.25,.2,.15]},
 // chapter 7, the finale: everything you learned. stageWorlds = the two grey copies of earlier lands each stage is drawn in (drawn grey with static noise, colour comes back as the HARMONY meter fills: see staticGrey);
 // the boss has one phase per pair of lands (STATIC_MECH): tempo swings, call and answer, hold and land, shaky and growing chords
 7:{n:7,title:'The Noise Volcano',world:'volcano',music:'cine',boss:'static',bossName:'STATIC',fin:'C',stageWorlds:[['meadow','forest'],['peaks','city'],['swamp','isles']],
  learn:['Everything you learned','Mixed progressions in three keys','Every chord type in every key'],
  pools:[
   [[['C','Am','F','G'],['Am','F','C','G'],['F','G','Am','C'],['Dm','G','C','Am'],['C','Em','F','G']],
    [['Csus4','C','Gsus4','G7'],['G7','C','Fsus4','F'],['Dsus4','D','G7','C'],['C','C7','F','G7'],['Gsus4','G7','C','Am']],
    [['Bdim','C','Bdim','C'],['G#dim','Am','Bdim','C'],['C','Caug','F','C'],['G','Gaug','C','Am'],['F','Bdim','C','G7']]],
   [[['C','Am','F','G'],['F','Dm','Bb','C'],['G','Em','C','D'],['Dm','G','C','Am'],['Am','F','C','G']],
    [['Csus4','C','G7','C'],['Fsus4','F','C7','F'],['Gsus4','G','D7','G'],['Dm','G7','C','Am'],['Dm','Bdim','G7','C']],
    [['Bdim','C','Caug','F'],['C#dim','Dm','F#dim','G'],['Gaug','C','G#dim','Am'],['Caug','F','Bdim','C'],['Eaug','Am','F#dim','G']]],
   [[['Cmaj7','Am7','Dm7','G7'],['Dm7','G7','Cmaj7','Am7'],['Fmaj7','Em7','Am7','D7'],['Em7','A7','Dm7','G7'],['Gmaj7','Em7','Am7','D7']],
    [['G7sus4','G7','Cmaj7','Am7'],['Csus2','C','Fsus4','F'],['Dsus4','D7','Gmaj7','Em7'],['C7','F7','C7','G7'],['Bbmaj7','Eb7','Abmaj7','Db']],
    [['Bdim7','C','C#dim7','Dm'],['Bm7b5','E7','Am7','Am7'],['Caug','C6','C7','Fmaj7'],['G#dim7/B','Am/C','Gaug','C'],['Eaug','Am7','F#dim7','G7']]]],
  seq:[['Am','F','G','C'],['Dm','Bdim','G7','C'],['Dm7','G7sus4','G7','Cmaj7']],
  imp:[.2,.3,.3],flower:[.2,.15,.1]},
};

// practice worlds: their own progressions and groove, painted from the same art
const PWORLDS=[
 {id:'pop',name:'Pop Festival',desc:'The four-chord songs everyone knows',skin:'pop',lvl:0,music:'pop',
  progs:[['C','G','Am','F'],['Am','F','C','G'],['C','Am','F','G'],['F','G','C','C'],['G','D','Em','C'],['C','F','Am','G']]},
 {id:'bayou_dawn',name:'Bayou Dawn',desc:'Folk and country: I, IV, V and friends',skin:'bayou_dawn',lvl:0,music:'peaks',
  progs:[['G','C','G','D'],['C','F','C','G'],['D','G','A','D'],['G','Em','C','D'],['C','G','F','C'],['A','D','E','A']]},
 {id:'rooftop_sunset',name:'Rooftop Sunset',desc:'Slow ballads with minor colours',skin:'rooftop_sunset',lvl:0,music:'pop',
  progs:[['C','G','Am','Em'],['F','C','F','G'],['Am','Em','F','C'],['C','Em','Am','G'],['Dm','F','C','G'],['F','G','Em','Am']]},
 {id:'blues',name:'Blues Street',desc:'The 12-bar blues in 7th chords',skin:'blues',lvl:1,music:'blues',
  progs:[['C7','C7','C7','C7','F7','F7','C7','C7','G7','F7','C7','G7'],['G7','C7','G7','G7','C7','C7','G7','G7','D7','C7','G7','D7'],['A7','D7','A7','A7','D7','D7','A7','A7','E7','D7','A7','E7']]},
 {id:'festival_midnight',name:'Festival Midnight',desc:'Minor-key pop and dance anthems',skin:'festival_midnight',lvl:1,music:'pop',
  progs:[['Am','F','C','G'],['Em','C','G','D'],['Dm','Bb','F','C'],['Am','G','F','E'],['Bm','G','D','A'],['Cm','Ab','Eb','Bb']]},
 {id:'city_bayou',name:'City Bayou',desc:'Soul and gospel moves with 7ths',skin:'city_bayou',lvl:1,music:'blues',
  progs:[['C','Am7','Dm7','G7'],['F','Fm','C','C'],['Cmaj7','A7','Dm7','G7'],['C','E7','Am','C7'],['F','G','Em7','Am7'],['Bb','Bbm','F','D7']]},
 {id:'jazz',name:'Jazz Rooftop',desc:'ii-V-I in every key',skin:'jazz',lvl:2,music:'jazz',
  progs:[['Dm7','G7','Cmaj7','Cmaj7'],['Em7','A7','Dm7','G7'],['Cmaj7','Am7','Dm7','G7'],['Bm7b5','E7','Am7','Am7'],['Fmaj7','Fm7','Em7','A7'],['Dm7','Db7','Cmaj7','A7']]},
 {id:'ember_rooftops',name:'Ember Rooftops',desc:'Neo-soul: secondary dominants and borrowed chords',skin:'ember_rooftops',lvl:2,music:'jazz',
  progs:[['Cmaj7','E7','Am7','C7'],['Fmaj7','Fm6','Em7','A7'],['Dm7','G7','Em7','A7'],['Cmaj7','Bbmaj7','Abmaj7','G7'],['Am7','D7','Fmaj7','E7'],['Ebmaj7','Abmaj7','Dm7b5','G7']]},
 {id:'storm_bayou',name:'Storm Bayou',desc:'Minor jazz: m7b5, dim7 and dark turns',skin:'storm_bayou',lvl:2,music:'cine',
  progs:[['Dm7b5','G7','Cm7','Cm7'],['Am','G','F','E7'],['Cm7','Fm7','Dm7b5','G7'],['Am7','Bm7b5','E7','Am7'],['C','C#dim7','Dm7','G7'],['Fm7','Bb7','Ebmaj7','Ddim7']]},
];

// famous progressions (chords only, no melodies): the daily run and the progression library
const FAMOUS=[
 {id:'axis',name:'The Pop Axis',heard:'Let It Be, Someone Like You',p:['C','G','Am','F']},
 {id:'fifties',name:'The 50s Progression',heard:'Stand by Me',p:['C','Am','F','G']},
 {id:'sadaxis',name:'The Sad Axis',heard:'Zombie, Numb',p:['Am','F','C','G']},
 {id:'canon',name:'The Canon',heard:'Pachelbel, and countless wedding songs',p:['C','G','Am','Em','F','C','F','G']},
 {id:'andalusian',name:'The Andalusian Walk',heard:'Hit the Road Jack',p:['Am','G','F','E']},
 {id:'twofive',name:'Jazz ii-V-I',heard:'Almost every jazz standard',p:['Dm7','G7','Cmaj7','Cmaj7']},
 {id:'blues12',name:'The 12-Bar Blues',heard:'Rock and roll, blues, boogie',p:['C7','C7','C7','C7','F7','F7','C7','C7','G7','F7','C7','G7']},
 {id:'creep',name:'The Major-Minor Twist',heard:'Creep',p:['C','E','F','Fm']},
 {id:'hallelujah',name:'The Rise and Fall',heard:'Hallelujah',p:['C','Am','C','Am','F','G','C','G']},
 {id:'royal',name:'The Royal Road',heard:'Many J-pop and anime songs',p:['Fmaj7','G7','Em7','Am']},
 {id:'dorian',name:'The Dorian Groove',heard:'Oye Como Va',p:['Am','D','Am','D']},
 {id:'doowop',name:'The Turnaround',heard:'Heart and Soul',p:['C','Am','Dm','G']},
];

// practice keys: diatonic chords of a key
function keyChords(root,minor,sev){
 const maj=sev?['maj7','m7','m7','maj7','7','m7']:['','m','m','','','m'],mn=sev?['m7','m7','maj7','m7','7','maj7','7']:['m','m','','m','','',''];
 if(!minor)return [0,2,4,5,7,9].map((iv,i)=>SP[(root+iv)%12]+maj[i]);
 return [0,5,3,7,7,8,10].map((iv,i)=>SP[(root+iv)%12]+mn[i]);}
// B-1037: Free practice "A scale": a key and a scale (intervals in semitones from the root). The chords are the ones built by stacking thirds on each scale note (triads, or 7ths with "7th chords"),
// named by the intervals they make; one the engine has no name for falls back to its triad. The blues scale is not a seven-note scale: it asks the three chords of a blues, I7, IV7 and V7 (the 12-bar blues; the minor-key chords and the tritone notes of the scale are not played as chords).
const SCALES=[{id:'major',name:'Major',iv:[0,2,4,5,7,9,11]},{id:'minor',name:'Natural minor',iv:[0,2,3,5,7,8,10]},{id:'harm',name:'Harmonic minor',iv:[0,2,3,5,7,8,11]},
 {id:'dorian',name:'Dorian',iv:[0,2,3,5,7,9,10]},{id:'mixo',name:'Mixolydian',iv:[0,2,4,5,7,9,10]},{id:'blues',name:'Blues',iv:[0,3,5,6,7,10],blues:[0,5,7]}];
const SCALE_TRI={'4,7':'','3,7':'m','3,6':'dim','4,8':'aug'};
const SCALE_SEV={'4,7,11':'maj7','4,7,10':'7','3,7,10':'m7','3,6,10':'m7b5','3,6,9':'dim7','3,7,11':'mmaj7','4,8,10':'aug7'};
function scaleChords(root,id,sev){const S=SCALES.find(x=>x.id==id)||SCALES[0];
 if(S.blues)return S.blues.map(iv=>SP[(root+iv)%12]+'7');
 const n=S.iv.length,out=[];
 for(let i=0;i<n;i++){const at=k=>(S.iv[(i+k)%n]-S.iv[i]+12)%12,tri=SCALE_TRI[at(2)+','+at(4)];if(tri==null)continue;
  const sv=sev?SCALE_SEV[at(2)+','+at(4)+','+at(6)]:null;out.push(SP[(root+S.iv[i])%12]+(sv!=null?sv:tri));}
 return out;}
const PQUAL={maj:'',min:'m',sev:'7',maj7:'maj7',m7:'m7',sus:'sus4',dim:'dim',aug:'aug'};
// B-1068: the one "sus" practice type asks both sus4 and sus2; pquals(k) lists every chord suffix a practice type can ask (80-flow.js builds the random pool from it)
const PQSUS={sus:['sus4','sus2']};
function pquals(k){return PQSUS[k]||[PQUAL[k]];}
const PQN={maj:'Major',min:'Minor',sev:'7',maj7:'maj7',m7:'m7',sus:'sus',dim:'dim',aug:'aug'};

// level test chords: the first six are beginner triads, the rest 7ths, an inversion and a diminished chord
const PLACE=['C','G','Am','F','Dm','E','G7','Cmaj7','Dm7','C/E','Bdim','A7'];
// Speed climb: the chord pool gets harder every 12 chords; level 4 is Impossible (altered jazz chords in every key, inversions)
const SPEED_LV=['triads','all keys + 7ths','jazz 7ths','extended chords','IMPOSSIBLE'];
function speedPool(lv){const all=q=>[...Array(12).keys()].flatMap(r=>q.map(x=>SP[r]+x));
 return lv==0?['C','F','G','Am','Dm','Em']:lv==1?['C','F','G','Am','Dm','Em','G7','D','A','E','Bm','C7','Bb','Eb','F#m','D7']:lv==2?all(['maj7','m7','7','m7b5']):lv==3?all(['maj9','m9','9','6','m6','add9','dim7','m7b5']):all(['7b9','7#9','m11','13','maj7#11','mmaj7','aug7','m7b5','dim7']);}
// who is with the player in chapter n: Mino from chapter 2 (the story run starts chapter 2 without him), Dimi from chapter 6 on (he joins at the end of chapter 5)
const partyFor=n=>['min','dim','aug'].filter((_,i)=>n>=[2,6,7][i]);
// Auggie joins after his game in chapter 6, so a chapter 6 boss or a later stage already has him
const partyEnd=n=>partyFor(n==6?7:n);

// B-1035: per-chord verdicts. A chord's stats are [right, missed, reaction seconds, recent] where recent is a string of the last RECENT_MAX results ('1' right, '0' missed), oldest first.
// first-try rate = right / (right + missed). Thresholds (a chord with fewer than VERDICT_MIN tries has no verdict yet; Mastered also needs MASTERED_MIN tries so that three lucky hits are not "mastered")
const VERDICT_MIN=3;
const MASTERED_MIN=10;
const MASTERED_AT=.95;
const SOLID_AT=.8;
const SHAKY_AT=.6;
const RECENT_MAX=20;
const VERDICTS=['Weak','Shaky','Solid','Mastered'];
function chordVerdict(ok,miss){const n=ok+miss;if(n<VERDICT_MIN)return null;const r=ok/n;return r>=MASTERED_AT&&n>=MASTERED_MIN?'Mastered':r>=SOLID_AT?'Solid':r>=SHAKY_AT?'Shaky':'Weak';}
// trend from the recent results: up to 4 groups of 5 (oldest first, each a right-rate 0..1) and a direction (1 better, -1 worse, 0 steady, null not enough data: under 8 results)
function chordTrend(recent){const b=(recent||'').split('').map(Number);if(b.length<8)return {dir:null,pts:[]};
 const pts=[];for(let e=b.length;e>0&&pts.length<4;e-=5){const g=b.slice(Math.max(0,e-5),e);pts.unshift(g.reduce((a,x)=>a+x,0)/g.length);}
 const h=b.length>>1,rate=a=>a.reduce((x,y)=>x+y,0)/a.length,d=rate(b.slice(h))-rate(b.slice(0,h));return {dir:d>=.15?1:d<=-.15?-1:0,pts};}

// B-1116: three short hints, each shown once, the first time its screen opens and it matters (the moment is decided in 85-tips.js, HINT_WHEN). They replace B-1091's tour of the
// home screen. Every text is one short line (at most COACH_MAX characters) so it fits a 320 px phone.
const COACH_MAX=90;
const HINTS={
 story:'Your journey: beat each boss to open the next world.',
 practice:'Drill the chords you miss: they are in the weak-chord drill.',
 progress:'Your streak grows when you reach your daily goal. Come back tomorrow!'};

// B-1138: Ear training (Practice > Ear training, 91-ear.js). Tavi plays, the player names what they heard with buttons (no piano or mic needed).
// EAR_TYPES: the chord types a "Chord types" round can ask (q = the suffix in TYPES); EAR_SETS: the quick picks (Matan's game with friends: major, minor, sus, dim).
const EAR_TYPES=[{id:'maj',q:'',n:'Major'},{id:'min',q:'m',n:'Minor'},{id:'sus4',q:'sus4',n:'Sus4'},{id:'sus2',q:'sus2',n:'Sus2'},{id:'dim',q:'dim',n:'Dim'},{id:'aug',q:'aug',n:'Aug'},
 {id:'7',q:'7',n:'7'},{id:'maj7',q:'maj7',n:'Maj7'},{id:'m7',q:'m7',n:'m7'},{id:'m7b5',q:'m7b5',n:'m7b5'},{id:'dim7',q:'dim7',n:'Dim7'}];
const EAR_SETS=[['Major, minor',['maj','min']],['+ sus, dim',['maj','min','sus4','dim']],['All triads',['maj','min','sus4','sus2','dim','aug']],['7th chords',['7','maj7','m7','m7b5']]];
// "Progressions": the chord on each degree (1 to 7) of a major or natural-minor key, as a suffix in TYPES and as a Roman numeral
const EAR_KEYS={major:{iv:[0,2,4,5,7,9,11],q:['','m','m','','','m','dim'],rn:['I','ii','iii','IV','V','vi','vii°']},
 minor:{iv:[0,2,3,5,7,8,10],q:['m','dim','','m','m','',''],rn:['i','ii°','III','iv','v','VI','VII']}};
const EAR_DSETS=[['1 4 5',[1,4,5]],['1 4 5 6',[1,4,5,6]],['1 2 4 5 6',[1,2,4,5,6]],['All 7',[1,2,3,4,5,6,7]]];
const EAR_LENS=[3,4,5];
const EAR_NS=[10,20];
// a question of len degrees from the pool (rnd() in [0,1)): never the same chord twice in a row, and never one chord only
function earProg(rnd,pool,len){for(;;){const out=[];while(out.length<len){const d=pool[Math.floor(rnd()*pool.length)];if(d!==out[out.length-1])out.push(d);}if(new Set(out).size>1||pool.length<2)return out;}}
// the chord name of degree d (1..7) in a key (root 0..11, 'major' or 'minor')
function earDegChord(root,key,d){const K=EAR_KEYS[key]||EAR_KEYS.major;return SP[(root+K.iv[d-1])%12]+K.q[d-1];}
