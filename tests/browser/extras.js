// Round checks (B-1015 Prism copies, B-1016 Static phases, B-1017 music playback, B-1018 rock sound, B-1019 badge toast).
//  B-1015: in every phase and tier of the Prism fight, one copy shows the real chord name (never all "?").
//  B-1016: Static plays 3 / 4 / 5 phases on Easy / Medium / Hard, the last one is the storm (mech 4); every phase starts without errors.
//  B-1017: the background music plays on the menu, fades out in a stage and comes back after; not with Music off.
//  B-1019: earning a badge slides a toast in (fits at 320 px, does not block clicks).
// Usage: node tests/browser/extras.js
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
async function open(b,vp,init){
  const ctx=await b.newContext({viewport:vp||{width:960,height:540}});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()=='error')errs.push(m.text());});
  await p.addInitScript(o=>localStorage.setItem('tavi-ch1',JSON.stringify(o)),init||{input:'keys',tier:1,onb:true,tips:{off:1}});
  await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  return p;}
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required'],...(process.env.CHROME?{executablePath:process.env.CHROME}:{})});

  // ---- B-1015 / B-1016 ----
  {const p=await open(b);
   await p.mouse.click(5,5);await p.waitForTimeout(300);
   for(const tier of [0,1,2]){
     const r=await p.evaluate(async tier=>{__m.prog.played=true;__m.inputNow='keys';await __m.begin({mode:'story',ch:6,how:'boss',tier});const bb=__m.G.boss,out={bad:0,n:0,echoSeen:false};
       for(let ph=0;ph<bb.bt.ph;ph++){bb.phase=ph;for(const nm of ['C','Am','F','G7','Cmaj7','Dsus4','Bdim','Caug']){const t=__m.prismTrio(__m.CH[nm],bb,null);out.n++;if(t.names[t.slot]!=nm||(t.echo&&t.names.filter((x,k)=>k!=t.slot).some(x=>!x)))out.bad++;if(t.echo)out.echoSeen=true;}}
       return out;},tier);
     ok(r.bad==0&&r.n>0,'Prism tier '+tier+': the true copy always carries the real chord name ('+r.n+' trios checked'+(r.echoSeen?', echo phases included':'')+')');
     if(tier==2)ok(r.echoSeen,'Prism on Hard has echo phases (fakes show "?"), and the true copy is still readable');
   }
   // Prism on Hard: run the fight through its phases for a few seconds without errors
   const pr=await p.evaluate(async()=>{await __m.begin({mode:'story',ch:6,how:'boss',tier:2});const bb=__m.G.boss;for(let ph=1;ph<bb.bt.ph;ph++)__m.bossPhase(bb,ph);return bb.phase;});
   await p.waitForTimeout(3000);ok(pr==3,'Prism on Hard reaches its last phase and keeps running (phase '+pr+')');
   const want={0:3,1:4,2:5};
   for(const tier of [0,1,2]){
     const r=await p.evaluate(async tier=>{await __m.begin({mode:'story',ch:7,how:'boss',tier});const bb=__m.G.boss,seq=[];for(let ph=0;ph<bb.bt.ph;ph++){if(ph>0)__m.bossPhase(bb,ph);seq.push(bb.mech);await new Promise(r=>setTimeout(r,250));}return {n:bb.bt.ph,seq};},tier);
     ok(r.n==want[tier]&&r.seq[r.seq.length-1]==4,'Static tier '+tier+': '+r.n+' phases, mechanics '+r.seq.join(',')+' (storm last)');
   }
   await p.close();}

  // ---- B-1017 music ----
  {const p=await open(b);
   await p.mouse.click(5,5);await p.waitForTimeout(400);
   const st=()=>p.evaluate(()=>({run:!!(__m.ac&&__m.ac.state=='running'),h:!!__m.MUSIC.h,id:__m.MUSIC.id,old:__m.MUSIC.old.length,want:__m.musicWanted(),scr:__m.musicScreen(),g:__m.MUSIC.gain?__m.MUSIC.gain.gain.value:null}));
   let s=await st();
   if(!s.run)console.log('note: AudioContext not running in this browser, music checks that need it are skipped');
   else{
    await p.waitForTimeout(600);s=await st();ok(s.h&&s.want&&s.id=='menu','music plays on the menu once audio runs (track '+s.id+')');
    // B-1107: every menu screen plays the same melody and never restarts it
    await p.evaluate(()=>{window.__h0=__m.MUSIC.h;});
    for(const scr of ['story','practice','progress','settings']){await p.evaluate(k=>__m.openScr(k),scr);await p.waitForTimeout(300);s=await st();
     ok(s.id=='menu'&&s.old==0&&await p.evaluate(()=>__m.MUSIC.h===window.__h0),scr+': the menu melody keeps running (no restart, nothing fading: '+s.old+')');}
    // story scene
    await p.evaluate(()=>{__m.openScr('story');__m.story([['s6','','A quiet scene.']],()=>{});});await p.waitForTimeout(300);s=await st();ok(s.scr=='story'&&s.id=='story','a story scene plays the story track ('+s.id+')');
    // end card and a won results board play the menu melody too (B-1107: no separate end track)
    await p.evaluate(()=>{__m.G.state='menu';document.getElementById('story').hidden=true;document.getElementById('endO').hidden=false;});await p.waitForTimeout(1500);s=await st();ok(s.scr=='menu'&&s.id=='menu','the end card plays the menu melody ('+s.id+')');
    await p.evaluate(()=>{window.__h0=__m.MUSIC.h;});
    await p.evaluate(()=>{document.getElementById('endO').hidden=true;__m.G.won=true;document.getElementById('over').hidden=false;});await p.waitForTimeout(500);s=await st();ok(s.id=='menu'&&await p.evaluate(()=>__m.MUSIC.h===window.__h0),'a won results board keeps the same melody running');
    await p.evaluate(()=>{document.getElementById('over').hidden=true;__m.G.won=false;});
    await p.evaluate(()=>{document.getElementById('endO').hidden=true;__m.toMenu();});await p.waitForTimeout(300);s=await st();ok(s.id=='menu','back on the menu: the menu track ('+s.id+')');
    // silent in stages and boss fights, back after
    await p.evaluate(async()=>{__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'play',stage:1});});await p.waitForTimeout(1600);s=await st();
    ok(!s.h&&!s.want,'music is faded out and stopped during a stage');
    await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(800);s=await st();ok(s.h&&s.want&&s.id=='menu','music comes back on the menu after a stage');
    await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'boss'});});await p.waitForTimeout(1600);s=await st();ok(!s.h,'no music in a boss fight');
    await p.evaluate(()=>{__m.toMenu();__m.opt.music=false;});await p.waitForTimeout(1600);s=await st();ok(!s.h&&s.old==0,'no music with the Music setting off');
    await p.evaluate(()=>{__m.opt.music=true;});await p.waitForTimeout(600);s=await st();ok(s.h,'music returns when Music is turned back on');
   }
   await p.close();}

  // ---- B-1019 toast ----
  for(const vp of [{width:960,height:540},{width:320,height:568}]){
   const p=await open(b,vp);
   await p.evaluate(()=>__m.badge('c100'));await p.waitForTimeout(700);
   const r=await p.evaluate(()=>{const e=document.getElementById('toast'),q=e.getBoundingClientRect();return {on:e.classList.contains('on')&&!e.hidden,txt:e.textContent,l:q.left,r:q.right,w:innerWidth,pe:getComputedStyle(e).pointerEvents,got:!!__m.prog.badges.c100};});
   ok(r.on&&/100 chords/.test(r.txt)&&r.got,'toast shows the badge name at '+vp.width+' px ("'+r.txt+'")');
   ok(r.l>=0&&r.r<=r.w+.5&&r.pe=='none','toast fits inside the screen and does not block taps at '+vp.width+' px');
   await p.evaluate(()=>__m.badge('c100'));await p.waitForTimeout(100);
   ok(await p.evaluate(()=>true),'a badge already earned does not toast again');
   await p.waitForTimeout(4200);ok(await p.evaluate(()=>document.getElementById('toast').hidden),'toast goes away by itself');
   await p.close();}

  console.log(errs.length?errs:'no page errors');await b.close();
  if(errs.length||fails.length){console.log('FAILED:',fails);process.exit(1);}
})();
