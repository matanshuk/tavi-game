// Nothing covers anything during play (B-1153): every text drawn on the HUD canvas (fillText) is recorded for one frame at a time while a run plays,
// and no two texts may touch, no text may lie under the button bar, on the hearts or on the hero's head, no button may cover the hero, and the hero stays on the screen.
// Menus and dialogs are layout.js's job; this one plays: every kind of run, with and without the on-screen keys, on phones held sideways and on a computer.
// Usage: node tests/browser/overlap.js [WxH,WxH]   (SHOTS=dir saves a picture of each problem)
require('./guard');
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const SIZES=(process.argv[2]||'844x390,667x375,568x320,1280x720,1000x560').split(',').map(s=>s.split('x').map(Number));
const TYPES=['maj','min','sus4','sus2','dim','aug','7','maj7','m7','m7b5'];
// [name, run, on-screen keys, what to set once the run plays]
const RUNS=[
  ['story 1',{mode:'story',ch:1,how:'play',stage:0},0],['story 1 keys',{mode:'story',ch:1,how:'play',stage:2},1],['story 4 party',{mode:'story',ch:4,how:'play',stage:1},0],['story 7 keys',{mode:'story',ch:7,how:'play',stage:2},1],
  ['story mic',{mode:'story',ch:2,how:'play',stage:2},0,'mic'],['cage 2',{mode:'story',ch:2,how:'play',stage:2},0,'cage'],
  ['practice keys',{mode:'practice',world:'free',len:24},1],['practice endless',{mode:'practice',world:'free',len:1e9},0],['practice in a key',{mode:'practice',world:'KEYED',len:24},1],
  ['speed climb',{mode:'speed',tier:1},0],['speed climb keys',{mode:'speed',tier:4},1],['daily run',{mode:'daily'},1],
  ['ear guess types',{mode:'practice',world:'free',ear:'guess',what:'types',types:TYPES,degs:[1,4,5],key:'major',rkey:true,len:12},0],
  ['ear guess key',{mode:'practice',world:'free',ear:'guess',what:'prog',types:['maj','min'],degs:[1,2,3,4,5,6,7],key:'major',rkey:true,len:24},0],
  ['ear play',{mode:'practice',world:'free',ear:'play',what:'types',types:TYPES,degs:[1,4,5],key:'major',rkey:true,len:12},1],
  ...[1,2,3,4,5,6,7].map(ch=>['boss '+ch+(ch%2?' keys':''),{mode:'story',ch,how:'boss'},ch%2]),
];
// runs in the page: watch() records the texts of a frame and returns the problems as [key, message]
function install(){
  const ch=document.getElementById('ch'),h=ch.getContext('2d'),fill=h.fillText.bind(h);let rec=null;
  h.fillText=function(s,x,y){if(rec&&String(s).trim()&&h.globalAlpha>.45){const m=h.measureText(s),t=h.getTransform(),q=ch.getBoundingClientRect(),k=q.width/ch.width;
    rec.push({s:String(s),l:q.left+(t.a*(x-m.actualBoundingBoxLeft)+t.e)*k,r:q.left+(t.a*(x+m.actualBoundingBoxRight)+t.e)*k,t:q.top+(t.d*(y-m.actualBoundingBoxAscent)+t.f)*k,b:q.top+(t.d*(y+m.actualBoundingBoxDescent)+t.f)*k});}return fill(s,x,y);};
  window.__watch=()=>{const G=__m.G,out=[];rec=[];try{__m.drawHud();}finally{var T_=rec;rec=null;}
    const q=ch.getBoundingClientRect(),[OX,OY,LW]=__m.OXY,k=q.width/LW,at=(x,y)=>[q.left+(x+OX)*k,q.top+(y+OY)*k],box=document.getElementById('box').getBoundingClientRect();
    if(Math.abs(q.height-box.height)>5)return [];// the stage has just changed size and was not drawn yet: nobody saw this moment
    const hit=(a,b,p)=>a.l<b.r+p&&a.r>b.l-p&&a.t<b.b+p&&a.b>b.t-p;
    const short=s=>s.replace(/[0-9]+/g,'#');
    for(let i=0;i<T_.length;i++)for(let j=i+1;j<T_.length;j++)if(hit(T_[i],T_[j],1))out.push([short(T_[i].s)+' | '+short(T_[j].s),'"'+T_[i].s+'" and "'+T_[j].s+'" lie on each other']);
    for(const a of T_)if(a.l<box.left-1||a.r>box.right+1||a.t<box.top-1||a.b>box.bottom+1){if(!(__m.G.obs.some(o=>o.sx!=null&&Math.abs(at(o.sx,0)[0]-(a.l+a.r)/2)<60)))out.push(['off '+short(a.s),'"'+a.s+'" is cut by the edge of the picture']);}
    const [hx,hy]=at(170-15,306-46),[hX,hY]=at(170+15,306),hero={l:hx,t:hy,r:hX,b:hY};
    if(hx<box.left||hY>box.bottom)out.push(['hero off','the hero is not whole on the screen']);
    const dom=[...document.querySelectorAll('#btns:not([hidden]) button,#toast.on,#coach:not([hidden])')].map(e=>{const z=e.getBoundingClientRect();return {n:e.id,l:z.left,r:z.right,t:z.top,b:z.bottom,w:z.width};}).filter(z=>z.w);
    for(const d of dom){if(hit(d,hero,-1))out.push(['hero '+d.n,'#'+d.n+' covers the hero']);for(const a of T_)if(hit(d,a,0))out.push([d.n+' '+short(a.s),'#'+d.n+' covers "'+a.s+'"']);}
    if(!G.run.free&&G.state!='menu')for(const a of T_){const [l,t]=at(LW-OX-24-(G.maxLives-1)*18,8),[r,b]=at(LW-OX-8,24);if(hit({l,t,r,b},a,0))out.push(['hearts '+short(a.s),'"'+a.s+'" lies on the hearts']);}
    if(G.boss){const y=__m.bossGeo(G.boss).bar,[l,t]=at(320-62,y),[r,b]=at(320+62,y+9);for(const a of T_)if(hit({l,t,r,b},a,0))out.push(['hp '+short(a.s),'"'+a.s+'" lies on the boss\'s health bar']);}
    return out;};
}
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),bad=[],errs=[];
  const SH=process.env.SHOTS;if(SH)fs.mkdirSync(SH,{recursive:true});
  const jobs=[];for(const s of SIZES)for(const r of RUNS)jobs.push([s,r]);
  const page=async([w,h])=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000,deviceScaleFactor:w<1000?2:1});
    await c.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{}})));
    const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));
    await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:60000});await p.evaluate(()=>{__m.prog.skSeen=__m.dayNum();__m.prog.played=true;});await p.evaluate(install);return [c,p];};
  const one=async(p,[w,h],[name,cfg,keys,extra])=>{const seen=new Set();
    const look=async()=>{const r=await p.evaluate(()=>__watch());for(const [k,m] of r)if(!seen.has(k)){seen.add(k);bad.push(w+'x'+h+' ['+name+'] '+m);if(SH)await p.screenshot({path:path.join(SH,(w+'x'+h+'_'+name+'_'+seen.size).replace(/[^\w]+/g,'-')+'.png')});}};
    await p.evaluate(async([cfg,keys])=>{const M=__m;if(cfg.world=='KEYED')cfg.world=M.PWORLDS.find(x=>x.lvl>=2).id;M.toMenu();M.opt.input='keys';M.inputNow='keys';M.opt.tips={};document.querySelector('#kb').classList.contains('on')!=!!keys&&document.getElementById('bKb').click();
      await M.begin(cfg);M.G.lives=M.G.maxLives;},[cfg,keys]);
    await p.waitForFunction(()=>['play','boss','cage','story'].includes(__m.G.state),null,{timeout:30000});
    const boss=cfg.how=='boss';
    // a score, a combo and a tempo as long as they get
    await p.evaluate(()=>{const G=__m.G;G.score=128450;G.combo=24;G.stats.ok=100;G.done=Math.min(G.run.len?G.run.len-6:9,99);});
    if(extra)await p.evaluate(x=>{if(x=='mic')__m.inputNow='mic';else __m.startCage(()=>{});},extra);
    const until=Date.now()+(boss?4200:5200);let n=0;
    while(Date.now()<until){await look();await p.waitForTimeout(160);n++;
      if(!boss&&n%4==2)await p.evaluate(()=>{const M=__m,f=M.G.armed||M.front();if(!f||f.st!='come'||M.G.state!='play')return;if(M.G.run.ear){if(f.earT!=null){if(Math.random()<.6)M.earWin(f);else M.earLose(f);}return;}M.G.lives=M.G.maxLives;for(const m of [60,62,64,66,67,69,71])M.release(m);for(const c of f.ch.pcs)M.press(60+c);setTimeout(()=>f.ch.pcs.forEach(c=>M.release(60+c)),60);});}
    if(boss){
      await p.evaluate(()=>{const b=__m.G.boss;b.act=null;__m.G.obs=[];__m.G.lives=__m.G.maxLives;b.open=true;b.seq=__m.G.run.seq.map(n=>__m.CH[n]);b.si=0;b.cn=0;b.cnt=__m.T+.6;b.st=b.cnt+3;});
      for(let i=0;i<14;i++){await look();await p.waitForTimeout(150);}
      await p.evaluate(()=>{const b=__m.G.boss;b.open=false;b.act=null;b.next=9;__m.bossPhase(b,1);});for(let i=0;i<5;i++){await p.waitForTimeout(200);await look();}
      await p.evaluate(()=>{__m.startFinale();});for(let i=0;i<12;i++){await p.waitForTimeout(180);await look();}}
  };
  // two pages at a time: more of them starve each other's frames
  await Promise.all([0,1].map(async()=>{let cur=null,c,p;while(jobs.length){const [s,r]=jobs.shift();if(cur!=s){if(c)await c.close();[c,p]=await page(s);cur=s;}process.env.V&&console.log(s.join('x'),r[0]);await one(p,s,r).catch(e=>errs.push(s.join('x')+' '+r[0]+': '+String(e).split('\n')[0]));}if(c)await c.close();}));
  await b.close();
  if(errs.length||bad.length){console.log('OVERLAPS ('+bad.length+')');[...bad.sort(),...errs].forEach(x=>console.log('  '+x));process.exit(1);}
  console.log('nothing covers anything: '+RUNS.length+' runs x '+SIZES.length+' sizes');
})();
