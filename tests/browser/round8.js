// Round 8 behaviour checks.
//  B-1057: stars by mistakes: 0 -> 3, 1 -> 2, 2 -> 2, 3+ -> 1; no bonus data or mode is left.
//  B-1065: hearts: road stages 3 (Easy 5), the boss always 5, the HUD draws as many as the run has.
//  B-1066: the first sign of a stage costs a heart when missed, in every mode (also when it is a flower).
//  B-1059: the home scene is identical whenever a run was quit; the run buddy is gone (only the home buddy shows).
//  B-1050: a mic hit played on the beat grades PERFECT with the model's latency (strike age), and a sign whose strike the model has not answered yet is not failed.
//  B-1064 / B-1067: no metronome beside the party in the finale and no colour meter text.
// Usage: node tests/browser/round8.js
process.env.TAVI_TEST_TIMEOUT=process.env.TAVI_TEST_TIMEOUT||'420';   // about 20 sign probes, each waits for a sign to arrive
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await b.newPage({viewport:{width:960,height:540}});
  p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}})));
  await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  await p.evaluate(()=>{__m.opt.input='keys';__m.prog.played=true;});

  // ---- B-1057 stars ----
  {const r=await p.evaluate(()=>[0,1,2,3,4,9].map(n=>{__m.G.stats.miss=n;return __m.stars();}));
   ok(JSON.stringify(r)=='[3,2,2,1,1,1]','stars for 0/1/2/3/4/9 misses = '+r.join(',')+' (want 3,2,2,1,1,1)');
   const src=require('fs').readFileSync(path.resolve(__dirname,'..','..','index.html'),'utf8');
   ok(!/const BONUS=|mode=='bonus'|prog\.bonus|Bonus star/.test(src),'no BONUS data, bonus mode, prog.bonus or "Bonus star" text in the built page');}

  // ---- B-1065 hearts per stage and tier ----
  for(const tier of [0,1,2,3]){
    const r=await p.evaluate(async tier=>{const out=[];
      for(const ch of [1,7]){for(const st of [0,1,2]){await __m.begin({mode:'story',ch,how:'play',stage:st,tier});out.push(__m.G.lives+'/'+__m.G.maxLives);}
        await __m.begin({mode:'story',ch,how:'play',stage:2,tier});__m.startBoss();out.push('boss '+__m.G.lives+'/'+__m.G.maxLives);
        await __m.begin({mode:'story',ch,how:'boss',tier});out.push('boss '+__m.G.lives+'/'+__m.G.maxLives);}
      return out;},tier);
    const road=tier==0?'5/5':'3/3';
    const want=['ch1',...[0,1,2].map(()=>road),'boss 5/5','boss 5/5','ch7',...[0,1,2].map(()=>road),'boss 5/5','boss 5/5'];
    const got=['ch1',...r.slice(0,3),r[3],r[4],'ch7',...r.slice(5,8),r[8],r[9]];
    ok(JSON.stringify(got)==JSON.stringify(want),'tier '+tier+' hearts: road '+r.slice(0,3).join(' ')+', boss '+r[3].replace('boss ','')+' / '+r[4].replace('boss ','')+'; ch7 road '+r.slice(5,8).join(' ')+', boss '+r[8].replace('boss ','')+' / '+r[9].replace('boss ',''));}

  // ---- B-1066 first-sign miss costs a heart, in every mode ----
  const MODES=[['story ch1 stage 1',{mode:'story',ch:1,how:'play',stage:0}],['story ch3 stage 2',{mode:'story',ch:3,how:'play',stage:1}],
    ['ch7 stage 1',{mode:'story',ch:7,how:'play',stage:0}],['ch7 stage 2',{mode:'story',ch:7,how:'play',stage:1}],['ch7 stage 3',{mode:'story',ch:7,how:'play',stage:2}],
    ['ch7 boss (finale)',{mode:'story',ch:7,how:'boss'}],['ch2 boss',{mode:'story',ch:2,how:'boss'}],['party test',{mode:'party',how:'play'}],
    ['daily',{mode:'daily',tier:1}],['speed climb',{mode:'speed',tier:1}]];
  for(const [name,cfg] of MODES)for(const kind of ['flower','rock']){
    const r=await p.evaluate(async([cfg,kind])=>{__m.toMenu();await __m.begin(cfg);const G=__m.G,l0=G.lives;let forced=false;const t0=performance.now();
      while(performance.now()-t0<40000){await new Promise(r=>setTimeout(r,40));
        if(!forced){const f=G.obs.find(o=>o.ch&&o.st=='come');if(f&&(f.type=='flower'||f.type=='rock')){f.type=kind;forced=true;}else if(f&&G.state!='boss'&&f.type!='imp'){}}
        if(G.stats.miss>=1)return {l0,l:G.lives,miss:G.stats.miss,type:forced?kind:'(natural)'};}
      return {l0,l:G.lives,miss:G.stats.miss,timeout:1};},[cfg,kind]);
    ok(!r.timeout&&r.l==r.l0-1,name+' ('+kind+'): first miss '+r.l0+' -> '+r.l+' hearts'+(r.timeout?' (no sign arrived in 40 s)':''));}

  // ---- B-1059 home scene after quitting at different moments ----
  {const snap=()=>p.evaluate(()=>{const G=__m.G,h=__m.hero;return JSON.stringify({hero:{hurt:h.hurt,jt:h.jt,y:h.y,atk:h.atk,kx:h.kx,kt:h.kt,win:h.win},state:G.state,buddy:G.buddy,party:G.party,boss:!!G.boss,shake:G.shake,flash:G.flash,vNow:G.vNow,sdx:G.sdx,obs:G.obs.length,paused:G.paused,helps:[G.help.sev,G.help.mag],menuShown:!document.getElementById('menu').hidden});});
   const quit=(setup)=>p.evaluate(async setup=>{await eval('('+setup+')')();__m.toMenu();},setup);
   const moments={'jumping':`async()=>{await __m.begin({mode:'story',ch:1,how:'play',stage:0});await new Promise(r=>setTimeout(r,600));__m.hero.jt=.3;__m.hero.y=30;}`,
     'hurt':`async()=>{await __m.begin({mode:'story',ch:2,how:'play',stage:1});await new Promise(r=>setTimeout(r,500));__m.hero.hurt=.5;__m.G.shake=6;__m.G.flash=1;}`,
     'in a boss fight':`async()=>{await __m.begin({mode:'story',ch:4,how:'boss'});await new Promise(r=>setTimeout(r,800));__m.hero.atk=.4;__m.G.boss.hp-=1;}`,
     'finale boss':`async()=>{await __m.begin({mode:'story',ch:7,how:'boss'});await new Promise(r=>setTimeout(r,800));}`};
   const snaps={};for(const [k,s] of Object.entries(moments)){await quit(s);await p.waitForTimeout(200);snaps[k]=await snap();}
   const vals=Object.values(snaps);
   ok(vals.every(v=>v==vals[0]),'home scene state identical after quitting while '+Object.keys(snaps).join(', '));
   ok(JSON.parse(vals[0]).buddy===false&&JSON.parse(vals[0]).state=='menu','the run buddy is off on the home screen (only the home buddy is drawn)');}

  // ---- B-1050 mic grading with simulated model latency ----
  {const r=await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'boss',tier:1});const b=__m.G.boss,out={rows:[]};__m.inputNow='mic';
     for(const L of [.15,.25,.35,.45,.6]){   // the strike was played exactly on a beat, L seconds ago; the model answers now
       b.beat0=__m.T-L-4*__m.BEAT;__m.ai.strikeWall=__m.wallNow()-L*1000;
       const off=__m.beatOff(b,__m.micAge()+.04),old=__m.beatOff(b,.12),W_=b.bt.win,g=o=>Math.abs(o)<W_[0]?'perfect':Math.abs(o)<W_[1]?'good':'off';
       out.rows.push({L,now:g(off),before:g(old)});}
     __m.ai.strikeWall=0;
     // the judge: a sign reaches the hero while the model's answer for a strike is pending: no miss; once it is not pending the sign fails
     await __m.begin({mode:'story',ch:1,how:'play',stage:0,tier:1});__m.inputNow='mic';const G=__m.G;let t0=performance.now(),keep=true,lostWhilePending=0;
     const iv=setInterval(()=>{if(keep)__m.ai.pendWall=__m.wallNow();},40);
     while(performance.now()-t0<14000&&!G.obs.some(o=>o.st=='come'&&o.x<130))await new Promise(r=>setTimeout(r,40));
     await new Promise(r=>setTimeout(r,500));lostWhilePending=G.stats.miss;keep=false;__m.ai.pendWall=0;t0=performance.now();
     while(performance.now()-t0<4000&&G.stats.miss==lostWhilePending)await new Promise(r=>setTimeout(r,40));
     clearInterval(iv);out.pendMiss=lostWhilePending;out.afterMiss=G.stats.miss;return out;});
   for(const x of r.rows)console.log('     model latency '+(x.L*1000)+' ms: now '+x.now+', with the old fixed .12 s '+x.before);
   ok(r.rows.every(x=>x.now=='perfect'),'a mic hit on the beat grades PERFECT at model latencies 150-600 ms');
   ok(r.rows.some(x=>x.before!='perfect'),'(the old fixed latency would have graded the slow ones good/off)');
   ok(r.pendMiss==0&&r.afterMiss>0,'a sign is not failed while the model answer is pending ('+r.pendMiss+' misses), and fails once it is not ('+r.afterMiss+')');}

  // ---- B-1064 / B-1067 ----
  {const html=require('fs').readFileSync(path.resolve(__dirname,'..','..','index.html'),'utf8');
   const r=await p.evaluate(async()=>{const out={meter:[]};for(const ch of [1,4,7]){await __m.begin({mode:'story',ch,how:'play',stage:1});out.meter.push(__m.G.run.meter);}return out;});
   ok(!/drawMetroHelp/.test(html),'no metronome helper is drawn beside the party in the finale (drawMetroHelp is gone)');
   ok(r.meter.every(x=>x===undefined),'no colour meter label is carried by a run ('+r.meter.join(',')+')');}

  ok(errs.length==0,'no page errors'+(errs.length?': '+errs[0]:''));
  await b.close();
  if(fails.length){console.log('\n'+fails.length+' FAILED');process.exit(1);}
  console.log('\nround8 checks passed');
})();
