// Visual smoke test: opens index.html in Chromium, drives a few screens, saves screenshots to screens/ and prints page errors.
// Usage: node tests/browser/visual.js      (desktop)   |   node tests/browser/visual.js m   (phone)
const path=require('path'),fs=require('fs');
const { chromium } = require('playwright');
(async()=>{
  const mob=process.argv[2]=='m';
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await b.newPage(mob?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()=='error')errs.push(m.text())});
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'demo',tier:1,onb:true})));
  await p.goto('file://'+path.resolve(__dirname,'..','..','index.html'));await p.waitForTimeout(2500);
  const OUT=path.resolve(__dirname,'..','..','screens');fs.mkdirSync(OUT,{recursive:true});const P=path.join(OUT,mob?'m-':'d-');
  await p.evaluate(()=>__m.openScr('story'));await p.waitForTimeout(500);await p.screenshot({path:P+'map.png'});
  await p.evaluate(()=>__m.openScr('progress'));await p.waitForTimeout(400);await p.screenshot({path:P+'prog.png'});
  await p.evaluate(()=>__m.story([['s2','Kid','Where am I? Everything is grey and quiet here.'],['s5','Metronome','Tick. Tock. Nobody plays out of time in my meadow!']],()=>{}));
  await p.waitForTimeout(2500);await p.screenshot({path:P+'story1.png'});await p.evaluate(()=>__m.storyTap());await p.evaluate(()=>__m.storyTap());await p.waitForTimeout(2600);await p.screenshot({path:P+'story2.png'});
  await p.evaluate(()=>{__m.toMenu();__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:100});});
  for(let i=0;i<8;i++){await p.waitForTimeout(900);await p.screenshot({path:P+'pop'+i+'.png'});}
  await p.evaluate(()=>{__m.toMenu();__m.begin({mode:'practice',world:'jazz',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:100});});await p.waitForTimeout(3000);await p.screenshot({path:P+'jazz.png'});
  await p.evaluate(()=>{__m.toMenu();__m.begin({mode:'practice',world:'blues',src:'random',quals:['maj','min'],roots:'all',len:30,bpm:100});});await p.waitForTimeout(3000);await p.screenshot({path:P+'blues.png'});
  await p.evaluate(()=>{__m.toMenu();__m.begin({mode:'story',ch:1,how:'boss'});});
  for(let i=0;i<6;i++){await p.waitForTimeout(1000);await p.screenshot({path:P+'boss'+i+'.png'});}
  await p.evaluate(()=>{__m.G.score=12345;__m.G.stats={ok:30,miss:1};__m.endPanel('12,345');});await p.waitForTimeout(500);await p.screenshot({path:P+'res.png'});
  await p.evaluate(()=>{__m.toMenu();__m.opt.input='keys';__m.inputNow='keys';__m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:80});});await p.waitForTimeout(1500);
  await p.evaluate(()=>{__m.press(60);__m.press(64);__m.press(67);__m.press(61);});await p.waitForTimeout(200);await p.screenshot({path:P+'keys.png'});
  console.log(errs.length?errs:'no page errors');await b.close();if(errs.length)process.exit(1);
})();
