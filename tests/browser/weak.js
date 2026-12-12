// B-1088: a weak chord the player has mastered since (right 5 times in a row) gets a remove button on the Practice screen; removing it takes it off the weak
// list and the drill; a new miss brings it back. A weak chord still being missed has no button.
// Usage: node tests/browser/weak.js
require('./guard');
const ios=require('./ios');
(async()=>{
  const b=await ios.launch();const ctx=await b.newContext({viewport:{width:960,height:640}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(String(e).split('\n')[0]));
  await p.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}}));
    localStorage.setItem('tavi-stats',JSON.stringify({Dm:[9,4,9,'0010111111'],Bdim:[2,5,2,'0100100']}));});
  await p.goto(await ios.url());await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++;};
  await p.evaluate(()=>__m.openScr('practice'));await p.waitForTimeout(500);
  const x=await p.$$eval('.wkX',a=>a.map(b=>b.getAttribute('aria-label')));
  ok(x.length==1&&/Dm/.test(x[0]),'only the mastered weak chord (Dm) has a remove button: '+JSON.stringify(x));
  await p.screenshot({path:require('path').resolve(__dirname,'..','..','screens','weak-remove.png')}).catch(()=>{});
  await p.click('.wkX');await p.waitForTimeout(300);
  ok(JSON.stringify(await p.evaluate(()=>__m.weakList(6)))=='["Bdim"]','after removing, the weak list is only Bdim');
  ok(!(await p.$$eval('.weak span',a=>a.map(s=>s.textContent))).some(t=>/Dm/.test(t)),'Dm is gone from the Practice screen');
  await p.evaluate(()=>{const s=__m.stats.Dm;s[1]++;s[3]+='0';});
  ok((await p.evaluate(()=>__m.weakList(6))).includes('Dm'),'a new miss brings Dm back');
  if(errs.length){console.log(errs.join('\n'));fail++;}else console.log('no page errors');
  await b.close();if(fail){console.log('FAILED: '+fail);process.exit(1);}console.log('weak: all checks passed');
})().catch(e=>{console.error(e);process.exit(1);});
