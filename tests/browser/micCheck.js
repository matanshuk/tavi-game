// Mic check test (B-10): runs the settings mic check with generated piano audio (same stub as detect.js), then checks the saved
// values, their safe limits, the effect on micCfg() and the reset. Usage: node tests/browser/micCheck.js
const path=require('path');
const { chromium } = require('playwright');
const V={C:[48,55,60,64,67],G7:[43,55,59,62,65],'C/E':[52,55,60,67]};
const PLAY=[[V.C,.63],[V.G7,.63],[V['C/E'],.63],[V.C,.06],[V.C,.63]]; // per chord step: notes, volume
(async()=>{
 const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1280,height:720}});
 const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
 const chk=(ok,m)=>{console.log((ok?'ok   ':'FAIL ')+m);if(!ok)fails.push(m);};
 await p.addInitScript(()=>{
  localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true}));
  const tc=new AudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;window.__dest=dest;
  // like iOS Safari (B-36): with audioSession 'playback' the mic is refused without a prompt
  window.__sess={type:'auto',log:[]};Object.defineProperty(navigator,'audioSession',{value:{get type(){return __sess.type;},set type(t){__sess.type=t;__sess.log.push(t);}}});
  window.__gumFail=null;
  navigator.mediaDevices.getUserMedia=async()=>{if(__gumFail)throw new DOMException('x',__gumFail);if(__sess.type=='playback')throw new DOMException('session','NotAllowedError');return dest.stream.clone();};
  let live=[];
  window.__stop=()=>{for(const s of live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}live=[];};
  window.__play=(midis,vel)=>{tc.resume();const PB=__m.PB,ks=Object.keys(PB).map(Number);
   for(const m of midis){let best=ks[0];for(const k of ks)if(Math.abs(m-k)<Math.abs(m-best))best=k;
    const s=tc.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const g=tc.createGain();g.gain.value=vel/Math.sqrt(midis.length/3);s.connect(g).connect(dest);s.start();live.push({s,g});}};
  window.__noise=vel=>{tc.resume();const len=tc.sampleRate*4,buf=tc.createBuffer(1,len,tc.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
   const s=tc.createBufferSource();s.buffer=buf;s.loop=true;const g=tc.createGain();g.gain.value=vel;s.connect(g).connect(dest);s.start();live.push({s,g});};
 });
 await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'));
 await p.evaluate(()=>{__m.opt.input='mic';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:60});}); // loads the piano samples
 await p.waitForFunction(()=>Object.keys(__m.PB).length>=15&&__m.det.ready,null,{timeout:20000});await p.evaluate(()=>{__m.toMenu();__m.stopMic();});
 const st=()=>p.evaluate(()=>__m.mc.state);
 const until=(s,t=12000)=>p.waitForFunction(x=>__m.mc.state==x,s,{timeout:t});
 chk(await p.evaluate(()=>{const c=__m.micCfg();return c.thr==.74&&c.gate==.0025;}),'no check done: defaults .74 / .0025');
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.start();});
 for(let i=0;i<PLAY.length;i++){
  await until('wait',15000);
  await p.evaluate(([m,v])=>__play(m,v),PLAY[i]);
  await until('confirm');
  const heard=await p.evaluate(()=>__m.mc.cur.heard);console.log('     step '+(i+1)+' heard '+heard);
  await p.evaluate(()=>{__stop();});await p.waitForTimeout(500);
  await p.evaluate(()=>__m.mc.answer(true));
 }
 await until('quiet',3000);await p.evaluate(()=>__noise(.01)); // room noise during the quiet step
 await until('done',8000);await p.evaluate(()=>__stop());
 const r=await p.evaluate(()=>({o:__m.opt.mic,c:__m.micCfg(),ls:JSON.parse(localStorage.getItem('tavi-ch1')).mic}));
 console.log('     saved',JSON.stringify({thr:r.o.thr,gate:r.o.gate,quiet:r.o.quiet,peaks:r.o.takes.map(t=>t.peak)}));
 chk(r.o.takes.length==5&&r.o.takes.every(t=>t.yes),'5 confirmed takes recorded');
 chk(r.c.thr>=.68&&r.c.thr<=.74,'threshold within limits (.68-.74): '+r.c.thr);
 chk(r.c.thr<=Math.min(...r.o.takes.map(t=>t.peak))-.05||r.c.thr==.68,'threshold sits clearly below the weakest confirmed take (not at the edge)');
 chk(r.c.gate>.004&&r.c.gate<=.02,'noise gate raised above the default by the room noise, within limits: '+r.c.gate);
 chk(r.ls&&r.ls.thr==r.o.thr&&r.ls.gate==r.o.gate,'saved in localStorage');
 // safety: bad checks are clamped, and "No" takes are ignored
 const lim=await p.evaluate(()=>{const f=__m.micFit;return {a:f([{yes:true,peak:.62}],9),b:f([{yes:false,peak:.9}],0),c:f([{yes:true,peak:.3}],0),d:f([{yes:true,peak:.99}],0)};});
 chk(lim.a.thr==.68&&lim.a.gate==.02,'weak take + loud room: clamped to .68 / .02');
 chk(lim.b.thr==.74&&lim.b.gate==.0025&&lim.c.thr==.74,'"No" takes and junk takes (<.6) leave the defaults');
 chk(lim.d.thr==.74,'a strong take never makes the bar stricter than the default');
 chk(await p.evaluate(()=>{__m.opt.mic={thr:.1,gate:5};const c=__m.micCfg();return c.thr==.68&&c.gate==.02;}),'a corrupted saved value is clamped');
 chk(await p.evaluate(()=>!__m.det.on),'mic is off again when the check ends');
 // leaving Settings mid-check releases the mic
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.start();});await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on),'mic on during the check');
 await p.evaluate(()=>{__m.toMenu();});
 chk(await p.evaluate(()=>!__m.det.on&&__m.mc.state=='idle'),'leaving Settings mid-check stops the mic');
 // B-36: iOS audio session switches to play-and-record for the mic and back to playback after
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.start();});await until('wait',15000);
 chk(await p.evaluate(()=>__m.det.on&&__sess.type=='play-and-record'),'mic starts with the session in play-and-record (iOS)');
 await p.evaluate(()=>__m.mc.cancel());
 chk(await p.evaluate(()=>__sess.type=='playback'),'session back to playback after the check');
 // B-36: messages: "blocked" only when the player denied it; otherwise the real reason
 for(const [name,want] of [['NotAllowedError','blocked'],['NotReadableError','NotReadableError']]){
  await p.evaluate(n=>{__gumFail=n;__m.openScr('settings');__m.mc.start();},name);
  await p.waitForTimeout(300);
  const t=await p.evaluate(()=>({st:__m.mc.state,tx:__m.micErrText(__m.mc.err)}));
  chk(t.st=='error'&&t.tx.includes(want),'mic error '+name+' says: '+t.tx.slice(0,50));
  await p.evaluate(()=>{__gumFail=null;__m.mc.cancel();});
 }
 // reset
 await p.evaluate(()=>{__m.openScr('settings');__m.mc.reset();});
 const z=await p.evaluate(()=>({c:__m.micCfg(),has:'mic' in JSON.parse(localStorage.getItem('tavi-ch1'))}));
 chk(z.c.thr==.74&&z.c.gate==.0025&&!z.has,'Reset to default restores .74 / .0025 and clears the saved values');
 if(errs.length){console.log('page errors:',errs);fails.push('page errors');}
 await b.close();console.log(fails.length?'FAILED: '+fails.length:'mic check ok');process.exit(fails.length?1:0);
})();
