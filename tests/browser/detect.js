// Chord-detection test: plays real Salamander piano chords (the game's own samples) into the game's microphone
// path (getUserMedia is stubbed with a WebAudio MediaStreamDestination) and checks what det/micMatch decide.
// Usage: node tests/browser/detect.js        Exit 1 if any expectation fails. Env: CHROME=<exe>, FLIP=1 (invert one expectation, to prove it can fail)
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const { chromium } = require('playwright');
const N={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
// voicings as MIDI notes (a hand-sized piano voicing, bass below the middle)
const V={
 C:[48,55,60,64,67], G7:[43,55,59,62,65], 'C/E':[52,55,60,67], Csus4:[48,55,60,65,67], F:[41,53,57,60,65], Am:[45,57,60,64,69], Dm:[50,57,62,65,69]};
const VEL=.63; // what the game's own piano voice uses (0.7*0.9)
// A case with `known` is a real detector problem found by this test: it is printed but does not fail the run (remove the flag once fixed).
// expect: 'hit' = the asked chord is accepted; 'nohit' = it must not be accepted; 'none' = nothing shown (no best chord with similarity >= .74, the game's 'Hearing:' threshold)
const CASES=[
 {n:'C major triad',  play:'C',    ask:'C',    vel:VEL, expect:'hit'},
 {n:'G7 (7th)',       play:'G7',   ask:'G7',   vel:VEL, expect:'hit'},
 {n:'C/E (inversion)',play:'C/E',  ask:'C/E',  vel:VEL, expect:'hit'},
 {n:'C played, C/E asked',play:'C',ask:'C/E',vel:VEL, expect:'nohit'},
 {n:'Csus4',          play:'Csus4',ask:'Csus4',vel:VEL, expect:'hit'},
 {n:'F played, C asked',play:'F',  ask:'C',    vel:VEL, expect:'nohit'},
 {n:'Am played, C asked',play:'Am', ask:'C',   vel:VEL, expect:'nohit'},
 {n:'silence',        play:null,   ask:'C',    vel:0,   expect:'none'},
 {n:'room noise (seed 1)',play:'noise',ask:'C',vel:.02, expect:'none',seed:1},
 {n:'room noise (seed 2)',play:'noise',ask:'C',vel:.02, expect:'none',seed:2},
 {n:'room noise (seed 3)',play:'noise',ask:'C',vel:.02, expect:'none',seed:3},
 {n:'room noise (seed 11)',play:'noise',ask:'C',vel:.02, expect:'none',seed:11},// worst seed before the flatness gate: sim .757, F#aug7
 {n:'room noise (seed 17)',play:'noise',ask:'C',vel:.02, expect:'none',seed:17},// Bbdim7 .752
];
const SOFT=[.4,.25,.16,.1,.06,.04,.025,.015,.01]; // C at decreasing volume (sample gain; normal is .63)
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1280,height:720}});
 const errs=[];p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(()=>{
  localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true}));
  const tc=new AudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;window.__dest=dest;
  navigator.mediaDevices.getUserMedia=async()=>dest.stream;
  let live=[];
  window.__stop=()=>{for(const s of live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}live=[];};
  window.__play=(midis,vel)=>{tc.resume();const PB=__m.PB,ks=Object.keys(PB).map(Number);
   for(const m of midis){let best=ks[0];for(const k of ks)if(Math.abs(m-k)<Math.abs(m-best))best=k;
    const s=tc.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const g=tc.createGain();g.gain.value=vel/Math.sqrt(midis.length/3);s.connect(g).connect(dest);s.start();live.push({s,g});}};
  window.__noise=(vel,seed)=>{tc.resume();let s32=(seed>>>0)||1;const rnd=()=>{s32|=0;s32=s32+0x6D2B79F5|0;let x=Math.imul(s32^s32>>>15,1|s32);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};// mulberry32: the same seed gives the same noise
   const len=tc.sampleRate*4,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=rnd()*2-1;
   const s=tc.createBufferSource();s.buffer=buf;s.loop=true;const g=tc.createGain();g.gain.value=vel;s.connect(g).connect(dest);s.start();live.push({s,g});};
  window.__probe=ask=>{const d=__m.det,c=__m.CH[ask];const ok=__m.micMatch(c);
   let rival=null;if(d.active)for(const o in d.sims)if(o!=c.key&&d.sims[o]>(d.sims[c.key]||0)+.025&&(!rival||d.sims[o]>d.sims[rival]))rival=o;
   return {flat:d.flat,ok,best:d.active?d.best:null,sim:d.active?d.bestSim:0,own:d.sims[c.key]||0,rival};};
 });
 await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForTimeout(2000);
 await p.evaluate(()=>{__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:60});});
 // wait for mic calibration (1.2 s of silence) and for the piano samples to decode
 await p.waitForFunction(()=>__m.det.on&&__m.det.ready&&Object.keys(__m.PB).length>=15,null,{timeout:15000});
 const run=async(play,ask,vel,seed)=>{
  await p.evaluate(()=>__stop());await p.waitForTimeout(450);
  if(play=='noise')await p.evaluate(([v,s])=>__noise(v,s),[vel,seed||1]);else if(play)await p.evaluate(([m,v])=>__play(m,v),[play,vel]);
  const seen=[];const t0=Date.now();
  while(Date.now()-t0<1100){seen.push(await p.evaluate(a=>__probe(a),ask));await p.waitForTimeout(40);}
  await p.evaluate(()=>__stop());
  const hit=seen.some(s=>s.ok),cnt={};for(const s of seen)if(s.best)cnt[s.best]=(cnt[s.best]||0)+1;
  const best=Object.keys(cnt).sort((a,c)=>cnt[c]-cnt[a])[0]||null;
  const rv={};for(const s of seen)if(s.rival)rv[s.rival]=(rv[s.rival]||0)+1;
  return {flatMax:Math.max(0,...seen.map(s=>s.flat||0)),flatMin:Math.min(1,...seen.filter(s=>s.flat>0).map(s=>s.flat)),hit,best,sim:Math.max(0,...seen.map(s=>s.own)),heard:Math.max(0,...seen.map(s=>s.sim)),rival:Object.keys(rv).sort((a,c)=>rv[c]-rv[a])[0]||null};};
 // the page needs the chord voicings as MIDI arrays; convert names here
 const notes=n=>V[n]||null;
 let fail=0;const rows=[];
 if(process.env.NOISE_SWEEP){const n=+process.env.NOISE_SWEEP,out=[];for(let s=1;s<=n;s++){const r=await run('noise','C',.02,s);out.push([s,r.heard,r.hit,r.best,r.flatMin.toFixed(2)]);}
  out.sort((a,c)=>c[1]-a[1]);console.log('worst seeds (seed, max sim of any chord, accepted):',out.slice(0,6).map(o=>o.join(',')).join(' | '));await b.close();return;}
 for(const c of CASES){
  const r=await (async()=>{
   const midis=c.play&&c.play!='noise'?notes(c.play):c.play;
   return run(midis,c.ask,c.vel,c.seed);})();
  let exp=c.expect;if(process.env.FLIP&&c.n=='C major triad')exp='nohit';
  const ok=exp=='hit'?r.hit:exp=='nohit'?!r.hit:(!r.hit&&r.heard<.74);
  if(!ok&&!c.known)fail++;rows.push([c.n,'ask '+c.ask,exp,r.hit?'ACCEPTED':'not accepted','best='+r.best,'sim('+c.ask+')='+r.sim.toFixed(2),'rival='+r.rival,ok?'ok':c.known?'KNOWN-BUG':'FAIL']);}
 console.log('\nChord detection (real Salamander piano -> game mic path)');
 for(const r of rows)console.log(r[0].padEnd(20),r[1].padEnd(10),('expect '+r[2]).padEnd(14),r[3].padEnd(13),r[4].padEnd(12),r[5].padEnd(16),r[6].padEnd(12),r[7]);
 console.log('\nSoft vs normal: C major asked, volume = sample gain (normal game voice = '+VEL+')');
 let thr=null;
 for(const v of [VEL,...SOFT]){const r=await run(V.C,'C',v);console.log('  vol '+String(v).padEnd(6),r.hit?'ACCEPTED':'not accepted','best='+r.best,'sim(C)='+r.sim.toFixed(2));if(r.hit)thr=v;else if(thr!=null&&v<thr)break;}
 console.log('  -> lowest accepted volume: '+thr+' (~'+(20*Math.log10(thr/VEL)).toFixed(0)+' dB vs normal)');
 if(errs.length){console.log('page errors:',errs);fail++;}
 console.log(fail?'\nFAILED: '+fail:'\nall detection expectations met');await b.close();process.exit(fail?1:0);
})();
