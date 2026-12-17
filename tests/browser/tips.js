// Tips and hints (B-1029, B-1116): no tour on the home screen; three one-line hints, each once, at its moment (the story map after the first boss, Practice when the player has
// weak chords, Progress after the first streak day), never during a run, and "Show the tips again" brings them back. A run has no tips bubble, story tips show only when needed.
// The story map's scroll hint goes at the bottom (B-1090). Usage: node tests/browser/tips.js
require('./guard');
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
const SHOT=path.resolve(__dirname,'..','..','docs','qa','items','B-1116');
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const page=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.addInitScript(()=>{if(!localStorage.getItem('tavi-ch1'))localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,goal:40}));});
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});return p;};
  const shot=async(p,n)=>{fs.mkdirSync(SHOT,{recursive:true});await p.screenshot({path:path.join(SHOT,n)});};
  const vis=p=>p.evaluate(()=>{const c=document.getElementById('coach');return c.hidden?null:{t:document.getElementById('coachT').textContent,next:document.getElementById('coachNext').hidden,skip:document.getElementById('coachSkip').textContent};});
  const fits=p=>p.evaluate(()=>{const c=document.getElementById('coach').getBoundingClientRect();return c.left>=0&&c.right<=innerWidth&&c.bottom<=innerHeight&&c.top>=0&&document.getElementById('coachT').scrollWidth<=document.getElementById('coachT').clientWidth+1;});
  const open=async(p,k)=>{await p.evaluate(k=>{__m.toMenu();__m.openScr(k);},k);await p.waitForTimeout(1100);};
  for(const [w,h,tag] of [[375,667,'375'],[320,568,'320'],[1280,720,'desktop']]){
    const p=await page(w,h);
    await p.waitForTimeout(2500);
    ok(!(await vis(p)),tag+': no tour on the home screen (nothing pops up on a fresh menu)');
    ok(await p.evaluate(()=>typeof __m.tourStart=='undefined'&&typeof TOUR=='undefined'),tag+': the tour code is gone');
    // each screen has no hint when its moment has not come
    for(const k of ['story','practice','progress']){await open(p,k);ok(!(await vis(p)),tag+' '+k+': no hint before its moment');}
    // story map: after the first boss fell
    await p.evaluate(()=>{__m.prog.ch[1]={0:{stars:3,best:1}};__m.prog.gateSeen=1;});
    await open(p,'story');let v=await vis(p);
    ok(v&&/Your journey: beat each boss to open the next world/.test(v.t)&&v.next&&v.skip=='Got it',tag+': the story map hint after the first boss ('+(v&&v.t)+')');
    ok(await fits(p),tag+': the hint fits the screen');await shot(p,'hint-map-'+tag+'.png');
    await p.click('#coachSkip');ok(!(await vis(p)),tag+': "Got it" closes it');
    await open(p,'story');ok(!(await vis(p)),tag+': the story hint comes only once');
    // practice: weak chords
    await p.evaluate(()=>{__m.stats.C=[1,4,0,''];__m.stats.G=[1,3,0,''];});
    await open(p,'practice');v=await vis(p);ok(v&&/Drill the chords you miss/.test(v.t),tag+': the Practice hint when the player has weak chords ('+(v&&v.t)+')');
    ok(await fits(p),tag+': the Practice hint fits');await shot(p,'hint-practice-'+tag+'.png');
    await open(p,'practice');ok(!(await vis(p)),tag+': the Practice hint comes only once');
    // progress: the first streak day
    await p.evaluate(()=>{const d=Math.floor(Date.now()/86400000-0.0),D={};D[d]={n:99,ok:99};__m.prog.days=D;});
    await open(p,'progress');v=await vis(p);ok(v&&/streak/i.test(v.t),tag+': the Progress hint after the first streak day ('+(v&&v.t)+')');
    ok(await fits(p),tag+': the Progress hint fits');await shot(p,'hint-progress-'+tag+'.png');
    await open(p,'progress');ok(!(await vis(p)),tag+': the Progress hint comes only once');
    if(tag!='375'){await p.context().close();continue;}
    // never during a run: a hint that is about to show is cancelled by starting a run
    await p.evaluate(()=>{__m.tipsAgain();__m.toMenu();__m.openScr('story');});
    await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'play',stage:0});});await p.waitForTimeout(1500);
    ok(!(await vis(p))&&await p.evaluate(()=>__m.G.state=='play'),'no hint in a run');
    await p.evaluate(()=>{__m.hintFor('story');});await p.waitForTimeout(900);ok(!(await vis(p)),'asking for a hint while a run is going shows nothing');
    // Show the tips again
    await p.evaluate(()=>{__m.toMenu();__m.openScr('settings');});await p.waitForTimeout(800);
    ok(await p.evaluate(()=>document.getElementById('tipsAgain').textContent=='Show the tips again'),'Settings has "Show the tips again"');
    await p.click('#tipsAgain');await p.waitForTimeout(500);
    ok(await p.evaluate(()=>!document.getElementById('menu').hidden&&Object.keys(__m.opt.tips||{}).length==0),'"Show the tips again" goes home and clears what was shown');
    await open(p,'story');v=await vis(p);ok(v&&/Your journey/.test(v.t),'after that the story hint comes again');
    // story tips: only when needed
    await p.evaluate(()=>{__m.tipsAgain();});
    const n1=await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'story'});const n=__m.SQ.filter(s=>s[1]==''&&s[2]).length,first=__m.SQ.length;return {n,first};});
    ok(n1.n>=1,'first story play of chapter 1 has its tip slide ('+n1.n+' of '+n1.first+' slides)');
    const n2=await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'story'});return __m.SQ.filter(s=>s[1]==''&&s[2]).length;});
    ok(n2==0,'the second time the tip slide is left out ('+n2+')');
    // a run has no tips bubble
    await p.evaluate(async()=>{__m.tipsAgain();__m.prog.played=false;__m.toMenu();await __m.begin({mode:'story',ch:1,how:'play',stage:0});});
    await p.waitForTimeout(4000);ok(!(await vis(p)),'the first run shows no tips bubble');
    // B-1090: the story map's "Scroll for more" goes away at the bottom
    await p.evaluate(()=>{__m.coachLeave();__m.opt.tips.off=1;__m.toMenu();__m.openScr('story');});await p.waitForTimeout(1200);
    const hs=await p.evaluate(async()=>{const P=document.querySelector('#scr .panel'),h=document.querySelector('.scrHint');P.scrollTop=P.scrollHeight;await new Promise(r=>setTimeout(r,300));return {hidden:!h||h.hidden,can:P.scrollHeight>P.clientHeight};});
    ok(!hs.can||hs.hidden,'story map: no "Scroll for more" at the bottom');
    await p.context().close();
  }
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('TIPS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('tips ok');if(errs.length)process.exit(1);
})();
