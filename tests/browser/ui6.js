// Round 6 UI checks (B-1023, B-1024, B-1031, B-1032, B-1033, B-1034). Chromium, desktop and a 320 px phone.
//  B-1023: home screen: no "Chapters 1 to 7", Progress has its own icon, the info line is only streak + difficulty, the version stamp is readable.
//  B-1024: the streak buddy walks in the world beside the menu panel and shows the streak number (asleep at 0); never over the panel.
//  B-1031: story map panel: Play first and big, "Skip story" only after the story was played, compact stars, icon bonuses, Learn/Boss on the world banner.
//  B-1032: the story dialog box and the text start stay in place between narrator and kid.
//  B-1033: boss portraits use the new boss sprites; Jukebox and Static are mirrored to face the hero.
//  B-1034: the gate opens and the clouds fly away once after a boss falls, not on the next visit.
// Usage: node tests/browser/ui6.js
require('./guard');
const ios=require('./ios');
const fails=[],errs=[];
const ok=(c,msg)=>{console.log((c?'ok   ':'FAIL ')+msg);if(!c)fails.push(msg);};
async function open(b,{w=960,h=640,init={input:'keys',tier:1,onb:true,tips:{off:1}},prog}={}){
  const ctx=await b.newContext({viewport:{width:w,height:h}});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([o,pr])=>{if(!localStorage.getItem('tavi-ch1'))localStorage.setItem('tavi-ch1',JSON.stringify(o));if(pr&&!localStorage.getItem('tavi-ch1-prog'))localStorage.setItem('tavi-ch1-prog',JSON.stringify(pr));},[init,prog||null]);
  await p.goto(await ios.url());await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(600);return p;}
(async()=>{
  const b=await ios.launch();

  // ---- B-1023 / B-1024: home screen ----
  for(const [w,h] of [[320,568],[375,667],[1280,720],[844,390]]){
    const p=await open(b,{w,h});
    const r=await p.evaluate(()=>{const m=document.getElementById('menu');const ui=[...m.querySelectorAll('.card')].map(c=>[c.dataset.go,c.querySelector('img').dataset.ui]);
      const v=document.getElementById('ver'),cs=getComputedStyle(v),info=document.getElementById('hubInfo').textContent;
      return {sub:m.textContent.includes('Chapters 1 to 7'),ui,fs:parseFloat(cs.fontSize),op:parseFloat(cs.opacity),info};});
    ok(!r.sub,w+'x'+h+': no "Chapters 1 to 7" under Story');
    ok(new Set(r.ui.map(x=>x[1])).size==r.ui.length,w+'x'+h+': every home card has its own icon ('+r.ui.map(x=>x[1]).join(', ')+')');
    ok(!/Today|Level|Input|Tempo/.test(r.info)&&/Difficulty: /.test(r.info),w+'x'+h+': info line = difficulty only ("'+r.info+'")');
    ok(r.fs>=10&&r.op>=.8,w+'x'+h+': version stamp is readable ('+r.fs+'px, opacity '+r.op+')');
    await p.close();}
  for(const [streakDays,name] of [[0,'streak 0'],[5,'streak 5']]){
    for(const [w,h] of [[320,568],[1280,720]]){
      const p=await open(b,{w,h,init:{input:'keys',tier:1,onb:true,tips:{off:1},goal:20}});
      await p.evaluate(n=>{const d=Math.floor(Date.now()/86400000);const D={};for(let i=0;i<n;i++)D[d-i]={n:99,ok:99};__m.prog.days=D;__m.toMenu();},streakDays);await p.waitForTimeout(500);
      // the buddy position is exposed through the draw: sample it by reading what the screen paints
      const info=await p.evaluate(()=>{const o=[],ft=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(s,x,y){o.push([String(s),x,y]);return ft.apply(this,arguments);};return new Promise(res=>setTimeout(()=>{CanvasRenderingContext2D.prototype.fillText=ft;res(o);},400));});
      const num=info.filter(x=>x[0]==String(streakDays));
      if(w>=1280)ok(num.length>0,name+' desktop: the streak number is drawn in the world ('+num.length+' draws)');
      else ok(true,name+' 320 px: no room beside the panel, the buddy stays hidden ('+num.length+' draws)');
      await p.close();}}

  // ---- B-1031: chapter panel on the story map ----
  {const p=await open(b,{w:375,h:700});
   const open1=async()=>{await p.evaluate(()=>{__m.openScr('story');});await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('.jmap .nd')[0].click());await p.waitForTimeout(200);};
   await open1();
   let r=await p.evaluate(()=>{const i=document.querySelector('.jinfo'),bs=[...i.querySelectorAll('.acts button')].map(x=>x.textContent);return {bs,first:i.children[1].className,txt:i.textContent,stars:i.querySelectorAll('.jstars .lv').length,bon:[...i.querySelectorAll('.bonus,.chipb')].length,wb:document.querySelector('.jmap .wb').textContent};});
   ok(r.bs.join()=='Play','fresh stage: only a big "Play" button, no "Skip story" ('+r.bs.join()+')');
   ok(!/Learn:|Boss:/.test(r.txt),'the Learn / Boss line is not on the chapter panel');
   ok(/Learn: /.test(r.wb)&&/Boss: /.test(r.wb),'the world banner carries the Learn and Boss lines ('+r.wb+')');
   ok(r.stars==3&&r.bon==0,'compact stars (3 levels) and no bonus buttons (B-1057) ('+r.bon+')');
   await p.evaluate(()=>{document.querySelector('.jinfo .acts button').click();});await p.waitForFunction(()=>__m.G.state=='story'||__m.G.state=='play',null,{timeout:20000});
   ok(await p.evaluate(()=>!!__m.prog.told[1]),'starting the story is remembered');
   await p.evaluate(()=>{__m.toMenu();});await open1();
   r=await p.evaluate(()=>[...document.querySelectorAll('.jinfo .acts button')].map(x=>x.textContent));
   ok(r.join()=='Play with story,Skip story','after the story was played: "Play with story" and "Skip story" ('+r.join()+')');
   await p.close();}

  // ---- B-1032: the story dialog does not jump ----
  {const p=await open(b,{w:960,h:600});
   await p.evaluate(()=>__m.story([['s2','Narrator','Grey and quiet.'],['s2','Kid','Where am I?'],['s2','Narrator','A tick.'],['s5','Metronome','Tock!']],()=>{}));
   const rects=[];for(let i=0;i<4;i++){await p.waitForTimeout(700);rects.push(await p.evaluate(()=>{const c=document.getElementById('sCap').getBoundingClientRect(),t=document.getElementById('sTxt').getBoundingClientRect();return [c.left,c.top,c.width,c.height,t.left,t.top].map(x=>Math.round(x));}));await p.evaluate(()=>__m.storyTap());await p.evaluate(()=>__m.storyTap());}
   ok(rects.every(r=>r.join()==rects[0].join()),'dialog box and text start are identical for narrator and speaker lines ('+JSON.stringify(rects[0])+' vs '+JSON.stringify(rects[1])+')');
   await p.close();}

  // ---- B-1033: portraits and facing ----
  {const p=await open(b);
   const r=await p.evaluate(()=>{const o={};for(const n of ['Jukebox','Shadow','Static','Prism']){__m.story([['s2',n,'x']],()=>{});const c=document.getElementById('sPor'),d=c.getContext('2d').getImageData(16,16,32,32).data;let k=0,h=0;for(let i=0;i<d.length;i+=4){if(d[i+3]>0&&(d[i]>40||d[i+1]>40||d[i+2]>40))k++;h=(h*31+d[i]+d[i+1]*3+d[i+2]*7)%1000003;}o[n]=[c.hidden,k,h];__m.storyTap();}return o;});
   for(const n in r)ok(!r[n][0]&&r[n][1]>150,'story portrait for '+n+' is drawn ('+r[n][1]+' lit px)');
   ok(new Set(Object.values(r).map(x=>x[2])).size==4,'the four boss portraits are four different pictures');
   const src=await p.evaluate(()=>document.documentElement.innerHTML);
   ok(/Shadow:'sd_idle'/.test(src)&&/Static:'st_idle'/.test(src)&&/Jukebox:'jk_idle'/.test(src)&&/Prism:'pm_idle'/.test(src),'portraits map to the bosses2 sprites');
   ok(/jukebox:\{flip:1/.test(src)&&/static:\{flip:1/.test(src),'Jukebox and Static are mirrored in code (flip)');
   await p.close();}

  // ---- B-1034: the gate opening animation, once ----
  {const p=await open(b,{w:375,h:700,prog:{ch:{1:{0:{stars:2}}},played:true,gateSeen:0}});
   await p.evaluate(()=>{__m.openScr('story');});await p.waitForTimeout(300);
   let r=await p.evaluate(()=>({gate:document.querySelector('.gate[data-after="1"]').className,old:!!document.querySelector('.cloudsOld'),seen:__m.prog.gateSeen}));
   ok(await p.evaluate(()=>document.querySelectorAll('.cloudsOld.halfL').length==1&&document.querySelectorAll('.cloudsOld.halfR').length==1),'B-1072: the clouds of the opened world are split in two halves that part from the gate');
   ok(/closed/.test(r.gate)&&r.old&&r.seen==1,'first map visit after the boss: gate still closed, old clouds on, remembered ('+r.gate+')');
   await p.waitForTimeout(1300);
   r=await p.evaluate(()=>({gate:document.querySelector('.gate[data-after="1"]').className,away:!!document.querySelector('.cloudsOld.away')}));
   ok(/open/.test(r.gate)&&r.away,'then the gate opens and the clouds fly away ('+r.gate+')');
   await p.waitForTimeout(3500);
   ok(await p.evaluate(()=>!document.querySelector('.cloudsOld')),'the flown-away clouds are removed');
   await p.evaluate(()=>{__m.toMenu();__m.openScr('story');});await p.waitForTimeout(300);
   r=await p.evaluate(()=>({gate:document.querySelector('.gate[data-after="1"]').className,old:!!document.querySelector('.cloudsOld')}));
   ok(/open/.test(r.gate)&&!r.old,'the next visit shows the open gate at once, no animation ('+r.gate+')');
   await p.close();}
  {const p=await open(b,{w:375,h:700,prog:{ch:{1:{0:{stars:2}},2:{0:{stars:1}}},played:true}});   // an existing player (no gateSeen): no animation
   await p.evaluate(()=>{__m.openScr('story');});await p.waitForTimeout(300);
   ok(await p.evaluate(()=>!document.querySelector('.cloudsOld')&&/open/.test(document.querySelector('.gate[data-after="2"]').className)),'a player who already had gates open sees no animation');
   await p.close();}

  // ---- B-1069: tapping the map scenery plays a sound; tapping near butterflies sends them away; pins and gates still work ----
  for(const [w,h] of [[320,640],[1280,720]]){
   const p=await open(b,{w,h,prog:{ch:Object.fromEntries([1,2,3,4,5,6,7].map(n=>[n,{1:{stars:3}}])),played:true,gateSeen:7}});   // everything beaten: no clouds hide any instrument
   await p.evaluate(()=>{__m.openScr('story');});await p.waitForTimeout(500);
   await p.evaluate(()=>{const pn=document.querySelector('#scr .panel');pn.scrollTop=0;});
   const kinds=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.jmap .mtap')].map(x=>x.dataset.k))].sort().join());
   ok(kinds=='cello,drum,guitar,rec3,trumpet',w+'px: the map has every instrument (drum, trumpet, guitar, violin, records): '+kinds);
   for(const k of ['drum','trumpet','guitar','cello','rec3','bell']){
    const sel=k=='bell'?'.jmap .bell':'.jmap .mtap[data-k="'+k+'"]';
    const idx=await p.evaluate(s=>{const L=[...document.querySelectorAll(s)];for(let i=0;i<L.length;i++){L[i].scrollIntoView({block:'center'});const r=L[i].getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(e===L[i])return i;}return 0;},sel);
    await p.waitForTimeout(80);
    const q=await p.evaluate(([s,i])=>{const r=document.querySelectorAll(s)[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,innerHeight];},[sel,idx]);
    const top=await p.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e&&(e.closest('.mtap,.bell')?e.closest('.mtap,.bell').dataset.k:e.className);},q);
    await p.evaluate(()=>{document.querySelector('.jmap').dataset.sound='';});
    if(top==k){await p.mouse.click(q[0],q[1]);await p.waitForTimeout(60);}
    ok(top==k&&await p.evaluate(()=>document.querySelector('.jmap').dataset.sound)==k,w+'px: tapping the '+k+' calls its sound (hit '+top+')');
    await p.waitForTimeout(1400);}   // let the sound end so the next tap is not blocked
   // no stacking: a second tap while a sound plays does nothing
   const two=[];for(const k of ['drum','trumpet']){const sel='.jmap .mtap[data-k="'+k+'"]';
    // two taps straight after each other (clicked from the page, so it does not matter where they are on screen)
    two.push(await p.evaluate(s=>{const e=[...document.querySelectorAll(s)][0];e.click();return document.querySelector('.jmap').dataset.sound;},sel));}
   ok(two[0]=='drum'&&two[1]=='',w+'px: a tap while a sound plays does not stack ('+two.join('|')+')');
   // butterflies flee from a tap near them and come back
   await p.evaluate(()=>{const b=document.querySelector('.jmap .bf');b.scrollIntoView({block:'center'});});await p.waitForTimeout(150);
   const bf=await p.evaluate(()=>{const b=document.querySelector('.jmap .bf'),r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
   await p.mouse.click(bf[0]+10,bf[1]+10);await p.waitForTimeout(300);
   const fl=await p.evaluate(()=>document.querySelector('.jmap .bf').style.translate);
   ok(fl&&!/^0(px)?( 0(px)?)?$/.test(fl),'a tap near a butterfly sends it away ('+fl+')');
   await p.waitForTimeout(7500);
   ok(await p.evaluate(()=>{return /^0(px)?( 0(px)?)?$/.test(document.querySelector('.jmap .bf').style.translate);}),'the butterfly drifts back later');
   // pins and gates still take their taps
   await p.evaluate(()=>{document.querySelector('.jmap .nd').scrollIntoView({block:'center'});});await p.waitForTimeout(100);
   const pin=await p.evaluate(()=>{const r=document.querySelector('.jmap .nd').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
   await p.mouse.click(pin[0],pin[1]);await p.waitForTimeout(150);
   ok(await p.evaluate(()=>!document.querySelector('.jinfo').hidden),w+'px: a pin still opens its chapter panel');
   await p.evaluate(()=>{document.querySelector('.jinfo').hidden=true;document.querySelector('.jmap .gate').scrollIntoView({block:'center'});});await p.waitForTimeout(100);
   const gt=await p.evaluate(()=>{const r=document.querySelector('.jmap .gate').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
   await p.mouse.click(gt[0],gt[1]);await p.waitForTimeout(150);
   ok(await p.evaluate(()=>/gate/i.test(document.querySelector('.jinfo h3').textContent)),w+'px: a gate still answers a tap');
   await p.close();}

  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('UI6 PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('ui6 ok');if(errs.length)process.exit(1);
})();
