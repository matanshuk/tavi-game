// App lifecycle test (B-41): an iPhone home-screen app asks for the microphone again on every new getUserMedia, and iOS ends the mic when the app goes to the
// background. So the game must not restart the mic on its own when the app comes back: menus hold no mic (no prompt), and a mic run is paused with
// "Tap to continue", so the single prompt comes from the player's tap. Uses the iOS shim's __ios.background()/foreground() and __ios.prompts.
// Usage: node tests/browser/lifecycle.js        (exit 1 on any problem)
require('./guard');
const ios=require('./ios');
(async()=>{
 ios.skipWebkit('lifecycle.js');
 const b=await ios.launch();console.log('engine: '+ios.engine());
 const ctx=await b.newContext(ios.device({width:844,height:390}));await ctx.addInitScript(ios.install);
 const p=await ctx.newPage();
 const errs=[],fails=[];p.on('pageerror',e=>errs.push(String(e)));
 const chk=(ok,m)=>{console.log((ok?'ok   ':'FAIL ')+m);if(!ok)fails.push(m);};
 await p.addInitScript(()=>{
  localStorage.setItem('tavi-ch1',JSON.stringify({input:'mic',tier:1,onb:true,played:true}));
  if(typeof __RawAudioContext=='undefined')return;
  const tc=new __RawAudioContext(),dest=tc.createMediaStreamDestination();
  __ios.stream=()=>dest.stream.clone(); // a fresh stream per getUserMedia, like a new permission grant
 });
 await p.goto(await ios.url());
 await ios.tap(p);
 await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
 const S=()=>p.evaluate(()=>({prompts:__ios.prompts,micOn:__m.det.on,paused:__m.G.paused,state:__m.G.state,snd:(s=>({show:!s.hidden&&s.getBoundingClientRect().width>0,text:s.textContent}))(document.getElementById('snd'))}));
 const away=async()=>{await p.evaluate(()=>__ios.background());await p.waitForTimeout(300);await p.evaluate(()=>__ios.foreground());await p.waitForTimeout(500);};
 const counts=[];
 // 1. a mic run
 await p.evaluate(async()=>{__m.opt.input='mic';await __m.begin({mode:'story',ch:1,how:'story'});});
 for(let i=0;i<40&&await p.evaluate(()=>__m.G.state)=='story';i++){await p.evaluate(()=>document.getElementById('sSkip').click());await p.waitForTimeout(100);}
 await p.waitForFunction(()=>__m.det.on&&__m.det.ready,null,{timeout:15000});
 let s=await S();counts.push(s.prompts);chk(s.prompts==1&&s.state=='play','run started with one prompt ('+s.prompts+')');
 // 2. switch apps in the middle of the run
 await away();s=await S();counts.push(s.prompts);
 chk(s.prompts==1,'coming back from another app during a run does not ask for the mic by itself (prompts '+s.prompts+')');
 chk(s.paused&&s.snd.show&&/Tap to continue/.test(s.snd.text),'the run is paused with "Tap to continue" ('+JSON.stringify(s)+')');
 await p.touchscreen.tap(1,1);await p.waitForFunction(()=>__m.det.on&&!__m.G.paused,null,{timeout:8000}).catch(()=>{});await p.waitForTimeout(600);
 s=await S();counts.push(s.prompts);
 chk(s.prompts==2&&s.micOn&&!s.paused&&!s.snd.show,'one tap: one prompt, mic back, run continues, button gone ('+JSON.stringify(s)+')');
 // 3. a menu: no mic is held, so switching apps asks nothing
 await p.evaluate(()=>__m.toMenu());await p.waitForTimeout(200);
 s=await S();chk(!s.micOn,'the menu holds no microphone');
 await away();await away();s=await S();counts.push(s.prompts);
 chk(s.prompts==2&&!s.snd.show,'switching apps from a menu: no prompt, no button (prompts '+s.prompts+')');
 // 4. the mic check's own mic, then away after it ends
 await p.touchscreen.tap(1,1);await p.evaluate(()=>__m.micStage());await p.waitForFunction(()=>__m.det.on,null,{timeout:8000});
 s=await S();chk(s.prompts==3,'the mic check asked once (prompts '+s.prompts+')');
 await p.evaluate(()=>__m.toMenu());await away();s=await S();counts.push(s.prompts);
 chk(s.prompts==3&&!s.micOn,'after the mic check ends, switching apps asks nothing (prompts '+s.prompts+')');
 // 5. a new run after all that works (the Play button is a tap: it also lets the suspended AudioContext resume)
 await p.touchscreen.tap(1,1);
 await p.evaluate(async()=>{await __m.begin({mode:'story',ch:1,how:'story'});});
 await p.waitForFunction(()=>__m.det.on,null,{timeout:15000}).catch(()=>{});
 s=await S();counts.push(s.prompts);chk(s.micOn&&s.prompts==4,'the next run starts the mic (prompts '+s.prompts+')');
 console.log('prompt counts: '+counts.join(', '));
 chk(!errs.length,'no page errors'+(errs.length?': '+errs[0]:''));
 await b.close();ios.done();
 if(fails.length){console.log('\n'+fails.length+' problem(s)');process.exit(1);}console.log('\nlifecycle ok');
})().catch(e=>{console.log('FAIL '+e.message);process.exit(1);});
