// B-1121 (streak: saved day, sad buddy, streak in danger, streak milestones), B-1122 (almost 3 stars), B-1123 (milestone celebrations), B-1112 (share card).
// Chromium, desktop and a 320 px phone; the clock is faked for the 18:00 rule. Screenshots go to docs/qa/items/B-1112, B-1121, B-1122 and B-1123.
// Usage: node tests/browser/celebrate.js
require('./guard');
const ios=require('./ios'),fs=require('fs'),path=require('path');
const Q=n=>path.resolve(__dirname,'..','..','docs','qa','items',n);
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++;};
const errs=[];
async function open(b,{w=960,h=640}={}){
  const ctx=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e).split('\n')[0]));
  await p.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,tips:{off:1},goal:40}));localStorage.setItem('tavi-cele','1');
    // a clock we can move: window.__off milliseconds are added to now
    const R=Date;class D extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+(window.__off||0));}static now(){return R.now()+(window.__off||0);}}window.Date=D;});
  await p.goto(await ios.url());await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(2500);return {p,ctx};}
const hourAt=(p,h)=>p.evaluate(h=>{window.__off=0;window.__off=(h-new Date().getHours())*3600000-new Date().getMinutes()*60000;},h);
const toMenu=async p=>{await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(250);};
const vis=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&!e.hidden&&e.getClientRects().length>0;},s);
const closeCele=async p=>{while(await vis(p,'#celO')){await p.click('#celGo');await p.waitForTimeout(150);}};
(async()=>{
  const b=await ios.launch();
  // ---------- B-1121: the streak in danger ----------
  for(const [w,h] of [[320,568],[960,640]]){
    const {p,ctx}=await open(b,{w,h});
    await p.evaluate(()=>{const d=__m.dayNum(),D={};D[d-1]={n:99,ok:99};D[d-2]={n:99,ok:99};__m.prog.days=D;__m.prog.played=true;});
    await hourAt(p,10);await toMenu(p);
    ok(!(await vis(p,'#skRisk'))&&await p.evaluate(()=>__m.skRisk())==0,w+': 10:00 on an unplayed day: no warning');
    await hourAt(p,19);await toMenu(p);await p.waitForTimeout(400);
    const line=await p.evaluate(()=>{const e=document.getElementById('skRisk');return e?e.textContent:'';});
    ok(line=='Play one stage to keep your 2-day streak',w+': 19:00 on an unplayed day: "'+line+'"');
    // the buddy changes on the next drawn frame, which a busy machine may take more than 400 ms to reach
    ok(await p.waitForFunction(()=>!__m.hb||__m.hb.sad===true,null,{timeout:5000}).then(()=>true,()=>false),w+': the home buddy is sad (when it has room on screen)');
    const fit=await p.evaluate(()=>{const m=document.querySelector('#menu .panel'),r=m.getBoundingClientRect();return {sh:m.scrollHeight,ch:m.clientHeight,sc:m.scrollHeight<=m.clientHeight+1,top:r.top>=0,bot:r.bottom<=innerHeight+1,x:m.scrollWidth<=m.clientWidth+1};});
    ok((w>320||fit.sc)&&fit.bot&&fit.top&&fit.x,w+'x'+h+': the home screen with the warning still fits, no scrolling '+JSON.stringify(fit));
    await p.screenshot({path:path.join(Q('B-1121'),'home-risk-'+w+'.png')});
    await p.evaluate(()=>{__m.prog.days[__m.dayNum()]={n:40,ok:40};});await toMenu(p);await p.waitForTimeout(300);
    ok(!(await vis(p,'#skRisk'))&&await p.evaluate(()=>!__m.hb||__m.hb.sad===false),w+': goal met today: the line is gone and the buddy is happy again');
    if(w==320){
      // the saved day: day-2 met, day-1 missed (frozen), today's goal reached now
      await p.evaluate(()=>{const d=__m.dayNum(),D={};D[d-3]={n:99,ok:99};D[d-2]={n:99,ok:99};D[d]={n:39,ok:39};__m.prog.days=D;__m.prog.cele={};__m.prog.celeQ=[];});
      await hourAt(p,10);await toMenu(p);await p.evaluate(()=>__m.buddySync());
      ok(await p.evaluate(()=>__m.BUD.st)=='frozen','saved day: the buddy is frozen on the missed day');
      await p.evaluate(()=>{__m.G.mode='story';__m.logDay(true);});
      ok((await p.evaluate(()=>__m.prog.celeQ.map(q=>q[0].slice(0,2)))).includes('sv'),'saved day: reaching the goal queues the celebration');
      ok(!(await vis(p,'#celO')),'saved day: nothing opens during the run');
      await toMenu(p);
      ok(await vis(p,'#celO')&&/Your buddy saved your \d+-day streak!/.test(await p.textContent('#celS')),'saved day: the next visit to the menu opens "'+await p.textContent('#celS')+'"');
      ok(await p.evaluate(()=>{const c=document.querySelector('#celO .panel').getBoundingClientRect();return c.bottom<=innerHeight&&c.right<=innerWidth;}),'saved day: the celebration fits at 320');
      await p.screenshot({path:path.join(Q('B-1121'),'saved-320.png')});
      await closeCele(p);await toMenu(p);
      ok(!(await vis(p,'#celO')),'saved day: it does not come back');
      // a milestone by playing: 3 days
      await p.evaluate(()=>{__m.prog.cele={};__m.prog.celeQ=[];const d=__m.dayNum(),D={};D[d-2]={n:99,ok:99};D[d-1]={n:99,ok:99};D[d]={n:39,ok:39};__m.prog.days=D;__m.logDay(true);});
      await toMenu(p);
      ok(await vis(p,'#celO')&&await p.textContent('#celT')=='3-day streak!','milestone: the 3rd streak day celebrates');
      ok(!(await vis(p,'#celShare')),'milestone: 3 days has no Share');
      await closeCele(p);
    }
    await ctx.close();
  }
  // ---------- B-1123: every milestone once, never in a run ----------
  {
    const {p,ctx}=await open(b,{w:375,h:667});
    const keys=[['ch1','Your first boss!',1],['ch3','Boss beaten!',1],['c100','100 chords!',1],['c500','500 chords!',1],['c1000','1,000 chords!',1],['sk7','7-day streak!',1],['sk14','14-day streak!',0]];
    for(const [k,t,share] of keys){
      await p.evaluate(k=>{__m.celeAdd(k,k.startsWith('sk')?+k.slice(2):0);},k);
      await p.evaluate(()=>{document.getElementById('menu').hidden=true;});
      ok(await p.evaluate(()=>__m.celeShow())===false&&await p.evaluate(k=>__m.prog.celeQ.some(q=>q[0]==k),k),k+': not shown while the menu is hidden (a run), kept for later');
      await toMenu(p);
      ok(await vis(p,'#celO')&&await p.textContent('#celT')==t,k+': shows "'+t+'"');
      ok((await vis(p,'#celShare'))==!!share,k+': Share '+(share?'shown':'hidden'));
      ok(await p.evaluate(()=>{const c=document.querySelector('#celO .panel').getBoundingClientRect();return c.bottom<=innerHeight&&c.right<=innerWidth&&c.top>=0;}),k+': fits at 375x667');
      await p.screenshot({path:path.join(Q('B-1123'),k+'.png')});
      await closeCele(p);
      await p.evaluate(k=>__m.celeAdd(k,k.startsWith('sk')?+k.slice(2):0),k);await toMenu(p);
      ok(!(await vis(p,'#celO')),k+': does not repeat');
    }
    // 100 chords crossed by playing
    await p.evaluate(()=>{__m.prog.cele={};__m.prog.celeQ=[];__m.prog.tot=99;__m.G.mode='story';__m.badgeChord('C',true);});
    ok((await p.evaluate(()=>__m.prog.celeQ.map(q=>q[0]))).includes('c100'),'the 100th chord queues its celebration');
    // a boss win queues its chapter
    await p.evaluate(()=>{const G=__m.G;G.mode='story';G.chap=__m.CHAPTERS[2];G.tier=0;G.stats={ok:30,miss:0};G.score=10;G.bossCh=[];G.lastCfg={mode:'story',ch:2,how:'story'};__m.endPanel('10');});
    ok((await p.evaluate(()=>__m.prog.celeQ.map(q=>q[0]))).includes('ch2'),'beating a chapter boss queues its celebration');
    await ctx.close();
  }
  // ---------- B-1122: almost 3 stars ----------
  {
    const {p,ctx}=await open(b,{w:375,h:667});
    const run=miss=>p.evaluate(m=>{const G=__m.G;G.mode='story';G.chap=__m.CHAPTERS[1];G.tier=0;G.stats={ok:30,miss:m};G.score=100;G.bossCh=['C','G'];G.lastCfg={mode:'story',ch:1,how:'story'};__m.endPanel('100');
      const x=document.getElementById('oX');return {note:(document.getElementById('nearMiss')||{}).textContent||'',btns:[...x.querySelectorAll('button')].map(b=>b.textContent),retry:!document.getElementById('bRetry').hidden,over:!document.getElementById('over').hidden};},miss);
    let r=await run(0);ok(r.over&&!r.note&&r.btns[0]=='Next: Chapter 2'&&!r.btns.includes('Retry')&&!r.retry,'0 misses (3 stars): no line, Next stage only: '+JSON.stringify(r.btns));
    r=await run(1);ok(r.note=='One miss less for 3 stars!'&&r.btns[0]=='Retry'&&r.btns[1]=='Next: Chapter 2'&&!r.retry,'1 miss (2 stars): "'+r.note+'", Retry before Next: '+JSON.stringify(r.btns));
    await p.screenshot({path:path.join(Q('B-1122'),'two-stars-375.png')});
    r=await run(2);ok(r.note=='Two misses less for 3 stars!'&&r.btns[0]=='Retry','2 misses (2 stars): "'+r.note+'"');
    r=await run(3);ok(r.note=='One miss less for 2 stars!'&&r.btns[0]=='Retry','3 misses (1 star): "'+r.note+'"');
    r=await run(5);ok(r.note=='3 misses less for 2 stars!'&&r.btns[0]=='Retry','5 misses (1 star): "'+r.note+'"');
    ok(await p.evaluate(()=>{const c=document.querySelector('#over .panel').getBoundingClientRect();return c.bottom<=innerHeight+1&&c.top>=0;}),'the results panel fits at 375x667');
    await p.locator('#oX button',{hasText:/^Retry$/}).click();await p.waitForTimeout(1200);
    const rr=await p.evaluate(()=>[document.getElementById('over').hidden,__m.G.state,__m.G.stats.miss,JSON.stringify(__m.G.lastCfg)]);ok(rr[0]&&rr[1]!='menu'&&rr[2]==0,'Retry starts the chapter again '+rr);
    await ctx.close();
  }
  // ---------- B-1112: the share card ----------
  {
    const {p,ctx}=await open(b,{w:375,h:667});
    await p.evaluate(()=>{window.__sent=null;navigator.canShare=d=>!!(d&&d.files&&d.files.length);navigator.share=async d=>{const f=d.files[0];window.__sent={name:f.name,type:f.type,size:f.size,text:d.text,blob:f};};});
    for(const [ch,name] of [[1,'metronome'],[4,'jukebox'],[7,'static']]){
      await p.evaluate(ch=>{const G=__m.G;G.mode='story';G.chap=__m.CHAPTERS[ch];G.tier=2;G.stats={ok:44,miss:1};G.score=10;G.bossCh=['C','Am7','G7sus4','Dmaj7','Fmaj7#11'];G.lastCfg={mode:'story',ch,how:'story'};window.__sent=null;__m.endPanel('10');},ch);
      ok(await vis(p,'#shareBoss'),name+': a Share button on the boss results');
      await p.click('#shareBoss');await p.waitForFunction(()=>window.__sent,null,{timeout:8000});
      const r=await p.evaluate(async()=>{const s=window.__sent,bm=await createImageBitmap(s.blob),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);
        return {w:bm.width,h:bm.height,type:s.type,text:s.text,texts:__m.card.texts,how:__m.card.how,data:c.toDataURL('image/png').slice(22),btn:document.getElementById('shareBoss').textContent};});
      ok(r.w==1080&&r.h==1350&&r.type=='image/png','"'+name+'": the shared file is a 1080x1350 PNG ('+r.w+'x'+r.h+')');
      ok(r.texts.includes('https://matanshuk.github.io/tavi-game/')&&r.texts.includes('Play free at')&&r.text.includes('https://matanshuk.github.io/tavi-game/'),name+': the link is on the card and in the share text');
      ok(r.texts.some(t=>/chords right/.test(t))&&r.texts.includes('Fmaj7#11')&&r.texts.some(t=>/Hard/.test(t))&&r.texts.includes('BOSS DEFEATED!'),name+': the card has the boss line, the chords of the fight and the level: '+r.texts.join(' | '));
      ok(!r.texts.some(t=>/@|streak|\bname\b/i.test(t)),name+': nothing personal on the card');
      fs.writeFileSync(path.join(Q('B-1112'),'boss-'+name+'.png'),Buffer.from(r.data,'base64'));
    }
    // no file sharing: the picture is saved and the link copied
    await p.evaluate(()=>{navigator.share=undefined;window.__clip=null;Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__clip=t;}},configurable:true});});
    const dl=p.waitForEvent('download',{timeout:8000});await p.click('#shareBoss');const d=await dl;
    await p.waitForFunction(()=>window.__clip,null,{timeout:5000});
    ok(/\.png$/.test(d.suggestedFilename())&&await p.evaluate(()=>window.__clip)=='https://matanshuk.github.io/tavi-game/'&&/link copied/.test(await p.textContent('#shareBoss')),'fallback: the PNG downloads and the link is copied ("'+await p.textContent('#shareBoss')+'")');
    ok(await p.evaluate(()=>{const c=document.querySelector('#over .panel').getBoundingClientRect();return c.bottom<=innerHeight+1&&c.top>=0;}),'the results panel with Share fits at 375x667');
    // a milestone card with the same machinery
    const m=await p.evaluate(async()=>{const c=await __m.drawCard(__m.celeCardSpec(__m.celeInfo('c100',0)));return [c.width,c.height,__m.card.texts.join('|')];});
    ok(m[0]==1080&&m[1]==1350&&/100 CHORDS!/.test(m[2])&&/tavi-game/.test(m[2]),'a milestone card is 1080x1350 with the link');
    await ctx.close();
  }
  await b.close();
  ok(errs.length==0,'no page errors'+(errs.length?': '+errs.join(' / '):''));
  console.log(fail?fail+' FAILED':'celebrate: all checks passed');process.exit(fail?1:0);
})();
