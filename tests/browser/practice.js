// Practice checks (B-1006, B-1007, B-1008).
//  B-1006: the buttons for the other levels' worlds are normal size; easier levels above the player's worlds, harder ones below.
//  B-1007: a top-level world (every chord known) plays each round in one random key of the 12 and shows it.
//  B-1008: Free practice "Bass note": Root position asks only plain chords, Other bass asks only slash chords.
// Usage: node tests/browser/practice.js
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const page=async(tier,w=375,h=667)=>{const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.addInitScript(t=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:t,onb:true})),tier);
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});return p;};

  // ---- B-1006 ----
  for(const [tier,above,below] of [[0,[],['Medium','Hard']],[1,['Easy'],['Hard']],[2,['Easy','Medium'],[]]])
   for(const [w,h] of [[320,568],[375,667],[430,932],[960,540]]){
    const p=await page(tier,w,h);
    const r=await p.evaluate(()=>{__m.openScr('practice');const B=document.getElementById('scrB'),kids=[...B.children],mine=kids.findIndex(k=>k.classList.contains('lab')&&/^Your level/.test(k.textContent));
      const tog=kids.map((k,i)=>[k,i]).filter(([k])=>k.matches('button.lvTog')),pw=B.getBoundingClientRect().width;
      return {tog:tog.map(([k,i])=>({t:k.textContent.replace(/^[▸▾] Show | worlds$/g,''),pos:i<mine?'above':'below',w:Math.round(k.getBoundingClientRect().width),h:Math.round(k.getBoundingClientRect().height)})),pw:Math.round(pw)};});
    const a=r.tog.filter(x=>x.pos=='above').map(x=>x.t),bl=r.tog.filter(x=>x.pos=='below').map(x=>x.t);
    ok(a.join()==above.join()&&bl.join()==below.join()&&(w>400||r.tog.every(x=>x.w<=r.pw)),'tier '+tier+' at '+w+'x'+h+': above ['+a+'], below ['+bl+']');
    ok(r.tog.every(x=>x.w<=270&&x.h<=64)&&(r.tog.length<2||new Set(r.tog.map(x=>x.w)).size==1),'tier '+tier+' at '+w+'x'+h+': level buttons normal size, all the same ('+r.tog.map(x=>x.w+'x'+x.h)+', panel '+r.pw+')');
    await p.context().close();}

  // ---- B-1007 ----
  {const p=await page(2);
   const keys=await p.evaluate(async()=>{const out=[];for(let i=0;i<10;i++){await __m.begin({mode:'practice',world:'jazz',len:24});out.push(__m.G.run.keyName);}return out;});
   ok(keys.every(k=>/^[A-G][#b]?$/.test(k))&&new Set(keys).size>=3,'jazz world: each round has its own random key ('+keys.join(' ')+')');
   const r=await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'storm_bayou',len:24,rkey:3});const R=__m.G.run;const got=[];for(let i=0;i<6;i++)got.push(__m.G.src().join(' '));
     return {key:R.keyName,sub:R.banner[0][1],got,ch:got.every(g=>g.split(' ').every(c=>{try{return !!__m.CH[c].pcs.length;}catch(e){return false;}}))};});
   ok(r.key=='Eb'&&/Key of Eb/.test(r.sub),'a forced key shows on the banner ("'+r.sub+'")');
   ok(r.ch,'every chord of the keyed round exists in the engine');
   ok(await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',len:24});return __m.G.run.keyName==null;}),'a lower-level world has no fixed key');
   await p.close();}
  {const p=await page(0);   // any tier: the world still gets a key
   ok(await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'ember_rooftops',len:24});return !!__m.G.run.keyName;}),'a keyed world gets its key at Easy too');
   await p.close();}

  // ---- B-1008 ----
  {const p=await page(1);
   const r=await p.evaluate(async()=>{const o={};for(const bass of ['root','other'])for(const src of ['key','random']){
      await __m.begin({mode:'practice',world:'free',src,key:2,minor:false,sev:true,quals:['maj','min','sev'],bass,len:16});
      const all=[];for(let i=0;i<12;i++)all.push(...__m.G.src());o[bass+'/'+src]=[all.every(c=>c.includes('/')),all.some(c=>c.includes('/')),all.length];}
     __m.openScr('free');o.labels=[...document.querySelectorAll('#scrB .lab')].map(x=>x.textContent);return o;});
   ok(!r['root/key'][1]&&!r['root/random'][1],'Root bass: no slash chords');
   ok(r['other/key'][0]&&r['other/random'][0],'Other bass: every chord is a slash chord');
   ok(r.labels.includes('Bass note')&&!r.labels.includes('Roots'),'Free practice shows "Bass note" and no longer "Roots" ('+r.labels.join(' | ')+')');
   await p.close();}

  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('PRACTICE PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('practice ok: level buttons, keyed worlds, bass note');if(errs.length)process.exit(1);
})();
