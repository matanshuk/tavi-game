// 35-data.js (story/data): Game data: tiers, chapters, practice worlds, famous progressions, the level test, bonus challenges, the speed climb. PURE: definitions only, nothing runs at load (tests/checks/check-data.js loads this file on its own).
// ---------- difficulty, chapters, worlds ----------
// three tiers: same story and art, only the chords and the tempo change
const TIERS=[{name:'Easy',desc:'Three-note chords, slow',bpm:70},{name:'Medium',desc:'More chords, a bit faster',bpm:80},{name:'Hard',desc:'All 12 keys, 7ths, fast, no hints',bpm:104},{name:'Master',desc:'Jazz chords (9, 6, add9) in every key, very fast',bpm:124}];
const tdx=t=>Math.min(t,2);
const tiersOpen=()=>prog&&prog.master?[0,1,2,3]:[0,1,2];
// Hard and Master: move a progression to a random key; Master also colours the chords (9ths, 6ths, add9)
const UPG={'':['maj7','6','add9','maj9'],'m':['m7','m9','m6'],'7':['9','7'],'m7':['m9','m7'],'maj7':['maj9','maj7','6'],'dim':['dim7'],'sus4':['7sus4']};
function upgrade(n){const [mn,bs]=n.split('/');const m=/^([A-G][#b]?)(.*)$/.exec(mn);const u=UPG[m[2]];return u?m[1]+u[Math.random()*u.length|0]:n;}
function harden(list,tier){if(tier<1)return list;const k=Math.random()*12|0;let out=list.map(x=>trans(x,k));if(tier>=3)out=out.map(x=>Math.random()<.75?upgrade(x):x);return out;}
const tierBpm=()=>opt.bpm||TIERS[opt.tier].bpm;
// gap between obstacles in beats, per tier and stage
const GB=[[[4],[4],[3]],[[4],[3],[3,3,2]],[[3],[3,2],[2]]];
// strip what a tier cannot play yet: Easy has no 7ths or inversions, Medium has no inversions
function simplify(n,tier){if(tier>=2)return n;n=n.split('/')[0];if(tier==1)return n;return n.replace(/maj7$/,'').replace(/m7$/,'m').replace(/7sus4$/,'sus4').replace(/7$/,'');}
const qc=c=>c.q=='m'||c.q=='m7'?'min':c.q=='dim'?'dim':c.q=='aug'?'aug':/sus/.test(c.q)?'sus':c.q=='7'?'sev':'maj';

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
   [[['Csus4','C','F','G'],['Gsus4','G','C','C'],['C','F','Csus4','C']],[['Csus4','C','Gsus4','G'],['F','Csus4','C','G']],[['Am','Gsus4','G','C'],['Csus4','C','Am','F'],['Gsus4','G','Csus4','C']]],
   [[['Csus4','C','Am','G'],['Gsus4','G','F','C']],[['Csus2','C','Dsus2','Dm'],['Asus2','Am','Gsus4','G']],[['Am','F','Gsus4','G'],['Dsus4','Dm','Csus2','C'],['Fsus2','F','Gsus4','G']]],
   [[['Gsus4','G','Am7','Fmaj7'],['Csus4','C/E','F','G']],[['G7sus4','G7','C','C/E'],['Dm7','G7sus4','G7','Cmaj7']],[['Fmaj7','Gsus4','G','C/E'],['Am7','Dsus4','D7','G'],['Csus4','C','G7sus4','G7']]]],
  seq:[['Csus4','C','Gsus4','G'],['Asus2','Am','Gsus4','G'],['Csus4','C/E','G7sus4','G7']],
  imp:[.25,.35,.4],flower:[.25,.2,.15]},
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
const PQUAL={maj:'',min:'m',sev:'7',maj7:'maj7',m7:'m7',sus:'sus4',dim:'dim',aug:'aug'};
const PQN={maj:'Major',min:'Minor',sev:'7',maj7:'maj7',m7:'m7',sus:'sus',dim:'dim',aug:'aug'};

// level test chords: the first six are beginner triads, the rest 7ths, an inversion and a diminished chord
const PLACE=['C','G','Am','F','Dm','E','G7','Cmaj7','Dm7','C/E','Bdim','A7'];
// bonus challenges in every chapter, one star each
const BONUS={clean:{name:'Clean run',desc:'12 chords, one heart',n:12,lives:1,tempo:1,pool:2,gb:[[4],[3],[3]]},fast:{name:'Up-tempo',desc:'16 chords, 20% faster, 3 hearts',n:16,lives:3,tempo:1.2,pool:1,gb:[[4],[3],[2]]},boss:{name:'Boss, one heart',desc:'Beat the boss without a single hit'}};
// Speed climb: the chord pool gets harder every 12 chords; level 4 is Impossible (altered jazz chords in every key, inversions)
const SPEED_LV=['triads','all keys + 7ths','jazz 7ths','extended chords','IMPOSSIBLE'];
function speedPool(lv){const all=q=>[...Array(12).keys()].flatMap(r=>q.map(x=>SP[r]+x));
 return lv==0?['C','F','G','Am','Dm','Em']:lv==1?['C','F','G','Am','Dm','Em','G7','D','A','E','Bm','C7','Bb','Eb','F#m','D7']:lv==2?all(['maj7','m7','7','m7b5']):lv==3?all(['maj9','m9','9','6','m6','add9','dim7','m7b5']):all(['7b9','7#9','m11','13','maj7#11','mmaj7','aug7','m7b5','dim7']);}
