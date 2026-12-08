// 10-chords.js (detection): Chord engine: note names, chord types, chord(), transposing, progression templates. PURE: definitions only, nothing runs at load (tests/checks/check-data.js loads this file on its own).
const LET=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const TYPES={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'m7':[0,3,7,10],'maj7':[0,4,7,11],'sus4':[0,5,7],'sus2':[0,2,7],'7sus4':[0,5,7,10],'aug':[0,4,8],'dim':[0,3,6],'m7b5':[0,3,6,10],'dim7':[0,3,6,9],'6':[0,4,7,9],'m6':[0,3,7,9],'add9':[0,4,7,14],'9':[0,4,7,10,14],'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'7b9':[0,4,7,10,13],'7#9':[0,4,7,10,15],'m11':[0,3,10,14,17],'13':[0,4,10,14,21],'maj7#11':[0,4,7,11,18],'mmaj7':[0,3,7,11],'aug7':[0,4,8,10]};
const RPC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const pcOf=s=>{const m=/^([A-G])([#b]?)/.exec(s);return (RPC[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0)+12)%12;};
// a chord name like "Am7" or an inversion like "C/E" (the bass note must be the lowest key on MIDI or keys)
function chord(name){const [main,bs]=name.split('/');const m=/^([A-G][#b]?)(.*)$/.exec(main);const r=pcOf(m[1]),q=m[2];if(!TYPES[q])throw new Error('chord '+name);
 let pcs=TYPES[q].map(i=>(r+i)%12);let bass=null;if(bs){bass=pcOf(bs);pcs=[bass,...pcs.filter(p=>p!=bass)];}
 return {name,key:LET[r]+q,root:r,q,pcs,bass};}
const CH=new Proxy({},{get:(o,n)=>typeof n=='string'?(o[n]||(o[n]=chord(n))):undefined});
// transpose a chord name by semitones (used by practice keys)
const SP=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
function trans(name,k){if(!k)return name;return name.split('/').map(s=>{const m=/^([A-G][#b]?)(.*)$/.exec(s);return SP[(pcOf(m[1])+k+12)%12]+m[2];}).join('/');}
function tpl(r,iv){const t=new Float32Array(12);for(const i of iv){const n=(r+i)%12;t[n]+=1;t[(n+7)%12]+=.22;t[(n+4)%12]+=.08;}t[r]+=.15;let s=0;for(const v of t)s+=v*v;s=Math.sqrt(s);return t.map(v=>v/s);}
const TPL={};for(let r=0;r<12;r++)for(const ty in TYPES)TPL[LET[r]+ty]=tpl(r,TYPES[ty]);
const PEN=new Set(Object.keys(TPL).filter(n=>/[679]|11|13|add|sus|aug|dim/.test(n)));
const EXT_RE=/9|11|13/; // extended chords: rarely asked, so they need a clearer match before the HUD names them
const PROGP=[['C','Am','Dm','G7','C'],['Csus4','C','Caug','F'],['Bdim','C','Em','F'],['Gsus4','G','G7','C'],['Am','Bdim','Caug','C'],['Csus4','Am','F','G'],['G7','Am','F','C']];

