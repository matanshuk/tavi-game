// 20-audio.js (audio/input): Web Audio: the audio context, piano samples, note and noise voices, sound effects, volume and mute.
// ---------- audio ----------
let ac=null,master=null,bus=null,musicBus=null;
function ensureAudio(){if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();const c=ac.createDynamicsCompressor();master.connect(c).connect(ac.destination);bus=ac.createGain();bus.connect(master);musicBus=ac.createGain();musicBus.connect(master);applyVol();loadPiano();ac.onstatechange=syncSnd;
 setSession('playback');}   // iOS: 'playback' makes Web Audio ignore the silent switch; the mic needs 'play-and-record' (startMic / stopMic)
// iOS audio session: in 'playback' Safari refuses the microphone without even asking, so switch around the mic (B-36)
function setSession(t){try{if(navigator.audioSession)navigator.audioSession.type=t;}catch(e){}}
// what to tell the player when the mic can't start
function micErrText(e){if(e?.message=='nomedia')return 'This browser cannot use a microphone. Choose Keys or Demo in Settings.';
 if(e?.name=='NotAllowedError')return /iPhone|iPad|iPod/.test(navigator.userAgent)?'The microphone is blocked for this site. In Safari tap "aA" in the address bar, then Website Settings, Microphone: Ask or Allow. Then try again.':'The microphone is blocked for this site. Allow it in the browser (the icon next to the address), then try again.';
 return 'Could not start the microphone ('+(e?.name||'error')+'). Close other apps using it and try again.';}
// Volume (B-22): master = everything, music = the backing groove (bass, drums). Both 0 to 1, saved in opt. The groove is routed through musicBus and boosted: measured
// before the boost it was 14 to 17 dB under a piano chord (RMS .010-.015 against .065), and with the mic only the ticks played (RMS .0005).
const MUSIC_BOOST=2.5;
function applyVol(){if(!master)return;master.gain.value=opt.mute?0:Math.min(1,Math.max(0,opt.vol??1));musicBus.gain.value=MUSIC_BOOST*Math.min(1,Math.max(0,opt.musicVol??1));}
// ---------- real piano: Salamander Grand samples, pitched to the nearest note ----------
const PB={};let pbLoading=false;const SNOTE={C:0,Ds:3,Fs:6,A:9};
function loadPiano(){if(pbLoading||!ac)return;pbLoading=true;loadPianoJs().then(()=>{const SMP=window.TAVI_SMP||{};for(const k in SMP){const m=/^([A-Z]s?)(\d)$/.exec(k);const midi=12*(+m[2]+1)+SNOTE[m[1]];Promise.resolve().then(()=>{const s=atob(SMP[k].split(',')[1]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return ac.decodeAudioData(u.buffer);}).then(buf=>{PB[midi]=buf;}).catch(()=>{});}});}
function pianoVoice(m,vel,dt=0,dest){const ks=Object.keys(PB);if(!ks.length)return null;let best=null,bd=99;for(const k of ks){const d=Math.abs(m-k);if(d<bd){bd=d;best=+k;}}
 const t=ac.currentTime+dt,s=ac.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const e=ac.createGain();e.gain.setValueAtTime(vel*.9,t);s.connect(e).connect(dest||master);s.start(t);return {e,os:[s]};}
function noteOn(m,vel=.7){const pv=pianoVoice(m,vel);if(pv)return pv;const t=ac.currentTime,f=440*2**((m-69)/12);const o1=ac.createOscillator(),o2=ac.createOscillator();o1.type='triangle';o1.frequency.value=f;o2.type='square';o2.frequency.value=f;const g2=ac.createGain();g2.gain.value=.07;const e=ac.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vel*.2,t+.005);e.gain.exponentialRampToValueAtTime(vel*.06,t+.35);e.gain.exponentialRampToValueAtTime(.0001,t+2);o1.connect(e);o2.connect(g2).connect(e);e.connect(master);o1.start(t);o2.start(t);o1.stop(t+2.1);o2.stop(t+2.1);return {e,os:[o1,o2]};}
function noteOff(v){if(!v)return;const t=ac.currentTime;try{v.e.gain.cancelScheduledValues(t);v.e.gain.setTargetAtTime(0,t,.07);v.os.forEach(o=>o.stop(t+.4));}catch(e){}}
function tone(f,dt,d,vol,type='square',f2,out=bus){if(!ac)return;const t=ac.currentTime;const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+dt);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dt+d);e.gain.setValueAtTime(0,t+dt);e.gain.linearRampToValueAtTime(vol,t+dt+.004);e.gain.exponentialRampToValueAtTime(.0001,t+dt+d);o.connect(e).connect(out);o.start(t+dt);o.stop(t+dt+d+.05);}
function noise(dt,d,vol,hp=800,out=bus){if(!ac)return;const t=ac.currentTime,n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const e=ac.createGain();e.gain.value=vol;s.connect(f).connect(e).connect(out);s.start(t+dt);}
// sound effects stay high or short so they do not confuse the mic
function sfx(k){if(!ac)return;
 if(k=='ok'){tone(2093,0,.07,.035);tone(2637,.05,.07,.035);tone(3136,.1,.12,.035);}
 else if(k=='jump'){tone(1500,0,.14,.03,'square',3000);}
 else if(k=='hurt'){tone(200,0,.22,.12,'sawtooth',70);noise(0,.12,.12,300);}
 else if(k=='bloom'){[2637,3136,3520,4186].forEach((f,i)=>tone(f,i*.05,.12,.03));}
 else if(k=='swish'){noise(0,.12,.07,3000);}
 else if(k=='impact'){tone(110,0,.18,.22,'sine',45);noise(0,.08,.14,1200);}
 else if(k=='big'){tone(90,0,.35,.26,'sine',35);noise(0,.2,.16,600);}
 else if(k=='tick'){tone(1800,0,.03,.05,'square');}
 else if(k=='tock'){tone(1200,0,.03,.05,'square');}
 else if(k=='stage'){[2093,2637,3136,4186,3136,4186].forEach((f,i)=>tone(f,i*.09,.15,.035));}
 else if(k=='hearts'){[3136,3951,4699].forEach((f,i)=>tone(f,i*.06,.1,.03,'triangle'));}
 else if(k=='zap7'){tone(3600,0,.05,.03);tone(2400,.04,.05,.03);tone(3600,.08,.05,.03);}
 else if(k=='crumble'){noise(0,.18,.12,1500);[3136,3520,4186].forEach((f,i)=>tone(f,.04+i*.05,.1,.025,'triangle'));}
 else if(k=='count'){tone(2637,0,.06,.05,'square');}
 else if(k=='fizz'){tone(2400,0,.25,.03,'square',900);noise(0,.15,.03,4000);}
 else if(k=='bell'){[1046,1568,2093,2637].forEach((f,i)=>tone(f,0,1.3-i*.25,.07-i*.012,'sine'));}
 else if(k=='fanfare'){[523,659,784,1047,1319,1568,2093].forEach((f,i)=>tone(f,i*.06,.6,.05,'triangle'));}
}
// typewriter voices, one per speaker
const VOICE={Narrator:[330,'triangle',.05],Kid:[880,'square',.025],Metronome:[600,'square',.03],Mino:[220,'triangle',.06],Dimi:[300,'sawtooth',.02],Willow:[262,'sine',.06],Red:[1100,'square',.02],Blue:[820,'square',.02],Magnets:[960,'square',.022],Bell:[196,'sine',.07],Seve:[1250,'square',.02],Jukebox:[150,'sawtooth',.035],Shadow:[110,'sawtooth',.04],Auggie:[540,'sine',.05],Prism:[760,'triangle',.04],Static:[95,'sawtooth',.045],'':[440,'triangle',.04]};
function blip(who,i){const v=VOICE[who]||VOICE[''];let f=v[0];if(who=='Kid')f*=1+((i*7)%5)*.04;if(who=='Metronome')f=i%2?v[0]:v[0]*.75;if(who=='Dimi')f*=1+Math.random()*.4;if(who=='Seve')f*=1+Math.random()*.3;if(who=='Shadow')f*=1+Math.random()*.15;if(who=='Auggie')f*=1+((i*5)%7)*.035;if(who=='Mino')f*=1+((i*3)%4)*.03;tone(f,0,.035,v[2],v[1]);if(who=='Willow')tone(f*.98,.09,.035,v[2]*.4,v[1]);if(who=='Magnets')tone(f*.8,0,.035,v[2],v[1]);if(who=='Prism'){tone(f*1.26,.07,.035,v[2]*.6,v[1]);tone(f*1.5,.14,.035,v[2]*.4,v[1]);}}

// iOS (and any browser) can suspend or interrupt the AudioContext when the phone is turned, a call comes in, the tab is hidden or the mic opens. Nothing is heard
// (the mic analyser goes stale and the piano is silent) until resume() runs, and iOS only allows that inside a tap. So: re-arm on every tap and when the page comes
// back, and show a "Tap to turn the sound on" button while the context is not running (B-28).
// The microphone is different (B-41): iOS ends it when the app goes to the background, and a home-screen app asks for permission again on every new getUserMedia,
// so we never restart it on our own when the page comes back (that prompted in menus too). Menus hold no mic (toMenu stops it). A mic run that lost its mic is
// paused with "Tap to continue"; the player's tap restarts the mic, so the single prompt comes from that tap.
let micLost=false;// a run's microphone ended while the app was away; the next tap restarts it
const micEnded=()=>det.on&&!!micStream&&micStream.getTracks().every(t=>t.readyState=='ended');
const sndOff=()=>!!ac&&ac.state!='running'||micLost;
function syncSnd(){const b=document.getElementById('snd');if(!b)return;const show=sndOff()&&(playing()||G.state=='story'||G.state=='dying');if(b.hidden==show)b.hidden=!show;const t=micLost?'Tap to continue':'Tap to turn the sound on';if(b.textContent!=t)b.textContent=t;}
// the page came back (no tap yet): drop a dead mic quietly; if a mic run needed it, pause the run and wait for a tap
function checkMic(){if(!micEnded())return;const need=playing()&&inputNow=='mic';stopMic();
 if(need){micLost=true;if(!G.paused)pause(true);}else if(mc.state!='idle'&&mc.state!='done')mc.cancel();syncSnd();}
let waking=false;
async function wakeAudio(e){if(!ac)return;
 if(micLost&&e&&e.isTrusted!==false&&e.type!='pageshow'){// a tap: the only place the mic may be asked for again (a resume() still waiting for this tap must not block it)
  micLost=false;let bad=null;try{await startMic();}catch(err){bad=err;}
  if(!bad){if(G.paused&&playing())pause(false);}else toMenu(micErrText(bad));
  try{if(ac.state!='running')await ac.resume();}catch(err){}
  syncSnd();return;}
 if(waking||!sndOff())return;waking=true;
 try{if(ac.state!='running')await ac.resume();}catch(err){}
 waking=false;syncSnd();}
for(const ev of ['pointerdown','touchend','keydown'])addEventListener(ev,wakeAudio,true);
addEventListener('pageshow',e=>{checkMic();wakeAudio(e);});document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkMic();wakeAudio();}});
