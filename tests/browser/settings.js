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
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true}});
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
   await p.evaluate(()=>{const s=document.querySelector('#scrB input[aria-label="Volume"]');s.value=40;s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));});
   ok(await p.evaluate(()=>Math.abs(__m.opt.vol-.4)<.01),'volume slider applies live');
   await p.click('#bBack');await p.waitForTimeout(100);
   const s3=await snap();ok(!s3.scr&&!s3.warn&&!s3.paused&&same(s1,s3),'closing after a volume change: no warning, run resumes (same stage, score, lives, run start)');
   await p.waitForTimeout(400);const s4=await snap();ok(s4.T>s3.T+.2,'beat clock runs again after closing (T '+s3.T.toFixed(2)+' to '+s4.T.toFixed(2)+')');
   // Escape closes the overlay too
   await p.click('#bSet');await p.keyboard.press('Escape');await p.waitForTimeout(100);
   const s5=await snap();ok(!s5.scr&&!s5.paused,'Esc closes Settings and resumes');
   // from the pause panel: back to the pause panel
   await p.click('#bPause');await p.click('#bSetP');await p.waitForTimeout(100);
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
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true}});
   await p.evaluate(async()=>{__m.prog.played=true;await __m.begin({mode:'story',ch:1,how:'boss'});});
   await p.waitForFunction(()=>__m.G.state=='boss'&&__m.G.boss,null,{timeout:30000});
   const bs=()=>p.evaluate(()=>({state:__m.G.state,boss:window.__b0?__m.G.boss===window.__b0:(window.__b0=__m.G.boss,true),hp:JSON.stringify([__m.G.boss.hp,__m.G.boss.ph]),paused:__m.G.paused,T:__m.T}));
   const a=await bs();await p.click('#bSet');await p.waitForTimeout(500);const m1=await bs();await p.waitForTimeout(300);const m1b=await bs();await p.click('#bBack');await p.waitForTimeout(400);const a2=await bs();
   ok(m1.paused&&m1.T==m1b.T&&a2.state=='boss'&&a2.boss&&a2.hp==a.hp&&!a2.paused&&a2.T>m1.T,'boss fight: Settings pauses and the same boss resumes (state '+a2.state+', '+a2.hp+')');
   await p.close();}

  // ---- B-1012: level buttons carry only the name ----
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true}});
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
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true},midi:'granted'});
   ok(await p.evaluate(()=>{__m.toMenu();return !document.getElementById('midiBtn')&&!document.querySelector('#menu .midiBtn,#menu .midiNote');}),'start screen has no MIDI button or MIDI line');
   await p.evaluate(()=>__m.openScr('settings'));
   ok(await p.evaluate(()=>!!document.querySelector('#scrB .midiBtn')&&!document.querySelector('#scrB .midiBtn').hidden),'Settings has the Connect MIDI button');
   await p.click('#scrB .midiBtn');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>document.querySelector('#scrB .midiBtn').hidden&&/MIDI is on/.test(document.querySelector('#scrB .midiNote').textContent)),'MIDI permission granted: Settings says MIDI is on');
   await p.close();}
  {const p=await open(b,{init:{input:'keys',tier:1,onb:true},midi:'denied'});
   await p.evaluate(()=>__m.openScr('settings'));await p.click('#scrB .midiBtn');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>/blocked/.test(document.querySelector('#scrB .midiNote').textContent)),'MIDI permission refused: Settings explains how to allow it');
   await p.close();}

  // ---- B-1021: experimental guitar instruments ----
  {const p=await open(b);   // no init script: it would reset the saved options on reload
   await p.evaluate(()=>__m.openScr('settings'));
   const lab=await p.evaluate(()=>{const l=[...document.querySelectorAll('#scrB .lab')].find(x=>x.textContent=='Instrument (experimental)');return l?[...l.nextElementSibling.children].map(b=>b.dataset.v):null;});
   ok(lab&&lab.join()=='piano,acoustic,nylon,clean,warm','Settings has Instrument (experimental): '+lab);
   ok(await p.evaluate(()=>__m.instrument=='piano'&&!__m.opt.inst),'default instrument is the piano');
   await p.mouse.click(5,5);await p.waitForFunction(()=>__m.ac&&__m.ac.state=='running',null,{timeout:10000}).catch(()=>{});
   await p.click('#scrB [data-v="acoustic"]');await p.waitForTimeout(100);
   ok(await p.evaluate(()=>__m.instrument=='acoustic'&&JSON.parse(localStorage.getItem('tavi-ch1')).inst=='acoustic'),'choosing Acoustic switches the voice and saves it in opt');
   await p.reload();await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
   ok(await p.evaluate(()=>__m.instrument=='acoustic'),'the instrument survives a reload');
   await p.evaluate(()=>__m.openScr('settings'));
   ok(await p.evaluate(()=>document.querySelector('#scrB [data-v="acoustic"]').getAttribute('aria-pressed')=='true'),'the chosen instrument is shown pressed after reload');
   await p.mouse.click(5,5);await p.waitForFunction(()=>__m.ac&&__m.ac.state=='running',null,{timeout:10000}).catch(()=>{});
   const r=await p.evaluate(async()=>{const out={};
    for(const k of ['piano','acoustic','nylon','clean','warm']){__m.opt.inst=k;
     // 1) the live game path: a chord through noteOn makes a voice of the right kind
     const v=__m.noteOn(52,.7);out[k+'Voice']=!!v&&!!v.e&&v.os.length>=1;__m.noteOff(v);
     // 2) offline render of a strummed C chord: sound, no clipping, no NaN
     const SR=44100,oc=new OfflineAudioContext(1,SR*2,SR),m=oc.createGain();m.connect(oc.destination);
     if(k!='piano')__m.guitarVoicing([60,64,67],0).forEach((n,i)=>__m.guitarNote(oc,k,n,.7,.05+i*.016,m));
     else{const s=oc.createBufferSource();s.buffer=__m.PB[Object.keys(__m.PB)[5]]||oc.createBuffer(1,SR,SR);s.connect(m);s.start(0);}
     const d=(await oc.startRendering()).getChannelData(0);let e=0,pk=0,bad=0;for(let i=0;i<d.length;i++){e+=d[i]*d[i];pk=Math.max(pk,Math.abs(d[i]));if(!isFinite(d[i]))bad++;}
     out[k]={rms:Math.sqrt(e/d.length),pk,bad};}
    // 3) tuning: autocorrelation of one pluck of A3 (57, 220 Hz) per guitar
    for(const k of ['acoustic','nylon','clean','warm']){const bf=__m.ksBuffer(__m.ac,k,57),d=bf.getChannelData(0),sr=bf.sampleRate,a=Math.floor(sr*.05),n=Math.floor(sr*.2);let bl=0,bv=-1;
     for(let l=Math.floor(sr/300);l<Math.floor(sr/150);l++){let c=0;for(let i=0;i<n;i++)c+=d[a+i]*d[a+i+l];if(c>bv){bv=c;bl=l;}}out[k+'Hz']=sr/bl;}
    out.voicing=__m.guitarVoicing([60,64,67],0).join();out.voicingSlash=__m.guitarVoicing([64,60,67],4).join();return out;});
   for(const k of ['piano','acoustic','nylon','clean','warm']){ok(r[k+'Voice'],k+': noteOn returns a voice');
    ok(r[k].bad==0&&(k=='piano'||(r[k].rms>.01&&r[k].pk<=1.5)),k+': chord renders with sound (rms '+r[k].rms.toFixed(3)+', peak '+r[k].pk.toFixed(2)+')');}
   for(const k of ['acoustic','nylon','clean','warm'])ok(Math.abs(1200*Math.log2(r[k+'Hz']/220))<30,k+': A3 is in tune ('+r[k+'Hz'].toFixed(1)+' Hz)');
   ok(r.voicing=='48,52,55,60,64,67','C chord is voiced like guitar strings: '+r.voicing);
   ok(r.voicingSlash.split(',')[0]%12==4&&+r.voicingSlash.split(',')[0]<52,'C/E keeps E lowest: '+r.voicingSlash);
   await p.close();}

  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('SETTINGS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('settings ok: pause overlay, level text, MIDI in Settings, tempo zones');if(errs.length)process.exit(1);
})();
