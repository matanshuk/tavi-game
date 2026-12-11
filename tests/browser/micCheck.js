// Mic check test (B-10): runs the settings mic check with generated piano audio (same stub as detect.js), then checks the saved
// values, their safe limits, the effect on micCfg() and the reset. Usage: node tests/browser/micCheck.js
process.env.TAVI_TEST_TIMEOUT=process.env.TAVI_TEST_TIMEOUT||'420'; // this test runs the whole mic check twice with generated audio (about 3 minutes)
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const ios=require('./ios');
const GT=require('./guitar');
// chord voicings from a name: bass note below the middle, triad above (MIDI)
const PC={C:0,Db:1,D:2,Eb:3,E:4,F:5,'F#':6,G:7,Ab:8,A:9,Bb:10,B:11};
const voice=n=>{const m=/^([A-G][#b]?)(m?)$/.exec(n),r=PC[m[1]],iv=m[2]?[0,3,7]:[0,4,7];return [40+((r+8)%12),...iv.map(i=>60+r+i)];};
const VEL=.63,ITEMV=+(process.env.ITEMV||.3);
// the asked chords of the check, in the game's order (src/js/25-mic.js MC_STEPS): [chord, volume]
const STEPS=[['C',1],['Am',1],['F',1],['G',1],['E',1],['Bb',1],['F#m',1],['Eb',1],['C',.4],['G',.4],['Am',.4]];
// chords NOT asked by the check (other keys), to see whether what was learned carries over; and wrong chords that must never be accepted
const RIGHT=['D','A','Dm','Em','Gm','Ab','Fm','F#'];
const WRONG=[['F','C'],['Am','C'],['G','D'],['Dm','F'],['Em','G'],['Bb','Eb']];
const COLOURS={flat:{hp:0,lp:0,g:1,room:0},coloured:{hp:250,lp:3000,g:.008,room:.00003,pk:[[0,12],[7,-8]]}};if(process.env.COLOUR){const [hp,lp,g,a,b]=process.env.COLOUR.split(',').map(Number);COLOURS.coloured={hp,lp,g,room:.00003,pk:[[0,a],[7,b]]};}if(process.env.ONLY)for(const k of Object.keys(COLOURS))if(k!=process.env.ONLY)delete COLOURS[k];// // coloured: a small phone speaker / far mic: bass cut, treble cut, quiet, and a resonance that boosts every C and dulls every G
(async()=>{
 ios.skipWebkit('micCheck.js');
 const b=await ios.launch(),WK=ios.engine()=='webkit';console.log('engine: '+ios.engine());
 const ctx=await b.newContext(ios.device({width:844,height:390}));await ctx.addInitScript(ios.install); // an iPhone with the iOS shim (B-38): no mic while the audio session is 'playback' or before a tap
 const p=await ctx.newPage();
 const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
 const chk=(ok,m)=>{console.log((ok?'ok   ':'FAIL ')+m);if(!ok)fails.push(m);};
 await p.addInitScript(()=>{
  localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true,tips:{off:1}}));
  if(typeof __RawAudioContext=='undefined')return;
  const tc=new __RawAudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;window.__dest=dest;
  __ios.stream=()=>dest.stream.clone(); // the shim refuses it like iOS does in 'playback' (B-36), without a tap, or when __ios.gumFail is set
  let live=[];
  window.__stop=()=>{for(const s of live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}live=[];};
  window.__col={hp:0,lp:0,g:1,room:0};
  {const len=tc.sampleRate*6,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);let a=0,e=0;for(let i=0;i<len;i++){a=a*.985+(Math.random()*2-1);d[i]=a;}for(let i=0;i<len;i++)e+=d[i]*d[i];const k=1/Math.sqrt(e/len);for(let i=0;i<len;i++)d[i]*=k;
   const rs=tc.createBufferSource();rs.buffer=buf;rs.loop=true;const rg=tc.createGain();rg.gain.value=0;rs.connect(rg).connect(dest);rs.start();window.__setRoom=r=>{rg.gain.value=r;};} // a room: continuous brown noise at a given RMS
  window.__play=(midis,vel)=>{tc.resume();const PB=__m.PB,ks=Object.keys(PB).map(Number);
   for(const m of midis){let best=ks[0];for(const k of ks)if(Math.abs(m-k)<Math.abs(m-best))best=k;
    const s=tc.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const g=tc.createGain();g.gain.value=vel*__col.g/Math.sqrt(midis.length/3);let out=s.connect(g);if(__col.hp){const f=tc.createBiquadFilter();f.type='highpass';f.frequency.value=__col.hp;out=out.connect(f);const f2=tc.createBiquadFilter();f2.type='highpass';f2.frequency.value=__col.hp;out=out.connect(f2);}if(__col.pk)for(const [pc,db] of __col.pk)for(let o=2;o<=7;o++){const f=tc.createBiquadFilter();f.type='peaking';f.frequency.value=440*2**((pc-9)/12+o-4);f.Q.value=10;f.gain.value=db;out=out.connect(f);}if(__col.lp){const f=tc.createBiquadFilter();f.type='lowpass';f.frequency.value=__col.lp;out=out.connect(f);}out.connect(dest);s.start();live.push({s,g});}};
  window.__noise=vel=>{tc.resume();const len=tc.sampleRate*4,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
   const s=tc.createBufferSource();s.buffer=buf;s.loop=true;const g=tc.createGain();g.gain.value=vel;s.connect(g).connect(dest);s.start();live.push({s,g});};
 });
 await p.addInitScript(GT.INIT);   // a fake guitar for the guitar-mode check (B-1021); needs __tc and __dest from above
 await p.goto(await ios.url());
 await ios.tap(p); // the first tap, like a player's (iOS allows audio and the mic only after one)
 await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'));
 await p.evaluate(()=>{__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:60});}); // loads the piano samples
 await p.waitForFunction(()=>Object.keys(__m.PB).length>=15&&__m.det.ready,null,{timeout:20000}).catch(async()=>{
  console.log('FAIL the mic did not start when a run began (iOS rules: no mic in the playback session): '+JSON.stringify(await p.evaluate(()=>({on:__m.det.on,ready:__m.det.ready,samples:Object.keys(__m.PB).length,gumCalls:__ios.gumCalls,session:__ios.session}))));await b.close();process.exit(1);});await p.evaluate(()=>{__m.toMenu();__m.stopMic();});
 const st=()=>p.evaluate(()=>__m.mc.state);
 const until=async(s,t=12000)=>{await p.waitForFunction(x=>__m.mc.state==x||__m.mc.state=='error',s,{timeout:t});
  const e=await p.evaluate(()=>__m.mc.state=='error'?__m.micErrText(__m.mc.err):null);
  if(e&&s!='error'){console.log('FAIL the mic did not start under iOS rules: '+e);await b.close();process.exit(1);}}; // B-36 / B-38: e.g. refused in the 'playback' session
 chk(await p.evaluate(()=>{const c=__m.micCfg();return c.thr==.74&&c.gate==.0004&&c.mar==.025&&c.corr.every(v=>v==1);}),'no check done: defaults .74 / .0004 / .025 and no note correction');
 const sleep=ms=>p.waitForTimeout(ms);
 // a game run (it starts the mic and loads the piano samples), and the same chords played through a colouring "speaker": how many right chords are accepted, how many wrong ones
 const inRun=async(col)=>{await p.evaluate(c=>{Object.assign(__col,c);__setRoom(c.room);__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:60});},col);
  await p.waitForFunction(()=>Object.keys(__m.PB).length>=15&&__m.det.ready,null,{timeout:20000});};
 const measure=(col,items)=>p.evaluate(async([col,items])=>{Object.assign(__col,col);const out=[];
  for(const it of items){__stop();await new Promise(r=>setTimeout(r,450));__play(it.m,it.v);const c=__m.CH[it.ask];let hit=false;const t0=performance.now();while(performance.now()-t0<1100){if(__m.micMatch(c))hit=true;await new Promise(r=>setTimeout(r,40));}out.push(hit);}
  __stop();return out;},[col,items]);
 const items=[...RIGHT.map(n=>({m:voice(n),ask:n,v:VEL*ITEMV})),...WRONG.map(([pl,ask])=>({m:voice(pl),ask,v:VEL*ITEMV}))];// a bit softer than the check's loud chords
 const score=r=>({right:r.slice(0,RIGHT.length).filter(Boolean).length,wrong:r.slice(RIGHT.length).filter(Boolean).length});
 const res={};
 for(const name of Object.keys(COLOURS)){
  const col=COLOURS[name];
  await inRun(col);const before=score(await measure(col,items));await p.evaluate(()=>{__m.toMenu();__m.stopMic();});
  // the check itself, with this colouring
  await p.evaluate(c=>{Object.assign(__col,c);__setRoom(c.room);__m.openScr('settings');__m.mc.start();},col);
  for(let i=0;i<STEPS.length;i++){
   await until('wait',15000);await p.evaluate(([m,v])=>__play(m,v),[voice(STEPS[i][0]),VEL*STEPS[i][1]]);
   await p.waitForFunction(k=>__m.mc.i!=k,i,{timeout:8000}).catch(()=>{});
   await p.evaluate(()=>__stop());if(process.env.DBG)console.log('   step',i,JSON.stringify(await p.evaluate(()=>({i:__m.mc.i,st:__m.mc.state,msg:__m.mc.msg,n:__m.mc.takes.length,last:__m.mc.takes.slice(-1)[0]}))));await sleep(700);}
  await until('quiet',3000);await until('test',6000);
  for(const n of ['C','F','G'])for(const g of [1]){await p.evaluate(([m,v])=>__play(m,v),[voice(n),VEL*.3]);await sleep(2000);await p.evaluate(()=>__stop());await sleep(500);}
  const fin=await p.evaluate(()=>({o:JSON.parse(JSON.stringify(__m.opt.mic)),tests:__m.mc.tests,ls:JSON.parse(localStorage.getItem('tavi-ch1')).mic}));
  const js=await p.evaluate(async()=>{const j=__m.mc.json();let copied=null;try{copied=await __m.mc.copy();}catch(e){copied='threw '+e;}return {j,copied};});
  await p.evaluate(()=>__m.mc.finishTest());
  await inRun(col);const after=score(await measure(col,items));
  res[name]={before,after,fin,js};
  console.log('  '+name+': right chords accepted '+before.right+'/'+RIGHT.length+' before, '+after.right+'/'+RIGHT.length+' after the check; wrong chords accepted '+before.wrong+' before, '+after.wrong+' after (of '+WRONG.length+')');
  console.log('     learned thr '+fin.o.thr+' snr '+fin.o.snr+' quiet '+fin.o.quiet+' gate '+fin.o.gate+' mar '+fin.o.mar+' corr '+(fin.o.corr?fin.o.corr.join(' '):'none')+'; good takes '+fin.o.takes.filter(t=>t.ok).length+'/'+fin.o.takes.length+'; free test old/new '+fin.tests.filter(t=>t.old).length+'/'+fin.tests.filter(t=>t.now).length+' of '+fin.tests.length);
  await p.evaluate(()=>{__m.toMenu();__m.stopMic();__m.opt.mic&&__m.mc.reset();});
 }
 if(process.env.ONLY){console.log('explore only');process.exit(0);}
 const C=res.coloured,F=res.flat;
 chk(C.after.right>C.before.right+1,'coloured audio (bass cut, treble cut, quiet): the check raises accepted right chords ('+C.before.right+' -> '+C.after.right+')');
 chk(C.after.wrong==0&&C.before.wrong==0,'coloured audio: no wrong chord accepted, before or after');
 chk(F.after.right>=F.before.right&&F.after.wrong==0,'a plain piano: the check never makes it worse ('+F.before.right+' -> '+F.after.right+'), no wrong chord accepted');
 chk(C.fin.o.takes.length==STEPS.length&&C.fin.o.takes.every(t=>t.ok),'all '+STEPS.length+' asked chords recorded as good takes');
 chk(C.fin.o.thr>=.68&&C.fin.o.thr<=.74&&C.fin.o.gate>=.0001&&C.fin.o.gate<=.02&&C.fin.o.mar>=.02&&C.fin.o.mar<=.03&&C.fin.o.snr>=1.5&&C.fin.o.snr<=2.5,'learned values within the safe limits');
 chk(!C.fin.o.corr||(C.fin.o.corr.length==12&&C.fin.o.corr.every(v=>v>=.4&&v<=2.5)),'note correction has 12 values within .4-2.5');
 chk(C.fin.ls&&C.fin.ls.thr==C.fin.o.thr&&C.fin.ls.takes.length==STEPS.length,'saved in localStorage');
 chk(C.fin.tests.length>=2&&C.fin.tests.filter(t=>t.now).length>C.fin.tests.filter(t=>t.old).length,'free test: more chords recognised with the new settings than the old ('+C.fin.tests.filter(t=>t.old).length+' -> '+C.fin.tests.filter(t=>t.now).length+' of '+C.fin.tests.length+')');
 // B-31: the data to send: valid JSON, numbers only, small
 const J=(()=>{try{return JSON.parse(C.js.j);}catch(e){return null;}})();
 chk(J&&J.app=='tavi-mic'&&J.v==1&&J.takes.length==STEPS.length&&J.takes.every(t=>t.raw.length==12)&&J.cfg&&J.ua&&C.js.j.length<9000,'"Copy my mic data": valid JSON, '+C.js.j.length+' characters, takes and settings, no audio');
 chk(!/data:|base64/.test(C.js.j),'the data holds numbers only');
 chk(typeof C.js.copied=='boolean','the copy button ran without error (clipboard result here: '+C.js.copied+')');
 require('fs').writeFileSync(path.join(__dirname,'..','..','screens','mic-data-sample.json'),C.js.j);
 // safety: bad checks are clamped, and bogus takes leave the defaults
 const lim=await p.evaluate(()=>{const f=__m.micFit,flat=Array(12).fill(1/12);return {none:f([],0),junk:f([{ask:'C',raw:flat,rms:.01,ok:true}],0),bad:f([{ask:'C',raw:Array(12).fill(0),rms:.01,ok:true}],9)};});
 chk(lim.none.thr==.74&&lim.none.corr==null&&lim.none.gate==.0004,'no takes: the defaults');
 chk(lim.junk.thr<=.74&&lim.junk.thr>=.68&&(!lim.junk.corr||lim.junk.corr.every(v=>v>=.4&&v<=2.5)),'a take of flat noise is clamped');
 chk(lim.bad.gate<=.02&&lim.bad.thr<=.74,'a silent take with a loud room: clamped');
 chk(await p.evaluate(()=>{__m.opt.mic={thr:.1,gate:5,mar:9,corr:[0,99,1,1,1,1,1,1,1,1,1,1]};const c=__m.micCfg();return c.thr==.68&&c.gate==.02&&c.mar==.03&&c.corr[0]==.4&&c.corr[1]==2.5;}),'a corrupted saved value is clamped');
 chk(await p.evaluate(()=>!__m.det.on),'mic is off again when the check ends');
 // leaving Settings mid-check releases the mic
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.start();});await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on),'mic on during the check');
 await p.evaluate(()=>{__m.toMenu();});
 chk(await p.evaluate(()=>!__m.det.on&&__m.mc.state=='idle'),'leaving Settings mid-check stops the mic');
 // B-36: iOS audio session switches to play-and-record for the mic and back to playback after
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.start();});await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on&&__ios.session=='play-and-record'),'mic starts with the session in play-and-record (iOS)');
 await p.evaluate(()=>__m.mc.cancel());
 chk(await p.evaluate(()=>__ios.session=='playback'),'session back to playback after the check');
 // B-36: messages: "blocked" only when the player denied it; otherwise the real reason
 for(const [name,want] of [['NotAllowedError','blocked'],['NotReadableError','NotReadableError']]){
  await p.evaluate(n=>{__ios.gumFail=n;__m.openScr('settings');__m.mc.start();},name);
  await p.waitForTimeout(300);
  const t=await p.evaluate(()=>({st:__m.mc.state,tx:__m.micErrText(__m.mc.err)}));
  chk(t.st=='error'&&t.tx.includes(want),'mic error '+name+' says: '+t.tx.slice(0,50));
  await p.evaluate(()=>{__ios.gumFail=null;__m.mc.cancel();});
 }
 // reset
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.reset();});
 const z=await p.evaluate(()=>({c:__m.micCfg(),has:'mic' in JSON.parse(localStorage.getItem('tavi-ch1'))}));
 chk(z.c.thr==.74&&z.c.gate==.0004&&!z.has,'Reset to default restores .74 / .0004 and clears the saved values');

 // B-1021: the same check with a guitar ("Playing: Guitar"): its own steps and its own saved result (opt.micG); the piano's values and result stay as they were
 {await p.evaluate(()=>{__m.opt.mic={thr:.7,gate:.001,mar:.025,snr:2,takes:[]};__m.opt.play='guitar';__m.openScr('settings');});
  chk(await p.evaluate(()=>{const r=document.querySelector('#playRow');return !!r&&!r.hidden&&[...r.querySelectorAll('button')].map(b=>b.dataset.v).join()=='piano,guitar';}),'Settings shows "Playing: Piano / Guitar" while the input is Mic');
  chk(await p.evaluate(()=>__m.isGtr()&&__m.micKey()=='micG'&&__m.micCfg().thr==.74&&__m.micCfg().snr==2.5),'guitar mode: no guitar check yet, the defaults (the piano check is not used)');
  await p.evaluate(()=>__m.mc.start());
  const GS=['C','Am','G','Em','D','E','A','Dm','C','G','Am'],VG=[.5,.5,.5,.5,.5,.5,.5,.5,.12,.12,.12];
  chk(await p.evaluate(()=>__m.mcSteps().length==12&&/^Strum an open C/.test(__m.mcSteps()[0][1])),'guitar mode: the mic check asks for open-shape strums');
  for(let i=0;i<GS.length;i++){
   await until('wait',15000);
   await p.evaluate(([m,v,i])=>__strum(m,{kind:'steel',dir:'down',gap:20,vel:v,seed:i+1}),[GT.SHAPES[GS[i]],VG[i],i]);
   await p.waitForFunction(k=>__m.mc.i!=k,i,{timeout:8000}).catch(()=>{});
   await p.evaluate(()=>{__stop();__gstop();});await sleep(700);}
  await until('quiet',3000);await sleep(3600);await until('test',6000);
  for(const n of ['C','G','Am']){await p.evaluate(m=>__strum(m,{kind:'steel',dir:'down',gap:20,vel:.3,seed:3}),GT.SHAPES[n]);await sleep(2000);await p.evaluate(()=>{__stop();__gstop();});await sleep(500);}
  const g=await p.evaluate(()=>({g:JSON.parse(JSON.stringify(__m.opt.micG||null)),c:__m.micCfg(),ls:JSON.parse(localStorage.getItem('tavi-ch1')),j:JSON.parse(__m.mc.json())}));
  await p.evaluate(()=>__m.mc.finishTest());
  console.log('     guitar saved '+JSON.stringify({thr:g.g&&g.g.thr,snr:g.g&&g.g.snr,gate:g.g&&g.g.gate,good:g.g&&g.g.takes.filter(t=>t.ok).length,heard:g.g&&g.g.takes.map(t=>t.heard).join(' ')}));
  chk(g.g&&g.g.takes.length==GS.length&&g.g.takes.every(t=>t.ok),'guitar: all '+GS.length+' strums recorded as good takes');
  chk(g.g&&g.g.takes.slice(0,8).every(t=>t.own>=.6),'guitar: the open chords were heard as the asked chords (own similarity >= .6): '+(g.g&&g.g.takes.map(t=>t.own).join(' ')));
  chk(g.g&&g.g.thr>=.68&&g.g.thr<=.74&&g.g.gate>=.0001&&g.g.gate<=.02&&g.g.mar>=.02&&g.g.mar<=.03&&g.g.snr>=1.5&&g.g.snr<=2.5,'guitar: learned values within the safe limits');
  chk(g.ls.micG&&g.ls.micG.thr==g.g.thr&&g.ls.mic&&g.ls.mic.thr==.7&&g.ls.mic.snr==2,'guitar result saved as micG, the piano result is untouched');
  chk(g.j.inst=='guitar'&&g.j.takes.length==GS.length&&g.j.cfg&&g.j.cfg.thr==g.g.thr,'"Copy my mic data" says which instrument (guitar) and carries the guitar takes');
  await p.evaluate(()=>{__m.opt.play='piano';});
  chk(await p.evaluate(()=>__m.micCfg().thr==.7&&JSON.parse(__m.mc.json()).inst=='piano'),'back on Piano: the piano result applies and the data says piano');
  await p.evaluate(()=>{__m.opt.play='guitar';__m.openScr('settings');__m.mc.reset();});
  chk(await p.evaluate(()=>!('micG' in JSON.parse(localStorage.getItem('tavi-ch1')))&&'mic' in JSON.parse(localStorage.getItem('tavi-ch1'))),'Reset to default in guitar mode clears only the guitar values');
  await p.evaluate(()=>{delete __m.opt.mic;__m.opt.play='piano';});}
 if(errs.length){console.log('page errors:',errs);fails.push('page errors');}
 await b.close();console.log(fails.length?'FAILED: '+fails.length:'mic check ok');process.exit(fails.length?1:0);
})();
