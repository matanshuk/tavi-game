// B-1014: the sprite bosses of chapters 2-7 in a real fight (demo player): screenshots of idle, wind-up, attack with projectiles, hit, defeat and the bell holder,
// and a check that no page errors come up while every boss plays through its animations. Screens go to screens/ (OUT=dir to put them elsewhere, e.g. docs/qa/items/B-1014).
// Usage: node tests/browser/bosses.js
require('./guard');
const path=require('path'),fs=require('fs');
const ios=require('./ios');
(async()=>{
  const PAGEURL=await ios.url();
  const b=await ios.launch();
  const ctx=await b.newContext({viewport:{width:1280,height:720}});
  const p=await ctx.newPage();
  const errs=[];let step='start';p.on('pageerror',e=>errs.push(step+': '+String(e).split('\n')[0]));p.on('console',m=>{if(m.type()=='error')errs.push(step+': '+m.text().split('\n')[0])});
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'demo',tier:1,onb:true,tips:{off:1}})));
  await p.goto(PAGEURL);await p.waitForTimeout(2500);
  const OUT=process.env.OUT?path.resolve(process.env.OUT):path.resolve(__dirname,'..','..','screens');fs.mkdirSync(OUT,{recursive:true});
  const B=[[2,'willow'],[3,'bell'],[4,'jukebox'],[5,'shadow'],[6,'prism'],[7,'static']];
  const shot=async(n)=>{step=n;await p.screenshot({path:path.join(OUT,'boss-'+n+'.png')});};
  for(const [ch,kind] of B){
    await p.evaluate(async ch=>{__m.toMenu();__m.opt.input='keys';__m.inputNow='keys';__m.prog.played=true;await __m.begin({mode:'story',ch,how:'boss'});__m.G.lives=99;},ch);
    await p.waitForTimeout(1800);
    const k=await p.evaluate(()=>__m.G.boss&&__m.G.boss.kind);if(k!=kind){errs.push('chapter '+ch+' boss is '+k+', expected '+kind);continue;}
    await shot(kind+'-1-idle');
    // force each attack: warn (wind-up), then the release with its projectile on the way
    for(const ak of ['swing','spit']){
      await p.evaluate(ak=>{const bb=__m.G.boss;bb.open=false;bb.act={k:'warn',kind:ak};bb.at=__m.T;bb.anim='b_warn';bb.next=9;},ak);
      await p.waitForTimeout(450);await shot(kind+'-2-windup-'+ak);
      await p.waitForTimeout(350);await shot(kind+'-2b-release-'+ak);
      await p.waitForTimeout(650);
      // let the projectile travel into the middle of the field, then look at it
      for(let i=0;i<30;i++){const x=await p.evaluate(()=>{const o=__m.G.obs.find(o=>(o.type=='swing'||o.type=='note')&&!o.dead);return o?o.x:-1;});if(x>250&&x<400)break;await p.waitForTimeout(100);}
      await shot(kind+'-3-attack-'+ak);
      await p.evaluate(()=>{__m.G.obs=[];__m.G.boss.act=null;});
    }
    await p.evaluate(()=>{const bb=__m.G.boss;bb.anim='b_hit';bb.at=__m.T;bb.flash=.3;});await p.waitForTimeout(120);await shot(kind+'-4-hit');
    if(kind=='shadow'){await p.evaluate(()=>{const bb=__m.G.boss;bb.open=true;bb.seq=__m.G.run.seq.map(n=>__m.CH[n]);bb.si=0;bb.cn=0;bb.cnt=__m.T+30;bb.st=bb.cnt+30;bb.freeze=__m.T;});await p.waitForTimeout(1200);await shot(kind+'-5-frozen');await p.evaluate(()=>{const bb=__m.G.boss;bb.open=false;bb.freeze=0;});}
    if(kind=='static'){await p.evaluate(()=>{const bb=__m.G.boss;__m.bossPhase(bb,1);});await p.waitForTimeout(350);await shot(kind+'-5-phase');
      await p.evaluate(()=>{const bb=__m.G.boss;__m.bossPhase(bb,bb.bt.ph-1);});await p.waitForTimeout(1500);await shot(kind+'-6-storm-cheer');}
    // core open: the glow where the hero's shots land
    await p.evaluate(()=>{const bb=__m.G.boss;bb.act=null;bb.open=true;bb.anim='b_core';bb.seq=__m.G.run.seq.map(n=>__m.CH[n]);bb.si=0;bb.cn=0;bb.cnt=__m.T+30;bb.st=bb.cnt+30;});await p.waitForTimeout(300);await shot(kind+'-5b-core');
    await p.evaluate(()=>{const bb=__m.G.boss;bb.open=false;bb.dead=__m.T;});
    await p.waitForTimeout(400);await shot(kind+'-7-defeat-a');await p.waitForTimeout(900);await shot(kind+'-7-defeat-b');await p.waitForTimeout(2200);await shot(kind+'-7-defeat-c');
  }
  // the cameo scenes: healed bosses
  await p.evaluate(()=>{__m.toMenu();__m.story([['v4','','Cameo'],['d7','','Shadow healed'],['i7','','Prism healed'],['c8','','Jukebox healed'],['p5','','Bell healed'],['v7','','Static healed']],()=>{});});
  for(const n of ['v4','d7','i7','c8','p5','v7']){await p.waitForTimeout(2800);await shot('scene-'+n);await p.evaluate(()=>{__m.storyTap();__m.storyTap();});}
  console.log(errs.length?errs:'no page errors');await b.close();if(errs.length)process.exit(1);
})();
