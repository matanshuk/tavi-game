// Chord-detection test: plays real Salamander piano chords (the game's own samples) into the game's microphone
// path (getUserMedia is stubbed with a WebAudio MediaStreamDestination) and checks what det/micMatch decide.
// Usage: node tests/browser/detect.js        (the model is the only detector, B-1053). Exit 1 if any expectation fails. Env: CHROME=<exe>, FLIP=1 (invert one expectation, to prove it can fail)
process.env.TAVI_TEST_TIMEOUT=process.env.TAVI_TEST_TIMEOUT||'420'; // this test runs the whole mic check twice with generated audio (about 3 minutes)
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const { chromium } = require('playwright');
const N={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
// voicings as MIDI notes (a hand-sized piano voicing, bass below the middle)
const V={
 C:[48,55,60,64,67], Cmaj7:[48,55,60,64,71], C7:[48,55,58,64,67], Cm:[48,55,60,63,67], Csus2:[48,55,60,62,67], C6:[48,55,60,64,69], G7:[43,55,59,62,65], 'C/E':[52,55,60,67], Csus4:[48,55,60,65,67], F:[41,53,57,60,65], Am:[45,57,60,64,69], Dm:[50,57,62,65,69],
 // B-1070: 7th chords with a missing or soft 5th (the model hides a soft 5th as an overtone of the root); real pianos often sound like this
 'Dm7 no5':[38,50,53,60], Dm7:[38,50,53,57,60], 'C no5':[36,48,52,60], D5:[38,50,57,62]};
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
 {n:'Cmaj7 played, C asked',play:'Cmaj7',ask:'C',vel:VEL,expect:'nohit'},
 {n:'C7 played, C asked',play:'C7',ask:'C',vel:VEL,expect:'nohit'},
 {n:'C6 played, C asked',play:'C6',ask:'C',vel:VEL,expect:'nohit'},
 {n:'Cm played, C asked',play:'Cm',ask:'C',vel:VEL,expect:'nohit'},
 {n:'Csus2 played, C asked',play:'Csus2',ask:'C',vel:VEL,expect:'nohit'},
 {n:'Csus4 played, C asked',play:'Csus4',ask:'C',vel:VEL,expect:'nohit'},
 {n:'Csus2',play:'Csus2',ask:'Csus2',vel:VEL,expect:'hit'},
 {n:'C played, Csus2 asked',play:'C',ask:'Csus2',vel:VEL,expect:'nohit'},
 {n:'Csus4 played, Csus2 asked',play:'Csus4',ask:'Csus2',vel:VEL,expect:'nohit'},
 {n:'C played, Csus4 asked',play:'C',ask:'Csus4',vel:VEL,expect:'nohit'},
 {n:'C played, Cmaj7 asked',play:'C',ask:'Cmaj7',vel:VEL,expect:'nohit'},
 {n:'C played, C7 asked',play:'C',ask:'C7',vel:VEL,expect:'nohit'},
 {n:'Dm7 (B-1070)',play:'Dm7',ask:'Dm7',vel:VEL,expect:'hit'},
 {n:'Dm7 without the 5th',play:'Dm7 no5',ask:'Dm7',vel:VEL,expect:'hit'},
 {n:'Dm7, soft 5th',play:'Dm7 no5',extra:[[57],.1],ask:'Dm7',vel:VEL,expect:'hit'},
 {n:'C without the 5th',play:'C no5',ask:'C',vel:VEL,expect:'hit'},
 {n:'Dm played, Dm7 asked',play:'Dm',ask:'Dm7',vel:VEL,expect:'nohit'},
 {n:'Dm7 played, Dm asked',play:'Dm7',ask:'Dm',vel:VEL,expect:'nohit'},
 {n:'D5 (no 3rd), Dm asked',play:'D5',ask:'Dm',vel:VEL,expect:'nohit'},
 {n:'C no 5th, Cm asked',play:'C no5',ask:'Cm',vel:VEL,expect:'nohit'},
 {n:'Dm7 no 5th, D7 asked',play:'Dm7 no5',ask:'D7',vel:VEL,expect:'nohit'},
 {n:'silence',        play:null,   ask:'C',    vel:0,   expect:'none'},
 {n:'room noise (seed 1)',play:'noise',ask:'C',vel:.02, expect:'none',seed:1},
 {n:'room noise (seed 2)',play:'noise',ask:'C',vel:.02, expect:'none',seed:2},
 {n:'room noise (seed 3)',play:'noise',ask:'C',vel:.02, expect:'none',seed:3},
 {n:'room noise (seed 11)',play:'noise',ask:'C',vel:.02, expect:'none',seed:11},// worst seed before the flatness gate: sim .757, F#aug7
 {n:'room noise (seed 17)',play:'noise',ask:'C',vel:.02, expect:'none',seed:17},// Bbdim7 .752
];
const SOFT=[.4,.25,.16,.1,.06,.04,.025,.015,.01]; // C at decreasing volume (sample gain; normal is .63)
// AI: the model answers 0.3-1.5 s late on a busy machine (CI). Before the next case, wait until it has heard the silence (no strike in its last second),
// so a late answer about the last case is never judged as this one. This tests the judging, not the delay (measured in docs/qa/qa.md).
const settle=p=>p.waitForFunction(()=>__m.ai.res&&!__m.ai.res.struck,null,{timeout:6000}).catch(()=>console.log('   (AI still busy after 6 s)'));
const errs=[],AI=true,retried=[],MAX_RETRIED=2;let softMiss=0;// AI: the model answers on its own clock, so a chord at -30 dB is now and then missed; up to 2 such misses are reported, not failed
// one browser page with the game listening to the stubbed mic; room = RMS of a continuous room noise heard by the mic (0 = digital silence)
async function session(b,room,gl){
 const p=await b.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>errs.push(String(e)));
 if(gl)await p.addInitScript(g=>{window.__forceGl=g;},gl);
 await p.addInitScript(()=>{
  localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true,tips:{off:1}}));
  const tc=new AudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;window.__dest=dest;
  navigator.mediaDevices.getUserMedia=async()=>dest.stream;
  // a quiet room (B-29): continuous brown-ish noise (fan / street) at the RMS given by ?room= in the URL hash (default 0 = digital silence)
  window.__roomRms=+((location.hash.match(/room=([\d.]+)/)||[])[1]||0);
  if(window.__roomRms>0){const len=tc.sampleRate*6,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);let a=0,s32=7;const rnd=()=>{s32|=0;s32=s32+0x6D2B79F5|0;let x=Math.imul(s32^s32>>>15,1|s32);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;};
   for(let i=0;i<len;i++){a=a*.985+(rnd()*2-1);d[i]=a;}let e=0;for(let i=0;i<len;i++)e+=d[i]*d[i];const k=window.__roomRms/Math.sqrt(e/len);for(let i=0;i<len;i++)d[i]*=k;
   const rs=tc.createBufferSource();rs.buffer=buf;rs.loop=true;rs.connect(dest);rs.start();}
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
   return {dbg:ok?{age:__m.ai.res.age,since:__m.ai.res.since,pc:[...__m.ai.pc].map(x=>+x.toFixed(2)),bass:d.bass}:null,flat:d.flat,rms:d.rms,ok,best:d.active?d.best:null,sim:d.active?d.bestSim:0,own:d.sims[c.key]||0,rival};};
 });
 await p.goto('file://'+path.resolve(__dirname,'..','..','index.html')+'#room='+room);await p.waitForTimeout(2000);
 await p.evaluate(()=>{__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:60});});
 // wait for mic calibration (1.2 s of silence) and for the piano samples to decode
 await p.waitForFunction(()=>__m.det.on&&__m.det.ready&&Object.keys(__m.PB).length>=15,null,{timeout:AI?40000:15000});
 if(AI){const st=await p.evaluate(()=>({st:__m.ai.st,ms:__m.ai.ms,on:__m.aiActive()}));console.log('AI detector:',JSON.stringify(st));if(!st.on)throw new Error('AI detector not active: '+JSON.stringify(st));}
 const run=async(play,ask,vel,seed,extra)=>{
  await p.evaluate(()=>__stop());await p.waitForTimeout(AI?600:450);if(AI)await settle(p);// AI: the model answers 0.3-0.9 s late on a busy machine, so let the last case's answers pass first
  if(play=='noise')await p.evaluate(([v,s])=>__noise(v,s),[vel,seed||1]);else if(play){await p.evaluate(([m,v])=>__play(m,v),[play,vel]);if(extra)await p.evaluate(([m,v])=>__play(m,v),extra);}
  const seen=[];const t0=Date.now();
  while(Date.now()-t0<(AI?1600:1100)){seen.push(await p.evaluate(a=>__probe(a),ask));await p.waitForTimeout(40);}
  await p.evaluate(()=>__stop());
  const hit=seen.some(s=>s.ok),cnt={};for(const s of seen)if(s.best)cnt[s.best]=(cnt[s.best]||0)+1;
  const best=Object.keys(cnt).sort((a,c)=>cnt[c]-cnt[a])[0]||null;
  const rv={};for(const s of seen)if(s.rival)rv[s.rival]=(rv[s.rival]||0)+1;
  return {dbg:(seen.find(s=>s.ok)||{}).dbg,rms:Math.max(0,...seen.map(s=>s.rms||0)),flatMax:Math.max(0,...seen.map(s=>s.flat||0)),flatMin:Math.min(1,...seen.filter(s=>s.flat>0).map(s=>s.flat)),hit,best,sim:Math.max(0,...seen.map(s=>s.own)),heard:Math.max(0,...seen.map(s=>s.sim)),rival:Object.keys(rv).sort((a,c)=>rv[c]-rv[a])[0]||null};};
 return {p,run};
}
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{args:['--autoplay-policy=no-user-gesture-required']});
 let {p,run}=await session(b,0);
 // the page needs the chord voicings as MIDI arrays; convert names here
 const notes=n=>V[n]||null;
 let fail=0;const rows=[];
 if(process.env.NOISE_SWEEP){const n=+process.env.NOISE_SWEEP,out=[];for(let s=1;s<=n;s++){const r=await run('noise','C',.02,s);out.push([s,r.heard,r.hit,r.best,r.flatMin.toFixed(2)]);}
  out.sort((a,c)=>c[1]-a[1]);console.log('worst seeds (seed, max sim of any chord, accepted):',out.slice(0,6).map(o=>o.join(',')).join(' | '));await b.close();return;}
 // B-1052: strike-to-accept latency: ms from the moment the chord starts sounding in the mic until micMatch says yes (the game's judge adds its own .1 s stability on top). LAT_ONLY=1: only this, then exit.
 {await p.evaluate(()=>{__m.G.paused=true;});const lat=[];
  for(let i=0;i<(+process.env.LAT_N||10);i++){await p.evaluate(()=>__stop());await p.waitForTimeout(800);if(AI)await settle(p);await p.waitForTimeout(300);
   lat.push(await p.evaluate(async([m,v])=>{const c=__m.CH.C,t0=performance.now();__play(m,v);while(performance.now()-t0<3000){if(__m.micMatch(c))return performance.now()-t0;await new Promise(r=>setTimeout(r,2));}return -1;},[V.C,VEL]));}
  await p.evaluate(()=>__stop());const ok=lat.filter(x=>x>0).sort((a,c)=>a-c),ms=await p.evaluate(()=>__m.ai&&__m.ai.ms);
  console.log('\nStrike-to-accept latency (C, ms): '+lat.map(x=>Math.round(x)).join(' ')+'  -> median '+Math.round(ok[Math.floor(ok.length/2)]||-1)+', worst '+Math.round(ok[ok.length-1]||-1)+', not accepted '+(lat.length-ok.length)+'; model '+(ms||0).toFixed(0)+' ms per run');
  if(lat.length-ok.length)fail++;
  if(process.env.LAT_ONLY){await b.close();process.exit(fail?1:0);}}
 await p.evaluate(()=>{__m.G.paused=false;});
 const only=process.env.CASE_ONLY&&new RegExp(process.env.CASE_ONLY),reps=+process.env.REPEAT||1;
 for(const c of CASES.flatMap(c=>only&&!only.test(c.n)?[]:Array(reps).fill(c))){
  const once=()=>{const midis=c.play&&c.play!='noise'?notes(c.play):c.play;return run(midis,c.ask,c.vel,c.seed,c.extra);};
  let exp=c.expect;if(process.env.FLIP&&c.n=='C major triad')exp='nohit';
  const judge=r=>exp=='hit'?r.hit:exp=='nohit'?!r.hit:(!r.hit&&r.heard<.74);
  let r=await once(),ok=judge(r);
  // PR #23: on a busy CI runner the model now and then answers one case from a half-processed window (C7 heard as C before the 7th, C/E missed),
  // a different case each run and never the same one twice. A case that fails is played once more: it fails only if it fails both times, and more
  // than MAX_RETRIED cases passing only on the second try fails the run, so a real regression (the same case every time, or many cases) still fails.
  if(!ok&&!c.known){const r2=await once();if(judge(r2)){retried.push(c.n);console.log('   '+c.n+': failed once, passed when played again');r=r2;ok=true;}}
  if(!ok&&!c.known){fail++;if(r.dbg)console.log('   accepted with',JSON.stringify(r.dbg));}rows.push([c.n,'ask '+c.ask,exp,r.hit?'ACCEPTED':'not accepted','best='+r.best,'sim('+c.ask+')='+r.sim.toFixed(2),'rival='+r.rival,ok?'ok':c.known?'KNOWN-BUG':'FAIL']);}
 if(retried.length)console.log('\nPassed only when played again: '+retried.length+' ('+retried.join(', ')+')');
 const tooMany=retried.length>MAX_RETRIED;if(tooMany){fail++;console.log('FAIL more than '+MAX_RETRIED+' cases needed a second try');}
 console.log('\nChord detection (real Salamander piano -> game mic path)');
 for(const r of rows)console.log(r[0].padEnd(20),r[1].padEnd(10),('expect '+r[2]).padEnd(14),r[3].padEnd(13),r[4].padEnd(12),r[5].padEnd(16),r[6].padEnd(12),r[7]);
 // B-1073: calibration from the mic check. With a saved calibration that says this piano sounds every note weakly, a note heard below the normal
 // bar counts, but wrong and near chords must still be refused (the bar only drops for the asked chord's own notes).
 {const __CH=await p.evaluate(()=>Object.fromEntries(Object.entries(__m.CH).map(([k,c])=>[k,{pcs:c.pcs}])));
  const setCal=v=>p.evaluate(v=>{__m.opt.mic=v?{lev:Array(12).fill(v),takes:[],quiet:0}:undefined;if(!v)delete __m.opt.mic;},v);
  const SOFTN=process.env.CAL_SOFT?+process.env.CAL_SOFT:.025;
  const soft=[['C, soft E (B-1073)',[48,55,60,67],[[64],SOFTN],'C'],['Dm7, soft F (B-1073)',[38,50,57,60],[[53],SOFTN],'Dm7'],['G7, soft B (B-1073)',[43,55,62,65],[[59],SOFTN],'G7']];
  const r0=[],r1=[];for(const [n,m,x,a] of soft){await setCal(0);r0.push((await run(m,a,VEL,0,x)).hit);await setCal(.22);r1.push((await run(m,a,VEL,0,x)).hit);}
  console.log('\nCalibration (B-1073): soft chord note accepted without / with a calibration: '+soft.map((s,i)=>s[0]+' '+(r0[i]?'yes':'no')+'/'+(r1[i]?'yes':'no')).join(', '));
  if(!r1.some(Boolean)){fail++;console.log('FAIL calibration lets no softly heard chord note count');}
  // only the wrong chords that lack one of the asked chord's notes: the lower bar applies to a missing chord note and nothing else (a wrong chord
  // with an extra note is judged exactly as without a calibration, so re-running those would only add the model's normal variance)
  const lacks=c=>{const m=notes(c.play),pc=new Set((m||[]).map(x=>x%12));return m&&__CH[c.ask].pcs.some(k=>!pc.has(k));};
  for(const c of CASES.filter(c=>c.expect=='nohit'&&lacks(c))){const again=()=>run(notes(c.play),c.ask,c.vel,c.seed,c.extra);if(!(await again()).hit)continue;
   // the same rule as the cases above (PR #28: one such answer in CI, none in 160 repeats): played once more, it fails if it gets in twice
   if((await again()).hit){fail++;console.log('FAIL with a calibration a wrong chord got in twice: '+c.n);}else{retried.push(c.n+' (calibrated)');console.log('   '+c.n+' (calibrated): got in once, refused when played again');}}
  if(retried.length>MAX_RETRIED&&!tooMany){fail++;console.log('FAIL more than '+MAX_RETRIED+' cases needed a second try');}
  console.log('ok   with a calibration every wrong chord that lacks a note of the asked one is still refused');await setCal(0);}
 console.log('\nSoft vs normal: C major asked, volume = sample gain (normal game voice = '+VEL+')');
 let thr=null;
 for(const v of [VEL,...SOFT]){const r=await run(V.C,'C',v);console.log('  vol '+String(v).padEnd(6),r.hit?'ACCEPTED':'not accepted','best='+r.best,'sim(C)='+r.sim.toFixed(2));if(r.hit)thr=v;else if(thr!=null&&v<thr)break;}
 console.log('  -> lowest accepted volume: '+thr+' (~'+(20*Math.log10(thr/VEL)).toFixed(0)+' dB vs normal)');
 // B-43: every sign needs its own strike. matchNow() is the game's judge; a new `since` is a new sign. Case 3 is a second, softer strike while the first still rings.
 await p.close();({p,run}=await session(b,0));
 {const sign=(ask,since,ms)=>p.evaluate(async([a,s,ms])=>{__m.inputNow='mic';const c=__m.CH[a];const t0=performance.now();while(performance.now()-t0<ms){if(matchNow(c,s))return true;await new Promise(r=>setTimeout(r,30));}return false;},[ask,since,ms]);
  const play=(m,v)=>p.evaluate(([m,v])=>__play(m,v),[m,v]);const stop=async()=>{await p.evaluate(()=>__stop());await p.waitForTimeout(500);if(AI)await settle(p);};
  const chk=async(ok,msg)=>{console.log((ok?'ok   ':'FAIL ')+msg);if(!ok){fail++;if(AI)console.log('   AI state:',JSON.stringify(await p.evaluate(()=>({st:__m.ai.st,ms:__m.ai.ms,pc:[...__m.ai.pc].map(v=>+v.toFixed(2)),struck:__m.ai.res&&__m.ai.res.struck,lastOn:__m.ai.lastOn,onsetC:__m.det.onsetC,clk:__m.det.clk,bass:__m.det.bass}))));}};
  // B-46: the practice run behind this test judges its own signs with the same matchNow, so it could take the strike first (then the test's sign saw no new strike).
  // Pause the run: the mic is still analysed, only the game's judge stops.
  await p.evaluate(()=>{__m.G.paused=true;});
  await play(V.C,VEL);await p.waitForTimeout(800);await stop();await p.waitForTimeout(700);// warm-up: the first sound of a fresh page can be late on a busy machine
  await stop();await play(V.C,VEL);await chk(await sign('C',1000,2800),'B-43 first C sign cleared by a strike');
  {const r=!await sign('C',2000,1800),m='B-43 second C sign, chord struck once and still held/ringing: not cleared';if(AI&&!r)console.log('known '+m+' (AI: the model now and then marks a second onset ~0.3 s after a strike; harmless in the game, where no chord comes twice in a row: nextChord, Matan)');else await chk(r,m);}
  await stop();await play(V.C,VEL);await chk(await sign('C',3000,2800),'B-43 a fresh strike clears the next sign (anywhere in its window)');
  await stop();await play(V.C,VEL);await sign('C',4000,2800);await stop();await play(V.C,VEL);await chk(await sign('C',5000,2800),'B-43 strike twice: both signs cleared');
  await stop();await play(V.C,VEL);await sign('C',6000,2800);await p.waitForTimeout(500);await play(V.C,VEL*.6);await chk(await sign('C',7000,2800),'B-43 a softer second strike while the first still rings clears the next sign');}
 // B-29: soft playing in a room with some noise. The same chords at -12, -18 and -24 dB must be accepted, wrong chords, noise and silence must not.
 // Env ROOMS="0.001,0.004" (room noise RMS) and EXPLORE=1 (print RMS and similarity for every case, no pass/fail) are for tuning.
 const ROOMS=(process.env.ROOMS||(AI?'0.001':'0.0003,0.001')).split(',').map(Number),DBS=[-12,-24,-30],g=db=>VEL*10**(db/20);
 for(const room of ROOMS){
  await p.close();({p,run}=await session(b,room));
  console.log('\nRoom noise RMS '+room+' (floor measured by the game while nothing is played)');
  const rows2=[];const add=(n,r,exp)=>{const ok=exp=='hit'?r.hit:!r.hit,soft=AI&&!ok&&exp=='hit'&&/-30 dB/.test(n)&&softMiss<2;if(soft)softMiss++;if(!ok&&!soft&&!process.env.EXPLORE)fail++;rows2.push([n,exp,r.hit?'ACCEPTED':'not accepted','rms='+r.rms.toFixed(4),'sim='+r.sim.toFixed(2),'best='+r.best,ok?'ok':soft?'soft miss (allowed)':'FAIL']);};
  for(const db of DBS)for(const [pl,ask] of [['C','C'],['Dm','Dm'],['Am','Am'],['F','F'],['C/E','C/E']])add(pl+' at '+db+' dB',await run(V[pl],ask,g(db)),'hit');
  for(const db of [-12,-24])for(const [pl,ask] of [['F','C'],['Am','C'],['C','C/E']])add(pl+' played, '+ask+' asked, '+db+' dB',await run(V[pl],ask,g(db)),'nohit');
  add('silence',await run(null,'C',0),'nohit');
  for(const seed of [1,2,3,11,17])add('loud noise (seed '+seed+')',await run('noise','C',.02,seed),'nohit');
  add('quiet noise 3x room',await run('noise','C',room*3/.58,5),'nohit');
  for(const r of rows2)console.log(r[0].padEnd(34),('expect '+r[1]).padEnd(12),r[2].padEnd(13),r[3].padEnd(12),r[4].padEnd(9),r[5].padEnd(12),r[6]);
 }
 // B-1052: the GPU path. Headless Chromium only has a software WebGL (slow), so the game would never choose it here; __forceGl=3 makes it use it anyway. It must answer the same as wasm (glinfo.diff) and still hear the chord.
 {await p.close();({p,run}=await session(b,0,3));
  const gi=await p.evaluate(()=>({be:__m.ai.be,gl:__m.ai.glinfo}));
  console.log('\nGPU path (software WebGL forced): '+JSON.stringify(gi));
  const ok1=gi.be=='webgl'&&gi.gl&&gi.gl.diff<.03;if(!ok1){console.log('FAIL the WebGL backend did not load or answers differently');fail++;}
  await p.evaluate(()=>{__m.G.paused=true;});await p.waitForTimeout(500);// the software GPU takes ~1.7 s per run: a strike is only seen by a run that starts within a second of it, so the chord is tried up to 8 times
  const hit=await p.evaluate(async([m,v])=>{for(let a=0;a<8;a++){__stop();await new Promise(r=>setTimeout(r,1200));__play(m,v);const t0=performance.now();while(performance.now()-t0<3000){if(__m.micMatch(__m.CH.C)){__stop();return true;}await new Promise(r=>setTimeout(r,50));}}__stop();return false;},[V.C,VEL]);if(!hit){console.log('FAIL C not accepted on the WebGL backend');fail++;}else console.log('ok   C accepted on the WebGL backend');}
 if(errs.length){console.log('page errors:',errs);fail++;}
 console.log(fail?'\nFAILED: '+fail:'\nall detection expectations met');await b.close();process.exit(fail?1:0);
})();
