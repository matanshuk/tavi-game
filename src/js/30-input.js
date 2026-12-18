// 30-input.js (audio/input): Input: held keys, the computer keyboard map, Web MIDI, and the on-screen piano keys.
// ---------- keys / MIDI ----------
const held=new Map(),recent=new Map();let midiCount=0,inputNow='keys';
function press(m,src){const x=held.get(m);if(x){x.t=T;return;}let v=null;if(src!='midi'){ensureAudio();v=noteOn(m);}held.set(m,{v,t:T});paintKb();if(G.paused)pause(false);}
function release(m){const x=held.get(m);if(!x)return;noteOff(x.v);held.delete(m);recent.set(m,{t:x.t,r:T});paintKb();}
function releaseAll(){for(const m of [...held.keys()])release(m);}
function freshPcs(since){const s=new Set();for(const [m,x] of held)if(x.t>=since)s.add(m%12);for(const [m,x] of recent)if(x.t>=since&&T-x.r<.25)s.add(m%12);return s;}
// bar (B-43): every sign needs its own strike: at least one note of the chord must have been pressed after the previous sign was cleared (a chord still held from before doesn't count again)
function struck(bar){for(const [,x] of held)if(x.t>bar)return true;for(const [,x] of recent)if(x.t>bar&&T-x.r<.25)return true;return false;}
function keysMatch(c,since,bar=-9){const s=freshPcs(since);if(!s.size&&!held.size)return false;if(!struck(bar))return false;const all=new Set(s);for(const [m] of held)all.add(m%12);const need=c.pcs.length>=5&&all.size==c.pcs.length-1&&!all.has((c.root+7)%12)?c.pcs.filter(p=>p!=(c.root+7)%12):c.pcs;if(all.size!=need.length)return false;if(!need.every(p=>all.has(p)))return false;
 if(c.bass==null)return true;let lo=999;for(const [m] of held)lo=Math.min(lo,m);for(const [m,x] of recent)if(x.t>=since&&T-x.r<.25)lo=Math.min(lo,m);return lo%12==c.bass;}
const KEYMAP={KeyA:60,KeyW:61,KeyS:62,KeyE:63,KeyD:64,KeyF:65,KeyT:66,KeyG:67,KeyY:68,KeyH:69,KeyU:70,KeyJ:71,KeyK:72,KeyO:73,KeyL:74,KeyP:75,Semicolon:76,Quote:77};
addEventListener('keydown',e=>{
 if(!$('story').hidden&&(e.code=='Space'||e.code=='Enter')){e.preventDefault();storyTap();return;}
 if(setOver){if(e.code=='Escape'){closeSettingsOver();e.preventDefault();}return;}
 if(e.code=='Escape'||e.code=='Space'){if(playing()){togglePause();e.preventDefault();}return;}
 const m=KEYMAP[e.code];if(m==null||e.repeat)return;e.preventDefault();press(m,'keys');});
addEventListener('keyup',e=>{const m=KEYMAP[e.code];if(m!=null)release(m);});
addEventListener('blur',()=>{releaseAll();if(playing())pause(true);});
// MIDI access is requested only when the player asks for it (or already allowed it earlier): Chrome shows a permission prompt for any request.
const NO_MIDI=!navigator.requestMIDIAccess; // iPhone Safari has no Web MIDI (B-37)
let midiState=NO_MIDI?'unsupported':'idle'; // idle | asking | ok | denied | unsupported
const MIDI_HELP='MIDI is blocked. To allow it, click the lock icon next to the address, open Site settings, set MIDI devices to Allow, then reload.';
function midiStatus(){
  let t;
  if(midiState=='unsupported')t='MIDI keyboards work in Chrome on a computer.';
  else if(midiState=='denied')t=MIDI_HELP;
  else if(midiState=='asking')t='Your browser will ask to use MIDI devices. Choose Allow.';
  else if(midiState=='ok')t=midiCount?'MIDI piano connected and takes priority ✓':'';// B-1025: no sentence until a piano is connected
  else t='';// B-1025: the button says it
  for(const n of document.querySelectorAll('.midiNote')){n.textContent=t;n.hidden=!t||(NO_MIDI&&!!n.closest('#menu'));}
  for(const b of document.querySelectorAll('.midiBtn'))b.hidden=midiState=='ok'||midiState=='unsupported';
}
function bindMidi(acc){
  const before=midiCount;midiCount=0;
  for(const i of acc.inputs.values()){midiCount++;i.onmidimessage=onMidi;}
  // B-1060: a MIDI keyboard connecting switches the input from Mic to MIDI by itself (unless the player picked an input in Settings)
  if(midiCount>before&&opt.input=='mic'&&!opt.inPick){opt.input='midi';saveOpt();inputChanged();}
  midiStatus();
}
function initMidi(){
  if(midiState=='asking'||midiState=='ok')return;
  if(!navigator.requestMIDIAccess){midiState='unsupported';midiStatus();return;}
  midiState='asking';midiStatus();
  navigator.requestMIDIAccess().then(acc=>{
    midiState='ok';
    bindMidi(acc);
    acc.onstatechange=()=>bindMidi(acc);
  }).catch(()=>{midiState='denied';midiStatus();});
}
// On load: connect silently only if the player already allowed MIDI on this site (no prompt then).
function initMidiIfAllowed(){
  try{
    navigator.permissions.query({name:'midi'}).then(p=>{if(p.state=='granted')initMidi();}).catch(()=>{});
  }catch(e){} // some browsers throw on the name 'midi'
}
function onMidi(e){const [s,d1,d2]=e.data,c=s&0xf0;if(c==0x90&&d2>0){press(d1,'midi');}else if(c==0x80||(c==0x90&&d2==0))release(d1);else if(c==0xB0&&(d1==120||d1==123))releaseAll();}
const kb=$('kb'),kbEls=new Map();let hint=new Set();
const keyHtml=(m,white)=>white?'<b>'+LET[m%12]+'</b>':'';// B-1027: only the note name (no octave, no computer-keyboard letters; those keys still work)
function buildKb(){kb.innerHTML='';kbEls.clear();const WK=[0,2,4,5,7,9,11],top=innerWidth<700?72:84,wh=[];for(let m=60;m<top;m++)if(WK.includes(m%12))wh.push(m);const ww=100/wh.length;
 wh.forEach((m,i)=>{const d=document.createElement('div');d.className='k w';d.style.left=i*ww+'%';d.style.width=ww+'%';d.innerHTML=keyHtml(m,true);d.dataset.m=m;kb.appendChild(d);kbEls.set(m,d);});
 for(let m=60;m<top;m++)if(!WK.includes(m%12)){const i=wh.indexOf(m-1);const d=document.createElement('div');d.className='k b';d.style.left=(i+.66)*ww+'%';d.style.width=ww*.68+'%';d.innerHTML=keyHtml(m,false);d.dataset.m=m;kb.appendChild(d);kbEls.set(m,d);}paintKb();}
const hintsOn=()=>!(playing()&&earOn())&&((opt.hints&&!(playing()&&G.tier>=2))||(!!G.eye&&playing()));// B-1036: the eye button shows the notes of the current chord in a practice run, whatever the hints setting says
function paintKb(){for(const [m,d] of kbEls){d.classList.toggle('on',held.has(m));d.classList.toggle('hint',hintsOn()&&hint.has(m%12));}}
const ptr=new Map();
kb.addEventListener('pointerdown',e=>{const el=e.target.closest('.k');if(!el)return;kb.setPointerCapture(e.pointerId);const m=+el.dataset.m;ptr.set(e.pointerId,m);press(m,'keys');});
kb.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.k');if(!el)return;const m=+el.dataset.m,o=ptr.get(e.pointerId);if(m!=o){release(o);ptr.set(e.pointerId,m);press(m,'keys');}});
const pup=e=>{if(!ptr.has(e.pointerId))return;release(ptr.get(e.pointerId));ptr.delete(e.pointerId);};kb.addEventListener('pointerup',pup);kb.addEventListener('pointercancel',pup);
function showKb(on){kb.classList.toggle('on',on);syncKbH();requestAnimationFrame(resize);}
$('bKb').onclick=()=>{if(!kbEls.size)buildKb();showKb(!kb.classList.contains('on'));};
