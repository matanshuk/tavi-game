// Chord-detection test for a real guitar in front of the mic (B-1021, "Playing: Guitar" in Settings). Modelled on detect.js: a synthesized
// guitar (tests/browser/guitar.js: Karplus-Strong strings through a body filter, strummed down and up) plays into the game's microphone path
// (getUserMedia stubbed with a MediaStreamDestination) and the test checks what micMatch decides, in guitar mode.
// Usage: node tests/browser/detectGuitar.js        Exit 1 if any expectation fails. Env: CHROME=<exe>, VERBOSE=1 (print every case), FLIP=1 (invert one case, to prove the test can fail)
// Every probe must also be a new strike (the strike has to come after the case began). An accept needs the chord held for >= 100 ms in a row, like the game's own stability rule (the model answer with a 100 ms hold, as the game judges it). A reject fails if the chord is accepted for even one probe.
process.env.TAVI_TEST_TIMEOUT=process.env.TAVI_TEST_TIMEOUT||'300';   // about 250 cases, a few seconds each, on parallel pages
require('./guard');
const path=require('path');
const { chromium } = require('playwright');
const G=require('./guitar');
const S=G.SHAPES;
// ---- what is played ----
const STRUMS=[   // timbre, strum direction, ms between strings, level (1 = hard strum, .5 normal, .12 very soft), detune in cents
 {n:'steel down normal',kind:'steel',dir:'down',gap:20,vel:.5,cents:0,seed:1},
 {n:'steel up fast',kind:'steel',dir:'up',gap:11,vel:.5,cents:0,seed:2},
 {n:'nylon down slow soft',kind:'nylon',dir:'down',gap:38,vel:.22,cents:0,seed:3},
 {n:'steel down loud',kind:'steel',dir:'down',gap:15,vel:1,cents:0,seed:4},
 {n:'nylon up flat -15c',kind:'nylon',dir:'up',gap:28,vel:.4,cents:-15,seed:5},
 {n:'steel down sharp +15c noise',kind:'steel',dir:'down',gap:24,vel:.5,cents:15,seed:6,noise:.015},
 {n:'bright down very soft',kind:'bright',dir:'down',gap:30,vel:.13,cents:[0,8,-6,10,-4,6],seed:7},
];
const ACCEPT=['C','G','Am','Em','D','E','A','Dm','F','Bm','G7','D7','E7','A7','Cmaj7','Am7','Dsus2','Dsus4','Asus2','Asus4','C/E','D/F#'];
// the chord name the game asks for each shape (the game's own names)
const ASK={'D/F#':'D/F#','C/E':'C/E'};
// played X, asked Y: must NOT be accepted
const REJECT=[['Am','C'],['C','Am'],['Em','G'],['G','Em'],['Dsus4','D'],['D','Dsus4'],['F','Dm'],['Dm','F'],['D','Bm'],['E','A'],['A','E'],['Asus2','A'],['Cmaj7','C'],['G7','Em'],['C','C/E'],['D','D/F#'],['Am','Am7'],['Dsus2','Dsus4'],['E','Em'],['Em','E']];
// played X, asked Y: accepted (a guitar shape with a different lowest note, or the same chord of a plain name)
const ALSO_HIT=[['C/E','C'],['D/F#','D']];
// Real weak spots of the guitar mode found by this test: printed as KNOWN, they do not fail the run (the rates below still must hold). 'shape / strum' or 'played>asked / strum'.
// Empty since the model became the only detector (B-1053): a wrong chord accepted is a failure to fix, never a known weak spot.
const KNOWN=new Set([]);
const MIN_ACCEPT=.95,MIN_REJECT=.9;   // overall rates the run must reach
// ---- harness ----
// pages (each its own AudioContext, mic and model worker) that play cases in parallel. One page per spare core at most: each page runs
// the model (~200 ms a run on one core), so more pages than cores starve the workers and right chords are answered after the probe window
// (CI on PR #19: 4 pages on a 4-core runner gave 86% with the right chord recognised but held 0 ms). A player's device runs one game.
// CI on PR #23: 3 pages on the 4-core runner still starved them now and then (11 right chords recognised but held 0 ms, 93.2%), so leave two cores free.
const NPAGES=+process.env.PAGES||Math.max(1,Math.min(4,require('os').cpus().length-2));
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{args:['--autoplay-policy=no-user-gesture-required']});
 const errs=[];
 const setup=async()=>{
  const p=await b.newPage({viewport:{width:800,height:600}});p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{
   localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true,play:'guitar'}));
   const tc=new AudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;window.__dest=dest;
   navigator.mediaDevices.getUserMedia=async()=>dest.stream;
   window.__live=[];
   window.__stop=()=>{for(const s of window.__live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}window.__live=[];};
   window.__noise=(vel,seed)=>{tc.resume();let s32=(seed>>>0)||1;const rnd=()=>{s32|=0;s32=s32+0x6D2B79F5|0;let x=Math.imul(s32^s32>>>15,1|s32);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};
    const len=tc.sampleRate*4,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=rnd()*2-1;
    const s=tc.createBufferSource();s.buffer=buf;s.loop=true;const g=tc.createGain();g.gain.value=vel;s.connect(g).connect(dest);s.start();window.__live.push({s,g});};
   // every probe must be a NEW strike (B-43): only a strike after the case began (window.__c0, det.clk of the mic) counts
   window.__probe=ask=>{const d=__m.det,c=__m.CH[ask];const ok=__m.micMatch(c)&&d.onsetC>window.__c0;
    let rival=null;if(d.active)for(const o in d.sims)if(o!=c.key&&d.sims[o]>(d.sims[c.key]||0)+.025&&(!rival||d.sims[o]>d.sims[rival]))rival=o;
    return {t:performance.now(),ok,best:d.active?d.best:null,sim:d.active?d.bestSim:0,own:d.sims[c.key]||0,rival,bass:d.bass,rms:d.rms,flat:d.flat,ch:Array.from(d.chroma).map(x=>Math.round(x*100))};};
  });
  await p.addInitScript(G.INIT);
  await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForTimeout(1500);
  await p.evaluate(()=>{window.judge=()=>{};/* the game's own judging would commit strikes of its own signs (B-43) */__m.opt.input='mic';__m.opt.play='guitar';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:60});});
  await p.waitForFunction(()=>__m.det.on&&__m.det.ready,null,{timeout:90000});
  if(!await p.evaluate(()=>__m.isGtr()))throw new Error('guitar mode is not on');
  return p;};
 const pages=await Promise.all(Array.from({length:NPAGES},setup));
 const play=async(p,j)=>{
  await p.evaluate(()=>{__stop();__gstop();});await p.waitForTimeout(250);
  // wait until the model has heard the silence (no strike in its last second), so a late answer about the last case is never judged as this one
  await p.waitForFunction(()=>!__m.ai.res||!__m.ai.res.struck,null,{timeout:6000}).catch(()=>{});
  await p.evaluate(()=>{window.__c0=__m.det.clk;});
  if(j.noiseOnly)await p.evaluate(([v,s])=>__noise(v,s),[j.noiseOnly.vel,j.noiseOnly.seed]);
  else{if(j.o.noise)await p.evaluate(v=>__noise(v,9),j.o.noise);await p.evaluate(([m,oo])=>__strum(m,oo),[j.midis,j.o]);}
  const seen=await p.evaluate(async([a,ms])=>{const out=[],t0=performance.now();while(performance.now()-t0<ms){out.push(__probe(a));await new Promise(r=>setTimeout(r,25));}return out;},[j.ask,1600]);
  await p.evaluate(()=>{__stop();__gstop();});
  // longest run of consecutive accepted probes, in ms
  let run0=null,longest=0,any=false;for(const s of seen){if(s.ok){any=true;if(run0==null)run0=s.t;longest=Math.max(longest,s.t-run0);}else run0=null;}
  const cnt={};for(const s of seen)if(s.best)cnt[s.best]=(cnt[s.best]||0)+1;
  const best=Object.keys(cnt).sort((a,c)=>cnt[c]-cnt[a])[0]||null;
  const rv={};for(const s of seen)if(s.rival)rv[s.rival]=(rv[s.rival]||0)+1;
  return {seen:process.env.NOISEDBG?seen:null,hit:longest>=100,any,longest,best,sim:Math.max(0,...seen.map(s=>s.own)),heard:Math.max(0,...seen.map(s=>s.sim)),rival:Object.keys(rv).sort((a,c)=>rv[c]-rv[a])[0]||null,rms:Math.max(0,...seen.map(s=>s.rms)),ch:(seen.find(s=>s.ok)||seen[Math.floor(seen.length*.5)]).ch.join(' '),bass:seen.filter(s=>s.bass>=0).map(s=>s.bass)};};
 // ---- the cases ----
 const jobs=[];
 const ONLY=process.env.ONLY&&process.env.ONLY.split(',');   // debugging: only these shapes, accept section only
 for(const nm of ACCEPT){if(ONLY&&!ONLY.includes(nm))continue;for(const sp of STRUMS)jobs.push({kind:'acc',label:nm+' / '+sp.n+' (asked '+(ASK[nm]||nm)+')',midis:S[nm],ask:ASK[nm]||nm,o:sp,strum:sp.n,known:KNOWN.has(nm+' / '+sp.n)});}
 if(!ONLY){
  for(const [pl,ask] of ALSO_HIT)for(const sp of STRUMS.slice(0,4))jobs.push({kind:'also',label:pl+' played, '+ask+' asked / '+sp.n,midis:S[pl],ask,o:sp,known:KNOWN.has(pl+'>'+ask+' / '+sp.n)});
  for(const [pl,ask] of REJECT)for(const sp of [STRUMS[0],STRUMS[2],STRUMS[3]])jobs.push({kind:'rej',label:pl+' played, '+ask+' asked (must reject) / '+sp.n,midis:S[pl],ask,o:sp,known:KNOWN.has(pl+'>'+ask+' / '+sp.n)});
  for(const seed of [1,2,3,11,17])jobs.push({kind:'noise',label:'room noise seed '+seed,ask:'C',noiseOnly:{vel:.02,seed}});
  jobs.push({kind:'noise',label:'silence',ask:'C',noiseOnly:{vel:0,seed:1}});
  jobs.push({kind:'bass',label:'C/E: the bass note is heard as E',midis:S['C/E'],ask:'C/E',o:STRUMS[0]});
  for(const v of [.5,.3,.2,.14,.1,.07,.05,.035])jobs.push({kind:'soft',label:'soft C vel '+v,midis:S.C,ask:'C',o:{kind:'steel',dir:'down',gap:20,vel:v,seed:1},v});}
 if(process.env.NOISE_SWEEP){jobs.length=0;for(let seed=1;seed<=+process.env.NOISE_SWEEP;seed++)jobs.push({kind:'noise',label:'room noise seed '+seed,ask:'C',noiseOnly:{vel:.02,seed}});}   // debugging: many noise seeds only
 const res=new Array(jobs.length);let next=0;
 await Promise.all(pages.map(async p=>{while(next<jobs.length){const i=next++;res[i]=await play(p,jobs[i]);}}));
 // ---- judge ----
 const fails=[],known=[],misses=[];let accN=0,accT=0,rejN=0,rejT=0;const perStrum={};for(const sp of STRUMS)perStrum[sp.n]=[0,0];let lowest=null;
 jobs.forEach((j,i)=>{const r=res[i];let ok,show=!!process.env.VERBOSE;
  if(j.kind=='acc'||j.kind=='also'){ok=r.hit;if(process.env.FLIP&&j.label.startsWith('C / steel down normal')){ok=!ok;j.kind='bass';/* a flipped case must fail the run on its own */}accT++;if(ok)accN++;if(j.strum){perStrum[j.strum][1]++;if(ok)perStrum[j.strum][0]++;}}
  else if(j.kind=='rej'){ok=!r.any;rejT++;if(ok)rejN++;}
  else if(j.kind=='noise'){ok=!r.any&&r.heard<.74;if(!r.any&&!ok)j.soft=true;/* a chord NAME shown for noise (HUD only) is a miss in the rates; noise accepted as the asked chord fails the run */if(r.seen&&(r.any||r.heard>=.74))console.log(j.label,JSON.stringify(r.seen.filter(x=>x.ok||x.sim>.6).map(x=>[x.ok,+x.own.toFixed(2),+x.sim.toFixed(2),x.best,+x.rms.toFixed(4)])));rejT++;if(ok)rejN++;}
  else if(j.kind=='bass'){const e=r.bass.filter(x=>x==4).length;ok=e>=3;j.label+=' (E probes '+e+'/'+r.bass.length+')';}
  else if(j.kind=='soft'){if(r.hit)lowest=j.v;if(process.env.VERBOSE)console.log('  '+j.label+' '+(r.hit?'ACCEPTED':'not accepted')+' rms='+r.rms.toFixed(4)+' best='+r.best);return;}
  if(!ok){if(j.known)known.push(j.label);else if((j.kind=='noise'&&!j.soft)||j.kind=='bass')fails.push(j.label);else misses.push(j.label);show=true;}   // a near-chord miss is borderline and moves with machine load: it is counted in the rates, not failing alone; silence, noise and the bass note must always hold
  if(show)console.log((ok?'  ok     ':j.known?'  KNOWN  ':(j.kind=='noise'&&!j.soft)||j.kind=='bass'?'  FAIL   ':'  MISS   ')+j.label.padEnd(66)+' best='+String(r.best).padEnd(8)+'sim='+r.sim.toFixed(2)+' rival='+r.rival+' held='+r.longest.toFixed(0)+'ms'+(process.env.VERBOSE==2&&!ok?'\n       chroma(C C# D D# E F F# G G# A A# B) '+r.ch:''));});
 if(ONLY){console.log('accepted '+accN+'/'+accT);await b.close();process.exit(fails.length?1:0);}
 console.log('\nGuitar chord detection (synthesized guitar -> game mic path, guitar mode)');
 console.log('  right chord accepted: '+accN+'/'+accT+' ('+(100*accN/accT).toFixed(1)+'%)');
 for(const k in perStrum)console.log('     '+k.padEnd(30)+perStrum[k][0]+'/'+perStrum[k][1]);
 console.log('  wrong / near chord and noise rejected: '+rejN+'/'+rejT+' ('+(100*rejN/rejT).toFixed(1)+'%)');
 console.log('  softest accepted strum of C: vel '+lowest+' (a normal strum is .5)');
 if(accN/accT<MIN_ACCEPT)fails.push('accept rate '+(accN/accT).toFixed(3)+' < '+MIN_ACCEPT);
 if(rejN/rejT<MIN_REJECT)fails.push('reject rate '+(rejN/rejT).toFixed(3)+' < '+MIN_REJECT);
 if(misses.length)console.log('  other misses (counted in the rates above): '+misses.length);
 if(known.length)console.log('  known weak spots (printed, not failing): '+known.length);
 if(errs.length){console.log('page errors:',errs);fails.push('page errors');}
 fails.forEach(f=>console.log('  FAIL '+f));console.log(fails.length?'\nFAILED: '+fails.length:'\nall guitar detection expectations met');await b.close();process.exit(fails.length?1:0);
})();
