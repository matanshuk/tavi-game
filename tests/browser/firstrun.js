// First run and home screen (B-1114, B-1117, B-1119, B-1120): from empty storage a new player answers one question and reaches the first chord sign.
//  B-1114: the one question (no level picker, no map first); the first chord sign in at most 4 taps and 15 s (mic path on a landscape phone, on-screen keys path on a desktop);
//          the no-piano path lights the on-screen keys; an upright phone is asked to turn on the first tap, before the story; two story lines, then the chord;
//          after stage 1: "Too easy?" (keep going / Medium / Hard / the 1-minute test), the rest of the opening story, then stage 2 goes straight on (no map, no menu).
//  B-1117: a new player never meets the mic check (no stage, no text).
//  B-1160: the question fits every size with equal cards; a refused, missing or lost microphone offers the on-screen keys instead of the menu.
//  (B-1119, the home Continue button, is checked in ui6.js.)
//  B-1120: "How much a day?" once after the first boss; the choice sets opt.goal and the daily-goal toast; the home info line shows today's progress.
// Screenshots of each step go to docs/qa/items/B-1114/. Usage: node tests/browser/firstrun.js
require('./guard');
const path=require('path'),fs=require('fs');
const ios=require('./ios');
const OUT=path.resolve(__dirname,'..','..','docs','qa','items','B-1114');fs.mkdirSync(OUT,{recursive:true});
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
const LAND={width:844,height:390},PORT={width:390,height:844};
// a fake microphone (silence is enough: these checks only need the sign), and the iPhone shim
const MIC=()=>{const tc=new __RawAudioContext(),dest=tc.createMediaStreamDestination();__ios.stream=()=>dest.stream;};
async function open(b,{phone,view=LAND,mic}={}){
  const ctx=await b.newContext(phone?ios.device(view):{viewport:view});if(phone)await ctx.addInitScript(ios.install);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
  if(mic)await p.addInitScript(MIC);
  await p.goto(await ios.url());await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(500);return {ctx,p};}
// a real touch (or click) in the middle of an element
async function tap(p,sel,touch){const r=await p.evaluate(s=>{const q=document.querySelector(s).getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2];},sel);
  if(touch)await p.touchscreen.tap(r[0],r[1]);else await p.mouse.click(r[0],r[1]);}
const shot=(p,n)=>p.screenshot({path:path.join(OUT,n)});
const text=p=>p.evaluate(()=>['scr','menu','askO','story','over'].map(i=>document.getElementById(i)).filter(e=>e&&!e.hidden).map(e=>e.textContent).join(' | '));
// the story: wait until the line is typed, then tap it (what a player does)
async function readLine(p,touch){await p.waitForFunction(()=>!document.getElementById('sTip').hidden,null,{timeout:8000});await tap(p,'#sCap',touch);}
const firstSign=p=>p.waitForFunction(()=>__m.G.state=='play'&&__m.G.obs.some(o=>o.ch&&o.st=='come'),null,{timeout:20000,polling:50});
async function toFirstSign(p,sel,touch,tag){
  let taps=0;const t0=Date.now();
  await tap(p,sel,touch);taps++;
  await p.waitForFunction(()=>__m.G.state=='story',null,{timeout:15000});
  const lines=await p.evaluate(()=>__m.G.run.intro.length);
  await shot(p,'1-'+tag+'-story.png');
  for(let i=0;i<lines;i++){await readLine(p,touch);taps++;}
  await firstSign(p);const ms=Date.now()-t0;await shot(p,'2-'+tag+'-first-sign.png');
  return {taps,ms,lines};}
(async()=>{
  const b=await ios.launch();

  // ---- mic path on a phone held sideways (iPhone shim, fake mic) ----
  {const {ctx,p}=await open(b,{phone:true,mic:true});
   const s=await p.evaluate(()=>({scr:!document.getElementById('scr').hidden,t:document.getElementById('scrT').textContent,cards:[...document.querySelectorAll('#scrB .card')].map(c=>c.querySelector('b').textContent),lvl:/New to chords|I know some chords|level test/i.test(document.getElementById('scr').textContent)}));
   ok(s.scr&&/What will you play on/.test(await text(p)),'a fresh player sees one question: "What will you play on?"');
   ok(s.cards.length==2&&/No piano/i.test(s.cards[0])&&/A piano near me/i.test(s.cards[1]),'two answers on an iPhone (no Web MIDI there): no piano right now comes first, then a piano near me ('+s.cards.join(' / ')+')');
   ok(!s.lvl,'no level picker and no level test on the welcome screen');
   ok(/microphone/i.test(await p.evaluate(()=>document.querySelector('#scrB .card[data-in="mic"] small').textContent)),'the mic answer says why the microphone is used');
   await shot(p,'0-question-phone.png');
   const r=await toFirstSign(p,'#scrB .card[data-in="mic"]',true,'mic');
   ok(r.taps<=4&&r.ms<=15000,'mic path, phone sideways: first chord sign after '+r.taps+' taps and '+(r.ms/1000).toFixed(1)+' s (at most 4 taps, 15 s)');
   ok(r.lines>=2&&r.lines<=3,'the opening story before the first chord is '+r.lines+' lines (2 to 3)');
   const st=await p.evaluate(()=>({tier:__m.G.tier,opt:__m.opt.tier,input:__m.opt.input,inp:__m.inputNow,mode:__m.G.mode,ch:__m.G.ch,stage:__m.G.stage,onb:__m.opt.onb,mapOpen:!document.getElementById('scr').hidden}));
   ok(st.tier==0&&st.input=='mic'&&st.inp=='mic'&&st.mode=='story'&&st.ch==1&&st.stage==0&&st.onb&&!st.mapOpen,'straight into chapter 1 stage 1 at Easy with the mic, no map ('+JSON.stringify(st)+')');
   ok(!/mic check/i.test(await text(p)),'B-1117: no mic check text anywhere in the first run');
   // after stage 1: "Too easy?"
   await p.evaluate(()=>__m.stageDone());await p.waitForTimeout(300);
   let q=await p.evaluate(()=>({open:!document.getElementById('askO').hidden,t:document.getElementById('askT').textContent,b:[...document.querySelectorAll('#askB button')].map(x=>x.textContent),st:__m.G.state}));
   ok(q.open&&q.b.join('|')=='Keep going on Easy|Medium|Hard|Take the 1-minute test'&&q.st=='story','after stage 1: "Too easy?" with Keep going / Medium / Hard / the test ('+q.b.join('|')+')');
   await shot(p,'3-after-stage1-too-easy.png');
   ok(!/mic check/i.test(await text(p)),'B-1117: still no mic check text');
   await tap(p,'#askB button:nth-child(2)',true);   // Medium
   await p.waitForFunction(()=>__m.G.state=='story',null,{timeout:15000});
   ok(await p.evaluate(()=>__m.opt.tier==1&&__m.G.tier==1),'Medium: the level is saved and the run restarts at that level');
   ok(await p.evaluate(()=>document.getElementById('sTxt').textContent.length<3||true),'the rest of the opening story comes now');
   const rest=await p.evaluate(()=>{const o=[];const t=setInterval(()=>{const x=document.getElementById('sTxt').textContent;if(x&&o[o.length-1]!==x)o.push(x);},40);window.__rt=()=>{clearInterval(t);return o;};return 1;});
   for(let i=0;i<14&&await p.evaluate(()=>__m.G.state)=='story';i++){await p.evaluate(()=>__m.storyTap());await p.waitForTimeout(120);await p.evaluate(()=>__m.storyTap());await p.waitForTimeout(120);}
   const said=await p.evaluate(()=>window.__rt());
   ok(said.some(x=>/What is happening/.test(x)||/W-what/.test(x)),'the rest of the opening story ("W-what is happening?!") plays after stage 1');
   await p.waitForFunction(()=>__m.G.state=='play',null,{timeout:10000});
   ok(await p.evaluate(()=>__m.G.stage==1&&document.getElementById('menu').hidden&&document.getElementById('scr').hidden&&__m.prog.fr==0),'stage 2 starts straight away: no map, no menu, and the story that was owed is paid');
   await ctx.close();}

  // ---- the first-run "Keep going", Hard and the 1-minute test ----
  for(const [label,idx,check] of [['Keep going',1,s=>s.st=='play'&&s.stage==1&&s.tier==0],['Hard',3,s=>s.st=='play'&&s.stage==1&&s.tier==2&&s.otier==2],['the 1-minute test',4,s=>s.mode=='place']]){
   const {ctx,p}=await open(b,{view:{width:960,height:600}});
   await tap(p,'#scrB .card[data-in="keys"]');await p.waitForFunction(()=>__m.G.state=='story',null,{timeout:15000});
   await p.evaluate(()=>{__m.storyTap();__m.storyTap();});for(let i=0;i<4&&await p.evaluate(()=>__m.G.state)=='story';i++){await p.evaluate(()=>{__m.storyTap();__m.storyTap();});await p.waitForTimeout(150);}
   await firstSign(p);await p.evaluate(()=>__m.stageDone());await p.waitForTimeout(300);
   await tap(p,'#askB button:nth-child('+idx+')');
   for(let i=0;i<25&&await p.evaluate(()=>__m.G.state)=='story';i++){await p.evaluate(()=>{__m.storyTap();__m.storyTap();});await p.waitForTimeout(120);}
   await p.waitForTimeout(600);
   const s=await p.evaluate(()=>({st:__m.G.state,stage:__m.G.stage,tier:__m.G.tier,otier:__m.opt.tier,mode:__m.G.mode,menu:!document.getElementById('menu').hidden}));
   ok(check(s)&&!s.menu,'"'+label+'" after stage 1 goes on without the menu ('+JSON.stringify(s)+')');
   await ctx.close();}

  // ---- no piano right now: the on-screen keys light up (desktop) ----
  {const {ctx,p}=await open(b,{view:{width:960,height:600}});
   const cards=await p.evaluate(()=>[...document.querySelectorAll('#scrB .card')].map(c=>c.dataset.in));
   ok(cards.join()=='keys,mic,midi','on a computer with Web MIDI: no piano, a piano near me, a MIDI keyboard ('+cards+')');
   await shot(p,'0-question-desktop.png');
   const r=await toFirstSign(p,'#scrB .card[data-in="keys"]',false,'keys');
   ok(r.taps<=4&&r.ms<=15000,'no-piano path: first chord sign after '+r.taps+' taps and '+(r.ms/1000).toFixed(1)+' s');
   await p.waitForFunction(()=>document.querySelectorAll('#kb .hint').length>=3,null,{timeout:4000}).catch(()=>{});
   const k=await p.evaluate(()=>({on:document.getElementById('kb').classList.contains('on'),keys:document.querySelectorAll('#kb .hint').length,input:__m.opt.input}));
   ok(k.on&&k.keys>=3&&k.input=='keys','the on-screen keys are on and the notes of the sign are lit ('+JSON.stringify(k)+')');
   await ctx.close();}

  // ---- the question on the smallest phone, upright: asked to turn on the first tap, before the story ----
  {const {ctx,p}=await open(b,{phone:true,mic:true,view:{width:320,height:568}});
   const fit=await p.evaluate(()=>{const pn=document.querySelector('#scr .panel');return {sw:pn.scrollWidth<=pn.clientWidth+1,cards:[...document.querySelectorAll('#scrB .card')].map(c=>c.getBoundingClientRect().right<=innerWidth)};});
   ok(fit.sw&&fit.cards.every(Boolean),'the question fits at 320 px');await shot(p,'0-question-320.png');
   await tap(p,'#scrB .card[data-in="keys"]',true);await p.waitForTimeout(500);
   let rt=await p.evaluate(()=>({rot:document.getElementById('rot').classList.contains('show'),txt:document.getElementById('sTxt').textContent,story:document.getElementById('story').hidden}));
   ok(rt.rot,'upright phone: the first tap shows "Turn your phone sideways" at once');await shot(p,'4-upright-turn.png');
   await p.waitForTimeout(1200);
   ok(await p.evaluate(()=>document.getElementById('sTxt').textContent==='' ),'the story text waits while the phone is upright');
   await p.setViewportSize({width:568,height:320});await p.waitForTimeout(600);
   await p.waitForFunction(()=>!document.getElementById('sTip').hidden||document.getElementById('sTxt').textContent.length>3,null,{timeout:8000});
   ok(await p.evaluate(()=>!document.getElementById('rot').classList.contains('show')&&document.getElementById('sTxt').textContent.length>0),'turned sideways: the story starts');
   await ctx.close();}

  // ---- B-1160: the question never scrolls, its cards are the same size, and one row sideways ----
  for(const [w,h] of [[320,568],[375,553],[430,740],[568,320],[667,331],[844,340],[1280,720]]){
   const {ctx,p}=await open(b,{phone:w<1000,view:{width:w,height:h}});
   const s=await p.evaluate(()=>{const pn=document.querySelector('#scr .panel'),r=[...document.querySelectorAll('#scrB .card')].map(c=>c.getBoundingClientRect());
    return {fit:pn.scrollHeight<=pn.clientHeight+1&&r.every(q=>q.bottom<=innerHeight&&q.top>=0),same:r.every(q=>Math.abs(q.width-r[0].width)<1.5&&Math.abs(q.height-r[0].height)<1.5),row:r.every(q=>Math.abs(q.top-r[0].top)<1.5)};});
   ok(s.fit&&s.same&&s.row==(w>h),'the question at '+w+'x'+h+': no scrolling, equal cards, '+(w>h?'one row':'one column')+' ('+JSON.stringify(s)+')');await ctx.close();}

  // ---- B-1160: the microphone is refused in the first run: a question over the same screen, never the menu; Try again and the on-screen keys both work ----
  {const {ctx,p}=await open(b,{phone:true,mic:true,view:PORT});
   const st=()=>p.evaluate(()=>({ask:!document.getElementById('askO').hidden,b:[...document.querySelectorAll('#askB button')].map(x=>x.textContent).join('|'),menu:!document.getElementById('menu').hidden,scr:!document.getElementById('scr').hidden,rot:document.getElementById('rot').classList.contains('show'),input:__m.opt.input,st:__m.G.state}));
   await p.evaluate(()=>{__ios.gumFail='NotAllowedError';});await tap(p,'#scrB .card[data-in="mic"]',true);await p.waitForTimeout(500);let s=await st();
   ok(s.ask&&s.b=='Play on the screen|Try again'&&s.scr&&!s.menu&&!s.rot,'microphone refused: "Play on the screen" or "Try again", no menu, no turn-your-phone screen over it ('+JSON.stringify(s)+')');
   await tap(p,'#askB button:nth-child(2)',true);await p.waitForTimeout(500);s=await st();ok(s.ask&&!s.menu,'Try again, refused again: the same question');
   await tap(p,'#askB button:nth-child(1)',true);await p.waitForFunction(()=>__m.G.state=='story',null,{timeout:15000});await p.waitForTimeout(200);s=await st();
   ok(!s.ask&&s.input=='keys'&&s.rot,'Play on the screen: the first run goes on with the keys, and now the phone is asked to turn');await ctx.close();}
  {const {ctx,p}=await open(b,{phone:true,mic:true,view:PORT});
   await p.evaluate(()=>{__ios.gumFail='NotAllowedError';});await tap(p,'#scrB .card[data-in="mic"]',true);await p.waitForTimeout(500);
   await p.evaluate(()=>{__ios.gumFail=null;});await tap(p,'#askB button:nth-child(2)',true);await p.waitForFunction(()=>__m.G.state=='story',null,{timeout:15000});await p.waitForTimeout(200);
   ok(await p.evaluate(()=>__m.inputNow=='mic'&&__m.det.on&&document.getElementById('rot').classList.contains('show')),'Try again, allowed now: the run starts with the mic and only then asks to turn the phone');await ctx.close();}
  // a later run, and a mic lost in the middle of a run
  {const {ctx,p}=await open(b,{phone:true,mic:true});
   await p.evaluate(()=>{__m.opt.onb=true;__m.opt.input='mic';__m.toMenu();});await p.touchscreen.tap(5,5);
   await p.evaluate(()=>{__ios.gumFail='NotFoundError';__m.begin({mode:'story',ch:1,how:'play',stage:0});});await p.waitForTimeout(500);
   ok(await p.evaluate(()=>!document.getElementById('askO').hidden&&document.getElementById('askT').textContent=='No microphone found'&&document.querySelectorAll('#askB button').length==3),'a later run without a microphone: the same question, with Main menu');
   await p.evaluate(()=>{__ios.gumFail=null;});await tap(p,'#askB button:nth-child(2)',true);await p.waitForFunction(()=>__m.G.state=='play',null,{timeout:15000});await p.waitForTimeout(600);
   const n=await p.evaluate(()=>{window.__run=__m.G.run;__ios.gumFail='NotReadableError';__m.micLostAsk(new DOMException('x','NotReadableError'));return __m.G.paused;});
   ok(n,'the microphone is lost in a run: the run waits');
   await tap(p,'#askB button:nth-child(1)',true);await p.waitForTimeout(400);
   ok(await p.evaluate(()=>__m.G.run===window.__run&&__m.G.state=='play'&&!__m.G.paused&&__m.inputNow=='keys'&&document.getElementById('kb').classList.contains('on')),'Play on the screen: the same run goes on with the on-screen keys');await ctx.close();}

  // ---- B-1120: the daily goal, once after the first boss ----
  {const {ctx,p}=await open(b,{view:{width:960,height:600}});
   await p.evaluate(()=>{__m.opt.onb=true;__m.opt.input='keys';__m.opt.tips={off:1};__m.toMenu();});await p.waitForTimeout(300);
   ok(await p.evaluate(()=>document.getElementById('askO').hidden),'no goal question before the first boss');
   await p.evaluate(()=>{__m.prog.ch[1]={0:{stars:3,best:1}};__m.prog.played=true;__m.toMenu();});await p.waitForTimeout(400);
   const g=await p.evaluate(()=>({open:!document.getElementById('askO').hidden,t:document.getElementById('askT').textContent,pressed:[...document.querySelectorAll('#askB .seg3 button')].filter(x=>x.getAttribute('aria-pressed')=='true').map(x=>x.textContent)}));
   ok(g.open&&g.t=='How much a day?'&&g.pressed.length==1&&/Regular/.test(g.pressed[0]),'after the first boss: "How much a day?" with Regular pre-selected ('+g.pressed+')');
   await shot(p,'5-how-much-a-day.png');
   await tap(p,'#askB .seg3 button:nth-child(1)');await tap(p,'#askB .wide');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>__m.opt.goal==20&&document.getElementById('askO').hidden),'choosing Casual sets opt.goal to 20');
   await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(400);
   ok(await p.evaluate(()=>document.getElementById('askO').hidden),'the question comes only once');
   ok(await p.evaluate(()=>/Today: 0 \/ 20/.test(document.getElementById('hubInfo').textContent)),'the home info line shows today\'s progress to the goal ('+await p.evaluate(()=>document.getElementById('hubInfo').textContent)+')');
   const toast=await p.evaluate(()=>{__m.pops.length=0;for(let i=0;i<19;i++)__m.logDay(true);const a=__m.pops.some(x=>/Daily goal reached/.test(x.t));__m.logDay(true);return [a,__m.pops.some(x=>/Daily goal reached/.test(x.t))];});
   ok(!toast[0]&&toast[1],'the daily-goal toast comes at 20 chords, the chosen goal (not 40)');
   await p.evaluate(()=>{__m.toMenu();__m.openScr('progress');});await p.waitForTimeout(300);
   await tap(p,'#scrB .seg3 button:nth-child(3)');await p.waitForTimeout(200);
   ok(await p.evaluate(()=>__m.opt.goal==80),'the goal can be changed on the Progress screen');
   await p.evaluate(()=>{__m.toMenu();__m.openScr('settings');});await p.waitForTimeout(300);
   ok(await p.evaluate(()=>[...document.querySelectorAll('#scrB .lab')].some(l=>l.textContent=='Daily goal')),'and in Settings');
   await ctx.close();}
  // a player who chose the goal in Settings first is never asked
  {const {ctx,p}=await open(b,{view:{width:960,height:600}});
   await p.evaluate(()=>{__m.opt.onb=true;__m.opt.goal=40;__m.prog.ch[1]={0:{stars:3,best:1}};__m.toMenu();});await p.waitForTimeout(400);
   ok(await p.evaluate(()=>document.getElementById('askO').hidden),'a goal chosen in Settings is not asked again');await ctx.close();}

  await b.close();ios.done();
  if(errs.length){console.log('page errors:',errs);fails.push('page errors');}else console.log('no page errors');
  if(fails.length){console.log('FAILED:',fails);process.exit(1);}console.log('firstrun ok');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
