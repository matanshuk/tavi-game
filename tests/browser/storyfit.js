// B-1039: the story frame covers the whole picture area on every screen shape: no blurred side bands.
// The frame is drawn for the shape of its area, so its aspect must match the area's and, drawn with object-fit: contain, fill it (within 2 px).
// Usage: node tests/browser/storyfit.js        (SHOTS=dir to also save a screenshot of each scene at each size; exit 1 on any problem)
require('./guard');
const path=require('path'),fs=require('fs');
const ios=require('./ios');
const SIZES=[[844,390],[932,430],[667,375],[1280,720],[1440,900],[1024,768]];
const SCENES=['s1','s2','s7','f2','p6','c9','i1','i3','i8','v2','v3','v7','v8'];// the room, plain worlds, and the scenes with overlays or composites
(async()=>{
  const PAGEURL=await ios.url(),b=await ios.launch(),bad=[],errs=[],shots=process.env.SHOTS;
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const [w,h] of SIZES){
    const ctx=await b.newContext(w<=932?ios.device({width:w,height:h}):{viewport:{width:w,height:h}});
    await ctx.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'demo',tier:1,onb:true,tips:{off:1}}));localStorage.setItem('tavi-sk','1');});
    const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.goto(PAGEURL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(400);
    // B-1044: with Keys input on a phone in landscape the on-screen keys are hidden during a scene and the picture gets at least 45% of the screen height
    if(w<=932&&w>h){await ios.tap(p);
      await p.evaluate(async()=>{localStorage.removeItem('tavi-sk');__m.toMenu();__m.opt.input='keys';__m.inputNow='keys';__m.prog.played=true;await __m.begin({mode:'story',ch:2,how:'story'});});
      await p.waitForFunction(()=>!document.getElementById('story').hidden,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(700);
      const q=await p.evaluate(()=>{const i=document.getElementById('sImg').getBoundingClientRect();return {h:i.height,kb:document.getElementById('kb').classList.contains('on'),sw:document.getElementById('story').hidden,n:innerHeight};});
      if(q.sw||q.kb||q.h<q.n*.45)bad.push(['keys scene',w+'x'+h,'picture area '+Math.round(q.h)+' px of '+q.n+' ('+Math.round(100*q.h/q.n)+'%, need 45%), on-screen keys '+(q.kb?'shown':'hidden')+(q.sw?', no scene':'')]);
      if(shots)await p.screenshot({path:path.join(shots,'keys-scene-'+w+'x'+h+'.png')});
      await p.evaluate(()=>{__m.toMenu();});}
    for(const k of SCENES){
      await p.evaluate(k=>{__m.toMenu();__m.story([[k,'Kid','Hello there, this is a line of story text to read.']],()=>{});},k);
      await p.waitForFunction(()=>{const i=document.getElementById('sImg');return i.complete&&i.naturalWidth>0;});await p.waitForTimeout(450);
      const r=await p.evaluate(()=>{const i=document.getElementById('sImg'),a=i.getBoundingClientRect(),ar=a.width/a.height,nr=i.naturalWidth/i.naturalHeight;
        const sc=Math.min(a.width/i.naturalWidth,a.height/i.naturalHeight);return {w:a.width,h:a.height,gapX:a.width-i.naturalWidth*sc,gapY:a.height-i.naturalHeight*sc,ar,nr};});
      if(r.gapX>2||r.gapY>2)bad.push([k,w+'x'+h,'story frame leaves a band: '+r.gapX.toFixed(1)+' px sideways, '+r.gapY.toFixed(1)+' px up/down (area '+r.w.toFixed(0)+'x'+r.h.toFixed(0)+', frame aspect '+r.nr.toFixed(2)+')']);
      if(shots)await p.screenshot({path:path.join(shots,k+'-'+w+'x'+h+'.png')});
    }
    await ctx.close();
  }
  await b.close();
  if(errs.length)bad.push(['page errors','-',errs[0]]);
  if(bad.length){console.log('story frame problems:');bad.forEach(x=>console.log(' ',x.join(' | ')));process.exit(1);}
  console.log('story frames cover the screen at '+SIZES.map(s=>s.join('x')).join(', ')+': ok (no page errors)');
})();
