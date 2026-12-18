// Gameplay check (B-9): plays the first signs of chapter 1, stage 1 with injected key presses
// (on time, early and late in the timing window) and fails when a correctly played sign is not cleared.
// Usage: node tests/browser/play.js
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const { chromium } = require('playwright');
const RUNS=[['on time (tutorial holds the sign)',{played:false,when:'hero'}],['early (as soon as the sign appears)',{played:true,when:'early'}],['late (just before it reaches the hero)',{played:true,when:'late'}]];
const SIGNS=4;
// `node tests/browser/play.js held` (part of npm test): B-9 and B-43. Two C signs in a row: C kept held from the first to the second does NOT clear the second (each sign needs its own strike),
// a re-press anywhere inside the second sign's window does, and so does a C pressed after the first sign was cleared and held until the second one arms.
async function held(){
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const p=await b.newPage();
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,tips:{off:1}})));
  await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'));
  const r=await p.evaluate(async()=>{__m.opt.input='keys';__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'play',stage:0});
    let first=null,second=null,t2=0,stillHeld=null;const t0=performance.now();
    await new Promise(res=>{const iv=setInterval(()=>{const G=__m.G,now=performance.now(),cs=G.obs.filter(o=>o.ch&&o.ch.name=='C');G.lives=9;  // the held C misses the signs in between: keep the hero alive on a slow CI machine
      if(now-t0>60000){clearInterval(iv);res();return;}
      if(!first){const f=cs.find(o=>G.armed===o);if(f){first=f;for(const m of [60,64,67])__m.press(m);}}
      else if(!second){second=cs.find(o=>o!==first&&G.armed===o)||null;if(second)t2=now;}
      else{if(now-t2>500&&stillHeld===null)stillHeld=second.st;  // 0.5 s into the second sign, C has been held all along
        if(stillHeld!==null){clearInterval(iv);res();}}},15);});
    if(!first||!second)return {err:'no '+(first?'second':'first')+' C sign came within 60 s (state '+__m.G.state+')'};
    if(stillHeld!='come')return {err:'held C cleared the second sign ('+stillHeld+')'};
    for(const m of [60,64,67])__m.release(m);await new Promise(r=>setTimeout(r,60));for(const m of [60,64,67])__m.press(m);  // a new strike
    const t1=performance.now();while(second.st=='come'&&performance.now()-t1<1500)await new Promise(r=>setTimeout(r,15));
    return {st:second.st};});
  await b.close();console.log('two C signs in a row, C held: second not cleared; re-strike: '+JSON.stringify(r));if(r.err||r.st!='ok'){console.log('FAIL (B-43: each sign needs its own strike)');process.exit(1);}
}
if(process.argv[2]=='held'){held();return;}
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true,tips:{off:1}})));
  await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));
  await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  for(const [label,run] of RUNS){
    await p.evaluate(async r=>{__m.toMenu();__m.opt.input='keys';__m.opt.tier=0;__m.prog.played=r.played;await __m.begin({mode:'story',ch:1,how:'play',stage:0});},run);
    for(let i=0;i<SIGNS;i++){
      // wait until the front sign can be played at the chosen moment
      const f=await p.waitForFunction(when=>{const G=__m.G,f=G.obs.filter(o=>o.st=='come').sort((a,b)=>a.x-b.x)[0];if(G.state!='play'||!f||G.armed!==f)return null;
        const d=f.x-170-20;if(when=='early'||(when=='hero'&&d<=135)||(when=='late'&&d<=12))return {name:f.ch.name,pcs:f.ch.pcs,x:Math.round(f.x),type:f.type};return null;},run.when,{polling:'raf',timeout:60000}).then(h=>h.jsonValue()).catch(()=>null);
      if(!f){fails.push(label+': sign '+(i+1)+' never became playable (game over or stuck)');break;}
      const res=await p.evaluate(async f=>{
        const base=48+f.pcs[0],notes=f.pcs.map(pc=>base+((pc-f.pcs[0]+12)%12));
        const sign=__m.G.obs.filter(o=>o.st=='come').sort((a,b)=>a.x-b.x)[0];
        for(const m of notes)__m.press(m);
        let cleared=false;const t0=performance.now();
        while(performance.now()-t0<700){await new Promise(r=>setTimeout(r,16));if(sign.st=='ok'){cleared=true;break;}}
        const diag={st:sign.st,armT:sign.armT,T:__m.T,x:Math.round(sign.x),held:notes};
        for(const m of notes)__m.release(m);
        return {cleared,diag};},f);
      console.log((res.cleared?'ok   ':'FAIL ')+label+' sign '+(i+1)+' '+f.name+' ('+f.type+', x='+f.x+')');
      if(!res.cleared)fails.push(label+': sign '+(i+1)+' '+f.name+' played correctly but not cleared '+JSON.stringify(res.diag));
      await p.waitForTimeout(150);
    }
  }
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('PLAY PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('play ok: first '+SIGNS+' signs cleared on time, early and late');if(errs.length)process.exit(1);
})();
