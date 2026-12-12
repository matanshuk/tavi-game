// Tips and tutorial (B-1029, B-1091): with empty tips the home screen shows the one tutorial (a tour of the menu) once, no screen has its own marks,
// a run has no tips bubble, story tips show only when needed, and "Show the tutorial again" plays the tour again. The story map's scroll hint goes at the bottom (B-1090). Usage: node tests/browser/tips.js
require('./guard');
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
const SHOT=path.resolve(__dirname,'..','..','docs','qa','items','B-1091');
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const page=async(w,h)=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.addInitScript(()=>{if(!localStorage.getItem('tavi-ch1'))localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true}));});
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});return p;};
  const shot=async(p,n)=>{fs.mkdirSync(SHOT,{recursive:true});await p.screenshot({path:path.join(SHOT,n)});};
  const vis=p=>p.evaluate(()=>{const c=document.getElementById('coach');return c.hidden?null:{t:document.getElementById('coachT').textContent,next:document.getElementById('coachNext').textContent};});
  for(const [w,h,tag] of [[375,667,'375'],[320,568,'320'],[1280,720,'desktop']]){
    const p=await page(w,h);
    await p.waitForFunction(()=>!document.getElementById('coach').hidden,null,{timeout:8000}).catch(()=>{});
    let v=await vis(p);ok(v&&/Welcome to TAVI/.test(v.t),tag+': the tutorial starts on the home screen ('+(v&&v.t)+')');
    let n=0,pointed=0;
    while(await vis(p)&&n<20){const f=await p.evaluate(()=>{const c=document.getElementById('coach').getBoundingClientRect();const hi=document.querySelector('.coachHi');let cov=false;if(hi){const r=hi.getBoundingClientRect();cov=!(r.bottom<=c.top||r.top>=c.bottom||r.right<=c.left||r.left>=c.right);}
       return {fit:c.left>=0&&c.right<=innerWidth&&c.bottom<=innerHeight&&c.top>=0&&document.getElementById('coachT').scrollWidth<=document.getElementById('coachT').clientWidth+1,hi:!!hi,cov};});
      if(!f.fit)ok(false,tag+' step '+(n+1)+': the bubble fits the screen');if(f.hi)pointed++;if(f.cov)ok(false,tag+' step '+(n+1)+': the bubble covers the card it points at');
      if(n==1)await shot(p,'tour-'+tag+'.png');
      await p.click('#coachNext');await p.waitForTimeout(120);n++;}
    ok(n>=8&&pointed>=5,tag+': the tour went through '+n+' steps, '+pointed+' pointing at a card');
    ok(await p.evaluate(()=>__m.tipSeen('tour')),tag+': remembered');
    for(const k of ['story','practice','chal','progress','settings']){await p.evaluate(k=>{__m.toMenu();__m.openScr(k);},k);await p.waitForTimeout(1200);ok(!(await vis(p)),tag+' '+k+': no marks of its own');}
    await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(1200);ok(!(await vis(p)),tag+': the tour does not come back on its own');
    if(tag!='375'){await p.context().close();continue;}
    // leaving the menu ends it
    await p.evaluate(()=>{__m.tipsAgain();__m.toMenu();});await p.waitForTimeout(1200);ok(!!(await vis(p)),'after clearing, the tour shows again');
    await p.click('#coachSkip');ok(!(await vis(p)),'Skip closes it');
    // story tips: only when needed
    await p.evaluate(()=>{__m.tipsAgain();__m.opt.tips.tour=1;});
    const n1=await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'story'});const n=__m.SQ.filter(s=>s[1]==''&&s[2]).length,first=__m.SQ.length;return {n,first};});
    ok(n1.n>=1,'first story play of chapter 1 has its tip slide ('+n1.n+' of '+n1.first+' slides)');
    const n2=await p.evaluate(async()=>{__m.toMenu();await __m.begin({mode:'story',ch:1,how:'story'});return __m.SQ.filter(s=>s[1]==''&&s[2]).length;});
    ok(n2==0,'the second time the tip slide is left out ('+n2+')');
    // a run has no tips bubble
    await p.evaluate(async()=>{__m.tipsAgain();__m.opt.tips.tour=1;__m.prog.played=false;__m.toMenu();await __m.begin({mode:'story',ch:1,how:'play',stage:0});});
    await p.waitForTimeout(4000);ok(!(await vis(p)),'the first run shows no tips bubble');
    // Show the tutorial again
    await p.evaluate(()=>{__m.toMenu();__m.openScr('settings');});await p.waitForTimeout(800);
    await p.click('#tipsAgain');await p.waitForTimeout(800);
    v=await vis(p);ok(v&&/Welcome/.test(v.t)&&await p.evaluate(()=>!document.getElementById('menu').hidden),'"Show the tutorial again" goes home and plays the tour');
    // B-1090: the story map's "Scroll for more" goes away at the bottom
    await p.evaluate(()=>{__m.coachLeave&&__m.coachLeave();__m.opt.tips.off=1;__m.toMenu();__m.openScr('story');});await p.waitForTimeout(1200);
    const hs=await p.evaluate(async()=>{const P=document.querySelector('#scr .panel'),h=document.querySelector('.scrHint');P.scrollTop=P.scrollHeight;await new Promise(r=>setTimeout(r,300));return {hidden:!h||h.hidden,can:P.scrollHeight>P.clientHeight};});
    ok(!hs.can||hs.hidden,'story map: no "Scroll for more" at the bottom');
    await p.context().close();
  }
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('TIPS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('tips ok');if(errs.length)process.exit(1);
})();
