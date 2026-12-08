// 25-mic.js (detection): Microphone chord detection: the chroma analyser, bass note, thresholds and the mic check settings.
// ---------- microphone (chroma) ----------
const det={on:false,ready:false,cal:0,calN:0,chroma:new Float32Array(12),floor:new Float32Array(128),rmsFloor:0,rms:0,rmsAvg:0,onsetT:-9,bass:-1,active:false,best:null,bestSim:0,sims:{}};
let an=null,fft=null,td=null;const sem=new Float32Array(128),sb=new Float32Array(128),cc=new Float32Array(12);
let micStream=null;
function stopMic(){if(!det.on)return;micLost=false;det.on=false;det.ready=false;det.active=false;det.best=null;det.bestSim=0;if(micStream)for(const t of micStream.getTracks())t.stop();micStream=null;an=null;setSession('playback');} // releases the microphone (the browser's recording indicator goes off)
async function startMic(){ensureAudio();if(det.on&&micEnded())stopMic();if(det.on)return;if(!navigator.mediaDevices?.getUserMedia)throw new Error('nomedia');setSession('play-and-record');let st;try{st=micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}catch(e){setSession('playback');throw e;}const src=ac.createMediaStreamSource(st);an=ac.createAnalyser();an.fftSize=16384;an.smoothingTimeConstant=0;an.minDecibels=-120;an.maxDecibels=0;src.connect(an);fft=new Float32Array(an.frequencyBinCount);td=new Float32Array(an.fftSize);det.on=true;det.cal=1.2;det.calN=0;det.ready=false;for(const t of st.getTracks())t.onended=syncSnd;wakeAudio();}
const NOISE_FLAT=.6;// share of semitones that may be lit (0 to 1) before the sound counts as noise, not a chord
function analyse(dt){
 if(!det.on)return;an.getFloatFrequencyData(fft);an.getFloatTimeDomainData(td);
 let ss=0;for(let i=td.length-4096;i<td.length;i++)ss+=td[i]*td[i];det.rms=Math.sqrt(ss/4096);
 const bin=ac.sampleRate/an.fftSize;
 for(let m=36;m<=96;m++){const f=440*2**((m-69)/12),lo=Math.max(1,Math.floor(f*.9715/bin)),hi=Math.ceil(f*1.0293/bin);let mx=0;for(let k=lo;k<=hi;k++){const v=fft[k];if(v>-200){const a=10**(v/20);if(a>mx)mx=a;}}sem[m]=mx;}
 if(det.cal>0){if(det.calN==0){for(let m=36;m<=96;m++)det.floor[m]=sem[m];det.rmsFloor=det.rms;}else{for(let m=36;m<=96;m++)det.floor[m]=Math.min(det.floor[m],sem[m]);det.rmsFloor=Math.min(det.rmsFloor,det.rms);}det.cal-=dt;det.calN++;if(det.cal<=0)det.ready=true;return;}
 for(let m=36;m<=96;m++){const f=det.floor[m];det.floor[m]=sem[m]<f?f+(sem[m]-f)*.2:f*(1+.04*dt);}
 det.rmsFloor=det.rms<det.rmsFloor?det.rmsFloor+(det.rms-det.rmsFloor)*.2:det.rmsFloor*(1+.04*dt);
 if(det.rms>det.rmsAvg*1.7&&det.rms>Math.max(.004,det.rmsFloor*3))det.onsetT=T;
 det.rmsAvg+=(det.rms-det.rmsAvg)*.15;
 for(let m=36;m<=96;m++)sb[m]=Math.max(0,sem[m]-det.floor[m]*2.2);
 det.bass=bassPc();
 cc.fill(0);let tot=0;
 for(let m=40;m<=92;m++){let v=sb[m]-.4*sb[m-12]-.35*sb[m-19]-.15*sb[m-24];if(v<=0)continue;v=Math.sqrt(v)*(m<45?.5:m>84?.5:1);cc[m%12]+=v;tot+=v;}
 // broadband noise (a clap, a fan, rain) lights up almost every semitone; a chord lights up only its notes and their overtones
 {let mx=0;for(let m=40;m<=92;m++)if(sb[m]>mx)mx=sb[m];let c=0;if(mx>0)for(let m=40;m<=92;m++)if(sb[m]>.2*mx)c++;det.flat=c/53;}
 const gate=det.rms>Math.max(micCfg().gate,det.rmsFloor*2.5)&&tot>0&&det.flat<NOISE_FLAT;
 if(gate)for(let k=0;k<12;k++)cc[k]/=tot;
 for(let k=0;k<12;k++)det.chroma[k]+=((gate?cc[k]:0)-det.chroma[k])*(gate?.55:.25);
 det.active=gate;let n=0;for(let k=0;k<12;k++)n+=det.chroma[k]**2;n=Math.sqrt(n);det.best=null;det.bestSim=0;
 if(n>1e-4&&gate){for(const nm in TPL){const t=TPL[nm];let d=0;for(let k=0;k<12;k++)d+=t[k]*det.chroma[k];d/=n;det.sims[nm]=d;const dd=d-(EXT_RE.test(nm)?.12:PEN.has(nm)?.04:0);if(dd>det.bestSim){det.bestSim=dd;det.best=nm;}}}else for(const nm in TPL)det.sims[nm]=0;
}
// lowest strong pitch (MIDI 36-66, from sb): its pitch class is the bass of the chord, or -1. The chroma has no octave, so this is how an inversion (C/E) is told from the root position.
function bassPc(){let mx=0;for(let m=36;m<=66;m++)if(sb[m]>mx)mx=sb[m];if(mx<=0)return -1;for(let m=36;m<=66;m++)if(sb[m]>=.3*mx&&sb[m]>=sb[m-1]&&sb[m]>=sb[m+1])return m%12;return -1;}
// Per-player mic settings from the mic check (opt.mic). No check done: the defaults. Always clamped, so a bad check can't make wrong chords pass:
// thr (chord similarity) never above the default and not below .68 (wrong chords score about .6); gate (quietest sound counted) .0025 to .02.
const MIC_DEF={thr:.74,gate:.0025},MIC_LIM={thr:[.68,.74],gate:[.0025,.02]};
function micCfg(){const m=opt.mic||{},c=(v,l,d)=>typeof v=='number'&&isFinite(v)?Math.min(l[1],Math.max(l[0],v)):d;return {thr:c(m.thr,MIC_LIM.thr,MIC_DEF.thr),gate:c(m.gate,MIC_LIM.gate,MIC_DEF.gate)};}
function micFit(takes,quiet){const ok=takes.filter(t=>t.yes&&t.peak>=.6),c=(v,l)=>Math.min(l[1],Math.max(l[0],v));
 return {thr:ok.length?c(Math.min(...ok.map(t=>t.peak))-.08,MIC_LIM.thr):MIC_DEF.thr,gate:quiet>0?c(quiet*1.5,MIC_LIM.gate):MIC_DEF.gate};}
function micMatch(c){if(!det.active||!det.ready)return false;const s=det.sims[c.key]||0;if(s<micCfg().thr)return false;if(c.bass!=null)return det.bass==c.bass;for(const o in det.sims){if(o==c.key||(PEN.has(o)&&!PEN.has(c.key)))continue;if(det.sims[o]>s+.025)return false;}return true;}

// ---------- mic check (settings): a few takes, the player confirms each, then thr/gate are fitted and saved ----------
const MC_STEPS=[['C','Play a C chord (C, E and G).'],['G7','Play a G7 chord (G, B, D and F).'],['C/E','Play C with E as the lowest note.'],['C','Play a C chord softly.'],['C','Play a C chord loudly.'],[null,'Stay quiet for 3 seconds.']];
const MC_LISTEN=1500,MC_QUIET=3000;
const mc={state:'idle',i:0,takes:[],quiet:0,cur:null,t0:0,iv:0,render:null,
 async start(){mc.ownMic=!det.on;mc.takes=[];mc.quiet=0;mc.i=0;mc.state='calib';mc.cur=null;mc.render&&mc.render();
  try{await startMic();}catch(e){mc.err=e;mc.state='error';mc.release();mc.render&&mc.render();return;}
  clearInterval(mc.iv);mc.iv=setInterval(mc.tick,50);},
 next(){mc.i++;mc.cur=null;mc.state='wait';if(mc.i>=MC_STEPS.length){mc.finish();return;}if(!MC_STEPS[mc.i][0]){mc.state='quiet';mc.t0=performance.now();mc.cur={rms:0};}mc.render&&mc.render();},
 tick(){const now=performance.now(),st=MC_STEPS[mc.i];
  if(mc.state=='calib'&&det.ready){mc.i=-1;mc.next();return;}
  if(mc.state=='wait'&&det.active){mc.state='listen';mc.t0=now;mc.cur={ask:st[0],peak:0,best:{}};}
  if(mc.state=='listen'){const c=mc.cur;if(det.active){c.peak=Math.max(c.peak,det.sims[CH[c.ask].key]||0);if(det.best)c.best[det.best]=(c.best[det.best]||0)+1;}
   if(now-mc.t0>MC_LISTEN){const b=Object.keys(c.best).sort((x,y)=>c.best[y]-c.best[x])[0];c.heard=b||'nothing clear';mc.state='confirm';mc.render&&mc.render();}}
  if(mc.state=='quiet'){mc.cur.rms=Math.max(mc.cur.rms,det.rms);if(now-mc.t0>MC_QUIET){mc.quiet=mc.cur.rms;mc.next();}}},
 answer(yes){if(mc.state!='confirm')return;const c=mc.cur;mc.takes.push({ask:c.ask,yes:!!yes,peak:+c.peak.toFixed(3),heard:c.heard});mc.next();},
 // the check turns the mic off again when it ends, unless a run with the mic is going
 release(){clearInterval(mc.iv);if(mc.ownMic&&!(playing()&&inputNow=='mic'))stopMic();mc.ownMic=false;},
 leave(){if(mc.state!='idle')mc.cancel();},
 finish(){mc.release();const f=micFit(mc.takes,mc.quiet);opt.mic={thr:+f.thr.toFixed(3),gate:+f.gate.toFixed(4),takes:mc.takes,quiet:+mc.quiet.toFixed(4)};saveOpt();mc.state='done';mc.render&&mc.render();},
 cancel(){mc.release();mc.state='idle';mc.render&&mc.render();},
 reset(){mc.release();delete opt.mic;saveOpt();mc.state='idle';mc.render&&mc.render();}};

