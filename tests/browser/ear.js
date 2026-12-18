// Ear training checks (B-1138): Practice > Ear training.
//  - the Practice screen has the Ear training button; Back returns to Practice
//  - Chord types: the answer buttons are exactly the types the player picked (at least 2 stay picked); a right answer counts, a wrong one shows the real type and "Hear yours"
//  - Progressions: the pad has only the picked degrees, the slots fill in order, Undo takes the last one back, a full answer is judged; keys 1-7 answer
//  - a round of 10 ends on the results; the menu music waits while the screen is open; chords are played (piano or the synth fallback)
// Usage: node tests/browser/ear.js
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  const p=await (await b.newContext({viewport:{width:375,height:667}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}}));
    // count the notes played: piano voices and synth tones both start an AudioScheduledSourceNode
    window.__notes=0;for(const C of [AudioBufferSourceNode,OscillatorNode]){const s=C.prototype.start;C.prototype.start=function(...a){window.__notes++;return s.apply(this,a);};}});
  await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});

  // ---- entry and Back ----
  await p.evaluate(()=>__m.openScr('practice'));
  ok(await p.locator('.earGo').count()==1,'Practice has an Ear training button');
  await p.click('.earGo');
  ok(await p.evaluate(()=>document.getElementById('scrT').textContent)=='Ear training','the button opens Ear training');
  await p.click('#bBack');
  ok(await p.evaluate(()=>document.getElementById('scrT').textContent)=='Practice','Back returns to Practice');
  await p.click('.earGo');

  // ---- chord types ----
  await p.click('#scrB .earMode button[data-v="types"]');
  await p.click('#scrB .chips button:has-text("+ sus, dim")');
  ok(await p.evaluate(()=>__m.EAR.types.slice().sort().join())=='dim,maj,min,sus4','the quick pick "+ sus, dim" picks major, minor, sus4, dim');
  // un-pick down to 2: the last two stay
  await p.evaluate(()=>{__m.EAR.types=['maj','min'];__m.openScr('ear');});
  await p.evaluate(()=>[...document.querySelectorAll('#scrB .chips button')].find(b=>b.textContent=='Major').click());
  ok(await p.evaluate(()=>__m.EAR.types.length)==2,'at least two types stay picked');
  await p.evaluate(()=>{__m.EAR.types=['maj','min','sus4','dim'];__m.openScr('ear');});
  const n0=await p.evaluate(()=>window.__notes);
  await p.click('#scrB button.go:has-text("Start")');
  await p.waitForTimeout(300);
  ok(await p.evaluate(()=>window.__notes)>n0,'starting a round plays the chord ('+(await p.evaluate(()=>window.__notes))+' notes)');
  ok(await p.evaluate(()=>[...document.querySelectorAll('.earA button')].map(b=>b.dataset.v).sort().join())=='dim,maj,min,sus4','the answer buttons are the picked types');
  ok(await p.evaluate(()=>!document.querySelector('#scrB .earMsg')),'no verdict before an answer');
  await p.evaluate(()=>document.querySelector('.earA button[data-v="'+__m.EQ.q.id+'"]').click());
  let r=await p.evaluate(()=>({ok:__m.EQ.ok,msg:document.querySelector('.earMsg')?.textContent,next:!!document.querySelector('.earNext'),hear:[...document.querySelectorAll('#scrB button')].some(b=>/Hear yours/.test(b.textContent))}));
  ok(r.ok==1&&r.msg=='Right!'&&r.next&&!r.hear,'a right answer counts and offers Next ('+JSON.stringify(r)+')');
  await p.click('.earNext');
  r=await p.evaluate(()=>{const want=__m.EQ.q.id;document.querySelector('.earA button:not([data-v="'+want+'"])').click();
    return {want,ok:__m.EQ.ok,streak:__m.EQ.streak,msg:document.querySelector('.earMsg')?.textContent,right:document.querySelector('.earA button[aria-pressed=true]')?.dataset.v,no:!!document.querySelector('.earA button.earNo'),hear:[...document.querySelectorAll('#scrB button')].some(b=>/Hear yours/.test(b.textContent))};});
  ok(r.ok==1&&r.streak==0&&/^It was /.test(r.msg)&&r.right==r.want&&r.no&&r.hear,'a wrong answer shows the real type, marks the guess and offers "Hear yours" ('+JSON.stringify(r)+')');
  const n1=await p.evaluate(()=>window.__notes);
  await p.evaluate(()=>[...document.querySelectorAll('#scrB button')].find(b=>/Hear yours/.test(b.textContent)).click());
  ok(await p.evaluate(()=>window.__notes)>n1,'"Hear yours, then the real one" plays');
  // finish the round with keys: digit 1 answers the first button
  for(let i=0;i<8;i++){await p.keyboard.press('Enter');await p.keyboard.press('Digit1');}
  await p.keyboard.press('Enter');
  r=await p.evaluate(()=>({h:document.querySelector('#scrB h2')?.textContent,again:[...document.querySelectorAll('#scrB button')].some(b=>b.textContent=='Play again'),mix:document.querySelector('#scrB .item h3')?.textContent}));
  ok(/^\d+ \/ 10 right$/.test(r.h)&&r.again&&r.mix=='Mixed up','10 questions end on the results with what was mixed up ('+JSON.stringify(r)+')');

  // ---- progressions ----
  await p.click('#scrB button:has-text("Change the round")');
  await p.click('#scrB .earMode button[data-v="prog"]');
  await p.click('#scrB .chips button:has-text("1 4 5 6")');
  await p.click('#scrB .chips button[data-v="3"]');
  r=await p.evaluate(()=>({degs:__m.EAR.degs.slice().sort().join(),len:__m.EAR.len}));
  ok(r.degs=='1,4,5,6'&&r.len==3,'progression setup: quick pick and length ('+JSON.stringify(r)+')');
  await p.click('#scrB button.go:has-text("Start")');
  r=await p.evaluate(()=>({pad:[...document.querySelectorAll('.earPad button')].map(b=>b.dataset.v).join(),slots:document.querySelectorAll('.earSlot').length,sub:document.querySelector('#scrB .sub').textContent,degs:__m.EQ.q.degs}));
  ok(r.pad=='1,4,5,6'&&r.slots==3&&/^Key of [A-G][b#]? major/.test(r.sub),'the pad has only the picked numbers, 3 slots, the key is named ('+JSON.stringify(r)+')');
  ok(r.degs.length==3&&r.degs.every((d,i)=>[1,4,5,6].includes(d)&&(!i||d!=r.degs[i-1])),'the question uses the picked numbers, no chord twice in a row ('+r.degs+')');
  await p.keyboard.press('Digit'+r.degs[0]);
  await p.click('#scrB button:has-text("Undo")');
  ok(await p.evaluate(()=>__m.EQ.q.got.length)==0,'Undo takes the last number back');
  for(const d of r.degs)await p.click('.earPad button[data-v="'+d+'"]');
  r=await p.evaluate(()=>({ok:__m.EQ.ok,msg:document.querySelector('.earMsg')?.textContent,slots:[...document.querySelectorAll('.earSlot')].map(s=>s.className.includes(' ok')),pad:[...document.querySelectorAll('.earPad button')].every(b=>b.disabled)}));
  ok(r.ok==1&&r.msg=='Right!'&&r.slots.every(Boolean)&&r.pad,'the right numbers in order are judged right ('+JSON.stringify(r)+')');
  await p.click('.earNext');
  r=await p.evaluate(()=>{const d=__m.EQ.q.degs,wrong=d.map(x=>x==1?4:1);for(const w of wrong)document.querySelector('.earPad button[data-v="'+w+'"]').click();return {msg:document.querySelector('.earMsg')?.textContent,want:d.join(' '),no:document.querySelectorAll('.earSlot.no').length};});
  ok(r.msg.startsWith('It was '+r.want+' (')&&r.no>0,'a wrong progression shows the right numbers with Roman numerals ('+r.msg+')');

  // ---- minor key labels, music ----
  await p.evaluate(()=>{__m.EQ=null;__m.EAR.key='minor';__m.openScr('ear');});
  ok(await p.evaluate(()=>[...document.querySelectorAll('.earPad small')].map(s=>s.textContent).join(' '))=='i ii° III iv v VI VII','a minor key labels the numbers i ii° III iv v VI VII');
  ok(await p.evaluate(()=>!__m.musicWanted()),'the menu music waits while Ear training is open');

  ok(!errs.length,'no page errors'+(errs.length?': '+errs.join(' | '):''));
  await b.close();
  console.log(fails.length?fails.length+' FAILED':'ear ok');process.exit(fails.length?1:0);
})();
