// 91-ear.js (gameplay): B-1138 Ear training (Practice > Ear training). Tavi plays a chord or a progression, the player names it with buttons: no piano or mic needed.
// "Chord types": the player picks which types are in the round (Matan's game with friends: major, minor, sus, dim); a wrong answer plays the guess, then the real chord.
// "Progressions": Tavi plays the key's 1 chord, then 3 to 5 chords from the degrees the player picked; the player taps the numbers (e.g. 5 4 3, 1 3 6). The tables are in 35-data.js (EAR_*).
let EAR={mode:'types',types:['maj','min'],degs:[1,4,5],len:4,key:'major',rkey:true,n:10};
try{Object.assign(EAR,JSON.parse(localStorage.getItem('tavi-ear')||'{}'));}catch(e){}
let EQ=null;// the round being played: {mode,i,n,ok,streak,best,q,done,miss:{}} (q = the question, see earNext)
const earSave=()=>{try{localStorage.setItem('tavi-ear',JSON.stringify(EAR));}catch(e){}};
const earOpen=()=>scrKey=='ear'&&!$('scr').hidden;// the menu music waits while the ear screen is open (20-audio.js musicWanted)
const EAR_CHORD_S=1.3,EAR_STEP_S=1.15,EAR_GAP_S=.5;// seconds: a single chord, a chord of a progression, the pause after the reference 1 chord
let earVoices=[];
function earAudio(){try{ensureAudio();if(ac.state!='running')ac.resume().catch(()=>{});}catch(e){}return !!ac;}
function earHush(){if(!ac)return;const t=ac.currentTime;for(const v of earVoices){try{v.e.gain.cancelScheduledValues(t);v.e.gain.setTargetAtTime(0,t,.04);v.os.forEach(o=>o.stop(t+.3));}catch(e){}}earVoices=[];}
// one note (midi m) at t seconds from now for d seconds: the piano samples, else a soft synth until they have loaded
function earNote(m,t,d,v=.5){const pv=pianoVoice(m,v,t,bus);if(pv){const T=ac.currentTime+t+d;pv.e.gain.setValueAtTime(v*.9,T);pv.e.gain.setTargetAtTime(0,T,.15);pv.os[0].stop(T+1);earVoices.push(pv);return;}
 tone(440*2**((m-69)/12),t,d+.4,.05,'triangle');}
function earPlay(ns,t,d,arp){ns.forEach((m,i)=>earNote(m,t+(arp?i*.42:i*.012),d+(arp?(ns.length-1-i)*.42:0),i==0&&ns.length>3?.42:.5));}
// close voicing: the notes of the chord nearest to the previous chord (or to middle C), the root an octave lower in the bass
function earVoice(root,q,prev){const iv=TYPES[q],pcs=iv.map(i=>(root+i)%12);let best=null,bs=1e9;
 for(let inv=0;inv<pcs.length;inv++)for(const lo of [52,55,58,61]){const ns=[];let m=lo-1;for(let k=0;k<pcs.length;k++){const pc=pcs[(inv+k)%pcs.length];m++;while((m%12+12)%12!=pc)m++;ns.push(m);}
  if(ns[ns.length-1]>79)continue;const ref=prev||[60,64,67],s=ns.reduce((a,n,k)=>a+Math.abs(n-(ref[Math.min(k,ref.length-1)])),0)+(prev?0:inv*3);if(s<bs){bs=s;best=ns;}}
 let b=36+root;while(b+12<best[0]-4)b+=12;return {rh:best,bass:b};}
const earNotes=v=>[v.bass,...v.rh];
function earType(id){return EAR_TYPES.find(t=>t.id==id)||EAR_TYPES[0];}
// ---- questions ----
function earNext(){const R=Math.random;EQ.i++;EQ.done=false;
 if(EQ.mode=='types'){const id=EQ.types[Math.floor(R()*EQ.types.length)],root=Math.floor(R()*12);EQ.q={id,root,v:earVoice(root,earType(id).q)};}
 else{if(EQ.i==1||EQ.rkey)EQ.root=EQ.rkey?Math.floor(R()*12):0;const degs=earProg(R,EQ.degs,EQ.len);let prev=null;
  const vs=[1,...degs].map(d=>{const c=CH[earDegChord(EQ.root,EQ.key,d)],v=earVoice(c.root,c.q,prev);prev=v.rh;return v;});
  EQ.q={degs,ref:vs[0],vs:vs.slice(1),got:[]};}
 earDraw();earHear();}
function earHear(arp){if(!EQ||!earAudio())return;earHush();const Q=EQ.q;
 if(EQ.mode=='types'){earPlay(earNotes(Q.v),.05,EAR_CHORD_S,arp);return;}
 earPlay(earNotes(Q.ref),.05,EAR_STEP_S);if(arp)return;// arp here = only the 1 chord
 Q.vs.forEach((v,i)=>earPlay(earNotes(v),.05+EAR_STEP_S+EAR_GAP_S+i*EAR_STEP_S,EAR_STEP_S*.92));}
// after a wrong answer: the guess first, then the real one, so the ear hears the difference
function earCompare(){if(!earAudio())return;earHush();const Q=EQ.q;
 if(EQ.mode=='types'){const g=earVoice(Q.root,earType(Q.got).q);earPlay(earNotes(g),.05,1.1);earPlay(earNotes(Q.v),1.6,1.3);return;}
 let prev=null,t=.05;const vs=d=>d.map(x=>{const c=CH[earDegChord(EQ.root,EQ.key,x)],v=earVoice(c.root,c.q,prev);prev=v.rh;return v;});
 for(const v of vs(Q.got)){earPlay(earNotes(v),t,.9);t+=.95;}t+=.6;prev=null;for(const v of vs(Q.degs)){earPlay(earNotes(v),t,.9);t+=.95;}}
function earAnswer(a){if(!EQ||EQ.done)return;const Q=EQ.q;
 if(EQ.mode=='types'){Q.got=a;earJudge(a==Q.id,earType(Q.id).n,earType(a).n);return;}
 if(Q.got.length>=Q.degs.length)return;Q.got.push(a);if(Q.got.length<Q.degs.length){earDraw();return;}
 const right=Q.got.every((d,i)=>d==Q.degs[i]);earJudge(right,Q.degs.join(' '),Q.got.join(' '));}
function earJudge(right,want,got){EQ.done=true;
 if(right){EQ.ok++;EQ.streak++;EQ.best=Math.max(EQ.best,EQ.streak);sfx('ok');}
 else{EQ.streak=0;const k=EQ.mode=='types'?want+' (you said '+got+')':null;if(k)EQ.miss[k]=(EQ.miss[k]||0)+1;else EQ.miss._p=(EQ.miss._p||0)+1;}
 earDraw();}
function earBack(){if(!EQ||EQ.done||EQ.mode!='prog'||!EQ.q.got.length)return;EQ.q.got.pop();earDraw();}
// ---- the screen ----
function earStart(){EQ={mode:EAR.mode,types:EAR.types.slice(),degs:EAR.degs.slice().sort(),len:EAR.len,key:EAR.key,rkey:EAR.rkey,n:EAR.n,i:0,ok:0,streak:0,best:0,miss:{}};earNext();}
function earDraw(){if(scrKey!='ear')return;const B=$('scrB');B.innerHTML='';SCR.ear(B);}
SCR.ear=B=>{$('scrT').textContent='Ear training';if(!EQ)return earSetup(B);if(EQ.i>EQ.n||EQ.over)return earEnd(B);
 const Q=EQ.q,T=EQ.mode=='types',K=EAR_KEYS[EQ.key];
 B.append(el('div',{class:'earTop'},el('span',{},'Question '+EQ.i+' / '+EQ.n),el('span',{},'\u2713 '+EQ.ok+(EQ.streak>1?' \u00B7 streak '+EQ.streak:''))),
  el('p',{class:'sub'},T?'What kind of chord is it?':'Key of '+keyLabel(EQ.root)+' '+EQ.key+'. First the 1, then '+Q.degs.length+' chords: which ones?'),
  el('div',{class:'acts earPlay'},btn('\u25B6 Hear it again',()=>earHear(),'go'),btn(T?'Notes one by one':'Only the 1',()=>earHear(true),'ghost')));
 if(T){const box=el('div',{class:'chips earA'});for(const id of EQ.types){const t=earType(id),b=el('button',{type:'button','data-v':id},t.n);
   if(EQ.done){if(id==Q.id)b.setAttribute('aria-pressed','true');else if(id==Q.got)b.classList.add('earNo');b.disabled=true;}else b.onclick=()=>earAnswer(id);box.append(b);}
  B.append(box);}
 else{const sl=el('div',{class:'earSlots'});Q.degs.forEach((d,i)=>{const g=Q.got[i],s=el('span',{class:'earSlot'+(EQ.done?(g==d?' ok':' no'):'')},g==null?'?':String(g));sl.append(s);});B.append(sl);
  const pad=el('div',{class:'chips earA earPad'});for(const d of EQ.degs){const b=el('button',{type:'button','data-v':String(d)},String(d),el('small',{},K.rn[d-1]));b.disabled=EQ.done;b.onclick=()=>earAnswer(d);pad.append(b);}
  B.append(pad);if(!EQ.done)B.append(el('div',{class:'acts'},btn('\u232B Undo',earBack,'ghost')));}
 if(EQ.done){const right=T?Q.got==Q.id:Q.got.every((d,i)=>d==Q.degs[i]);
  B.append(el('p',{class:'earMsg '+(right?'ok':'no'),'aria-live':'polite'},right?'Right!':T?'It was '+earType(Q.id).n+'.':'It was '+Q.degs.join(' ')+' ('+Q.degs.map(d=>K.rn[d-1]).join(' ')+').'),
   el('div',{class:'acts'},right?null:btn('Hear yours, then the real one',earCompare,'ghost'),btn(EQ.i>=EQ.n?'See results \u203A':'Next \u203A',()=>{if(EQ.i>=EQ.n){EQ.over=true;earHush();earDraw();}else earNext();},'go earNext')));}};
function earSetup(B){const T=EAR.mode=='types';
 B.append(el('p',{class:'note'},'Tavi plays, you name what you heard. Just tap: no piano or microphone needed.'),
  el('div',{class:'lab'},'What to guess'),seg([['types','Chord types'],['prog','Progressions']],()=>EAR.mode,v=>{EAR.mode=v;earSave();earDraw();},'chips earMode'));
 const quick=(sets,cur,set)=>{const box=el('div',{class:'chips'});for(const [n,s] of sets){const b=el('button',{type:'button','aria-pressed':String(cur().slice().sort().join()==s.slice().sort().join())},n);b.onclick=()=>{set(s.slice());earSave();earDraw();};box.append(b);}return box;};
 const toggle=(list,id,min)=>{const i=list.indexOf(id);if(i>=0){if(list.length>min)list.splice(i,1);}else list.push(id);earSave();earDraw();};
 if(T){const box=el('div',{class:'chips'});for(const t of EAR_TYPES){const b=el('button',{type:'button','aria-pressed':String(EAR.types.includes(t.id))},t.n);b.onclick=()=>toggle(EAR.types,t.id,2);box.append(b);}
  B.append(el('div',{class:'lab'},'Quick picks'),quick(EAR_SETS,()=>EAR.types,s=>EAR.types=s),el('div',{class:'lab'},'Chord types in the round'),box,el('p',{class:'note'},'The buttons in the round are the types you picked here.'));}
 else{const K=EAR_KEYS[EAR.key],box=el('div',{class:'chips earPad'});for(let d=1;d<=7;d++){const b=el('button',{type:'button','aria-pressed':String(EAR.degs.includes(d))},String(d),el('small',{},K.rn[d-1]));b.onclick=()=>toggle(EAR.degs,d,2);box.append(b);}
  const rk=el('input',{type:'checkbox'});rk.checked=EAR.rkey;rk.onchange=()=>{EAR.rkey=rk.checked;earSave();};
  B.append(el('div',{class:'lab'},'Key'),seg([['major','Major'],['minor','Minor']],()=>EAR.key,v=>{EAR.key=v;earSave();earDraw();},'chips'),el('label',{class:'chk'},rk,'A new key every question (else C)'),
   el('div',{class:'lab'},'Quick picks'),quick(EAR_DSETS,()=>EAR.degs,s=>EAR.degs=s),el('div',{class:'lab'},'Chords in the round'),box,
   el('div',{class:'lab'},'Chords per question'),seg(EAR_LENS.map(n=>[n,String(n)]),()=>EAR.len,v=>{EAR.len=v;earSave();},'chips'));}
 B.append(el('div',{class:'lab'},'Questions'),seg(EAR_NS.map(n=>[n,String(n)]),()=>EAR.n,v=>{EAR.n=v;earSave();},'chips'),btn('Start',earStart,'go'));}
function earEnd(B){const pct=Math.round(100*EQ.ok/EQ.n),miss=Object.entries(EQ.miss).filter(([k])=>k!='_p').sort((a,b)=>b[1]-a[1]).slice(0,4);
 B.append(el('h2',{class:'sech'},EQ.ok+' / '+EQ.n+' right'),el('p',{class:'sub'},(pct>=90?'Great ear!':pct>=60?'Nice, keep going.':'Keep at it: it gets easier fast.')+' Best streak: '+EQ.best+'.'),
  miss.length?el('div',{class:'list'},el('div',{class:'item'},el('div',{},el('h3',{},'Mixed up'),...miss.map(([k,n])=>el('p',{class:'note'},k+(n>1?' \u00D7'+n:'')))))):null,
  el('div',{class:'acts'},btn('Play again',earStart,'go'),btn('Change the round',()=>{EQ=null;earDraw();},'ghost')));}
// keys on a computer: 1-9 answer, Enter = next, R = hear it again, Backspace = undo (only while the ear screen is open, before the game's own key map)
addEventListener('keydown',e=>{if(!earOpen()||!EQ||EQ.over||e.repeat)return;const n=/^Digit([1-9])$/.exec(e.code);let hit=true;
 if(n){const k=+n[1];if(EQ.mode=='types'){const id=EQ.types[k-1];if(id)earAnswer(id);}else if(EQ.degs.includes(k))earAnswer(k);}
 else if(e.code=='Enter'&&EQ.done)$('scrB').querySelector('.earNext')?.click();
 else if(e.code=='KeyR')earHear();
 else if(e.code=='Backspace')earBack();
 else hit=false;
 if(hit){e.preventDefault();e.stopImmediatePropagation();}},true);
