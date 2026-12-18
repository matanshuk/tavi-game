// Mic check test (B-10, B-1049, B-1051: the check is a stage you play): runs the mic check stage with generated piano and guitar audio (same stub as detect.js): the ring fills while a chord is held,
// a wrong chord asks again, there is no Skip button, a silent room still ends the stage by itself, the result is saved and the mic let go. Usage: node tests/browser/micCheck.js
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
 const warnTxt=()=>p.evaluate(()=>{const w=document.getElementById('warn');return w&&!w.hidden?w.textContent:'';});
 // s is a state or a list of states. The quiet step lasts only MC_QUIET (3 s) and then turns into 'done' by itself, so a test that sleeps or is slow (a loaded CI runner) must wait for "quiet or done", never for 'quiet' alone (B-1047).
 const until=async(s,t=12000)=>{try{await p.waitForFunction(x=>[].concat(x).includes(__m.mc.state)||(!document.getElementById('warn').hidden&&document.getElementById('warn').textContent),s,{timeout:t});}catch(e){console.log('DIAG until '+JSON.stringify(s)+' stuck: '+JSON.stringify(await p.evaluate(()=>({st:__m.mc.state,i:__m.mc.i,n:__m.mc.takes.length,msg:__m.mc.msg,tries:__m.mc.tries,paused:__m.G.paused,gs:__m.G.state,iv:!!__m.mc.iv,t0:performance.now()-__m.mc.t0}))));throw e;}
  const e=await warnTxt();
  if(e&&s!='error'){console.log('FAIL the mic did not start under iOS rules: '+e);await b.close();process.exit(1);}}; // B-36 / B-38: e.g. refused in the 'playback' session

 const sleep=ms=>p.waitForTimeout(ms);
 // One asked chord, played the way a player does: strike, and when the game says "Try again" (the model missed the strike, e.g. on a loaded machine) strike again, because a held chord
 // gives no new onset (B-1047). Returns the ms from the last strike to the step being done; retries are counted in `retries`.
 let retries=0;
 const playStep=async(i,strike,stop)=>{for(let a=0;a<3;a++){
   await until('wait',15000);const t=await p.evaluate(()=>__m.mc.tries),t0=Date.now();await strike();
   await p.waitForFunction(([k,n])=>__m.mc.i!=k||__m.mc.tries>n,[i,t],{timeout:20000}).catch(()=>{});
   const ms=Date.now()-t0;await stop();const adv=await p.evaluate(k=>__m.mc.i!=k,i);await sleep(700);if(adv)return ms;retries++;console.log('     step '+i+': not taken at try '+(a+1)+', striking again');}
  return -1;};
 chk(await p.evaluate(()=>!document.getElementById('bSkip')&&!/Copy my mic data/.test(document.body.innerText)&&typeof __m.mc.copy=='undefined'&&typeof __m.mc.skip=='undefined'),'no Skip button and no mic data export anywhere');
 await p.evaluate(()=>{__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:60});});
 await p.waitForFunction(()=>Object.keys(__m.PB).length>=15&&__m.det.ready,null,{timeout:30000});await p.evaluate(()=>{__m.toMenu();__m.stopMic();});
 // B-1049 / B-1051: how the stage behaves: signs wait, the eye shows the notes, the ring fills while the chord is held, a wrong chord asks again, nothing counts as a run
 {const snap=await p.evaluate(()=>({st:JSON.stringify(__m.stats),pr:JSON.stringify(__m.prog)}));
  await p.evaluate(()=>{__m.micStage();});
  await until('wait',30000);await p.waitForFunction(()=>__m.G.hold,null,{timeout:15000});
  const x0=await p.evaluate(()=>__m.front().x);await sleep(700);
  chk(await p.evaluate(x=>{const h=document.getElementById('mcHud');return __m.G.mode=='micstage'&&__m.G.state=='play'&&!h.hidden&&/Play C major/.test(h.textContent)&&__m.G.hold&&Math.abs(__m.front().x-x)<.5&&__m.front().ch.name=='C';},x0),'stage: the C sign waits for the chord, the top bar says how to play it');
  chk(await p.evaluate(()=>{const hs=[...document.querySelectorAll('#kb .k.hint')];return hs.length>=3&&hs.every(k=>[0,4,7].includes(+k.dataset.m%12));}),'stage: the eye lights the notes of C (C, E, G) on the on-screen keys');
  // the ring: the chord is played, the state goes wait -> hold, the ring fills, then the sign breaks and the stage moves on. Time it from the strike.
  const t=await p.evaluate(async([m,v])=>{const seen=[],t0=performance.now();__play(m,v);let tHold=-1;
   while(performance.now()-t0<6000){const s=__m.mc.state;if(s=='hold'){if(tHold<0)tHold=performance.now()-t0;seen.push(+__m.mc.hold.toFixed(2));}if(__m.mc.i==1)return {done:performance.now()-t0,tHold,seen,hud:document.getElementById('mcC').textContent};await new Promise(r=>setTimeout(r,20));}
   return {done:-1,tHold,seen};},[voice('C'),VEL]);
  await p.evaluate(()=>__stop());await sleep(700);
  console.log('     step time: chord heard after '+Math.round(t.tHold)+' ms, ring full and sign broken after '+Math.round(t.done)+' ms ('+t.seen.length+' ring samples)');
  chk(t.tHold>0&&t.seen.length>=3&&t.seen[0]<.6&&t.seen[t.seen.length-1]>=.6&&t.seen.every((v,i)=>!i||v>=t.seen[i-1]-.001),'stage: the ring fills step by step while the chord is held ('+t.seen.slice(0,12).join(' ')+' ...)');
  chk(t.done>0&&t.done<1500,'stage: the step is done well under 1.5 s after the strike ('+Math.round(t.done)+' ms)');
  chk(await p.evaluate(()=>__m.mc.takes.length==1&&__m.mc.takes[0].ok&&__m.mc.takes[0].ask=='C'),'stage: a played C is recorded as a good take and the stage moves on');
  await p.evaluate(([m,v])=>__play(m,v),[voice('G'),VEL]);// Am asked, G played
  await p.waitForFunction(()=>/Try again/.test(__m.mc.msg),null,{timeout:20000});await p.evaluate(()=>__stop());
  chk(await p.evaluate(()=>__m.mc.i==1&&__m.mc.state=='wait'&&__m.mc.takes.length==1&&/Try again/.test(document.getElementById('mcHud').textContent)&&__m.front().ch.name=='Am'),'stage: a wrong chord is not taken, the bar asks again and the sign stays');
  chk(await p.evaluate(()=>__m.mc.hold==0),'stage: the wrong chord never filled the ring');
  await sleep(700);await playStep(1,()=>p.evaluate(([m,v])=>__play(m,v),[voice('Am'),VEL]),()=>p.evaluate(()=>__stop()));await p.waitForFunction(()=>__m.mc.i==2,null,{timeout:20000});await sleep(500);
  chk(await p.evaluate(()=>__m.mc.takes.length==2&&__m.mc.takes[1].ok&&__m.mc.takes[1].ask=='Am'),'stage: after the retry the right chord is taken');
  chk(await p.evaluate(snap=>__m.G.score==0&&__m.G.stats.ok==0&&__m.G.stats.miss==0&&JSON.stringify(__m.stats)==snap.st&&JSON.stringify(__m.prog)==snap.pr,snap),'stage: no score, no hit or miss, nothing added to stats or progress');
  await p.evaluate(()=>__m.toMenu());
  chk(await p.evaluate(()=>!__m.det.on&&__m.mc.state=='idle'&&!__m.opt.mic),'stage: leaving it half way saves nothing and lets the mic go');
  // a silent room: no Skip, yet every chord ends after its tries and the quiet step ends by itself, so the stage always finishes
  await p.evaluate(()=>{__m.mc.idle=700;__m.micStage();});await until('wait',30000);
  await until('done',90000);
  chk(await p.evaluate(()=>{const o=__m.opt.mic;return o&&o.takes.length==11&&o.takes.every(t=>!t.ok)&&/Only 0 chords/.test(document.getElementById('oS').textContent)&&!document.getElementById('over').hidden&&!document.querySelector('#oX button.ghost:not(:last-child)');}),'stage: nothing played ends the stage by itself, on the panel, with no chord heard and no data button');
  await p.evaluate(()=>{__m.mc.idle=25000;__m.toMenu();__m.openScr('settings');__m.mc.reset();__m.toMenu();});}
 // the whole check with a plain piano (loud, then soft): every chord heard, result panel, saved, mic let go
 await p.evaluate(()=>{Object.assign(__col,{hp:0,lp:0,g:1,room:0});__setRoom(0);__m.micStage();});
 const times=[];
 for(let i=0;i<STEPS.length;i++){
  times.push(await playStep(i,()=>p.evaluate(([m,v])=>__play(m,v),[voice(STEPS[i][0]),VEL*STEPS[i][1]]),()=>p.evaluate(()=>__stop())));
  if(process.env.DBG)console.log('   step',i,JSON.stringify(await p.evaluate(()=>({i:__m.mc.i,st:__m.mc.state,msg:__m.mc.msg,n:__m.mc.takes.length,last:__m.mc.takes.slice(-1)[0]}))));}
 await until(['quiet','done'],30000);await until('done',10000);
 console.log('     piano steps took '+times.join(' ')+' ms each ('+retries+' re-strikes)');
 chk(await p.evaluate(()=>!document.getElementById('over').hidden&&/Mic check done/.test(document.getElementById('oT').textContent)&&/Chords heard/.test(document.getElementById('oX').textContent)&&!__m.det.on),'the stage ends on its result panel and lets the mic go');
 const fin=await p.evaluate(()=>({o:JSON.parse(JSON.stringify(__m.opt.mic)),ls:JSON.parse(localStorage.getItem('tavi-ch1')).mic,txt:document.getElementById('over').innerText}));
 chk(Array.isArray(fin.o.lev)&&fin.o.lev.length==12&&fin.o.lev.filter(v=>typeof v=='number'&&v>=.21&&v<=1).length>=10,'B-1073: the check saves a calibration: how strongly each note name was heard ('+JSON.stringify(fin.o.lev)+')');
 chk(fin.o.takes.length==STEPS.length&&fin.o.takes.every(t=>t.ok),'all '+STEPS.length+' asked chords (loud and soft) recorded as good takes: '+fin.o.takes.map(t=>t.ok?'+':'-').join(''));
 chk(fin.ls&&fin.ls.takes.length==STEPS.length,'saved in localStorage');
 chk(!/\bAI\b|Classic|Copy my mic data/.test(fin.txt),'the result panel has no "AI", "Classic" or data button');
 chk(Math.max(...times)<2500,'every step of the plain-piano check finished within 2.5 s of its strike (slowest '+Math.max(...times)+' ms)');
 // wrong chords never fill the ring: the chords of the check asked, a near chord played
 await p.evaluate(()=>{__m.opt.mic&&__m.mc.reset();__m.micStage();});await until('wait',15000);
 for(const [pl,ask] of [['F','C'],['Am','C']]){
  const r=await p.evaluate(async([m,v])=>{let max=0;__play(m,v);const t0=performance.now();while(performance.now()-t0<1900){max=Math.max(max,__m.mc.hold);await new Promise(r=>setTimeout(r,20));}__stop();return max;},[voice(pl),VEL]);
  chk(r==0,pl+' played while C is asked: the ring stays empty');await sleep(900);await p.evaluate(()=>{__m.mc.tries=0;});}
 await p.evaluate(()=>__m.toMenu());
 chk(await p.evaluate(()=>!__m.det.on),'mic is off again when the check ends');
 // leaving Settings mid-check releases the mic
 await p.evaluate(()=>__m.micStage());await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on),'mic on during the check');
 await p.evaluate(()=>{__m.toMenu();});
 chk(await p.evaluate(()=>!__m.det.on&&__m.mc.state=='idle'),'leaving Settings mid-check stops the mic');
 // B-36: iOS audio session switches to play-and-record for the mic and back to playback after
 await p.evaluate(()=>__m.micStage());await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on&&__ios.session=='play-and-record'),'mic starts with the session in play-and-record (iOS)');
 await p.evaluate(()=>__m.toMenu());
 chk(await p.evaluate(()=>__ios.session=='playback'),'session back to playback after the check');
 // B-36: messages: "blocked" only when the player denied it; otherwise the real reason
 for(const [name,want] of [['NotAllowedError','blocked'],['NotReadableError','NotReadableError']]){
  await p.evaluate(n=>{__ios.gumFail=n;__m.openScr('settings');__m.micStage();},name);
  await p.waitForTimeout(500);
  const t=await p.evaluate(()=>({st:__m.mc.state,gs:__m.G.state,tx:document.getElementById('warn').hidden?'':document.getElementById('warn').textContent}));
  chk(t.st=='idle'&&t.gs=='menu'&&t.tx.includes(want),'mic error '+name+' sends the player back to the menu and says: '+t.tx.slice(0,50));
  await p.evaluate(()=>{__ios.gumFail=null;__m.toMenu();});
 }
 // reset
 await p.evaluate(()=>{__m.opt.mic={takes:[]};__m.openScr('settings');__m.mc.reset();});
 chk(await p.evaluate(()=>!('mic' in JSON.parse(localStorage.getItem('tavi-ch1')))),'Reset to default clears the saved check');

 // B-1021: the same check with a guitar ("Playing: Guitar"): its own steps and its own saved result (opt.micG); the piano's result stays as it was
 {await p.evaluate(()=>{__m.opt.mic={takes:[]};__m.opt.play='guitar';__m.openScr('settings');});
  chk(await p.evaluate(()=>{const r=document.querySelector('#playRow');return !!r&&!r.hidden&&[...r.querySelectorAll('button')].map(b=>b.dataset.v).join()=='piano,guitar';}),'Settings shows "Playing: Piano / Guitar" while the input is Mic');
  chk(await p.evaluate(()=>__m.isGtr()&&__m.micKey()=='micG'),'guitar mode: its own result key (micG)');
  await p.evaluate(()=>__m.micStage());
  const GS=['C','Am','G','Em','D','E','A','Dm','C','G','Am'],VG=[.5,.5,.5,.5,.5,.5,.5,.5,.12,.12,.12];
  await until('wait',30000);
  chk(await p.evaluate(()=>__m.mcSteps().length==12&&/^Strum an open C/.test(__m.mcSteps()[0][1])),'guitar mode: the mic check asks for open-shape strums');
  chk(await p.evaluate(()=>{const h=document.getElementById('mcHud');return !h.hidden&&/x32010/.test(h.textContent)&&!document.querySelector('#kb.on');}),'guitar mode: the shape (x32010) is on screen and there are no piano keys');
  for(let i=0;i<GS.length;i++)await playStep(i,()=>p.evaluate(([m,v,i])=>__strum(m,{kind:'steel',dir:'down',gap:20,vel:v,seed:i+1}),[GT.SHAPES[GS[i]],VG[i],i]),()=>p.evaluate(()=>{__stop();__gstop();}));
  await until(['quiet','done'],30000);await until('done',10000);
  const g=await p.evaluate(()=>({g:JSON.parse(JSON.stringify(__m.opt.micG||null)),ls:JSON.parse(localStorage.getItem('tavi-ch1'))}));
  console.log('     guitar saved good takes '+(g.g&&g.g.takes.filter(t=>t.ok).length)+'/'+GS.length+': '+(g.g&&g.g.takes.map(t=>t.ok?'+':'-').join('')));
  chk(g.g&&g.g.takes.length==GS.length&&g.g.takes.filter(t=>t.ok).length>=GS.length-1,'guitar: at least '+(GS.length-1)+' of '+GS.length+' strums heard (a synthesized guitar is only a model)');
  chk(g.ls.micG&&g.ls.mic&&g.ls.mic.takes.length==0,'guitar result saved as micG, the piano result is untouched');
  await p.evaluate(()=>{__m.opt.play='guitar';__m.openScr('settings');__m.mc.reset();});
  chk(await p.evaluate(()=>!('micG' in JSON.parse(localStorage.getItem('tavi-ch1')))&&'mic' in JSON.parse(localStorage.getItem('tavi-ch1'))),'Reset to default in guitar mode clears only the guitar result');
  await p.evaluate(()=>{delete __m.opt.mic;__m.opt.play='piano';});}
 if(errs.length){console.log('page errors:',errs);fails.push('page errors');}
 await b.close();console.log(fails.length?'FAILED: '+fails.length:'mic check ok');process.exit(fails.length?1:0);
})();
