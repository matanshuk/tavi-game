// Tips and tutorial (B-1029, B-1038): with empty tips, every main screen shows its coach marks once, the first play of chapter 1 stage 1 shows three tips,
// story tips show only when needed, and "Show the tips again" brings them back. Usage: node tests/browser/tips.js
require('./guard');
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
const SHOT=path.resolve(__dirname,'..','..','docs','qa','items','B-1038');
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const page=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.addInitScript(()=>{if(!localStorage.getItem('tavi-ch1'))localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true}));});
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});return p;};
  const shot=async(p,n)=>{fs.mkdirSync(SHOT,{recursive:true});await p.screenshot({path:path.join(SHOT,n)});};
  const vis=p=>p.evaluate(()=>{const c=document.getElementById('coach');return c.hidden?null:{t:document.getElementById('coachT').textContent,next:document.getElementById('coachNext').textContent};});
  for(const [w,h,tag] of [[375,667,'375'],[320,568,'320'],[1280,720,'desktop']]){
    const p=await page(w,h);
    for(const k of ['story','practice','chal','progress','settings']){
      await p.evaluate(k=>{__m.toMenu();__m.openScr(k);},k);await p.waitForTimeout(1400);
      const v=await vis(p);ok(!!v,tag+' '+k+': coach marks show on the first visit'+(v?' ("'+v.t+'")':''));
      if(!v)continue;
      if(k!='progress')await shot(p,k+'-'+tag+'.png');
      const fit=await p.evaluate(()=>{const c=document.getElementById('coach').getBoundingClientRect();return c.left>=0&&c.right<=innerWidth&&c.bottom<=innerHeight&&document.getElementById('coachT').scrollWidth<=document.getElementById('coachT').clientWidth+1;});
      ok(fit,tag+' '+k+': the bubble fits the screen');
      for(let i=0;i<6&&await vis(p);i++){await p.click('#coachNext');await p.waitForTimeout(80);}
      ok(!(await vis(p))&&await p.evaluate(k=>__m.tipSeen('coach.'+k),k),tag+' '+k+': finished and remembered');
      await p.evaluate(k=>{__m.toMenu();__m.openScr(k);},k);await p.waitForTimeout(1400);
      ok(!(await vis(p)),tag+' '+k+': not shown again');
    }
    if(tag!='375'){await p.context().close();continue;}
    // Skip ends a screen's marks at once
    await p.evaluate(()=>{__m.tipsAgain();__m.toMenu();__m.openScr('chal');});await p.waitForTimeout(1400);
    await p.click('#coachSkip');ok(!(await vis(p))&&await p.evaluate(()=>__m.tipSeen('coach.chal')),'Skip closes the marks and counts as seen');
    // story tips: only when needed
    await p.evaluate(()=>{__m.tipsAgain();});
    const n1=await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'story'});const n=__m.SQ.filter(s=>s[1]==''&&s[2]).length,first=__m.SQ.length;return {n,first};});
    ok(n1.n>=1,'first story play of chapter 1 has its tip slide ('+n1.n+' of '+n1.first+' slides)');
    const n2=await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'story'});return __m.SQ.filter(s=>s[1]==''&&s[2]).length;});
    ok(n2==0,'the second time the tip slide is left out ('+n2+')');
    const n3=await p.evaluate(async()=>{__m.opt.hard={1:1};__m.toMenu();await __m.begin({mode:'story',ch:1,how:'story'});const n=__m.SQ.filter(s=>s[1]==''&&s[2]).length;__m.opt.hard={};return n;});
    ok(n3>=1,'after a lost run in the chapter the tip comes back ('+n3+')');
    // tutorial
    await p.evaluate(()=>{__m.tipsAgain();__m.prog.played=false;__m.toMenu();});
    await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'play',stage:0});});
    await p.waitForFunction(()=>!document.getElementById('coach').hidden,null,{timeout:15000});
    let v=await vis(p);ok(v&&/Read the sign/.test(v.t),'tutorial tip 1: '+(v&&v.t));await shot(p,'tutorial-1-375.png');
    await p.click('#coachNext');v=await vis(p);ok(v&&/Play that chord/.test(v.t)&&v.next=='','tutorial tip 2: '+(v&&v.t));
    await p.waitForFunction(()=>{const G=__m.G,f=__m.front();return f&&G.armed===f;},null,{timeout:30000});
    await shot(p,'tutorial-2-375.png');
    await p.evaluate(async()=>{const f=__m.front(),pcs=f.ch.pcs,base=48+pcs[0],notes=pcs.map(pc=>base+((pc-pcs[0]+12)%12));for(const m of notes)__m.press(m);const t0=performance.now();while(f.st=='come'&&performance.now()-t0<1500)await new Promise(r=>setTimeout(r,16));for(const m of notes)__m.release(m);});
    await p.waitForTimeout(500);v=await vis(p);ok(v&&/Keep the beat/.test(v.t),'tutorial tip 3 after the first chord: '+(v&&v.t));await shot(p,'tutorial-3-375.png');
    await p.click('#coachNext');ok(!(await vis(p))&&await p.evaluate(()=>__m.tipSeen('tutor')),'tutorial finished and remembered');
    await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'play',stage:0});});await p.waitForTimeout(2500);
    ok(!(await vis(p)),'the tutorial never comes back on its own');
    // Skip in the tutorial
    await p.evaluate(()=>{__m.tipsAgain();__m.toMenu();});await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'play',stage:0});});
    await p.waitForFunction(()=>!document.getElementById('coach').hidden,null,{timeout:15000});await p.click('#coachSkip');
    ok(!(await vis(p))&&await p.evaluate(()=>__m.tipSeen('tutor')),'Skip tips ends the tutorial');
    // Show the tips again
    await p.evaluate(()=>{__m.toMenu();__m.openScr('settings');});await p.waitForTimeout(1400);
    if(await vis(p))await p.click('#coachSkip');
    await p.click('#tipsAgain');
    ok(await p.evaluate(()=>!__m.tipSeen('tutor')&&!__m.tipSeen('coach.practice')),'"Show the tips again" clears what was seen');
    await p.evaluate(()=>{__m.toMenu();__m.openScr('practice');});await p.waitForTimeout(1400);
    ok(!!(await vis(p)),'the Practice marks come back');
    await p.context().close();
  }
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('TIPS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('tips ok');if(errs.length)process.exit(1);
})();
