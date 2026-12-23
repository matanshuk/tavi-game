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
    await p.addInitScript(t=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:t,onb:true,tips:{off:1}})),tier);
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});return p;};

  // ---- B-1006 ----
  for(const [tier,above,below] of [[0,[],['Medium','Hard']],[1,['Easy'],['Hard']],[2,['Easy','Medium'],[]]])
   for(const [w,h] of [[320,568],[375,667],[430,932],[960,540]]){
    const p=await page(tier,w,h);
    const r=await p.evaluate(()=>{__m.openScr('practice');const B=document.getElementById('scrB'),kids=[...B.children],mine=kids.findIndex(k=>k.classList.contains('lab')&&/ worlds/.test(k.textContent));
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
     __m.openScr('free');o.labels=[...document.querySelectorAll('#scrB .lab')].map(x=>x.textContent);o.bass=!!document.querySelector('#scrB .seg3 [data-v="root"]')&&!!document.querySelector('#scrB .seg3 [data-v="other"]');o.srcs=[...document.querySelector('#scrB .seg3').querySelectorAll('button')].map(x=>x.textContent);return o;});
   ok(!r['root/key'][1]&&!r['root/random'][1],'Root bass: no slash chords');
   ok(r['other/key'][0]&&r['other/random'][0],'Other bass: every chord is a slash chord');
   ok(r.bass&&!r.labels.includes('Roots'),'Free practice asks for the bass and no longer for "Roots"');
   ok(r.srcs.length==2&&/^Random/.test(r.srcs[0])&&/^A scale/.test(r.srcs[1]),'B-1131: Chords from offers only Random and A scale ('+r.srcs.join(' | ')+')');
   await p.close();}


  // ---- B-1036: the eye and "Stop on each chord" (practice runs only) ----
  const SHOT=path.resolve(__dirname,'..','..','docs','qa','items');const fs=require('fs');
  const shot=async(p,item,name)=>{const d=path.join(SHOT,item);fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,name)});};
  const frontInfo=()=>{const f=__m.front();return f?{n:f.ch.name,pcs:f.ch.pcs,x:Math.round(f.x),st:f.st}:null;};
  {for(const [w,h,tag] of [[375,667,'375'],[320,568,'320']]){
   const p=await page(1,w,h);
   await p.evaluate(async()=>{__m.opt.input='keys';__m.opt.hints=false;__m.opt.stopEach=true;await __m.begin({mode:'practice',world:'pop',len:24});});
   // the world waits at the first sign
   const f1=await p.waitForFunction(()=>{const G=__m.G,f=__m.front();return f&&G.hold&&f.x<=300?{n:f.ch.name,x:Math.round(f.x)}:null;},null,{timeout:60000,polling:100}).then(h=>h.jsonValue());
   await p.waitForTimeout(2600);
   const w1=await p.evaluate(()=>{const f=__m.front();return {n:f.ch.name,x:Math.round(f.x),st:f.st,miss:__m.G.stats.miss,hold:__m.G.hold};});
   ok(w1.n==f1.n&&Math.abs(w1.x-f1.x)<=2&&w1.st=='come'&&w1.miss==0&&w1.hold,tag+': Stop on each chord: the sign waits (x '+f1.x+' -> '+w1.x+', misses '+w1.miss+')');
   ok(await p.evaluate(()=>!document.getElementById('bSkip')&&!document.getElementById('bEye').hidden),tag+': the eye is shown and there is no Skip button (B-1054)');
   await shot(p,'B-1036','waiting-'+tag+'.png');
   // the eye shows the chord's notes on the on-screen keys even with hints off
   const e0=await p.evaluate(()=>[...document.querySelectorAll('#kb .k.hint')].length);
   await p.click('#bEye');
   const e1=await p.evaluate(()=>({on:[...document.querySelectorAll('#kb .k.hint')].map(k=>+k.dataset.m%12).sort((a,b)=>a-b),want:[...__m.front().ch.pcs].sort((a,b)=>a-b),kb:document.getElementById('kb').classList.contains('on'),pr:document.getElementById('bEye').getAttribute('aria-pressed')}));
   ok(e0==0&&JSON.stringify(e1.on)==JSON.stringify(e1.want)&&e1.kb&&e1.pr=='true',tag+': the eye lights the chord ('+e1.want+') on the keys; none lit before ('+e0+')');
   await shot(p,'B-1036','eye-'+tag+'.png');
   await p.click('#bEye');
   ok(await p.evaluate(()=>document.querySelectorAll('#kb .k.hint').length==0),tag+': the eye again hides them');
   // play it right: the world moves on
   const r1=await p.evaluate(async()=>{const f=__m.front(),pcs=f.ch.pcs,base=48+pcs[0];const notes=pcs.map(pc=>base+((pc-pcs[0]+12)%12));for(const m of notes)__m.press(m);const t0=performance.now();while(f.st=='come'&&performance.now()-t0<1500)await new Promise(r=>setTimeout(r,16));for(const m of notes)__m.release(m);return {st:f.st,ok:__m.G.stats.ok};});
   ok(r1.st=='ok'&&r1.ok==1,tag+': playing the chord right lets the run go on');
   await p.evaluate(()=>{__m.opt.stopEach=false;});
   await p.evaluate(async()=>{await __m.begin({mode:'practice',world:'pop',len:24});});
   ok(await p.evaluate(()=>!document.getElementById('bEye').hidden&&!__m.G.run.stop),tag+': without the option the run does not wait');
   await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'play',stage:0});});
   ok(await p.evaluate(()=>document.getElementById('bEye').hidden),tag+': story runs have no eye');
   // the setup rows
   await p.evaluate(()=>{__m.toMenu();__m.openScr('practice');});
   ok(await p.evaluate(()=>!!document.getElementById('stopEach')&&!document.getElementById('stopEach').checked),tag+': the Practice screen has the option, off by default');
   await p.evaluate(()=>{document.getElementById('stopEach').scrollIntoView({block:'center'});});await shot(p,'B-1036','option-'+tag+'.png');
   await p.context().close();}}

  // ---- B-1037: Free practice, chords from a scale ----
  {for(const [w,h,tag] of [[375,667,'375'],[320,568,'320']]){
   const p=await page(1,w,h);
   await p.evaluate(()=>__m.openScr('free'));
   ok(await p.evaluate(()=>!!document.getElementById('scKey').offsetParent&&!!document.getElementById('scScale').offsetParent),tag+': B-1131: "A scale" is the default, its key and scale pickers show');
   await p.evaluate(()=>[...document.querySelectorAll('#scrB .seg3 button')].find(b=>b.dataset.v=='random').click());
   ok(await p.evaluate(()=>!document.getElementById('scKey').offsetParent),tag+': with Random the key and scale pickers are hidden');
   await p.evaluate(()=>[...document.querySelectorAll('#scrB .seg3 button')].find(b=>b.dataset.v=='scale').click());
   const rowOk=await p.evaluate(()=>{const a=document.getElementById('scKey').getBoundingClientRect(),b=document.getElementById('scScale').getBoundingClientRect(),P=document.getElementById('scrB').getBoundingClientRect();return {sameRow:Math.abs(a.top-b.top)<3,inside:a.left>=P.left-1&&b.right<=P.right+1,h:Math.round(a.height)};});
   ok(rowOk.sameRow&&rowOk.inside,tag+': key and scale are two small pickers on one row inside the screen ('+JSON.stringify(rowOk)+')');
   for(const [id,v] of [['scKey','2'],['scScale','dorian']]){await p.click('#'+id+' .pkBtn');ok(await p.evaluate(id=>{const l=document.querySelector('#'+id+' .pkList');const cs=getComputedStyle(l);return !l.hidden&&!/255, 255, 255/.test(cs.backgroundColor);},id),tag+': '+id+' opens a parchment list, not a white system list (B-1071)');await p.click('#'+id+' [data-v="'+v+'"]');ok(await p.evaluate(([id,v])=>document.getElementById(id).value==v&&document.querySelector('#'+id+' .pkList').hidden,[id,v]),tag+': '+id+' takes the choice and closes');}
   await p.evaluate(()=>document.getElementById('scKey').scrollIntoView({block:'center'}));await shot(p,'B-1037','free-scale-'+tag+'.png');
   const r=await p.evaluate(async()=>{const want=__m.scaleChords(2,'dorian',false);const run=[...document.querySelectorAll('#scrB .go')].find(b=>/Start practice/.test(b.textContent));run.click();
     await new Promise(r=>setTimeout(r,300));const got=new Set();for(let i=0;i<40;i++)__m.G.src().forEach(c=>got.add(c));return {want,got:[...got],title:__m.G.run.title};});
   ok(r.got.length>=3&&r.got.every(c=>r.want.includes(c)),tag+': D dorian run asks only D dorian chords ('+r.got.join(' ')+' of '+r.want.join(' ')+')');
   await p.context().close();}}

  // Matan: never the same chord twice in a row, in any mode (a held chord could clear the next sign too)
  {const p=await b.newPage();await p.goto('file://'+require('path').resolve(__dirname,'..','..','index.html'));await p.waitForFunction(()=>window.__m,null,{timeout:30000});
   const r=await p.evaluate(()=>{const G=__m.G,src0=G.src,q0=G.queue;const out={};
    const run=(name,src)=>{G.src=src;G.queue=[];G.lastCh=null;let prev=null,rep=0;for(let i=0;i<300;i++){const c=__m.nextChord();if(prev&&c.key==prev.key&&c.bass==prev.bass)rep++;prev=c;}out[name]=rep;};
    run('random of two',()=>[['C','G'][Math.random()*2|0]]);run('progression with repeats',()=>['C','C','F','G','G','C']);run('one-chord drill',()=>['C']);
    G.src=src0;G.queue=q0;return out;});
   ok(r['random of two']==0&&r['progression with repeats']==0,'no chord comes twice in a row (random source and a progression with repeats): '+JSON.stringify(r));
   ok(r['one-chord drill']>0,'a one-chord source still works (it can only repeat)');await p.close();}
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('PRACTICE PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('practice ok: level buttons, keyed worlds, bass note, eye and stop-on-each-chord, scales');if(errs.length)process.exit(1);
})();
