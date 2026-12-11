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
// ---------- B-1017: 8-bit background music outside the playable stages ----------
// Plays on the menu, map, story and end screens, never during a stage or boss fight (it would clash with the player's chords). It goes through musicBus, so the music volume
// slider and the Music checkbox apply, and it only starts once the audio context runs (after a tap: iPhone rules). Decision (Matan, 2026-12-09): the music is synthesized in code,
// no audio files (PixelLab music needs a paid tier). Four tracks, one small sequencer (musicPlayer) shared by all:
//  menu = warm C major (108 bpm) | map = adventurous A minor (126) | story = gentle D minor in 6/8 (84) | end = triumphant C major, then calm (120).
// A track is a form of 4-bar sections. Per section: c = one chord per bar ("Dm7.G7" = two chords, half a bar each), m = lead and k = countermelody as "note:steps" tokens
// (r = rest, "|" is only for reading, a step is an eighth note), d = drums (0 none, 1 kick and hats, 2 full), v = volume. Per track: bp/ap/dp = one token per step for bass
// (1 root, 5 fifth, 8 octave), arpeggio (index into the chord tones) and drums (k kick, s snare, h hat), du = pulse duty of lead, countermelody and arpeggio, lp = low-pass.
// tests/checks/check-data.js checks that every melody fills its bars and every chord is one the table knows.
const MUSIC_Q={'':[0,4,7],m:[0,3,7],maj7:[0,4,7,11],m7:[0,3,7,10],7:[0,4,7,10],sus:[0,5,7],sus2:[0,2,7],'7sus':[0,5,7,10],dim:[0,3,6],m7b5:[0,3,6,10],6:[0,4,7,9],m6:[0,3,7,9],add9:[0,4,7,14]};
const MUSIC_DATA={
 menu:{bpm:108,L:8,du:[.25,.125,.5],lp:3200,bp:'1 . 5 . 1 . 5 .',ap:'0 1 2 1 0 1 2 1',dp:'k . h . s . h .',form:'A A2 B C A2 B',S:{
  A:{d:1,c:'C G/B Am7 Fmaj7',m:'E5:2 G5:1 E5:1 C5:2 E5:2|D5:2 G5:2 B4:2 D5:2|C5:2 E5:1 G5:1 E5:2 C5:1 D5:1|A4:2 C5:2 E5:3 r:1'},
  A2:{d:2,c:'C Em7 Dm7.G7 C',m:'E5:2 G5:1 E5:1 C6:2 G5:2|D5:2 E5:1 G5:1 B4:2 D5:2|F5:2 A5:2 G5:1 F5:1 D5:2|E5:3 D5:1 C5:4',k:'G4:4 E4:4|G4:4 B4:4|A4:4 B4:4|G4:4 r:4'},
  B:{d:2,c:'Fmaj7 Em7.A7 Dm7 G7sus.G7',m:'A5:2 G5:1 F5:1 E5:2 C5:2|G5:2 E5:2 E5:1 G5:1 A4:1 C#5:1|D5:2 F5:2 A5:2 F5:2|G5:2 F5:2 D5:2 B4:2',k:'C5:4 A4:4|B4:4 A4:4|F4:4 A4:4|C5:4 B4:4'},
  C:{d:1,c:'Ebmaj7 Bb/D Cm7 Abmaj7.G7sus',m:'G5:2 Bb5:1 G5:1 Eb5:2 G5:2|F5:2 D5:2 F5:2 Bb4:2|Eb5:2 G5:2 Bb5:1 G5:1 Eb5:2|C5:2 Eb5:2 D5:2 F5:2',k:'Bb4:4 G4:4|D5:4 Bb4:4|G4:4 Eb4:4|C5:4 B4:4'}}},
 map:{bpm:126,L:8,du:[.25,.125,.25],lp:3600,bp:'1 . 8 . 1 . 5 .',ap:'0 2 1 2 0 2 1 2',dp:'k . h . s . h k',form:'A A2 B B2 C A2',S:{
  A:{d:1,c:'Am Fmaj7 C Gsus.G',m:'A4:1 C5:1 E5:2 A5:2 E5:1 C5:1|F5:2 E5:1 C5:1 A4:2 C5:2|G5:2 E5:1 G5:1 C6:2 G5:2|D5:2 C5:2 B4:2 D5:2'},
  A2:{d:2,c:'Am Dm7 F E7sus.E7',m:'A4:1 C5:1 E5:2 A5:3 G5:1|F5:2 A5:2 G5:1 F5:1 D5:2|C5:2 F5:2 A5:2 C6:2|B4:2 A4:2 G#4:2 B4:2',k:'E4:4 A4:4|A4:4 F4:4|A4:4 C5:4|E4:4 G#4:4'},
  B:{d:2,c:'C G/B Am7 D7',m:'E5:2 G5:2 C6:2 G5:2|D5:2 G5:2 B5:2 G5:2|C6:2 B5:1 A5:1 G5:2 E5:2|F#5:2 A5:2 C6:2 A5:2',k:'G4:4 E4:4|D4:4 G4:4|E4:4 C5:4|A4:4 F#4:4'},
  B2:{d:2,c:'G Em7 Fmaj7 E7',m:'G5:2 B5:2 D6:2 B5:2|E5:2 G5:2 B5:2 G5:2|A5:2 C6:2 A5:2 F5:2|G#5:2 B5:2 D6:2 B5:2',k:'D5:4 B4:4|B4:4 G4:4|C5:4 A4:4|B4:4 G#4:4'},
  C:{d:1,c:'Dm Bb Gm7 A7',m:'D5:2 F5:2 A5:2 F5:2|Bb4:2 D5:2 F5:2 D5:2|G5:2 Bb5:2 F5:2 D5:2|C#5:2 E5:2 G5:2 E5:2'}}},
 story:{bpm:84,L:6,du:[.5,.125,.125],lp:2400,bp:'1 . . 5 . .',ap:'0 1 2 1 2 1',dp:'k . h . h .',form:'A A2 B C',S:{
  A:{c:'Dm Bbmaj7 Gm7 A7',m:'D5:3 F5:2 E5:1|F5:3 D5:2 A4:1|Bb4:2 D5:2 F5:2|E5:3 C#5:2 A4:1'},
  A2:{c:'Dm Dm/C Bbmaj7 Gm6.A7',m:'A5:3 F5:2 D5:1|E5:2 D5:2 C5:2|F5:4 A5:2|Bb4:3 C#5:3',k:'F4:3 A4:3|A4:3 F4:3|Bb4:3 D5:3|G4:3 A4:3'},
  B:{d:1,c:'F C/E Dm7 C7sus.C7',m:'A5:3 G5:1 F5:2|G5:3 E5:2 C5:1|D5:2 F5:2 A5:2|F5:3 E5:2 Bb4:1',k:'C5:3 F4:3|E4:3 G4:3|F4:3 A4:3|Bb4:3 G4:3'},
  C:{d:1,c:'Bbmaj7 Gm7 Em7b5 A7',m:'A5:3 F5:2 D5:1|D5:2 G5:2 F5:2|G5:2 E5:2 Bb4:2|G5:3 E5:2 C#5:1',k:'F4:3 D4:3|Bb4:3 D4:3|Bb4:3 D5:3|E4:3 A4:3'}}},
 end:{bpm:120,L:8,du:[.25,.125,.5],lp:3400,bp:'1 . 5 . 1 . 5 .',ap:'0 1 2 1 0 1 2 1',dp:'k h s h k h s k',form:'A A2 B C',S:{
  A:{d:2,v:1.1,c:'C G/B Am Fmaj7.G',m:'G5:1 G5:1 G5:2 C6:4|B5:1 A5:1 G5:2 D5:2 G5:2|A5:2 C6:2 B5:2 A5:2|A5:2 C6:2 D6:2 B5:2'},
  A2:{d:2,v:1.1,c:'F Dm7 C/E Fmaj7.G7sus',m:'C6:2 A5:2 F5:2 A5:2|D6:2 C6:2 A5:2 F5:2|E5:2 G5:2 C6:4|A5:2 C6:2 D6:2 G5:2',k:'F4:4 A4:4|A4:4 D5:4|C5:4 E4:4|C5:4 B4:4'},
  B:{v:.8,c:'Am7 Em7 Fmaj7 Cmaj7',m:'E5:4 C5:2 D5:2|B4:4 G5:2 E5:2|A5:4 G5:2 E5:2|E5:4 G5:4',k:'A4:4 G4:4|G4:4 B4:4|C5:4 F4:4|G4:4 B4:4'},
  C:{v:.8,c:'Dm7 Em7.A7 Dm7 G7sus.G7',m:'F5:4 A5:2 F5:2|G5:2 E5:2 C#5:2 E5:2|D5:4 F5:2 A5:2|C5:2 D5:2 B4:2 D5:2',k:'A4:4 D5:4|B4:4 A4:4|F4:4 A4:4|F4:4 D4:4'}}}
};
const MUSIC_FADE_IN=1.4,MUSIC_FADE_OUT=.25,MUSIC_XFADE=.45,MUSIC_AHEAD=.8,MUSIC_TRIM=.4;// TRIM: measured RMS of the placeholder was .038 (with the boost); the tracks are mixed to the same level
const MUSIC_PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11},musicPc=s=>MUSIC_PC[s[0]]+(s[1]=='#'?1:s[1]=='b'?-1:0);
const musicMidi=s=>{const m=/^([A-G][b#]?)(-?\d)$/.exec(s);return 12*(+m[2]+1)+musicPc(m[1]);};
function musicChord(s){const m=/^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/.exec(s),r=(musicPc(m[1])+12)%12,iv=MUSIC_Q[m[2]],base=55+((r-55)%12+12)%12;
 return {b:m[3]?(musicPc(m[3])+12)%12:r,pool:iv.map(x=>base+x).concat(iv.map(x=>base+x+12))};}
// one step per eighth note over the whole form, compiled once per track
const MUSIC_C={};
function musicCompile(id){if(MUSIC_C[id])return MUSIC_C[id];const D=MUSIC_DATA[id],L=D.L,P=s=>s.trim().split(/\s+/),ev=[];
 for(const k of D.form.split(' ')){const S=D.S[k],cb=P(S.c).map(b=>b.split('.').map(musicChord)),base=ev.length;
  for(const h of cb)for(let i=0;i<L;i++)ev.push({ch:h[Math.floor(i*h.length/L)],i,d:S.d||0,v:S.v||1});
  for(const key of ['m','k']){if(!S[key])continue;let s=0;for(const tk of S[key].replace(/\|/g,' ').trim().split(/\s+/)){const [nn,ln]=tk.split(':'),len=+ln||1;if(nn!='r')ev[base+s][key]=[musicMidi(nn),len];s+=len;}}}
 return MUSIC_C[id]={ev,bp:P(D.bp),ap:P(D.ap),dp:P(D.dp),st:60/D.bpm/2,D};}
// pulse wave with a given duty cycle, soft (24 harmonics)
function pulseWave(c,d){const n=24,re=new Float32Array(n+1),im=new Float32Array(n+1);for(let k=1;k<=n;k++){const a=2*Math.sin(k*Math.PI*d)/(k*Math.PI);re[k]=a*Math.cos(k*Math.PI*d);im[k]=a*Math.sin(k*Math.PI*d);}return c.createPeriodicWave(re,im);}
function musicNote(P,w,m,t,d,v,a){const c=P.c,o=c.createOscillator(),g=c.createGain();if(typeof w=='string')o.type=w;else o.setPeriodicWave(w);o.frequency.value=440*2**((m-69)/12);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.linearRampToValueAtTime(v*.7,t+d);g.gain.linearRampToValueAtTime(0,t+d+.05);o.connect(g).connect(P.lp);o.start(t);o.stop(t+d+.06);}
function musicDrum(P,k,t,v){const c=P.c,g=c.createGain();g.connect(P.lp);
 if(k=='k'){const o=c.createOscillator();o.type='triangle';o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+.1);g.gain.setValueAtTime(.11*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g);o.start(t);o.stop(t+.16);return;}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),sn=k=='s';s.buffer=P.nb;f.type=sn?'bandpass':'highpass';f.frequency.value=sn?1900:7500;
 g.gain.setValueAtTime(sn?.05*v:.011*v,t);g.gain.exponentialRampToValueAtTime(.0005,t+(sn?.11:.04));s.connect(f).connect(g);s.start(t,Math.random()*.2,.12);}
// the shared sequencer: a lookahead scheduler on audio-clock time. tick() (once per frame) schedules the notes that start in the next MUSIC_AHEAD seconds.
function musicPlayer(c,out,id){const T=musicCompile(id),D=T.D,lp=c.createBiquadFilter(),nb=c.createBuffer(1,c.sampleRate*.35|0,c.sampleRate),nd=nb.getChannelData(0);
 for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;lp.type='lowpass';lp.frequency.value=D.lp;const trim=c.createGain();trim.gain.value=MUSIC_TRIM;lp.connect(trim).connect(out);
 const P={c,lp,nb},W=D.du.map(d=>pulseWave(c,d));let n=0,next=c.currentTime+.06,live=true;
 function sched(e,t){const i=e.i,ch=e.ch,v=e.v,st=T.st,b=T.bp[i],a=T.ap[i],dr=T.dp[i];
  if(b!='.')musicNote(P,'triangle',36+ch.b+(b=='5'?7:b=='8'?12:0),t,st*1.7,.075*v,.008);
  if(a!='.')musicNote(P,W[2],ch.pool[+a%ch.pool.length],t,st*.9,.016*v,.01);
  if(e.m)musicNote(P,W[0],e.m[0],t,st*e.m[1]*.94,.04*v,.012);
  if(e.k)musicNote(P,W[1],e.k[0],t,st*e.k[1]*.94,.022*v,.012);
  if(e.d&&dr!='.'&&!(dr=='s'&&e.d<2))musicDrum(P,dr,t,v);}
 const H={id,fill(until){while(live&&next<until){sched(T.ev[n%T.ev.length],next);next+=T.st;n++;}},
  tick(){const now=c.currentTime;if(next<now)next=now+.05;H.fill(now+MUSIC_AHEAD);},halt(){live=false;},stop(){live=false;try{lp.disconnect();trim.disconnect();}catch(e){}}};return H;}
// the first tap anywhere creates and starts the audio (so the menu music can start without opening a screen first); until then nothing plays: iPhone rules
addEventListener('click',()=>{if(!ac)ensureAudio();if(ac.state=='suspended')ac.resume().catch(()=>{});},true);
const MUSIC={id:null,gain:null,h:null,old:[]};
const musicWanted=()=>!!ac&&ac.state=='running'&&opt.music!==false&&!opt.mute&&!playing()&&G.state!='dying'&&!document.hidden;
// which track fits the screen: the story finale card (and the results of a won run) = end, a story scene = story, any other full screen (map, practice, progress...) = map, else menu
const musicScreen=()=>!$('endO').hidden||(!$('over').hidden&&G.won)?'end':G.state=='story'&&!$('story').hidden?'story':!$('scr').hidden?'map':'menu';
function musicRetire(now,tau){const M=MUSIC;if(!M.h)return;M.h.halt();M.gain.gain.cancelScheduledValues(now);M.gain.gain.setValueAtTime(M.gain.gain.value,now);M.gain.gain.setTargetAtTime(0,now,tau);M.old.push({h:M.h,g:M.gain,at:now+tau*6});M.h=M.gain=M.id=null;}
function musicTick(){if(!ac||!musicBus)return;const M=MUSIC,now=ac.currentTime,id=musicWanted()?musicScreen():null;
 if(M.h&&M.id!=id)musicRetire(now,id?MUSIC_XFADE:MUSIC_FADE_OUT);// another screen: crossfade; nothing wanted: fade out and stop scheduling
 if(id&&!M.h){M.gain=ac.createGain();M.gain.gain.setValueAtTime(0,now);M.gain.gain.linearRampToValueAtTime(1,now+(M.old.length?MUSIC_FADE_IN*.6:MUSIC_FADE_IN));M.gain.connect(musicBus);M.h=musicPlayer(ac,M.gain,id);M.id=id;}
 if(M.h)M.h.tick();
 for(let i=M.old.length-1;i>=0;i--){const o=M.old[i];if(now>=o.at){o.h.stop();try{o.g.disconnect();}catch(e){}M.old.splice(i,1);}}}
// ---------- real piano: Salamander Grand samples, pitched to the nearest note ----------
const PB={};let pbLoading=false;const SNOTE={C:0,Ds:3,Fs:6,A:9};
function loadPiano(){if(pbLoading||!ac)return;pbLoading=true;loadPianoJs().then(()=>{const SMP=window.TAVI_SMP||{};for(const k in SMP){const m=/^([A-Z]s?)(\d)$/.exec(k);const midi=12*(+m[2]+1)+SNOTE[m[1]];Promise.resolve().then(()=>{const s=atob(SMP[k].split(',')[1]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return ac.decodeAudioData(u.buffer);}).then(buf=>{PB[midi]=buf;}).catch(()=>{});}});}
function pianoVoice(m,vel,dt=0,dest){const ks=Object.keys(PB);if(!ks.length)return null;let best=null,bd=99;for(const k of ks){const d=Math.abs(m-k);if(d<bd){bd=d;best=+k;}}
 const t=ac.currentTime+dt,s=ac.createBufferSource();s.buffer=PB[best];s.playbackRate.value=2**((m-best)/12);const e=ac.createGain();e.gain.setValueAtTime(vel*.9,t);s.connect(e).connect(dest||master);s.start(t);return {e,os:[s]};}
function noteOn(m,vel=.7){const pv=pianoVoice(m,vel);if(pv)return pv;const t=ac.currentTime,f=440*2**((m-69)/12);const o1=ac.createOscillator(),o2=ac.createOscillator();o1.type='triangle';o1.frequency.value=f;o2.type='square';o2.frequency.value=f;const g2=ac.createGain();g2.gain.value=.07;const e=ac.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(vel*.2,t+.005);e.gain.exponentialRampToValueAtTime(vel*.06,t+.35);e.gain.exponentialRampToValueAtTime(.0001,t+2);o1.connect(e);o2.connect(g2).connect(e);e.connect(master);o1.start(t);o2.start(t);o1.stop(t+2.1);o2.stop(t+2.1);return {e,os:[o1,o2]};}
function noteOff(v){if(!v)return;const t=ac.currentTime;try{v.e.gain.cancelScheduledValues(t);v.e.gain.setTargetAtTime(0,t,.07);v.os.forEach(o=>o.stop(t+.4));}catch(e){}}
function tone(f,dt,d,vol,type='square',f2,out=bus){if(!ac)return;const t=ac.currentTime;const o=ac.createOscillator(),e=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t+dt);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dt+d);e.gain.setValueAtTime(0,t+dt);e.gain.linearRampToValueAtTime(vol,t+dt+.004);e.gain.exponentialRampToValueAtTime(.0001,t+dt+d);o.connect(e).connect(out);o.start(t+dt);o.stop(t+dt+d+.05);}
function noise(dt,d,vol,hp=800,out=bus){if(!ac)return;const t=ac.currentTime,n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource();s.buffer=b;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=hp;const e=ac.createGain();e.gain.value=vol;s.connect(f).connect(e).connect(out);s.start(t+dt);}
// B-1069: tapping the story map scenery (drum, bell, trumpet, violin = the cello sprite, guitar, records): one very short, quiet sound in A minor, the map music's key.
// It goes through the sfx bus, so volume and mute apply; a tap while one is still sounding does nothing (no stacking).
let mapSndEnd=0;
function mapVoice(f,dt,d,vol,type,o={}){if(!ac)return;const t=ac.currentTime+dt,osc=ac.createOscillator(),g=ac.createGain();let last=osc;osc.type=type;osc.frequency.value=f;
 if(o.wob){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.wob[0];lg.gain.value=o.wob[1];l.connect(lg).connect(osc.detune);l.start(t);l.stop(t+d+.05);}// vibrato or record wobble, in cents
 if(o.lp){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;osc.connect(fl);last=fl;}
 const a=o.att||.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);if(o.hold)g.gain.setValueAtTime(vol,t+o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 last.connect(g).connect(bus);osc.start(t);osc.stop(t+d+.02);}
function mapSound(kind){if(!ac||opt.mute||ac.currentTime<mapSndEnd)return false;const F=m=>440*2**((m-69)/12);let len=.8;
 if(kind=='drum'){// a soft hand drum: a falling sine plus a dull thump of noise, a second, softer hit after it
  for(const [dt,v] of [[0,.16],[.2,.1]]){mapVoice(F(50)*1.6,dt,.22,v,'sine');mapVoice(F(38),dt,.2,v*.8,'sine');
   const t=ac.currentTime+dt,n=ac.sampleRate*.08|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);
   const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;fl.type='lowpass';fl.frequency.value=500;g.gain.value=v*.5;s.connect(fl).connect(g).connect(bus);s.start(t);}
  len=.5;}
 else if(kind=='bell'){[81,76,79].forEach((m,i)=>{for(const [mul,v] of [[1,.06],[2.76,.02],[5.4,.008]])mapVoice(F(m)*mul,i*.16,.9,v,'sine');});len=1.2;}
 else if(kind=='trumpet'){[[69,0,.14],[72,.16,.14],[76,.32,.4]].forEach(([m,dt,d])=>mapVoice(F(m),dt,d,.07,'sawtooth',{lp:2200,att:.03,hold:d*.6}));len=.9;}
 else if(kind=='cello'){[64,69,72].forEach((m,i)=>mapVoice(F(m),i*.28,.5,.07,'sawtooth',{lp:1500,att:.09,hold:.25,wob:[5.5,9]}));len=1;}
 else if(kind=='guitar'){[45,52,57,60,64].forEach((m,i)=>{mapVoice(F(m),i*.03,.9,.08,'triangle',{lp:2200,att:.003});mapVoice(F(m)*2,i*.03,.35,.025,'sine');});len=1;}
 else if(kind=='rec3'){// a short vinyl snippet: a warm, slightly wobbling little tune under a few crackles
  [[69,0],[72,.15],[76,.3],[72,.45]].forEach(([m,dt])=>mapVoice(F(m),dt,.18,.06,'triangle',{lp:1300,wob:[.7,25]}));
  for(let i=0;i<9;i++)noise(Math.random()*.6,.012,.02,3500);len=.7;}
 else return false;
 mapSndEnd=ac.currentTime+len;return true;}
// sound effects stay high or short so they do not confuse the mic
function sfx(k){if(!ac||inMicStage())return;// B-1049: the mic check stage is silent, the mic must not hear the game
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
 else if(k=='crumble'){[3520,3136,2794,2349,1976].forEach((f,i)=>tone(f,i*.075,.2,.02,'triangle',f*.94));} // B-1018: soft descending melt, quieter than the bloom (.03)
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
