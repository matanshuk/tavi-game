// Gameplay check (B-9): plays the first signs of chapter 1, stage 1 with injected key presses
// (on time, early and late in the timing window) and fails when a correctly played sign is not cleared.
// Usage: node tests/browser/play.js
const path=require('path');
const { chromium } = require('playwright');
const RUNS=[['on time (tutorial holds the sign)',{played:false,when:'hero'}],['early (as soon as the sign appears)',{played:true,when:'early'}],['late (just before it reaches the hero)',{played:true,when:'late'}]];
const SIGNS=4;
// `node tests/browser/play.js held` runs the B-9 reproduction: C is kept held from one C sign to the next C sign (not part of npm test until the bug is fixed).
async function held(){
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});const p=await b.newPage();
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true})));
  await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'));
  const r=await p.evaluate(async()=>{__m.opt.input='keys';__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'play',stage:0});
    let pressed=false,second=null;const t0=performance.now();
    await new Promise(res=>{const iv=setInterval(()=>{const G=__m.G,f=G.obs.filter(o=>o.st=='come').sort((a,b)=>a.x-b.x)[0];
      if(f&&G.armed===f&&f.ch.name=='C'){if(!pressed){for(const m of [60,64,67])__m.press(m);pressed=true;}else if(!second)second={f,t:performance.now()};}
      if(second&&(second.f.st=='ok'||performance.now()-second.t>3000)||performance.now()-t0>40000){clearInterval(iv);res();}},30);});
    return second?second.f.st:'no second C sign came';});
  await b.close();console.log('second C sign while C is still held: '+r);if(r!='ok'){console.log('FAIL (B-9 reproduced: held C is "heard" but not counted as fresh)');process.exit(1);}
}
if(process.argv[2]=='held'){held();return;}
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await b.newPage({viewport:{width:1280,height:720}});
  const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:0,onb:true})));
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
