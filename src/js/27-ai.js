// 27-ai.js (detection): the chord detector (B-1048, B-1053): Spotify's Basic Pitch model hears which piano or guitar notes sound; this file feeds it the mic and turns its answer into the det fields that micMatch and the HUD read.
// It is the only detector. The model (tavi-ai.js, ~3 MB) loads in the background once the menu shows (aiPreload) and runs in a Web Worker so the frame rate is untouched:
// the mic audio (an AudioWorklet tap, 512-sample blocks) goes straight to the worker, which resamples it to 22050 Hz, keeps the last 2 s (the model's fixed window) and runs the model.
// B-1052: the worker spots a strike in the raw audio (energy jump) and runs the model about 55 ms later, so the answer to a strike comes after one run, not after the run that happened to be going; between strikes it
// looks only every 400 ms. It answers with each key's activity (last ~60 ms, and the strongest since the strike's first onset) and the strike's time; aiAnalyse turns that into the chroma, bass and strike that micMatch reads.
const aiOn=()=>true,aiActive=()=>ai.st!='err',aiSync=()=>{};// kept for the menus: there is no other detector and no setting any more
const AI_LO=.25,AI_CL=.4,AI_EX=.4,AI_CLEAR=.7,AI_STRIKE=.45,AI_BASS=.7;// model activity (0-1): a chord note counts from AI_LO and is clear from AI_CL; a note outside the chord at AI_EX, or at AI_CLEAR of the weakest chord note, makes it a different chord (noise lights many keys a little); onsets closer than AI_STRIKE seconds are one strike
// right after a strike (the answer has heard less than AI_EARLY_AGE seconds of it) the notes are still rising: weaker evidence for the chord, compared with what is above the model's floor; an answer that has heard less than AI_MIN_AGE of the strike never counts (a chord with one more note, Cmaj7 for C, still lacks it then: B-1052, never a different chord)
const AI_MIN_AGE=.11,AI_EARLY_AGE=.24,AI_LO_E=.3,AI_CL_E=.45,AI_EX_E=.3,AI_CLEAR_E=.75,AI_FLOOR=.13;// AI_FLOOR: what the model shows for a key that does not sound (.13-.17); early on, the other notes are compared with the chord's weakest note above that floor
// a guitar strum spreads its strings over 10-40 ms each: the chord is judged only after the strum (settle), from each key's strongest since the first string; the sound dies fast, so the notes are counted from lower activity
const AI_G={lo:.22,cl:.3,ex:.5,clear:.65,settle:.3,last:.1,bass:.5,on:.5,exMin:.3};// exMin: a note outside the chord below this is overtone spill, whatever the chord's weakest note shows// on: the onset level that marks a strike (a soft strum scores lower than a struck piano chord, which is .75-.95)
const ai={st:'off',w:null,tap:null,src:null,res:null,lastOn:-1e9,newOn:false,pc:new Float32Array(12),pcl:new Float32Array(12),rms:0,ms:0,err:'',be:'',pendWall:0,strikeWall:0};
let aiJs=null;const loadAiJs=()=>aiJs||(aiJs=loadScript(BUNDLES.ai));
const wallNow=()=>performance.timeOrigin+performance.now();
// the worker's own code (no names from the game: it is turned into text and runs next to TensorFlow.js)
function aiWorker(){
 self.window=self;// TensorFlow.js's browser platform asks for window.setTimeout (the wasm backend never does, the WebGL one polls with it)
 const N=43844,HOP=256,FR=172,SR=22050,buf=new Float32Array(N),WAIT=.12,QUIET_MS=400,ACTIVE_MS=1800;
 let model=null,onThr=.7,busy=false,fresh=0,total=0,sr=48000,carry=0,rms=0,pend=0,activeUntil=0,lastRun=0,lastWall=0,lastTrig=0,hist=[];
 const wall=()=>performance.timeOrigin+performance.now(),url=b=>URL.createObjectURL(new Blob([b],{type:'application/wasm'}));
 // resample to 22050 Hz: each output sample is the average of the input samples around it (a box filter keeps most aliasing out)
 function push(x){let ss=0;for(let i=0;i<x.length;i++)ss+=x[i]*x[i];rms=Math.sqrt(ss/x.length);const r=sr/SR,out=[];let p=carry;while(p+r/2<x.length){const a=Math.max(0,Math.round(p-r/2)),b=Math.min(x.length-1,Math.floor(p+r/2));let s=0;for(let i=a;i<=b;i++)s+=x[i];out.push(s/(b-a+1));p+=r;}
  carry=p-x.length;const n=Math.min(out.length,N);buf.copyWithin(0,n);buf.set(out.slice(out.length-n),N-n);fresh+=n;total+=n;
  // a strike: this block is clearly louder than anything in the 0.3 s before it (the last 30 ms are left out, they are the strike's own rise)
  const now=lastWall=wall();hist.push([now,rms]);while(hist.length&&hist[0][0]<now-320)hist.shift();let ref=0;for(const h of hist)if(h[0]<now-30&&h[1]>ref)ref=h[1];
  if(rms>Math.max(.0003,ref*1.35)&&now-lastTrig>60){lastTrig=now;pend=total+Math.round(WAIT*SR);activeUntil=now+ACTIVE_MS;postMessage({strike:1,wall:now});}}
 const wallOf=s=>lastWall-(total-s)/SR*1000;
 async function exec(mod,sig){const x=tf.tensor(sig,[1,N,1]),[fr,on]=mod.execute(x,['Identity_1','Identity_2']);const F=await fr.data(),O=await on.data();x.dispose();fr.dispose();on.dispose();return {F,O};}
 async function run(){const t0=performance.now(),end=total;fresh=0;const {F,O}=await exec(model,buf);
  const notes=new Float32Array(88);for(let f=FR-5;f<FR;f++)for(let k=0;k<88;k++)if(F[f*88+k]>notes[k])notes[k]=F[f*88+k];// keys sounding in the last 5 frames (~60 ms)
  // the latest strike in the last ~1 s: a struck chord scores .75-.95 on the onset output, soft or loud; a ringing chord, or its notes settling .2-.35 s after the strike, now and then .3-.55 (that counted twice: PR #18 CI).
  // Onsets less than ~0.12 s apart are one strike (a guitar strum, or the model marking a chord on two frames): onS is the first of them, onF the last
  const oh=new Uint8Array(FR);for(let f=FR-86;f<FR;f++)for(let k=0;k<88;k++)if(O[f*88+k]>onThr){oh[f]=1;break;}
  let onF=-1;for(let f=FR-1;f>=FR-86;f--)if(oh[f]){onF=f;break;}let onS=onF;if(onF>=0)for(let f=onF-1;f>=FR-86&&onS-f<=10;f--)if(oh[f])onS=f;
  const peak=new Float32Array(notes);if(onS>=0)for(let f=onS;f<FR;f++)for(let k=0;k<88;k++)if(F[f*88+k]>peak[k])peak[k]=F[f*88+k];// each key's strongest since that onset: low keys rise a few frames later
  const onAt=onS<0?-1:end-N+onS*HOP,onLast=onF<0?-1:end-N+onF*HOP;
  return {notes,peak,end,rms,onAt,onLast,onWall:onAt<0?0:wallOf(onAt),endWall:wallOf(end),ms:performance.now()-t0};}
 // one model run at a time. After a strike it waits until WAIT seconds of the strike's audio are in; while sounds are going on it runs back to back; in silence it looks every QUIET_MS (a strike too soft for the energy jump is still found)
 let sched=false;const kick=()=>{if(!sched){sched=true;setTimeout(()=>{sched=false;look();},0);}};// from a timer, so the audio blocks that queued up during a run are all taken in first (starting a run on each block would fall behind for good)
 function look(){if(busy||!model||fresh<256)return;const now=wall();
  if(pend){if(total<pend)return;pend=0;}else if(now>=activeUntil&&now-lastRun<QUIET_MS)return;go();}
 async function go(){busy=true;let r;try{r=await run();}catch(e){busy=false;postMessage({err:String(e)});return;}lastRun=wall();if(r.onAt>=0)activeUntil=Math.max(activeUntil,lastRun+1000);r.sr=SR;postMessage(r,[r.notes.buffer,r.peak.buffer]);busy=false;kick();}
 async function load(m){return tf.loadGraphModel(tf.io.fromMemory({modelTopology:m.topo,weightSpecs:m.specs,weightData:m.w}));}
 // a test sound for comparing backends: C, E and G with a few overtones, falling off
 function testSig(){const s=new Float32Array(N);for(let i=0;i<N;i++){const t=i/SR,e=Math.exp(-t*1.2);let v=0;for(const f of [261.63,329.63,392,523.25,659.25,784])v+=Math.sin(2*Math.PI*f*t)*(f<500?.12:.05);s[i]=v*e*(t>.4?1:0);}return s;}
 // B-1052: the GPU (WebGL) where there is a real one and it answers the same and faster; else the wasm run stays. m.gl: 0 never, 1 normal (real GPUs only), 2 probe a software one too (tests), 3 use it whatever the time
 async function tryGl(m,ref,wms){
  if(!m.gl||typeof OffscreenCanvas=='undefined')return false;
  try{const g=new OffscreenCanvas(1,1).getContext('webgl2');if(!g)return false;const e=g.getExtension('WEBGL_debug_renderer_info'),rn=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):'';
   if(/swiftshader|llvmpipe|software|basic render/i.test(rn)&&m.gl<2)return false;
   if(!await tf.setBackend('webgl')||tf.getBackend()!='webgl')throw new Error('no webgl backend');
   const gm=await load(m),sig=testSig();await exec(gm,sig);const ts=[];let a;for(let i=0;i<3;i++){const t0=performance.now();a=await exec(gm,sig);ts.push(performance.now()-t0);}ts.sort((x,y)=>x-y);
   let d=0;for(let i=0;i<ref.F.length;i++)d=Math.max(d,Math.abs(ref.F[i]-a.F[i]));
   postMessage({glinfo:{renderer:rn,ms:Math.round(ts[1]),wasm:Math.round(wms),diff:+d.toFixed(4)}});
   if(d<.03&&(ts[1]<wms*.7||m.gl>2)){model=gm;return true;}
   gm.dispose();}catch(e){postMessage({glinfo:{err:String(e).slice(0,160)}});}
  try{await tf.setBackend('wasm');model=await load(m);}catch(e){}return false;}
 self.onmessage=async e=>{const m=e.data;
  if(m.init){try{tf.wasm.setWasmPaths({'tfjs-backend-wasm.wasm':url(m.wasm),'tfjs-backend-wasm-simd.wasm':url(m.simd),'tfjs-backend-wasm-threaded-simd.wasm':url(m.simd)});tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT',false);
    await tf.setBackend('wasm');model=await load(m);const sig=testSig();await exec(model,sig);const t0=performance.now(),ref=await exec(model,sig),wms=performance.now()-t0;// the first run is slow (warm-up), the second is the model's real time
    const gl=await tryGl(m,ref,wms);postMessage({ready:1,ms:gl?0:wms,be:gl?'webgl':'wasm'});}catch(err){postMessage({err:String(err)});}return;}
  if(m.tap){m.tap.onmessage=self.onmessage;return;}
  if(m.cfg){onThr=m.cfg.on;return;}
  if(m.reset){buf.fill(0);fresh=0;rms=0;pend=0;return;}
  if(m.pcm){sr=m.sr;push(m.pcm);kick();}};
}
// the audio thread's tap: 512-sample blocks (~11 ms) straight to the worker through a MessageChannel, so a busy main thread never drops audio
const AI_TAP="class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(512);this.n=0;this.port.onmessage=e=>{this.out=e.data;};}process(i){const x=i[0]&&i[0][0];if(x&&this.out){this.b.set(x,this.n);this.n+=x.length;if(this.n>=512){this.out.postMessage({pcm:this.b,sr:sampleRate},[this.b.buffer]);this.b=new Float32Array(512);this.n=0;}}return true;}}registerProcessor('tavi-ai-tap',T);";
// the model: script, worker, weights. Needs no AudioContext, so it can start when the game opens (aiPreload) and be warm when the first mic run asks
async function aiLoad(){if(ai.st!='off')return;ai.st='load';ai.err='';
 if(!await loadAiJs()||!window.TAVI_AI){ai.st='err';ai.err='could not load tavi-ai.js';aiJs=null;return;}
 const A=window.TAVI_AI,b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer;};
 let w;try{w=new Worker(URL.createObjectURL(new Blob([A.lib,'\n(',aiWorker.toString(),')();'],{type:'text/javascript'})));}catch(e){ai.st='err';ai.err=String(e);return;}ai.w=w;
 w.onmessage=e=>{const m=e.data;if(m.err){ai.st='err';ai.err=m.err;console.warn('detector:',m.err);return;}if(m.ready){ai.st='ready';ai.ms=m.ms;ai.be=m.be;if(ai.tapWanted)aiTap();return;}
  if(m.strike){ai.pendWall=m.wall;return;}if(m.glinfo){ai.glinfo=m.glinfo;return;}aiResult(m);};
 w.onerror=e=>{ai.st='err';ai.err=String(e.message||'worker error');};
 const wasm=b(A.wasm),simd=b(A.simd),wt=b(A.w);w.postMessage({init:1,wasm,simd,topo:A.topo,specs:A.specs,w:wt,gl:window.__forceGl===undefined?(window.TAVI_NOGL?0:1):window.__forceGl},[wasm,simd,wt]);}
// the game opened (or the mic was chosen): get the model ready in the background
function aiPreload(){if(ai.st=='off')aiLoad();}
// the tap: an AudioWorklet where there is one, else a ScriptProcessor on the main thread (older browsers); built once the audio context exists
async function aiTap(){if(ai.tap||ai.tapBusy||!ac||!ai.w)return;ai.tapBusy=true;const w=ai.w;
 const z=ac.createGain();z.gain.value=0;z.connect(ac.destination);// a node only runs while it leads to the speakers; the zero gain keeps it silent
 try{let ok=false;for(const u of [URL.createObjectURL(new Blob([AI_TAP],{type:'text/javascript'})),'data:text/javascript;charset=utf-8,'+encodeURIComponent(AI_TAP)])try{await ac.audioWorklet.addModule(u);ok=true;break;}catch(e){}if(!ok)throw new Error('addModule');// a blob is refused from file://, a data URL there is fine
  const nd=new AudioWorkletNode(ac,'tavi-ai-tap',{numberOfInputs:1,numberOfOutputs:1,channelCount:1});
  const mc2=new MessageChannel();w.postMessage({tap:mc2.port1},[mc2.port1]);nd.port.postMessage(mc2.port2,[mc2.port2]);nd.connect(z);ai.tap=nd;}
 catch(e){console.warn('detector tap: no AudioWorklet,',String(e));const sp=ac.createScriptProcessor(1024,1,1);sp.onaudioprocess=ev=>{if(!ai.src)return;const c=new Float32Array(ev.inputBuffer.getChannelData(0));w.postMessage({pcm:c,sr:ac.sampleRate},[c.buffer]);};sp.connect(z);ai.tap=sp;}
 ai.tapBusy=false;if(ai.src)ai.src.connect(ai.tap);}
// mic source on: feed the worker (and load the model if it is not loading yet). Called by startMic.
function aiStart(src){if(!src||!ac)return;
 if(ai.st=='err'){ai.st='off';ai.w=null;ai.tap=null;aiJs=null;}// a failed load is tried again with the next mic start
 if(ai.src!==src){if(ai.src&&ai.tap)try{ai.src.disconnect(ai.tap);}catch(e){}ai.src=src;if(ai.tap)src.connect(ai.tap);}
 ai.res=null;ai.newOn=false;ai.pendWall=0;ai.tapWanted=true;if(ai.w)ai.w.postMessage({reset:1});
 if(ai.st=='off')aiLoad();else if(ai.st=='ready')aiTap();}
function aiStop(){if(ai.src&&ai.tap)try{ai.src.disconnect(ai.tap);}catch(e){}ai.src=null;ai.res=null;ai.newOn=false;ai.pendWall=0;if(ai.w)ai.w.postMessage({reset:1});}
function aiResult(m){ai.res=m;ai.rms=m.rms;ai.ms=ai.ms?ai.ms*.8+m.ms*.2:m.ms;
 if(m.onAt>=0&&(m.onAt-ai.lastOn)/m.sr>AI_STRIKE){ai.lastOn=m.onAt;ai.newOn=true;ai.strikeWall=m.onWall;}
 m.struck=m.onAt>=0&&Math.abs(m.onAt-ai.lastOn)/m.sr<=AI_STRIKE;// this answer saw the strike that counts (an answer from before the model marked the onset never clears a sign)
 m.age=m.onAt<0?0:(m.end-m.onAt)/m.sr;m.since=m.onLast<0?0:(m.end-m.onLast)/m.sr;// seconds of the strike's sound this answer has heard (from the first onset, from the last)
 if(ai.pendWall&&m.endWall>=ai.pendWall+50)ai.pendWall=0;}// the answer to the strike the worker spotted has arrived
// B-1052 (5): a strike was heard in the mic but the model has not answered yet: the judge waits a moment before it counts a sign as missed
const aiPending=()=>!!ai.pendWall&&wallNow()-ai.pendWall<600;
// seconds since the strike that counts sounded (its sound, not when the model's answer came): a hit is credited to that moment (boss beat, B-1050)
const micAge=()=>ai.strikeWall?Math.min(1.2,Math.max(0,(wallNow()-ai.strikeWall)/1000)):0;
// one line for Settings: how long the model takes for one listen on this device
const aiSpeedText=()=>ai.st=='ready'&&ai.ms?'Listening speed: '+Math.round(ai.ms)+' ms per check'+(ai.be=='webgl'?' (graphics chip)':''):ai.st=='err'?'Listening could not start on this device':'Listening is getting ready';
// the per-frame step (analyse calls it): ai.pc = how strongly each pitch class sounds (its loudest key), det.bass = the lowest sounding key's pitch class
function aiAnalyse(dt){det.clk+=dt;det.rms=ai.rms;det.flat=0;
 if(ai.st!='ready'||!ai.res){det.ready=false;det.active=false;det.best=null;det.bestSim=0;return;}
 if(ai.cfgG!==isGtr()&&ai.w){ai.cfgG=isGtr();ai.w.postMessage({cfg:{on:ai.cfgG?AI_G.on:.7}});}
 det.ready=true;if(ai.newOn){ai.newOn=false;det.onsetC=det.clk;}
 const g=isGtr(),lo=g?AI_G.lo:AI_LO,ex=g?AI_G.cl:AI_CL,n=ai.res.peak,p=ai.pc,pl=ai.pcl;p.fill(0);pl.fill(0);let bass=-1,mx=0;for(let k=0;k<88;k++){const v=n[k];if(v>=AI_CAL_MIN&&v>pl[(k+21)%12])pl[(k+21)%12]=v;if(v<lo)continue;const pc=(k+21)%12;if(v>p[pc])p[pc]=v;if(v>mx)mx=v;}
 const nw=g?n:ai.res.notes;let mw=0;for(let k=0;k<88;k++)if(nw[k]>mw)mw=nw[k];const bn=mw>=lo?nw:n,bm=mw>=lo?mw:mx,br=g?AI_G.bass:AI_BASS;
 for(let k=0;k<88&&bass<0;k++)if(bn[k]>=Math.max(lo,bm*br))bass=(k+21)%12;// the bass: the lowest key near the strongest, sounding now (right after an inversion's strike the model adds a faint root below it: C3 under C/E)
 det.active=mx>0;det.bass=bass;let nc=0;for(let k=0;k<12;k++){det.raw[k]=p[k];det.chroma[k]=p[k]>=ex?p[k]:0;if(det.chroma[k])nc++;}if(nc<3||!ai.res.struck)det.chroma.fill(0);scoreChroma();if(det.best&&!aiFits(CH[det.best]))det.best=null,det.bestSim=0;}// the chroma (clear notes only, three or more, after a strike) just names the chord on the HUD; aiFits judges
// the judge, like the apps that check the expected notes (B-1048): a new strike, every note of the asked chord sounding, no other note clearly sounding, and the asked bass lowest
// B-1070: the perfect 5th of a chord with a 3rd may be missing. Pianists often leave it out of 7th chords, and the model hides a soft 5th as an overtone
// of the root (the 5th is the root's 3rd partial): a real Dm7 (D F A C) was missed because A stayed under AI_LO. Root, 3rd and 7th still decide the chord,
// so no other chord gets in: a wrong 3rd or 7th sounds as an extra note, and a missing root or 3rd still fails. Not when the 5th is the asked bass.
// B-1073: calibration from the mic check. The check records how strongly the model hears each note name of the chords it asks on this piano and mic
// (opt.mic.lev / opt.micG.lev: per pitch class, the weakest level it reached while the asked chord sounded). A note this piano sounds weakly then needs
// only AI_CAL_K of that level (never below AI_CAL_MIN, just above what the model shows for a silent key) to count as part of the chord. Only the chord's
// own notes get the lower bar: extra notes are judged as before, against the weakest chord note actually heard, so a wrong chord still fails.
const AI_CAL_MIN=.18,AI_CAL_K=.8,AI_EX_NO5=.3;
function aiCal(){if(typeof mc!='undefined'&&mc.learning)return null;const r=opt[micKey()];return r&&Array.isArray(r.lev)&&r.lev.length==12?r.lev:null;}
function aiOptFifth(c){const r=c.root,f=(r+7)%12,has=i=>c.pcs.includes((r+i)%12);return has(7)&&(has(3)||has(4))&&c.bass!=f?f:-1;}
function aiFits(c){const r=ai.res,p=ai.pc,g=isGtr();if(!r)return false;
 if(!g&&r.age<AI_MIN_AGE)return false;
 const early=!g&&r.age<AI_EARLY_AGE,LO=g?AI_G.lo:early?AI_LO_E:AI_LO,CL=g?AI_G.cl:early?AI_CL_E:AI_CL,EX=g?AI_G.ex:early?AI_EX_E:AI_EX,RT=g?AI_G.clear:early?AI_CLEAR_E:AI_CLEAR;
 if(g&&(r.age<AI_G.settle||r.since<AI_G.last))return false;// guitar: wait for the strum to finish
 const f5=aiOptFifth(c),cal=aiCal(),pl=ai.pcl;let lo=1,ref=1,ex=0,clear=0,no5=false;
 for(let k=0;k<12;k++){if(!c.pcs.includes(k)){ex=Math.max(ex,p[k]);continue;}
  let v=p[k]>=LO?p[k]:0;if(!v&&cal&&cal[k]!=null){const lk=Math.max(AI_CAL_MIN,Math.min(LO,cal[k]*AI_CAL_K));if(pl[k]>=lk)v=pl[k];}// B-1073: this piano's weak note
  if(k!=f5){if(!v)return false;lo=Math.min(lo,v);}else if(!v)no5=true;if(v)ref=Math.min(ref,v);if(p[k]>=CL)clear++;}
 // ref: the weakest chord note actually heard (a sounding optional 5th included, else Cmaj7 got in for C: B .40 under .7 of C/E once G was skipped)
 if(!g&&no5&&ex>=AI_EX_NO5)return false;// with the 5th not heard there is less to go on, so a stray note must be fainter (Cmaj7 got in for C with a weak G: B at .40)
 if(clear<2||ex>=EX||(g?ex>=AI_G.exMin&&ex>=ref*RT:early?ex-AI_FLOOR>=(ref-AI_FLOOR)*RT:ex>=ref*RT))return false;// at least two notes of the chord clearly sounding: noise lights keys only faintly
 return c.bass==null||det.bass==c.bass;}
