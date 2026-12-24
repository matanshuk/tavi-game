// 87-celebrate.js (gameplay): B-1121 and B-1123: the celebrations. A moment is added the instant it happens (celeAdd: first boss and each chapter boss, 100 / 500 / 1000 chords, a saved streak day, 3/7/14/30/100-day streaks), kept in prog.celeQ, and shown once on the main menu, never in a run (celeShow, called from toMenu). prog.cele holds what was shown. No confetti: the hero's victory strip, the streak buddy and the medals do the celebrating. The tests need localStorage 'tavi-cele' (like the streak screen's 'tavi-sk'), otherwise a browser driven by a script (navigator.webdriver) shows none.
const CELE_STREAK=[3,7,14,30,100],CELE_CHORDS=[100,500,1000];
const celeOn=()=>!navigator.webdriver||!!localStorage.getItem('tavi-cele');
function celeAdd(key,n=0){if(!celeOn())return;prog.cele=prog.cele||{};prog.celeQ=prog.celeQ||[];if(prog.cele[key]||prog.celeQ.some(q=>q[0]==key))return;prog.celeQ.push([key,n]);saveProg();}
const celeTitleCase=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
// what a moment shows: the big line, the small line, a medal (1 bronze to 3 gold), the animation (buddy strip or the hero), whether it can be shared
function celeInfo(key,n){
 if(key=='prem')return {title:"You're Premium!",line:'Every chapter, world and challenge is open. Thank you!',medal:3,badge:premSt.founder?'founder':'',chest:1};// B-1154
 if(key[0]=='c'&&key[1]=='h'){const C=CHAPTERS[+key.slice(2)]||CHAPTERS[1],first=key=='ch1';return {title:first?'Your first boss!':'Boss beaten!',line:celeTitleCase(C.bossName)+(first?' is beaten.':' falls.'),medal:3,hero:1,share:1};}
 if(key[0]=='c')return {title:key=='c1000'?'1,000 chords!':key.slice(1)+' chords!',line:'You have played '+(+key.slice(1)).toLocaleString('en-US')+' chords. Keep going!',medal:key=='c100'?1:key=='c500'?2:3,chest:1,share:1};
 if(key.slice(0,2)=='sk')return {title:n+'-day streak!',line:'You played '+n+' days in a row. Your buddy is proud.',medal:n<7?1:n<14?2:3,buddy:'sb'+bStage(n)+'_cele',share:n==7};
 return {title:'Streak saved!',line:'Your buddy saved your '+n+'-day streak!',medal:0,buddy:'sb'+bStage(n)+'_cele'};}
let celeRun=null;
// shows the next waiting moment over the main menu; then() runs when the queue is empty (or at once, returning false, if there is nothing to show)
function celeShow(then){
 const q=prog.celeQ||[];if(!q.length||$('menu').hidden||playing()){return false;}
 const [key,n]=q.shift();prog.cele=prog.cele||{};prog.cele[key]=1;saveProg();const i=celeInfo(key,n);
 $('celT').textContent=i.title;$('celS').textContent=i.line;const md=$('celM');md.textContent='';
 if(i.medal){const m=new Image();m.src=(i.badge&&badgeIcon(i.badge))||UIK[['','medal_bronze','medal_silver','medal_gold'][i.medal]]||'';m.alt='';md.append(m);}
 const sh=$('celShare');sh.hidden=!i.share;sh.textContent='Share';sh.disabled=false;
 sh.onclick=()=>shareCard(key[0]=='c'&&key[1]=='h'?{...celeCardSpec(i),title:i.line,head:i.title.toUpperCase()}:celeCardSpec(i),sh);
 const c=$('celC'),x=c.getContext('2d');x.imageSmoothingEnabled=false;const t0=performance.now();let run=true;celeRun=i;
 const SP=[[10,18],[112,12],[20,92],[104,96],[60,6],[6,56],[118,52]];// twinkling pixel sparks round the picture
 const tick=()=>{if(!run)return;const e=(performance.now()-t0)/1000;x.clearRect(0,0,128,112);
  // the buddy's celebrate strip (a small hop in the middle frames), the reward chest (opens once, then glows), else the hero's victory strip
  const nm=i.chest&&im.chest?'chest':i.buddy&&im[i.buddy]?i.buddy:i.buddy?'sb'+bStage(n)+'_happy':'h_victory',m=META[nm];
  if(m&&im[nm]){const fr=Math.floor(e*(i.buddy?9:8)),f=nm=='chest'?Math.min(m.n-1,fr):fr%m.n,s=Math.min(1.5,96/Math.max(m.fw,m.fh)*(i.buddy||nm=='chest'?1:1.3)),hop=/_cele$/.test(nm)&&f>=2&&f<=6?Math.round(Math.sin((f-2)/4*Math.PI)*12):0;
   x.drawImage(im[nm],f*m.fw,0,m.fw,m.fh,Math.round(64-m.fw*s/2),Math.round(100-m.by*s)-hop,Math.round(m.fw*s),Math.round(m.fh*s));}
  SP.forEach(([px,py],k)=>{const a=Math.sin(e*4+k*1.7);if(a<0)return;x.fillStyle=k%2?'#fff4dc':'#ffe066';x.fillRect(px,py,2,2);if(a>.5){x.fillRect(px-2,py,6,2);x.fillRect(px,py-2,2,6);}});
  requestAnimationFrame(tick);};tick();
 $('celO').hidden=false;sfx('fanfare');
 $('celGo').onclick=()=>{run=false;celeRun=null;$('celO').hidden=true;if(!celeShow(then)&&then)then();};
 return true;}
