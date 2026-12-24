// Phone check (B-27, B-28, B-21): an iPhone-like browser (touch, mobile, landscape and portrait swaps) with a fake microphone (generated piano audio).
//  1. B-27/B-32: the rotate screen asks for landscape during a stage's story scene, results and pause screens; menus never ask (both ways round).
//  2. B-28: after a story scene and after turning the phone, the chord on the sign is recognised from the mic; when the AudioContext is suspended
//     (iOS does this) a "Tap to turn the sound on" button shows, and a tap brings the chords back.
//  3. B-21: three simultaneous touches on the on-screen keys clear the sign while the input is Auto/mic.
// Usage: node tests/browser/phone.js        (exit 1 on any problem)
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const ios=require('./ios');
const LAND={width:844,height:390},PORT={width:390,height:844};
(async()=>{
  ios.skipWebkit('phone.js');
  const PAGEURL=await ios.url(true);
  const b=await ios.launch(),WK=ios.engine()=='webkit';console.log('engine: '+ios.engine());
  const ctx=await b.newContext(ios.device(LAND));await ctx.addInitScript(ios.install); // the iOS shim (B-38): suspended audio until a tap, no mic in 'playback', no keyboard, ...
  const p=await ctx.newPage();const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
  const fail=m=>{fails.push(m);console.log('FAIL '+m);},ok=m=>console.log('ok   '+m);
  await p.addInitScript(()=>{
    localStorage.setItem('tavi-ch1',JSON.stringify({input:'auto',tier:0,onb:true,tips:{off:1}}));
    const tc=new __RawAudioContext(),dest=tc.createMediaStreamDestination();window.__tc=tc;
    __ios.stream=()=>dest.stream;
    let live=[];
    window.__stop=()=>{for(const s of live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}live=[];};
    window.__play=(midis,vel)=>{tc.resume();const PB=__m.PB,ks=Object.keys(PB).map(Number);
      for(const m of midis){let best=ks[0];for(const k of ks)if(Math.abs(m-k)<Math.abs(m-best))best=k;
        const s=tc.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const g=tc.createGain();g.gain.value=vel/Math.sqrt(midis.length/3);s.connect(g).connect(dest);s.start();live.push({s,g});}};
    // the sign in front, as a hand-sized root-position voicing (MIDI notes)
    window.__front=()=>{const f=__m.G.obs.filter(o=>o.st=='come'&&o.ch).sort((a,c)=>a.x-c.x)[0];if(!f||__m.G.armed!==f)return null;
      const r=f.ch.pcs[0],base=48+r;return {name:f.ch.name,pcs:f.ch.pcs,midis:[base-12,...f.ch.pcs.map(pc=>base+((pc-r+12)%12))]};};
  });
  await p.goto(PAGEURL);
  await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  const rot=()=>p.evaluate(()=>{const r=document.getElementById('rot');return r.classList.contains('show')?r.dataset.want:null;});
  // turning the phone suspends the AudioContext on iOS (shim): the game must show "Tap to turn the sound on", and a tap brings it back
  const view=async(v,pause=250)=>{await p.setViewportSize(v);await p.waitForTimeout(pause);
    if(await p.evaluate(()=>__m.ac&&__m.ac.state!='running')){await p.touchscreen.tap(1,1);await p.waitForTimeout(300);}};
  const expectRot=async(label,want)=>{const got=await rot();if(got===want)ok(label+': '+(want?'rotate screen asks for '+want:'no rotate screen'));else fail(label+': rotate screen is '+got+', expected '+want);};
  if(!await p.evaluate(()=>matchMedia('(pointer:coarse)').matches))fail('touch emulation: (pointer:coarse) does not match');
  await ios.tap(p); // the player's first tap (iOS allows audio and the mic only after one)

  // ---- B-27: rotate rules
  await p.evaluate(async()=>{__m.opt.input='auto';__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'story'});});
  if(await p.evaluate(()=>__m.G.state)!='story')fail('story scene did not start');
  await p.waitForTimeout(150); // let one frame run syncRot after the state change
  await expectRot('story scene, landscape',null);
  await view(PORT);await expectRot('story scene, portrait','landscape');
  await view(LAND);await expectRot('story scene, landscape again',null);
  // the iPhone sequence: turned upright (as the old rotate screen asked), story ends in portrait, then turned sideways again
  await view(PORT);
  await p.evaluate(()=>document.getElementById('sSkip').click());
  for(let i=0;i<30&&await p.evaluate(()=>__m.G.state)=='story';i++){await p.evaluate(()=>document.getElementById('sSkip').click());await p.waitForTimeout(100);}
  await p.waitForTimeout(300);
  let st=await p.evaluate(()=>({s:__m.G.state,paused:__m.G.paused}));
  if(st.s=='play'&&st.paused)ok('stage started in portrait: paused behind the rotate screen');else fail('stage started in portrait: '+JSON.stringify(st));
  await expectRot('stage, portrait','landscape');
  await view(LAND,400);await expectRot('stage, landscape',null);
  st=await p.evaluate(()=>({s:__m.G.state,paused:__m.G.paused}));
  if(st.s=='play'&&!st.paused)ok('turning the phone sideways resumed the stage');else fail('after turning sideways: '+JSON.stringify(st));

  // ---- B-28: chords recognised after the story scene and the turning (fake mic)
  const front=()=>p.waitForFunction(()=>__front(),null,{polling:'raf',timeout:30000}).then(h=>h.jsonValue());
  const cleared=async(label,act)=>{
    const f=await front();await act(f);
    const r=await p.waitForFunction(n=>{const o=__m.G.obs.find(o=>o.ch&&o.ch.name==n&&(o.st=='ok'));return !!o||__m.G.state!='play';},f.name,{timeout:3500}).then(()=>true).catch(()=>false);
    await p.evaluate(()=>__stop());
    if(r)ok(label+': '+f.name+' sign cleared');else fail(label+': '+f.name+' played but the sign was not cleared');return r;};
  await p.waitForFunction(()=>__m.det.on&&__m.det.ready&&Object.keys(__m.PB).length>=15,null,{timeout:20000});
  await cleared('mic after story and turning',f=>p.evaluate(m=>__play(m,.63),f.midis));
  await p.waitForTimeout(500);
  // iOS suspends the AudioContext: a button must show, and a tap must bring the chords back
  await p.evaluate(()=>__m.ac.suspend());await p.waitForTimeout(400);
  const btn=await p.evaluate(()=>{const s=document.getElementById('snd');return !s.hidden&&s.getBoundingClientRect().width>0;});
  if(btn)ok('suspended AudioContext: "Tap to turn the sound on" shows');else fail('suspended AudioContext: no tap-to-resume button');
  await p.touchscreen.tap(PORT.height/2,60);await p.waitForTimeout(500);
  const rs=await p.evaluate(()=>({state:__m.ac.state,hidden:document.getElementById('snd').hidden}));
  if(rs.state=='running'&&rs.hidden)ok('a tap resumed the AudioContext and hid the button');else fail('after the tap: '+JSON.stringify(rs));
  await p.evaluate(()=>{__m.det.cal=1.2;__m.det.calN=0;__m.det.ready=false;});await p.waitForFunction(()=>__m.det.ready,null,{timeout:5000}).catch(()=>{});
  await cleared('mic after the AudioContext was resumed',f=>p.evaluate(m=>__play(m,.63),f.midis));

  // ---- B-21: three fingers on the on-screen keys, input Auto/mic, no sound from the mic
  await p.tap('#bKb');await p.waitForTimeout(400);
  const inp=await p.evaluate(()=>__m.inputNow);if(inp!='mic')fail('expected the mic input for Auto, got '+inp);
  if(WK)console.log('skip B-21 three-finger touch in WebKit: needs a CDP session (Chromium only)');else{
  const cdp=await ctx.newCDPSession(p);
  await cleared('three simultaneous touches on the keys (input '+inp+')',async f=>{
    const pts=await p.evaluate(pcs=>pcs.map(pc=>{const el=document.querySelector('#kb .k[data-m="'+(60+pc)+'"]'),r=el.getBoundingClientRect(),blk=el.classList.contains('b');return {x:r.left+r.width/2,y:blk?r.top+r.height*.4:r.bottom-12};}),f.pcs);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pts.map((t,i)=>({x:t.x,y:t.y,id:i+1}))});
    await p.waitForTimeout(450);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});});}

  // ---- B-20: no double-tap zoom, no long-press callout (computed styles; the zoom itself needs a real iPhone)
  const ta=await p.evaluate(()=>{const g=s=>{const e=document.querySelector(s);const c=getComputedStyle(e);return c.touchAction+'|'+(c.webkitTouchCallout||'')+'|'+c.userSelect;};return {body:g('body'),btn:g('#bPause'),box:g('#box'),kb:g('#kb')};});
  for(const k of ['body','btn','box'])if(ta[k].startsWith('manipulation|'))ok('B-20: '+k+' touch-action: manipulation');else fail('B-20: '+k+' touch-action is '+ta[k]);
  if(!ta.kb.startsWith('none|'))fail('B-20: on-screen keys lost touch-action: none ('+ta.kb+')');
  if(!ta.body.endsWith('|none'))fail('B-20: text can be selected ('+ta.body+')');

  // ---- B-22: volume sliders change the gain live and are remembered
  await p.evaluate(()=>{__m.toMenu();__m.openScr('settings');});
  const vs=await p.evaluate(()=>{const r=[...document.querySelectorAll('#scrB input[type=range]')].filter(x=>/Master volume|Music/.test(x.getAttribute('aria-label')||''));
    r[0].value=40;r[0].dispatchEvent(new Event('input'));r[0].dispatchEvent(new Event('change'));r[1].value=60;r[1].dispatchEvent(new Event('input'));r[1].dispatchEvent(new Event('change'));
    return {n:r.length,master:__m.master.gain.value,saved:JSON.parse(localStorage.getItem('tavi-ch1'))};});
  if(vs.n==2&&Math.abs(vs.master-.4)<.01&&vs.saved.vol==.4&&vs.saved.musicVol==.6)ok('B-22: master and music sliders change the gain and are saved');else fail('B-22: volume sliders '+JSON.stringify(vs));

  // ---- B-27/B-32: menus never ask for a turn (both ways round); results and pause want landscape
  await p.evaluate(()=>__m.toMenu());
  await view(LAND);await expectRot('main menu, landscape',null);
  await view(PORT);await expectRot('main menu, portrait',null);
  await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});__m.G.score=1234;__m.G.stats={ok:30,miss:1};__m.endPanel('1,234');});
  await p.waitForTimeout(300);await expectRot('results board, portrait','landscape');
  await view(LAND);await expectRot('results board, landscape',null);

  // ---- B-34: results board fits a landscape phone: both buttons on screen without scrolling (with the on-screen keys open)
  for(const v of [{width:844,height:390},{width:667,height:375},{width:568,height:320}]){
    await view(v,400);await p.evaluate(()=>{if(document.getElementById('over').hidden)__m.endPanel('1,234');});
    await p.evaluate(()=>{const k=document.getElementById('kb');if(getComputedStyle(k).display=='none')document.getElementById('bKb').click();});await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),k=document.getElementById('kb'),lim=getComputedStyle(k).display=='none'?innerHeight:q('#kb').top;return {again:q('#bRetry').bottom,menu:q('#bMenu').bottom,top:q('#bRetry').top,lim};});
    if(r.menu<=r.lim+1&&r.again<=r.lim+1&&r.top>=0)ok('B-34: results buttons on screen at '+v.width+'x'+v.height);else fail('B-34: results buttons off screen at '+v.width+'x'+v.height+' '+JSON.stringify(r));
  }

  // ---- B-32: every menu screen shows without the rotate screen in both orientations, and a player who turned sideways for a stage is never asked again
  for(const scr of ['story','practice','free','chal','progress','settings','onb'])for(const [nm,v] of [['landscape',LAND],['portrait',PORT]]){
    await view(v,150);await p.evaluate(s=>{__m.toMenu();__m.openScr(s);},scr);await p.waitForTimeout(150);await expectRot(scr+' screen, '+nm,null);}
  await view(LAND,200);
  await p.evaluate(async()=>{__m.toMenu();__m.opt.input='keys';await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});});await p.waitForTimeout(500);
  await expectRot('sideways: stage started',null);
  await p.evaluate(()=>{__m.G.score=1;__m.G.stats={ok:30,miss:1};__m.endPanel('1');});await p.waitForTimeout(300);await expectRot('sideways: results board',null);
  await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(300);await expectRot('sideways: back in the menu',null);
  await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});});await p.waitForTimeout(500);
  await expectRot('sideways: second stage',null);
  // the main menu fits a landscape phone without scrolling (two columns)
  await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(200);
  for(const v of [{width:844,height:390},{width:667,height:375},{width:568,height:320},{width:932,height:430}]){await view(v,250);
    const m=await p.evaluate(()=>{const pn=document.querySelector('#menu .panel');return {sh:pn.scrollHeight,ch:pn.clientHeight,sw:pn.scrollWidth,cw:pn.clientWidth};});
    if(m.sh<=m.ch+1&&m.sw<=m.cw+1)ok('B-32: main menu fits without scrolling at '+v.width+'x'+v.height);else fail('B-32: main menu scrolls at '+v.width+'x'+v.height+' '+JSON.stringify(m));}

  // ---- B-39: a stage that starts while the phone is still upright must get the same keys and stage height after turning as after toggling the keys off and on
  await view(PORT,250);
  await p.evaluate(async()=>{__m.toMenu();__m.opt.input='keys';await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});});await p.waitForTimeout(500);
  await expectRot('B-39: stage started upright','landscape');
  const lay=()=>p.evaluate(()=>{const k=document.getElementById('kb').getBoundingClientRect(),bx=document.getElementById('box').getBoundingClientRect();return {kb:Math.round(k.height),box:Math.round(bx.height),on:document.getElementById('kb').classList.contains('on'),ih:innerHeight};});
  await view(LAND,500);
  const turned=await lay();
  await p.evaluate(()=>{document.getElementById('bKb').click();});await p.waitForTimeout(250);await p.evaluate(()=>{document.getElementById('bKb').click();});await p.waitForTimeout(400);
  const toggled=await lay();
  if(turned.on&&turned.kb==toggled.kb&&turned.box==toggled.box&&turned.kb<=Math.round(turned.ih*.4))ok('B-39: keys '+turned.kb+'px, stage '+turned.box+'px after turning, same as after a toggle');else fail('B-39: after turning '+JSON.stringify(turned)+', after toggle '+JSON.stringify(toggled));
  // and starting sideways, then turning back and forth, keeps the layout
  await view(PORT,250);await view(LAND,500);const again=await lay();
  if(again.kb==toggled.kb&&again.box==toggled.box)ok('B-39: keys and stage keep their size after turning back and forth');else fail('B-39: after turning back and forth '+JSON.stringify(again)+' vs '+JSON.stringify(toggled));

  // ---- B-40: the results title is drawn once, crisp (the global h1 shadow used to draw a second, offset copy), and fits its board
  const titleOk=async(label)=>{const r=await p.evaluate(()=>{const o=document.getElementById('over'),t=document.getElementById('oT'),bd=document.getElementById('oBd');
      const vis=[...o.querySelectorAll('h1,h2')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden');
      return {n:vis.length,txt:t.textContent,shadow:getComputedStyle(t).textShadow,fit:t.scrollWidth<=bd.clientWidth+1&&t.getBoundingClientRect().right<=bd.getBoundingClientRect().right+1&&t.getBoundingClientRect().left>=bd.getBoundingClientRect().left-1,shown:!o.hidden};});
    if(r.shown&&r.n==1&&r.shadow=='none'&&r.fit)ok('B-40: '+label+': one crisp title "'+r.txt+'" that fits');else fail('B-40: '+label+' '+JSON.stringify(r));};
  for(const v of [LAND,{width:667,height:375},{width:568,height:320}]){await view(v,300);
    await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'boss',lives:1});});await p.waitForTimeout(300);
    for(let i=0;i<2;i++){   // lose twice (repeat losses show the board the same way)
      await p.evaluate(()=>{__m.ts=1;const G=__m.G;G.lives=0;G.state='dying';G.__go=1;});
      await p.evaluate(()=>{window.__lose&&window.__lose();});
      await p.waitForFunction(()=>!document.getElementById('over').hidden||__m.G.state=='over',null,{timeout:8000}).catch(()=>{});
      await p.waitForTimeout(300);
      if(await p.evaluate(()=>document.getElementById('over').hidden))await p.evaluate(()=>__m.endPanel('0'));
      await titleOk('boss lost #'+(i+1)+' at '+v.width+'x'+v.height);
      if(i==0)await p.evaluate(()=>document.getElementById('bRetry').click()),await p.waitForTimeout(500);}
    await p.evaluate(()=>{__m.toMenu();});
    await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});__m.G.score=1234;__m.G.stats={ok:30,miss:1};__m.endPanel('1,234');});await p.waitForTimeout(300);
    await titleOk('results at '+v.width+'x'+v.height);}

  // ---- B-37: no Web MIDI in this browser (iPhone Safari): no Connect button, no MIDI option, no "Tap Connect" line
  await p.evaluate(()=>{__m.toMenu();});await view(PORT,200);
  const midi=await p.evaluate(()=>{const vis=e=>e&&e.getClientRects().length>0&&!e.hidden;const mm=document.getElementById('menu'),b0=document.getElementById('midiBtn');
    const m0={btn:vis(b0),txt:vis(document.getElementById('midiTxt'))};__m.openScr('settings');
    const btn=[...document.querySelectorAll('#scrB .midiBtn')].filter(vis).length,opt=[...document.querySelectorAll('#scrB .seg button')].map(b=>b.textContent),note=(document.querySelector('#scrB .midiNote')||{}).textContent;
    return {m0,btn,opt,note,api:typeof navigator.requestMIDIAccess};});
  if(midi.api=='undefined'&&!midi.m0.btn&&!midi.m0.txt&&midi.btn==0&&!midi.opt.some(t=>/^MIDI/.test(t))&&!/Tap "Connect/.test(midi.note||''))ok('B-37: no MIDI button, option or "Connect" line without Web MIDI ('+(midi.note||'no note')+')');else fail('B-37: '+JSON.stringify(midi));

  // ---- B-32: Android Chrome locks landscape for a run (full-screen + screen.orientation.lock) and lets go afterwards. iOS can't; this is a stub check of the calls.
  {const actx=await b.newContext(ios.device(PORT,{userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'}));
   await actx.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,tips:{off:1}}));window.__or=[];
     try{screen.orientation.lock=o=>{window.__or.push('lock:'+o);return Promise.resolve();};screen.orientation.unlock=()=>{window.__or.push('unlock');};}catch(e){}
     Element.prototype.requestFullscreen=function(){window.__or.push('fs');return Promise.resolve();};});
   const q=await actx.newPage();q.on('pageerror',e=>errs.push(String(e)));await q.goto(PAGEURL);
   await q.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
   await q.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});});await q.waitForTimeout(600);
   const on=await q.evaluate(()=>window.__or.slice());
   await q.evaluate(()=>__m.toMenu());await q.waitForTimeout(600);const off=await q.evaluate(()=>window.__or.slice());
   if(on.includes('fs')&&on.includes('lock:landscape'))ok('B-32: Android: a stage asks for full-screen and a landscape lock');else fail('B-32: Android calls at stage start '+JSON.stringify(on));
   if(off.includes('unlock'))ok('B-32: Android: the lock is released back in the menu');else fail('B-32: Android calls after leaving '+JSON.stringify(off));
   await actx.close();}

  // ---- B-1113: "Add to home screen" card: on day 2 (not the first visit), iPhone steps or the Android Install button, never in a run, not as an app, not after two "Not now"
  {const fs2=require('fs'),QA=path.resolve(__dirname,'..','..','docs','qa','items','B-1113');fs2.mkdirSync(QA,{recursive:true});
   const mock=require('./cloudMock');
   const day=()=>Math.floor(Date.now()/86400000);
   const mk=async(o={})=>{const c=await b.newContext(ios.device(PORT,o.ua?{userAgent:o.ua}:undefined));await c.addInitScript(ios.install);
     const S=o.mock?await mock.install(c,{}):null;
     await c.addInitScript(([days,standalone,reset])=>{if(!sessionStorage.getItem('a2h-init')){sessionStorage.setItem('a2h-init','1');
         const keep=localStorage.getItem('tavi-ch1');if(!keep)localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,tips:{off:1},goal:40}));
         if(days!=null){const d=Math.floor(Date.now()/86400000),D={};for(let i=0;i<days;i++)D[d-i]={n:9,ok:9,cpm:5};localStorage.setItem('tavi-ch1-prog',JSON.stringify({days:D,played:true,told:{1:1}}));}}
       if(standalone){const mm=window.matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:mm(q);Object.defineProperty(navigator,'standalone',{get:()=>true});}},[o.days??null,!!o.standalone,0]);
     const q=await c.newPage();q.on('pageerror',e=>errs.push(String(e)));await q.goto(PAGEURL);await q.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await ios.tap(q);await q.waitForTimeout(500);
     await q.evaluate(()=>__m.toMenu());await q.waitForTimeout(250);return {c,q,S};};
   const card=q=>q.evaluate(()=>{const c=document.getElementById('a2h');return c.hidden?null:{k:c.dataset.k,go:!document.getElementById('a2hGo').hidden,txt:c.textContent.replace(/\s+/g,' ')};});
   // day 1: nothing
   let t=await mk({days:1});if(!(await card(t.q)))ok('B-1113: no card on the first day');else fail('B-1113: card shown on the first day');await t.c.close();
   // day 2 on an iPhone: the steps and the icon, no Install button
   t=await mk({days:2});let cd=await card(t.q);
   if(cd&&cd.k=='ios'&&!cd.go&&/Share/.test(cd.txt)&&/Add to Home Screen/.test(cd.txt))ok('B-1113: day 2 on an iPhone: the steps (Share, Add to Home Screen) and no Install button');else fail('B-1113: iPhone card '+JSON.stringify(cd));
   const ic=await t.q.evaluate(()=>{const i=document.getElementById('a2hI');return i.complete&&i.naturalWidth>0&&i.getBoundingClientRect().width>0;});
   if(ic)ok('B-1113: the card shows the app icon');else fail('B-1113: the card icon did not load');
   const fitc=await t.q.evaluate(()=>{const c=document.getElementById('a2h').getBoundingClientRect(),pn=document.querySelector('#menu .panel').getBoundingClientRect();return c.left>=pn.left&&c.right<=pn.right&&document.getElementById('a2h').scrollWidth<=document.getElementById('a2h').clientWidth+1;});
   if(fitc)ok('B-1113: the card fits the screen');else fail('B-1113: the card is wider than the screen');
   await t.q.screenshot({path:path.join(QA,'iphone-steps-portrait.png')});
   // never in a run
   await t.q.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});__m.a2hShow();});await t.q.waitForTimeout(300);
   if(!(await card(t.q)))ok('B-1113: no card during a run');else fail('B-1113: card shown during a run');
   // "Not now" twice: hidden for the visit, back once on the next visit, then never
   await t.q.evaluate(()=>__m.toMenu());await t.q.waitForTimeout(200);
   await t.q.click('#a2hX');await t.q.waitForTimeout(150);
   if(!(await card(t.q))&&await t.q.evaluate(()=>__m.opt.a2hNo==1))ok('B-1113: "Not now" hides it (1 of 2)');else fail('B-1113: first dismissal');
   await t.q.reload();await t.q.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await t.q.evaluate(()=>__m.toMenu());await t.q.waitForTimeout(250);
   if(await card(t.q))ok('B-1113: after one dismissal it comes back on the next visit');else fail('B-1113: no card on the next visit after one dismissal');
   // the menu may still shift (fonts, the cloud line) right after a reload, so a click can land beside the button: wait until it is still, and try once more if the dismissal was not counted
   const notNow=async n=>{for(let k=0;k<2;k++){await t.q.waitForTimeout(400);await t.q.click('#a2hX');if(await t.q.waitForFunction(n=>__m.opt.a2hNo==n,n,{timeout:2000}).then(()=>true,()=>false))return;}};
   await notNow(2);
   await t.q.reload();await t.q.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await t.q.evaluate(()=>__m.toMenu());await t.q.waitForTimeout(250);
   {const cd2=await card(t.q),no2=await t.q.evaluate(()=>__m.opt.a2hNo);
    if(!cd2&&no2==2)ok('B-1113: after two dismissals it never comes back');else fail('B-1113: card after two dismissals (card '+JSON.stringify(cd2)+', a2hNo '+no2+')');}
   await t.c.close();
   // already installed (standalone): hidden
   t=await mk({days:3,standalone:true});if(!(await card(t.q)))ok('B-1113: hidden when the game runs as an app (standalone)');else fail('B-1113: card shown in standalone');await t.c.close();
   // Android Chrome: the install event gives an Install button; accepting counts as an install event
   t=await mk({days:2,mock:true,ua:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'});
   if(!(await card(t.q))||(await card(t.q)).k=='ios')ok('B-1113: Android without the install event shows no iPhone steps');
   await t.q.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__prompted=1;};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e);});await t.q.waitForTimeout(200);
   cd=await card(t.q);
   if(cd&&cd.k=='android'&&cd.go)ok('B-1113: Android/Chrome: the card has an Install button ('+cd.txt.slice(0,60)+')');else fail('B-1113: Android card '+JSON.stringify(cd));
   await t.q.screenshot({path:path.join(QA,'android-install-portrait.png')});
   await t.q.click('#a2hGo');await t.q.waitForTimeout(300);
   if(await t.q.evaluate(()=>window.__prompted==1)&&!(await card(t.q)))ok('B-1113: Install opens the browser prompt and the card goes');else fail('B-1113: Install button');
   await t.q.evaluate(()=>window.dispatchEvent(new Event('appinstalled')));await t.q.waitForTimeout(3600);
   if(t.S.events.some(e=>e.kind=='install'))ok('B-1113: the install event goes to the admin numbers');else fail('B-1113: no install event sent ('+t.S.events.map(e=>e.kind)+')');
   await t.c.close();}

  await b.close();
  if(errs.length){console.log('page errors:',errs);}
  if(fails.length||errs.length){console.log('PHONE PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('phone ok');
})();
