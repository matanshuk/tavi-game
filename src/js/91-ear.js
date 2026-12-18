// 91-ear.js (gameplay): B-1138 Ear training (Practice > Ear training) as a game stage. Each sign shows "?" and Tavi plays its chord; the player answers, a right answer reveals the
// chord and attacks, a miss reveals the chord. "Play it": play what you heard (mic, MIDI or keys). "Guess it": tap the answer in a bar under the stage, no piano needed.
// What you hear: chord types the player picks (major, minor, sus, dim...), or chords of a key by degree (1-7, the 1 chord sounds first each time). Tables in 35-data.js (EAR_*).
let EAR={ear:'guess',what:'types',types:['maj','min'],degs:[1,4,5],key:'major',rkey:true,len:12};
try{Object.assign(EAR,JSON.parse(localStorage.getItem('tavi-ear')||'{}'));}catch(e){}
const earSave=()=>{try{localStorage.setItem('tavi-ear',JSON.stringify(EAR));}catch(e){}};
const EAR_WAIT=15,EAR_CH_S=1.3,EAR_REF_S=1;// seconds: how long a sign waits for an answer after its chord, a chord, the 1 chord before it (progressions)
const earOpen=()=>scrKey=='ear'&&!$('scr').hidden;// the menu music waits while the ear screen is open (20-audio.js musicWanted)
const earOn=()=>!!(G.run&&G.run.ear)&&G.mode=='practice';
const earHide=o=>earOn()&&o.st=='come';// the sign shows "?" until it is answered (65-draw.js)
// after the answer the "?" on the sign becomes the chord and the sign stays a moment: green when right, red when missed
const EAR_SHOW_S=1.8;
// ear training signs are taller (scale EAR_SIGN_S, the others .75), and the shown chord gets a wider sign than signW gives, so the name clears the wooden ends (about 19 px each) and the top and bottom edges
const EAR_SIGN_S=1;
function earSignW(n){const sz=txtPx(n.length<=3?16:n.length<=5?12:8);return Math.max(72,Math.ceil(n.length*sz+56));}
// the text baseline that puts the glyphs (Press Start 2P: 7 of 8 rows above a blank row) in the middle of the board (rows 7 to 33 of the 36-px sign)
const EAR_TXT_DY=0;
function earTxtY(o,sz){return Math.round(o.sy+o.sh*20/36+txtPx(sz)*9/16)+EAR_TXT_DY;}
function earShown(o){if(!earOn()||(o.st!='ok'&&o.st!='bad')||o.earT==null||T-o.t>EAR_SHOW_S)return null;return {nm:o.ch.name,col:o.st=='ok'?'#7be08a':'#ff8f6b'};}
let earVoices=[];
function earHush(){if(!ac)return;const t=ac.currentTime;for(const v of earVoices){try{v.e.gain.cancelScheduledValues(t);v.e.gain.setTargetAtTime(0,t,.04);v.os.forEach(o=>o.stop(t+.3));}catch(e){}}earVoices=[];}
// one note (midi m) at t seconds from now for d seconds: the piano samples, else a soft synth until they have loaded
function earNote(m,t,d,v=.5){const pv=pianoVoice(m,v,t,bus);if(pv){const T_=ac.currentTime+t+d;pv.e.gain.setValueAtTime(v*.9,T_);pv.e.gain.setTargetAtTime(0,T_,.15);pv.os[0].stop(T_+1);earVoices.push(pv);return;}
 tone(440*2**((m-69)/12),t,d+.4,.05,'triangle');}
function earPlay(ns,t,d){ns.forEach((m,i)=>earNote(m,t+i*.012,d,i==0&&ns.length>3?.42:.5));}
// close voicing in root position (no inversions), the root an octave lower in the bass
function earVoice(root,q){const iv=TYPES[q];let lo=55+((root-55)%12+12)%12;if(lo>62)lo-=12;const rh=iv.map(i=>lo+i);return [lo-12,...rh];}
function earType(id){return EAR_TYPES.find(t=>t.id==id)||EAR_TYPES[0];}
const earTypeOf=c=>(EAR_TYPES.find(t=>t.q==c.q)||EAR_TYPES[0]).id;
// what the answer is called: a type name (Minor) or a degree (6 · vi)
function earLabel(c){const R=G.run;if(R.earWhat=='prog'){const d=R.earDeg[c.name];return d+' ('+EAR_KEYS[R.earKm].rn[d-1]+')';}return earType(earTypeOf(c)).n;}
// ---- the run (80-flow.js makeRun calls earRun for a practice cfg with ear set) ----
function earRun(cfg,base,st){const prog=cfg.what=='prog',km=EAR_KEYS[cfg.key]?cfg.key:'major',key=prog&&cfg.rkey?Math.random()*12|0:0,degOf={};
 if(prog)for(const d of cfg.degs)degOf[earDegChord(key,km,d)]=d;
 const src=prog?()=>earProg(Math.random,cfg.degs,4).map(d=>earDegChord(key,km,d)):()=>[0,1,2,3].map(()=>SP[Math.random()*12|0]+earType(pick(cfg.types)).q);
 const how=cfg.ear=='play'?'Listen, then play it':'Listen, then tap what it is';
 return {...base,ear:cfg.ear=='play'?'play':'guess',earWhat:prog?'prog':'types',earTypes:cfg.types.slice(),earDegs:cfg.degs.slice().sort(),earKey:key,earKm:km,earDeg:degOf,
  world:'meadow',music:'meadow',bpm:60,stages:st(cfg.len,4,0,.2),src,free:true,len:cfg.len,stop:true,title:'Ear training',keyName:prog?keyLabel(key):null,
  banner:[['Ear training',(prog?'Key of '+keyLabel(key)+' '+km+' · ':'')+how]]};}
// the chord of a sign (after the 1 chord of the key, for progressions); the answer counts only after it has sounded
function earSound(f){if(!ac)return;earHush();const R=G.run;let t=.05;
 if(R.earWhat=='prog'){const c=CH[earDegChord(R.earKey,R.earKm,1)];earPlay(earVoice(c.root,c.q),t,EAR_REF_S*.9);t+=EAR_REF_S;}
 earPlay(earVoice(f.ch.root,f.ch.q),t,EAR_CH_S);f.earT=T+t+.5;f.earBar=0;}
// called by judge() (50-loop.js) instead of the normal judging in an ear run
function earJudge(){const f=front();hint=new Set();if(!f){G.armed=null;return;}
 if(G.armed!==f&&f.x<W-24){G.armed=f;f.armT=T;f.earAt=Math.max(T+.15,G.earFree||0);}
 if(G.armed!==f)return;
 if(f.earT==null){if(T>=f.earAt)earSound(f);return;}
 if(T<f.earT)return;
 if(!f.earBar){f.earBar=1;if(inputNow=='mic')strikeBar=det.clk;}// the mic must not count the game's own chord: only a strike after it
 if(G.run.ear=='play'&&matchNow(f.ch,f.earT)){earWin(f);return;}
 if(T-f.earT>EAR_WAIT)earLose(f);}
function earWin(f){success(f);if(G.run.ear=='guess'&&G.run.earWhat=='prog')popText(earLabel(f.ch),f.x,FY-124,'#7be08a');G.earFree=T+.9;}
function earLose(f){fail(f,G.run.earWhat=='prog'?earLabel(f.ch):'Miss');G.earFree=T+2.4;
 after(.35,()=>{if(earOn()&&ac){earHush();earPlay(earVoice(f.ch.root,f.ch.q),.02,EAR_CH_S);}});}
// a tap in the answer bar (or a number key): right attacks, wrong shows the chord
function earPick(a){const f=G.armed;if(!earOn()||G.run.ear!='guess'||G.state!='play'||G.paused||!f||f.st!='come'||f.earT==null)return;
 const right=G.run.earWhat=='prog'?G.run.earDeg[f.ch.name]==a:earTypeOf(f.ch)==a;right?earWin(f):earLose(f);}
function earAgain(){const f=G.armed;if(earOn()&&G.state=='play'&&f&&f.st=='come'&&f.earT!=null)earSound(f);}
function earGiveUp(){const f=G.armed;if(earOn()&&G.state=='play'&&f&&f.st=='come'&&f.earT!=null&&T>=f.earT)earLose(f);}
// the bar under the stage: Again, and the answers (Guess it) or Show me (Play it); built once per run, shown only while the stage plays
const earBar=$('earBar');let earBarRun=null;
function earBarSync(){const on=earOn()&&(G.state=='play'||G.state=='dying');
 if(on&&earBarRun!==G.run){earBarRun=G.run;const R=G.run;earBar.innerHTML='';
  const b=(t,f,cls='ghost',s)=>{const x=el('button',{type:'button',class:cls},t,s?el('small',{},s):null);x.addEventListener('pointerdown',e=>{e.preventDefault();f();});x.addEventListener('click',e=>{if(e.detail===0)f();});return x;};
  earBar.append(b('\u25B6 Again',earAgain,'ghost earAg'));
  if(R.ear=='guess'){if(R.earWhat=='prog')for(const d of R.earDegs)earBar.append(b(String(d),()=>earPick(d),'ghost earAns earDeg',EAR_KEYS[R.earKm].rn[d-1]));else for(const id of R.earTypes)earBar.append(b(earType(id).n,()=>earPick(id),'ghost earAns'));
   if(kb.classList.contains('on'))showKb(false);}
  else earBar.append(b('Show me',earGiveUp,'ghost earGu'));
  [...earBar.querySelectorAll('.earAns')].forEach((x,i)=>x.dataset.v=String(R.earWhat=='prog'?R.earDegs[i]:R.earTypes[i]));}
 if(earBar.hidden==on){earBar.hidden=!on;requestAnimationFrame(resize);}
 if(!on&&!earOn())earBarRun=null;}
setInterval(earBarSync,150);
// number keys answer in Guess it (1 = the first button), Enter plays the chord again
addEventListener('keydown',e=>{if(!earOn()||G.state!='play'||e.repeat)return;const n=/^Digit([1-9])$/.exec(e.code);
 if(n&&G.run.ear=='guess'){const L=G.run.earWhat=='prog'?G.run.earDegs:G.run.earTypes,a=L[+n[1]-1];if(a!=null)earPick(a);}
 else if(e.code=='Enter')earAgain();
 else return;
 e.preventDefault();e.stopImmediatePropagation();},true);
// ---- the setup screen ----
function earDraw(){if(scrKey!='ear')return;const B=$('scrB');B.innerHTML='';SCR.ear(B);}
function earStart(){earSave();begin({mode:'practice',world:'free',ear:EAR.ear,what:EAR.what,types:EAR.types.slice(),degs:EAR.degs.slice(),key:EAR.key,rkey:EAR.rkey,len:EAR.len});}
SCR.ear=B=>{$('scrT').textContent='Ear training';const T_=EAR.what=='types';
 B.append(el('p',{class:'note'},'Every sign hides its chord. Listen: name it right and you attack, miss and the sign shows what it was.'),
  el('div',{class:'lab'},'How you answer'),seg([['guess','Guess it'],['play','Play it']],()=>EAR.ear,v=>{EAR.ear=v;earSave();earDraw();},'chips earMode'),
  el('p',{class:'note'},EAR.ear=='play'?'Play the chord you heard on your piano (or the on-screen keys).':'Tap what you heard in the bar under the stage. No piano needed.'),
  el('div',{class:'lab'},'What you hear'),seg([['types','Chord types'],['prog','Chords in a key']],()=>EAR.what,v=>{EAR.what=v;earSave();earDraw();},'chips earWhat'));
 const quick=(sets,cur,set)=>{const box=el('div',{class:'chips'});for(const [n,s] of sets){const b=el('button',{type:'button','aria-pressed':String(cur().slice().sort().join()==s.slice().sort().join())},n);b.onclick=()=>{set(s.slice());earSave();earDraw();};box.append(b);}return box;};
 const toggle=(list,id,min)=>{const i=list.indexOf(id);if(i>=0){if(list.length>min)list.splice(i,1);}else list.push(id);earSave();earDraw();};
 if(T_){const box=el('div',{class:'chips'});for(const t of EAR_TYPES){const b=el('button',{type:'button','aria-pressed':String(EAR.types.includes(t.id)),'data-v':t.id},t.n);b.onclick=()=>toggle(EAR.types,t.id,2);box.append(b);}
  B.append(el('div',{class:'lab'},'Quick picks'),quick(EAR_SETS,()=>EAR.types,s=>EAR.types=s),el('div',{class:'lab'},'Chord types on the signs'),box);}
 else{const K=EAR_KEYS[EAR.key]||EAR_KEYS.major,box=el('div',{class:'chips earPad'});for(let d=1;d<=7;d++){const b=el('button',{type:'button','aria-pressed':String(EAR.degs.includes(d)),'data-v':String(d)},String(d),el('small',{},K.rn[d-1]));b.onclick=()=>toggle(EAR.degs,d,2);box.append(b);}
  const rk=el('input',{type:'checkbox'});rk.checked=EAR.rkey;rk.onchange=()=>{EAR.rkey=rk.checked;earSave();};
  B.append(el('div',{class:'lab'},'Key'),seg([['major','Major'],['minor','Minor']],()=>EAR.key,v=>{EAR.key=v;earSave();earDraw();},'chips'),el('label',{class:'chk'},rk,'A new key every round (else C)'),
   el('p',{class:'note'},'The 1 chord of the key sounds first, then the chord on the sign.'),
   el('div',{class:'lab'},'Quick picks'),quick(EAR_DSETS,()=>EAR.degs,s=>EAR.degs=s),el('div',{class:'lab'},'Chords on the signs'),box);}
 B.append(el('div',{class:'lab'},'Signs'),seg(EAR_NS.map(n=>[n,String(n)]),()=>EAR.len,v=>{EAR.len=v;earSave();},'chips'),btn('Start',earStart,'go earStart'));};
