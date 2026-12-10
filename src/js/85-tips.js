// 85-tips.js (story/data): Tips and tutorial. B-1029: a tip only when it helps (first time a thing appears, or after the player lost in that chapter). B-1038: the first-play tutorial and the coach marks on the main screens. What was shown is remembered in opt.tips.
// opt.tips = {id:1} for everything shown (opt.tips.off = everything counts as seen: the tests set it); opt.hard = {chapter:1} when the player lost a story run there (cleared when they win it).
const tipSeen=id=>!!(opt.tips&&(opt.tips[id]||opt.tips.off));
function tipMark(id){opt.tips=opt.tips||{};if(opt.tips[id])return;opt.tips[id]=1;saveOpt();}
// the text the first time (id not seen), or again while the player is struggling in chapter ch; otherwise null (a story slide with null is left out, a banner uses its short line)
function tipOnce(id,text,ch){const hard=ch!=null&&!!(opt.hard&&opt.hard[ch]);if(tipSeen(id)&&!hard)return null;tipMark(id);return text;}
// a tip slide of the story, as one list entry
function tipSlide(img,id,text,ch){return [img,'',()=>{if(tipSeen(id)&&!(opt.hard&&opt.hard[ch]))return null;return tipOnce(id,typeof text=='function'?text():text,ch);}];}
// B-1029: the second line of a stage banner. A story stage says what is new (the chapter's own line) the first time, or after a lost run in that chapter; later it only names the world.
// Other runs say how to play once, then give the level and tempo.
function bannerTip(i,b){const run=G.run;
 if(G.mode=='story'&&run.banner){const t=tipOnce('stg.'+G.ch+'.'+i,b[1],G.ch);return [b[0],t!=null?t:G.chap.title];}
 if(G.mode=='practice'||G.mode=='lib'||G.mode=='speed'||G.mode=='place'){const t=tipOnce('run.'+G.mode,b[1]);return [b[0],t!=null?t:TIERS[G.tier].name+' · '+BPM+' BPM'];}
 return b;}
function markHard(on){const n=G.chap&&G.chap.n;if(G.mode!='story'||!n)return;opt.hard=opt.hard||{};if(on)opt.hard[n]=1;else delete opt.hard[n];saveOpt();}
function tipsAgain(){opt.tips={};opt.hard={};saveOpt();}
// ---------- the bubble: one element, used by the coach marks and the tutorial ----------
const coachEl=$('coach');let coachTimer=0;
function coachClear(){document.querySelectorAll('.coachHi').forEach(e=>e.classList.remove('coachHi'));}
function coachHide(){coachEl.hidden=true;coachClear();clearTimeout(coachTimer);}
// show one line; opts: n/of (step counter), next (label of the Next button or null), onNext, onSkip, top (above the action instead of at the bottom), target (an element to point at)
function coachSay(text,o={}){clearTimeout(coachTimer);coachClear();$('coachT').textContent=(o.of>1?o.n+'/'+o.of+'  ':'')+text;coachEl.classList.toggle('tut',!!o.top);
 const nx=$('coachNext'),sk=$('coachSkip');nx.hidden=!o.next;nx.textContent=o.next||'';nx.onclick=o.onNext||null;sk.textContent=o.skip||'Skip';sk.onclick=o.onSkip||coachHide;coachEl.hidden=false;
 if(o.target){o.target.classList.add('coachHi');const P=$('scr').querySelector('.panel');requestAnimationFrame(()=>{if(!o.target.isConnected)return;o.target.scrollIntoView({block:'center'});const r=o.target.getBoundingClientRect(),c=coachEl.getBoundingClientRect();if(r.bottom>c.top-8)P.scrollTop+=r.bottom-c.top+8;});}}
// ---------- coach marks on the main screens, once each ----------
let coachSeq=0;
function coachScreen(k){const steps=COACH[k];coachHide();const seq=++coachSeq;if(!steps||tipSeen('coach.'+k)||(k=='settings'&&setOver))return;
 setTimeout(()=>{if(seq!==coachSeq||$('scr').hidden)return;const B=$('scrB'),list=steps.map(s=>({el:B.querySelector(s.sel),t:s.t})).filter(s=>s.el);if(!list.length){return;}
  const done=()=>{tipMark('coach.'+k);coachHide();};let i=0;
  const go=()=>{const s=list[i],last=i==list.length-1;coachSay(s.t,{n:i+1,of:list.length,next:last?'Got it':'Next ›',onNext:()=>{if(last)done();else{i++;go();}},onSkip:done,target:s.el});};go();},k=='story'?900:350);}
// leaving the screen closes its marks; the ones not finished come back next visit
function coachLeave(){coachSeq++;if(!tut)coachHide();}
// ---------- the tutorial: first play of chapter 1, stage 1 ----------
// 0 read the sign (Next, or 5 s), 1 play the chord (until the first one is right), 2 keep the beat (Got it, or 6 s), 3 finished. Skip ends it at once.
let tut=null;
function tutEnd(){tipMark('tutor');tut=null;coachHide();}
function tutShow(){const i=tut.i;coachSay(TUTOR[i],{n:i+1,of:3,top:true,next:i==1?null:i==2?'Got it':'Next ›',onNext:()=>{tut.i=i+1;tut.t=performance.now();if(tut.i>2)tutEnd();else tutShow();},onSkip:tutEnd,skip:'Skip tips'});tut.t=performance.now();}
setInterval(()=>{
 const want=G.mode=='story'&&G.ch==1&&G.stage==0&&G.state=='play'&&playing()&&!tipSeen('tutor');
 if(!tut){if(want&&!G.paused&&G.obs.some(o=>o.st=='come')){tut={i:0,t:0,ok:G.stats.ok};tutShow();}return;}
 if(!want){tut=null;coachHide();return;}// the run was left or restarted somewhere else
 const age=performance.now()-tut.t;
 if(tut.i==0&&age>5000){tut.i=1;tutShow();}
 else if(tut.i==1&&G.stats.ok>tut.ok){tut.i=2;tutShow();}
 else if(tut.i==2&&age>6000)tutEnd();
},200);
