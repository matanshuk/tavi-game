// Settings and level choice checks (B-1010, B-1012, B-1013, B-1009).
//  B-1010: Settings opened in a run pauses it and lays over it; closing resumes the same run (same beat clock, same boss/stage, no restart);
//          volume changes apply live with no warning; a level/tempo/input change asks first and restarts only after a yes.
//  B-1012: level buttons carry only the name (Settings, welcome screen); a short text appears after choosing.
//  B-1013: no MIDI button on the start screen; the Connect MIDI button works from Settings (granted and blocked).
//  B-1009: tempo sliders have the green / orange / red stripe.
// Usage: node tests/browser/settings.js
require('./guard');
const path=require('path');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
async function open(b,{init,midi}={}){
  const ctx=await b.newContext({viewport:{width:960,height:540}});const p=await ctx.newPage();
  p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([o,midi])=>{if(o)localStorage.setItem('tavi-ch1',JSON.stringify(o));
    if(midi=='granted')navigator.requestMIDIAccess=()=>Promise.resolve({inputs:new Map(),onstatechange:null});
    if(midi=='denied')navigator.requestMIDIAccess=()=>Promise.reject(new Error('denied'));},[init,midi]);
  await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
  return p;}
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});

  // ---- B-1010 ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   await p.evaluate(async()=>{__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'play',stage:1});});
   await p.waitForFunction(()=>__m.G.state=='play'&&__m.G.obs.length>0,null,{timeout:30000});
   const snap=()=>p.evaluate(()=>({T:__m.T,state:__m.G.state,stage:__m.G.stage,paused:__m.G.paused,score:__m.G.score,lives:__m.G.lives,n:__m.G.obs.length,x:__m.G.obs.map(o=>Math.round(o.x)).join(),t0:__m.G.runT0,scr:!document.getElementById('scr').hidden,pz:!document.getElementById('pz').hidden,warn:!!document.getElementById('runWarn')&&!document.getElementById('runWarn').hidden}));
   const same=(a,b_)=>a.state==b_.state&&a.stage==b_.stage&&a.score==b_.score&&a.lives==b_.lives&&a.t0==b_.t0;
   await p.click('#bSet');await p.waitForTimeout(100);
   const s1=await snap();await p.waitForTimeout(700);const s2=await snap();
   ok(s1.scr&&s1.paused&&!s1.pz,'Settings opens on top of the run, run paused, no pause panel');
   ok(s1.T==s2.T&&s1.x==s2.x,'beat clock and signs frozen while Settings is open (T '+s1.T.toFixed(3)+' = '+s2.T.toFixed(3)+')');
   ok(await p.evaluate(()=>!document.querySelector('#scrB .mcbox')),'overlay has no mic check box (it would take over the mic)');
   // a key press behind the overlay must not unpause the run
   await p.evaluate(()=>__m.press(60,'keys'));await p.evaluate(()=>__m.release(60));
   ok((await snap()).paused,'a key press does not resume the run while Settings is open');
   // volume: live, no warning
   await p.evaluate(()=>{const s=document.querySelector('#scrB input[aria-label="Master volume"]');s.value=40;s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));});
   ok(await p.evaluate(()=>Math.abs(__m.opt.vol-.4)<.01),'volume slider applies live');
   await p.click('#bBack');await p.waitForTimeout(100);
   const s3=await snap();ok(!s3.scr&&!s3.warn&&!s3.paused&&same(s1,s3),'closing after a volume change: no warning, run resumes (same stage, score, lives, run start)');
   await p.waitForTimeout(400);const s4=await snap();ok(s4.T>s3.T+.2,'beat clock runs again after closing (T '+s3.T.toFixed(2)+' to '+s4.T.toFixed(2)+')');
   // Escape closes the overlay too
   await p.click('#bSet');await p.keyboard.press('Escape');await p.waitForTimeout(100);
   const s5=await snap();ok(!s5.scr&&!s5.paused,'Esc closes Settings and resumes');
   // from the pause panel: back to the pause panel
   await p.click('#bPause');await p.click('#bSet');await p.waitForTimeout(100);
   ok((await snap()).scr,'Settings opens from the pause panel');
   await p.click('#bBack');await p.waitForTimeout(100);const s6=await snap();ok(!s6.scr&&s6.pz&&s6.paused,'closing returns to the pause panel');
   await p.click('#bResume');await p.waitForTimeout(100);
   // level change: asks first, undo keeps the run
   await p.click('#bSet');await p.click('#scrB .seg3 button[data-v="2"]');ok(await p.evaluate(()=>__m.opt.tier==2),'level changed inside the overlay');
   await p.click('#bBack');await p.waitForTimeout(100);
   const s7=await snap();ok(s7.scr&&s7.warn&&s7.paused,'changing the level asks before anything restarts (run still paused, same run)');
   const run0=await p.evaluate(()=>{window.__run0=__m.G.run;return 1;});
   await p.getByRole('button',{name:'Keep playing (undo)'}).click();await p.waitForTimeout(150);
   const s8=await snap();ok(!s8.scr&&!s8.paused&&await p.evaluate(()=>__m.opt.tier==1&&__m.G.run===window.__run0)&&same(s1,s8),'"Keep playing" undoes the change and resumes the same run');
   // level change confirmed: restart with the new level
   await p.click('#bSet');await p.click('#scrB .seg3 button[data-v="2"]');await p.click('#bBack');
   await p.getByRole('button',{name:'Restart the run'}).click();
   await p.waitForFunction(()=>__m.G.state=='play'&&__m.G.run!==window.__run0&&__m.G.tier==2,null,{timeout:30000}).then(()=>ok(true,'confirming restarts the run at the new level (Hard)'),()=>ok(false,'confirming restarts the run at the new level'));
   const s9=await snap();ok(!s9.scr&&!s9.paused&&s9.stage==1,'restart keeps the story stage and leaves no overlay');
   await p.close();}

  // boss fight: Settings pauses and resumes the same boss
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   await p.evaluate(async()=>{__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'boss'});});
   await p.waitForFunction(()=>__m.G.state=='boss'&&__m.G.boss,null,{timeout:30000});
   const bs=()=>p.evaluate(()=>({state:__m.G.state,boss:window.__b0?__m.G.boss===window.__b0:(window.__b0=__m.G.boss,true),hp:JSON.stringify([__m.G.boss.hp,__m.G.boss.ph]),paused:__m.G.paused,T:__m.T}));
   const a=await bs();await p.click('#bSet');await p.waitForTimeout(500);const m1=await bs();await p.waitForTimeout(300);const m1b=await bs();await p.click('#bBack');await p.waitForTimeout(400);const a2=await bs();
   ok(m1.paused&&m1.T==m1b.T&&a2.state=='boss'&&a2.boss&&a2.hp==a.hp&&!a2.paused&&a2.T>m1.T,'boss fight: Settings pauses and the same boss resumes (state '+a2.state+', '+a2.hp+')');
   await p.close();}

  // ---- B-1012: level buttons carry only the name ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   const r=await p.evaluate(()=>{__m.openScr('settings');const bs=[...document.querySelectorAll('#scrB .seg3 button[data-v]')].slice(0,3).map(x=>[x.textContent,!!x.querySelector('small')]);
     const note=document.querySelector('#scrB .tierNote').textContent;document.querySelector('#scrB .seg3 button[data-v="0"]').click();return {bs,note,after:document.querySelector('#scrB .tierNote').textContent};});
   ok(r.bs.map(x=>x[0]).join()=='Easy,Medium,Hard'&&r.bs.every(x=>!x[1]),'Settings level buttons show only the names');
   ok(/^Medium: /.test(r.note)&&/^Easy: /.test(r.after),'a short text follows the choice ("'+r.after+'")');
   ok(await p.evaluate(()=>{const s=document.querySelector('#scrB input.tempo');return !!s&&s.style.getPropertyValue('--za')!=''&&s.style.getPropertyValue('--zb')!='';}),'B-1009: Settings tempo slider has the green/orange/red zones');
   await p.close();}
  {const p=await open(b);   // fresh player: welcome screen
   const r=await p.evaluate(()=>{const cs=[...document.querySelectorAll('#scrB .card.lvl')];const before=[cs.map(c=>!!c.querySelector('small')).some(x=>x),document.querySelector('#scrB .tierNote').hidden,document.querySelector('#scrB .go').hidden];
     cs[1].click();return {n:cs.length,before,txt:document.querySelector('#scrB .tierNote').textContent,shown:!document.querySelector('#scrB .tierNote').hidden&&!document.querySelector('#scrB .go').hidden};});
   ok(r.n==4&&!r.before[0]&&r.before[1]&&r.before[2],'welcome level cards carry only names; no text or Start button before choosing');
   ok(r.shown&&/^Medium: /.test(r.txt),'choosing a card shows what it includes and the Start button');
   await p.close();}

  // ---- B-1013: MIDI only in Settings ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}},midi:'granted'});
   ok(await p.evaluate(()=>{__m.toMenu();return !document.getElementById('midiBtn')&&!document.querySelector('#menu .midiBtn,#menu .midiNote');}),'start screen has no MIDI button or MIDI line');
   await p.evaluate(()=>__m.openScr('settings'));
   ok(await p.evaluate(()=>!!document.querySelector('#scrB .midiBtn')&&!document.querySelector('#scrB .midiBtn').hidden),'Settings has the Connect MIDI button');
   await p.click('#scrB .midiBtn');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>document.querySelector('#scrB .midiBtn').hidden&&document.querySelector('#scrB .midiNote').hidden),'MIDI permission granted: the button goes and no extra sentence is shown (B-1025)');
   await p.close();}
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}},midi:'denied'});
   await p.evaluate(()=>__m.openScr('settings'));await p.click('#scrB .midiBtn');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>/blocked/.test(document.querySelector('#scrB .midiNote').textContent)),'MIDI permission refused: Settings explains how to allow it');
   await p.close();}

  // ---- B-1021: "Playing: Piano / Guitar" next to the input choice (mic and auto only) ----
  {const p=await open(b);   // no init script: it would reset the saved options on reload
   await p.evaluate(()=>{__m.opt.input='mic';__m.openScr('settings');});
   const row=()=>p.evaluate(()=>{const r=document.querySelector('#playRow');return r?{hidden:r.hidden,vals:[...r.querySelectorAll('button')].map(x=>x.dataset.v).join(),on:[...r.querySelectorAll('button')].filter(x=>x.getAttribute('aria-pressed')=='true').map(x=>x.dataset.v).join()}:null;});
   let r=await row();ok(r&&!r.hidden&&r.vals=='piano,guitar'&&r.on=='piano','Mic input: "Playing" shows Piano / Guitar, Piano is the default');
   await p.click('#scrB [data-v="keys"]');r=await row();ok(r.hidden,'Keys input: the Playing row is hidden');
   await p.click('#scrB [data-v="demo"]');r=await row();ok(r.hidden,'Demo input: the Playing row is hidden');
   await p.click('#scrB [data-v="mic"]');r=await row();ok(!r.hidden,'back on Mic: the Playing row is shown');
   const box=await p.evaluate(()=>{const q=document.querySelector('#playRow').getBoundingClientRect(),s=document.querySelector('#scrB').getBoundingClientRect();return q.width>100&&q.left>=s.left-1&&q.right<=s.right+1;});ok(box,'the Playing row fits inside the Settings panel');
   await p.click('#playRow [data-v="guitar"]');
   ok(await p.evaluate(()=>__m.isGtr()&&JSON.parse(localStorage.getItem('tavi-ch1')).play=='guitar'),'choosing Guitar turns guitar detection on and saves it');
   ok(await p.evaluate(()=>/guitar/.test(document.querySelector('#scrB .mcbox').textContent)),'the mic check box talks about the guitar');
   ok(await p.evaluate(()=>{const bs=[...document.querySelectorAll('#scrB .mcbox button')];return bs.length>=1&&/Start mic check|Run it again/.test(bs[0].textContent)&&bs[0].classList.contains('go')&&typeof __m.micStage=='function';}),'B-1049: the mic check box has a button that starts the stage (it is no longer a text list)');
   await p.reload();await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
   ok(await p.evaluate(()=>__m.isGtr()),'guitar mode survives a reload');
   await p.evaluate(()=>__m.openScr('settings'));r=await row();ok(r.on=='guitar','the Playing row shows Guitar after the reload');
   // the HUD in a run with the mic names the instrument
   const hud=()=>p.evaluate(()=>{const o=[],t=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s){o.push(String(s));return t.apply(this,arguments);};try{__m.inputNow='mic';__m.det.ready=true;__m.det.best=null;__m.drawHud();}catch(e){o.push('ERR '+e);}CanvasRenderingContext2D.prototype.fillText=t;return o.join('|');});
   await p.evaluate(async()=>{__m.opt.input='keys';await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:60});});   // a run (no mic here), then the HUD is drawn as if the mic were the input
   await p.waitForFunction(()=>__m.G&&__m.G.state=='play',null,{timeout:30000});
   ok(/Listening to your guitar/.test(await hud()),'HUD in guitar mode says "Listening to your guitar..."');
   await p.evaluate(()=>{__m.opt.play='piano';});
   ok(/Listening to your piano/.test(await hud()),'HUD in piano mode says "Listening to your piano..."');
   await p.evaluate(()=>{__m.opt.input='mic';__m.toMenu();__m.stopMic();__m.openScr('settings');});
   await p.click('#playRow [data-v="guitar"]');await p.click('#playRow [data-v="piano"]');ok(await p.evaluate(()=>!__m.isGtr()),'choosing Piano turns guitar detection off');
   await p.close();}
  // ---- B-1053 (UI part): no Detection row and no "AI" word in Settings; B-1061 (UI part): no Copy my mic data button ----
  {const p=await open(b);
   await p.evaluate(()=>{__m.opt.input='mic';__m.opt.mic={thr:.7,gate:.0123};__m.openScr('settings');});
   ok(await p.evaluate(()=>!document.querySelector('#detRow')&&!/\bAI\b|Classic/.test(document.getElementById('scrB').textContent)),'Settings has no Detection row and no "AI" / "Classic" text');
   ok(await p.evaluate(()=>!/Copy my mic data/.test(document.getElementById('scrB').textContent)),'Settings has no "Copy my mic data" button (mic check done)');
   ok(await p.evaluate(()=>/^Listening/.test((document.getElementById('listenSpeed')||{}).textContent||'')),'Settings has a listening-speed line (B-1052), without the word AI');
   await p.close();}
  // ---- B-1060: no Auto input; Mic is the default; a saved "auto" becomes Mic; a MIDI keyboard connecting switches to MIDI by itself ----
  {const p=await open(b,{init:{input:'auto',tier:1,onb:true,tips:{off:1}}});
   ok(await p.evaluate(()=>__m.opt.input=='mic'),'a saved "auto" input becomes "mic"');
   await p.evaluate(()=>__m.openScr('settings'));
   const vals=()=>p.evaluate(()=>[...document.querySelectorAll('#inSeg button')].map(x=>x.dataset.v).join());
   ok((await vals())=='mic,midi,keys,demo','input choices are Mic, MIDI, Keys, Demo (no Auto): '+await vals());
   ok(await p.evaluate(()=>document.querySelector('#inSeg [aria-pressed=true]').dataset.v=='mic'&&!document.querySelector('#playRow').hidden),'Mic is selected and the Playing row shows');
   // a fake MIDI keyboard that connects after the page loaded
   await p.evaluate(()=>{const acc={inputs:new Map(),onstatechange:null};navigator.requestMIDIAccess=()=>Promise.resolve(acc);window.__acc=acc;});
   await p.evaluate(()=>initMidi());await p.waitForTimeout(150);
   ok(await p.evaluate(()=>__m.opt.input=='mic'),'MIDI allowed but no keyboard connected: still Mic');
   await p.evaluate(()=>{__acc.inputs.set('k1',{onmidimessage:null});__acc.onstatechange();});await p.waitForTimeout(150);
   ok(await p.evaluate(()=>__m.opt.input=='midi'&&JSON.parse(localStorage.getItem('tavi-ch1')).input=='midi'),'a MIDI keyboard connecting switches the input to MIDI by itself and saves it');
   ok(await p.evaluate(()=>document.querySelector('#inSeg [aria-pressed=true]').dataset.v=='midi'&&document.querySelector('#playRow').hidden),'Settings shows MIDI selected without a click');
   await p.close();}
  // a player who picked Keys is not switched
  {const p=await open(b,{init:{input:'mic',tier:1,onb:true,tips:{off:1}}});
   await p.evaluate(()=>__m.openScr('settings'));await p.click('#scrB [data-v="keys"]');
   await p.evaluate(()=>{const acc={inputs:new Map([['k1',{onmidimessage:null}]]),onstatechange:null};navigator.requestMIDIAccess=()=>Promise.resolve(acc);initMidi();});await p.waitForTimeout(150);
   ok(await p.evaluate(()=>__m.opt.input=='keys'),'a player who chose Keys in Settings stays on Keys when a MIDI keyboard connects');
   await p.close();}

  // ---- B-1025: Settings cleanup ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   const r=await p.evaluate(()=>{__m.openScr('settings');const B=document.getElementById('scrB'),t=B.textContent,labs=[...B.querySelectorAll('.lab')].map(x=>x.textContent),chk=[...B.querySelectorAll('label.chk')].map(x=>x.textContent);
     const iH=[...B.children].findIndex(e=>e.classList&&e.classList.contains('hintChk')),iT=[...B.children].findIndex(e=>e.classList&&e.classList.contains('tierNote')),iS=[...B.children].findIndex(e=>e.classList&&e.classList.contains('sl'));
     return {midi:/Have a MIDI piano|Plug in or switch on/.test(t),labs,iH,iT,iS,vol:[...B.querySelectorAll('input[type=range]')].map(x=>x.getAttribute('aria-label')+'='+x.value),redBtn:getComputedStyle([...B.querySelectorAll('button')].find(x=>x.textContent=='Reset progress')).filter};});
   ok(!r.midi,'Settings has no "Have a MIDI piano" / "plug in" sentence');
   ok(r.iH>r.iT&&r.iH-r.iT<=3&&r.iH<r.iS,'"Show chord hints" sits right after the difficulty text, before the tempo');
   ok(r.labs.includes('Master volume')&&r.labs.includes('Music')&&!r.labs.includes('Volume')&&!r.labs.includes('Music volume'),'sliders are named "Master volume" and "Music" ('+r.labs.filter(x=>/olume|Music/.test(x)).join(', ')+')');
   ok(r.vol.some(x=>/Music=45$/.test(x)),'music volume starts at 45% for a new player ('+r.vol.join(', ')+')');
   ok(/hue-rotate/.test(r.redBtn),'"Reset progress" is reddened wood (B-1055: ' + r.redBtn + ')');
   await p.evaluate(()=>{localStorage.setItem('tavi-ch1-prog',JSON.stringify({played:true,marker:1}));});
   await p.click('#scrB button.danger');
   ok(await p.evaluate(()=>!document.getElementById('rsConf').hidden&&document.getElementById('rsYes').disabled),'Reset progress opens the confirmation with the delete button disabled');
   await p.fill('#rsWord','delet');ok(await p.evaluate(()=>document.getElementById('rsYes').disabled),'wrong word: the delete button stays disabled');
   await p.evaluate(()=>{document.getElementById('rsYes').click();});ok(await p.evaluate(()=>!!localStorage.getItem('tavi-ch1-prog')),'a click on the disabled button deletes nothing');
   await p.fill('#rsWord','delete');ok(await p.evaluate(()=>!document.getElementById('rsYes').disabled),'typing delete (any case) enables the button');
   await p.fill('#rsWord','DELETE');await Promise.all([p.waitForNavigation({timeout:15000}).catch(()=>{}),p.click('#rsYes')]);
   await p.waitForFunction(()=>window.__m,null,{timeout:30000});ok(await p.evaluate(()=>!JSON.parse(localStorage.getItem('tavi-ch1-prog')||'{}').marker),'DELETE typed: the progress is gone');
   await p.close();}

  // ---- B-1026: one "Find my level" button ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   const bt=await p.evaluate(()=>{__m.openScr('settings');return [...document.querySelectorAll('#scrB button')].map(x=>x.textContent);});
   ok(bt.includes('Find my level')&&!bt.includes('Take the level test')&&!bt.includes('Ask my level again'),'Settings has "Find my level" and no longer the two old buttons');
   await p.click('text=Find my level');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>document.getElementById('scrT').textContent=='Welcome!'&&document.querySelectorAll('#scrB .card.lvl').length==4),'Find my level shows the quick pick (3 levels) and the test card');
   ok(await p.evaluate(()=>!document.getElementById('bBack').hidden),'Find my level from Settings has a Back button');
   await p.click('#bBack');await p.waitForTimeout(150);
   ok(await p.evaluate(()=>document.getElementById('scrT').textContent=='Settings'),'Back from Find my level returns to Settings');
   await p.click('text=Find my level');await p.waitForTimeout(200);
   await p.evaluate(()=>document.querySelectorAll('#scrB .card.lvl')[2].click());await p.click('#scrB .go');await p.waitForTimeout(300);
   ok(await p.evaluate(()=>__m.opt.tier==2&&!document.getElementById('scr').hidden),'quick pick: choosing "I play chords well" sets Hard and goes on');
   await p.evaluate(()=>__m.openScr('settings'));await p.click('text=Find my level');await p.click('text=Not sure? Take the 1-minute test');
   await p.waitForFunction(()=>__m.G.mode=='place',null,{timeout:20000}).then(()=>ok(true,'test path: starts the level test'),()=>ok(false,'test path: starts the level test'));
   await p.close();}

  // ---- B-1027: pause panel and on-screen keys ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true,tips:{off:1}}});
   await p.evaluate(async()=>{__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'play',stage:1});});
   await p.waitForFunction(()=>__m.G.state=='play',null,{timeout:30000});
   const k=await p.evaluate(()=>[...document.querySelectorAll('#kb .k.w')].map(x=>x.textContent));
   ok(k.length>=7&&k.every(x=>/^[A-G]$/.test(x)),'on-screen keys show only the note name, no octave and no keyboard letters ('+k.slice(0,8).join(' ')+')');
   await p.click('#bPause');await p.waitForTimeout(150);
   const z=await p.evaluate(()=>{const pz=document.getElementById('pz'),bs=[...pz.querySelectorAll('button')],r=bs.map(x=>x.getBoundingClientRect()),pr=pz.querySelector('.panel').getBoundingClientRect();
     return {names:bs.map(x=>x.textContent),w:r.map(x=>Math.round(x.width)),h:r.map(x=>Math.round(x.height)),cx:r.map(x=>Math.round(x.left+x.width/2)),pcx:Math.round(pr.left+pr.width/2),txt:pz.textContent,set:!!pz.querySelector('#bSetP')};});
   ok(z.names.join()=='Resume,Restart,Main menu'&&!z.set,'pause panel has Resume, Restart, Main menu (no Settings): '+z.names.join());
   ok(new Set(z.w).size==1&&new Set(z.h).size==1&&z.cx.every(x=>Math.abs(x-z.pcx)<=2),'pause panel buttons are one size and centred (w '+z.w.join('/')+', h '+z.h.join('/')+')');
   ok(!/Space or Esc/.test(z.txt),'the "Space or Esc also pauses" line is gone');
   await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(await p.evaluate(()=>!__m.G.paused),'Esc still resumes');
   await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(await p.evaluate(()=>__m.G.paused),'Esc still pauses');
   await p.close();}

  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('SETTINGS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('settings ok: pause overlay, level text, MIDI in Settings, tempo zones');if(errs.length)process.exit(1);
})();
