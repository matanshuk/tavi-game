// 85-tips.js (story/data): Tips and tutorial. B-1029: a tip only when it helps (first time a thing appears, or after the player lost in that chapter). B-1091: one tutorial, a tour of the home screen the first time (it replaced B-1038's coach marks and in-run tips). What was shown is remembered in opt.tips.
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
 if(o.target){o.target.classList.add('coachHi');const P=$('scr').hidden?null:$('scr').querySelector('.panel');requestAnimationFrame(()=>{if(!o.target.isConnected)return;o.target.scrollIntoView({block:'nearest'});let r=o.target.getBoundingClientRect(),c=coachEl.getBoundingClientRect();if(P&&r.bottom>c.top-8){P.scrollTop+=r.bottom-c.top+8;r=o.target.getBoundingClientRect();}
  // still covered (the home screen does not scroll): the bubble moves to the top
  if(r.bottom>c.top-4&&r.top<c.bottom+4)coachEl.classList.add('tut');});}}
// ---------- B-1091: the tutorial: one tour of the home screen, the first time the menu shows after the level is chosen ----------
// It counts as seen as soon as it starts (leaving the menu ends it); Settings > "Show the tutorial again" plays it again.
let coachSeq=0,tour=null;
function tourStart(force){coachHide();if(!force&&(tipSeen('tour')||!opt.onb))return;const seq=++coachSeq;
 setTimeout(()=>{if(seq!==coachSeq||$('menu').hidden)return;tipMark('tour');tour={i:0};
  const done=()=>{tour=null;coachHide();};
  const go=()=>{if(!tour)return;const i=tour.i,s=TOUR[i],last=i==TOUR.length-1,tg=s.sel?$('menu').querySelector(s.sel):null;
   coachSay(s.t,{n:i+1,of:TOUR.length,next:last?"Let's play":'Next \u203A',onNext:()=>{if(last)done();else{tour.i++;go();}},onSkip:done,target:tg});};go();},force?150:700);}
// leaving the menu (a screen or a run) closes the tour
function coachLeave(){coachSeq++;tour=null;coachHide();}
