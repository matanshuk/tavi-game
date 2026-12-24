// Ear training checks (B-1138): Practice > Ear training, a game stage where every sign hides its chord.
//  - the Practice screen has the Ear training button; Back returns to Practice; the setup saves its choices
//  - Guess it, chord types: its chord sounds, the bar under the stage has Again plus exactly the picked types; a right tap attacks (ok), a wrong one counts a miss
//  - Play it: the chord played on the keys after it sounded attacks; "Show me" gives up and counts a miss
//  - Guess it, chords in a key: the bar has the picked degrees; the key is on the screen; the right degree attacks
// Usage: node tests/browser/ear.js
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
const QID={'':'maj',m:'min',sus4:'sus4',sus2:'sus2',dim:'dim',aug:'aug','7':'7',maj7:'maj7',m7:'m7',m7b5:'m7b5',dim7:'dim7'};
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await (await b.newContext({viewport:{width:844,height:390}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}}));
    window.__notes=0;for(const C of [AudioBufferSourceNode,OscillatorNode]){const s=C.prototype.start;C.prototype.start=function(...a){window.__notes++;return s.apply(this,a);};}});
  await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  await p.evaluate(()=>{__m.prog.skSeen=__m.dayNum();});// no streak card before the run
  // wait for the armed sign's chord to finish sounding (answers count from then on)
  const waitAnswerable=async()=>{await p.waitForFunction(()=>{const f=__m.G.armed;return !!(f&&f.st=='come'&&f.earT!=null);},null,{timeout:30000});
    const left=await p.evaluate(()=>__m.G.armed.earT-__m.G.armed.earAt);await p.waitForTimeout(Math.ceil(left*1000)+700);};
  const start=async()=>{await p.click('#scrB .earStart');await p.waitForFunction(()=>__m.G.state=='play',null,{timeout:30000});};

  // ---- entry and setup ----
  await p.evaluate(()=>__m.openScr('practice'));
  ok(await p.locator('.earGo').count()==1,'Practice has an Ear training button');
  await p.click('.earGo');
  ok(await p.evaluate(()=>document.getElementById('scrT').textContent)=='Ear training','the button opens Ear training');
  await p.click('#bBack');
  ok(await p.evaluate(()=>document.getElementById('scrT').textContent)=='Practice','Back returns to Practice');
  await p.click('.earGo');
  await p.click('#scrB .earMode button[data-v="guess"]');
  await p.click('#scrB .earWhat button[data-v="types"]');
  await p.evaluate(()=>{__m.EAR.types=['maj','min'];__m.openScr('ear');});await p.click('#scrB button[data-v="sus4"]');await p.click('#scrB button[data-v="dim"]');
  ok(await p.evaluate(()=>__m.EAR.types.slice().sort().join())=='dim,maj,min,sus4','Sus4 and Dim join major and minor');
  await p.evaluate(()=>{__m.EAR.types=['maj','min'];__m.openScr('ear');});
  await p.click('#scrB .chips button[data-v="maj"]');
  ok(await p.evaluate(()=>__m.EAR.types.length)==2,'at least two types stay picked');
  await p.evaluate(()=>{__m.EAR.types=['maj','min','sus4','dim'];__m.openScr('ear');});
  ok(JSON.parse(await p.evaluate(()=>localStorage.getItem('tavi-ear'))).ear=='guess','the setup is saved');

  // ---- Guess it, chord types ----
  const n0=await p.evaluate(()=>window.__notes);
  await start();await waitAnswerable();
  let r=await p.evaluate(()=>{const f=__m.G.armed,bar=document.getElementById('earBar');return {mode:__m.G.mode,ear:__m.G.run.ear,bar:!bar.hidden,btns:[...bar.querySelectorAll('.earAns')].map(x=>x.dataset.v).sort().join(),again:!!bar.querySelector('.earAg'),q:f.ch.q,kb:document.getElementById('kb').classList.contains('on'),eye:document.getElementById('bEye').hidden};});
  ok(r.mode=='practice'&&r.ear=='guess'&&r.bar&&r.again&&r.btns=='dim,maj,min,sus4','Guess it: the bar under the stage has Again and the picked types ('+JSON.stringify(r)+')');
  ok(!r.kb&&r.eye,'Guess it: no on-screen piano and no eye button (no note hints)');
  ok(await p.evaluate(()=>window.__notes)>n0,'the sign\'s chord sounds');
  ok(['','m','sus4','dim'].includes(r.q),'the hidden chord is one of the picked types ('+JSON.stringify(r.q)+')');
  r=await p.evaluate(q=>{const f=__m.G.armed;__m.earPick(q);return {st:f.st,ok:__m.G.stats.ok};},QID[r.q]);
  ok(r.st=='ok'&&r.ok==1,'a right answer attacks ('+JSON.stringify(r)+')');
  await waitAnswerable();
  r=await p.evaluate(Q=>{const f=__m.G.armed,want=Q[f.ch.q],wrong=['maj','min','sus4','dim'].find(x=>x!=want);__m.earPick(wrong);return {st:f.st,miss:__m.G.stats.miss};},QID);
  ok(r.st=='bad'&&r.miss==1,'a wrong answer counts a miss ('+JSON.stringify(r)+')');
  ok(await p.evaluate(()=>__m.G.state=='play'),'practice goes on after a miss');
  await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(300);
  ok(await p.evaluate(()=>document.getElementById('earBar').hidden),'the answer bar goes with the run');

  // ---- Play it (keys) ----
  await p.evaluate(()=>{__m.EAR.ear='play';__m.EAR.what='types';__m.EAR.types=['maj','min'];__m.openScr('ear');});
  await start();await waitAnswerable();
  r=await p.evaluate(()=>{const bar=document.getElementById('earBar');return {ans:bar.querySelectorAll('.earAns').length,gu:!!bar.querySelector('.earGu'),kb:document.getElementById('kb').classList.contains('on')};});
  ok(r.ans==0&&r.gu&&r.kb,'Play it: the bar has Again and Show me, the on-screen keys stay ('+JSON.stringify(r)+')');
  const notes=await p.evaluate(()=>__m.G.armed.ch.pcs.map(x=>60+x));
  for(const m of notes)await p.evaluate(m=>__m.press(m),m);
  await p.waitForTimeout(400);
  for(const m of notes)await p.evaluate(m=>__m.release(m),m);
  ok(await p.evaluate(()=>__m.G.stats.ok)==1,'Play it: the chord played after it sounded attacks');
  await waitAnswerable();
  await p.evaluate(()=>document.querySelector('#earBar .earGu').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));
  ok(await p.evaluate(()=>__m.G.stats.miss)==1,'Play it: Show me gives up and reveals the chord');
  await p.evaluate(()=>__m.toMenu());

  // ---- Guess it, chords in a key ----
  await p.evaluate(()=>{__m.EAR.ear='guess';__m.EAR.what='prog';__m.EAR.degs=[1,4,5,6];__m.EAR.key='major';__m.openScr('ear');});
  ok(await p.evaluate(()=>[...document.querySelectorAll('.earPad small')].map(s=>s.textContent).join(' '))=='I ii iii IV V vi vii°','the degrees show Roman numerals');
  await p.evaluate(()=>{__m.EAR.key='minor';__m.openScr('ear');});
  ok(await p.evaluate(()=>[...document.querySelectorAll('.earPad small')].map(s=>s.textContent).join(' '))=='i ii° III iv v VI VII','a minor key labels the degrees i ii° III iv v VI VII');
  await p.evaluate(()=>{__m.EAR.key='major';__m.openScr('ear');});
  await start();await waitAnswerable();
  r=await p.evaluate(()=>{const R=__m.G.run,f=__m.G.armed;return {btns:[...document.querySelectorAll('#earBar .earAns')].map(x=>x.dataset.v).join(),deg:R.earDeg[f.ch.name],banner:'KEY '+R.keyName};});
  ok(r.btns=='1,4,5,6'&&[1,4,5,6].includes(r.deg)&&/^KEY [A-G][b#]?$/.test(r.banner),'chords in a key: the bar has the picked degrees, the key is on the screen ('+JSON.stringify(r)+')');
  r=await p.evaluate(d=>{const f=__m.G.armed;__m.earPick(d);return f.st;},r.deg);
  ok(r=='ok','the right degree attacks');
  ok(!errs.length,'no page errors'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fails.length?fails.length+' FAILED':'ear ok');process.exit(fails.length?1:0);
})();
