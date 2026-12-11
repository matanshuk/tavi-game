// 27-ai.js (detection): AI chord detection (B-1048): Spotify's Basic Pitch model hears which piano keys sound; it fills the same det fields as the classic detector in 25-mic.js.
// Settings > Detection: Classic / AI (opt.det). The model (tavi-ai.js, ~2.8 MB) loads only when AI is chosen and the mic starts. It runs in a Web Worker so the frame rate is untouched:
// the mic audio (an AudioWorklet tap, 2048-sample blocks) goes straight to the worker, which resamples it to 22050 Hz, keeps the last 2 s (the model's fixed window) and runs the model whenever new audio came in.
// It answers with each key's activity in the last ~60 ms and the time of the latest note onset; aiAnalyse turns that into the chroma, bass and strike that micMatch and the HUD read.
const aiOn=()=>opt.det=='ai',aiActive=()=>aiOn()&&ai.st!='err';// a failed AI load falls back to the classic detector
const AI_LO=.2,AI_EX=.4,AI_CLEAR=.7,AI_STRIKE=.45,AI_BASS=.7;// model activity (0-1): a chord note counts from AI_LO; a note outside the chord at AI_EX, or at AI_CLEAR of the weakest chord note, makes it a different chord (noise lights many keys a little); onsets closer than AI_STRIKE seconds are one strike
const AI_CFG=Object.freeze({thr:MIC_DEF.thr,gate:0,mar:MIC_DEF.mar,snr:1,corr:MIC_ONE});// the mic check's learned settings colour the classic chroma; the model's notes need none
const ai={st:'off',w:null,tap:null,src:null,res:null,lastOn:-1e9,newOn:false,pc:new Float32Array(12),rms:0,ms:0,err:''};
let aiJs=null;const loadAiJs=()=>aiJs||(aiJs=loadScript(BUNDLES.ai));
// the worker's own code (no names from the game: it is turned into text and runs next to TensorFlow.js)
function aiWorker(){
 const N=43844,HOP=256,FR=172,SR=22050,buf=new Float32Array(N);let model=null,busy=false,fresh=0,total=0,sr=48000,carry=0,rms=0;
 const url=b=>URL.createObjectURL(new Blob([b],{type:'application/wasm'}));
 // resample to 22050 Hz: each output sample is the average of the input samples around it (a box filter keeps most aliasing out)
 function push(x){let ss=0;for(let i=0;i<x.length;i++)ss+=x[i]*x[i];rms=Math.sqrt(ss/x.length);const r=sr/SR,out=[];let p=carry;while(p+r/2<x.length){const a=Math.max(0,Math.round(p-r/2)),b=Math.min(x.length-1,Math.floor(p+r/2));let s=0;for(let i=a;i<=b;i++)s+=x[i];out.push(s/(b-a+1));p+=r;}
  carry=p-x.length;const n=Math.min(out.length,N);buf.copyWithin(0,n);buf.set(out.slice(out.length-n),N-n);fresh+=n;total+=n;}
 async function run(){const t0=performance.now(),end=total;fresh=0;const x=tf.tensor(buf,[1,N,1]),[fr,on]=model.execute(x,['Identity_1','Identity_2']);const F=await fr.data(),O=await on.data();x.dispose();fr.dispose();on.dispose();
  const notes=new Float32Array(88);for(let f=FR-5;f<FR;f++)for(let k=0;k<88;k++)if(F[f*88+k]>notes[k])notes[k]=F[f*88+k];// keys sounding in the last 5 frames (~60 ms)
  let onF=-1;for(let f=FR-86;f<FR;f++)for(let k=0;k<88;k++)if(O[f*88+k]>.7)onF=f;// the latest frame with a strike (last ~1 s): a struck chord scores .75-.95, soft or loud; a ringing chord, or its notes settling .2-.35 s after the strike, now and then .3-.55 (that counted twice: PR #18 CI)
  const peak=new Float32Array(notes);if(onF>=0)for(let f=onF;f<FR;f++)for(let k=0;k<88;k++)if(F[f*88+k]>peak[k])peak[k]=F[f*88+k];// each key's strongest since that onset: low keys rise a few frames later
  return {notes,peak,end,rms,onAt:onF<0?-1:end-N+onF*HOP,ms:performance.now()-t0};}
 self.onmessage=async e=>{const m=e.data;
  if(m.init){try{tf.wasm.setWasmPaths({'tfjs-backend-wasm.wasm':url(m.wasm),'tfjs-backend-wasm-simd.wasm':url(m.simd),'tfjs-backend-wasm-threaded-simd.wasm':url(m.simd)});tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT',false);
    await tf.setBackend('wasm');model=await tf.loadGraphModel(tf.io.fromMemory({modelTopology:m.topo,weightSpecs:m.specs,weightData:m.w}));const r=await run();postMessage({ready:1,ms:r.ms});}catch(err){postMessage({err:String(err)});}return;}
  if(m.tap){m.tap.onmessage=self.onmessage;return;}
  if(m.reset){buf.fill(0);fresh=0;rms=0;return;}
  if(m.pcm){sr=m.sr;push(m.pcm);if(!busy){busy=true;setTimeout(loop,0);}}};
 // one model run at a time, on a timer, so the audio blocks that queued up meanwhile are all taken in first (running on each block would fall behind for good)
 async function loop(){if(!model||fresh<512){busy=false;return;}const r=await run();r.sr=SR;postMessage(r,[r.notes.buffer,r.peak.buffer]);busy=true;setTimeout(loop,0);}
}
// the audio thread's tap: 2048-sample blocks straight to the worker through a MessageChannel, so a busy main thread never drops audio
const AI_TAP="class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0;this.port.onmessage=e=>{this.out=e.data;};}process(i){const x=i[0]&&i[0][0];if(x&&this.out){this.b.set(x,this.n);this.n+=x.length;if(this.n>=2048){this.out.postMessage({pcm:this.b,sr:sampleRate},[this.b.buffer]);this.b=new Float32Array(2048);this.n=0;}}return true;}}registerProcessor('tavi-ai-tap',T);";
async function aiBoot(){ai.st='load';ai.err='';
 if(!await loadAiJs()||!window.TAVI_AI){ai.st='err';ai.err='could not load tavi-ai.js';return;}
 const A=window.TAVI_AI,b=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u.buffer;};
 let w;try{w=new Worker(URL.createObjectURL(new Blob([A.lib,'\n(',aiWorker.toString(),')();'],{type:'text/javascript'})));}catch(e){ai.st='err';ai.err=String(e);return;}ai.w=w;
 w.onmessage=e=>{const m=e.data;if(m.err){ai.st='err';ai.err=m.err;console.warn('AI detector:',m.err);return;}if(m.ready){ai.st='ready';ai.ms=m.ms;return;}aiResult(m);};
 w.onerror=e=>{ai.st='err';ai.err=String(e.message||'worker error');};
 const wasm=b(A.wasm),simd=b(A.simd),wt=b(A.w);w.postMessage({init:1,wasm,simd,topo:A.topo,specs:A.specs,w:wt},[wasm,simd,wt]);
 // the tap: an AudioWorklet where there is one, else a ScriptProcessor on the main thread (older browsers)
 const z=ac.createGain();z.gain.value=0;z.connect(ac.destination);// a node only runs while it leads to the speakers; the zero gain keeps it silent
 try{let ok=false;for(const u of [URL.createObjectURL(new Blob([AI_TAP],{type:'text/javascript'})),'data:text/javascript;charset=utf-8,'+encodeURIComponent(AI_TAP)])try{await ac.audioWorklet.addModule(u);ok=true;break;}catch(e){}if(!ok)throw new Error('addModule');// a blob is refused from file://, a data URL there is fine
  const nd=new AudioWorkletNode(ac,'tavi-ai-tap',{numberOfInputs:1,numberOfOutputs:1,channelCount:1});
  const mc2=new MessageChannel();w.postMessage({tap:mc2.port1},[mc2.port1]);nd.port.postMessage(mc2.port2,[mc2.port2]);nd.connect(z);ai.tap=nd;}
 catch(e){console.warn('AI tap: no AudioWorklet,',String(e));const sp=ac.createScriptProcessor(2048,1,1);sp.onaudioprocess=ev=>{if(!ai.src)return;const c=new Float32Array(ev.inputBuffer.getChannelData(0));w.postMessage({pcm:c,sr:ac.sampleRate},[c.buffer]);};sp.connect(z);ai.tap=sp;}
 if(ai.src)ai.src.connect(ai.tap);}
// mic source on: feed the worker (and load it the first time). Called by startMic, and by Settings when Detection changes while the mic is on.
function aiStart(src){if(!src||!ac)return;
 if(ai.src!==src){if(ai.src&&ai.tap)try{ai.src.disconnect(ai.tap);}catch(e){}ai.src=src;if(ai.tap)src.connect(ai.tap);}
 ai.res=null;ai.newOn=false;if(ai.w)ai.w.postMessage({reset:1});
 if(ai.st=='off')aiBoot();}
function aiStop(){if(ai.src&&ai.tap)try{ai.src.disconnect(ai.tap);}catch(e){}ai.src=null;ai.res=null;ai.newOn=false;if(ai.w)ai.w.postMessage({reset:1});}
// Settings changed Detection while the mic is on: switch the feed; the classic detector listens to the room again before it judges
function aiSync(){if(!det.on)return;if(aiOn())aiStart(micSrc);else{aiStop();det.cal=1.2;det.calN=0;det.ready=false;}}
function aiResult(m){ai.res=m;ai.rms=m.rms;ai.ms=ai.ms?ai.ms*.8+m.ms*.2:m.ms;
 if(m.onAt>=0&&(m.onAt-ai.lastOn)/m.sr>AI_STRIKE){ai.lastOn=m.onAt;ai.newOn=true;}
 m.struck=m.onAt>=0&&Math.abs(m.onAt-ai.lastOn)/m.sr<=AI_STRIKE;}// this answer saw the strike that counts (an answer from before the model marked the onset never clears a sign)
// the per-frame step in AI mode (analyse calls it instead of the FFT chroma): ai.pc = how strongly each pitch class sounds (its loudest key), det.bass = the lowest sounding key's pitch class
function aiAnalyse(dt){det.clk+=dt;det.rms=ai.rms;det.flat=0;
 if(ai.st!='ready'||!ai.res){det.ready=false;det.active=false;det.best=null;det.bestSim=0;return;}
 det.ready=true;if(ai.newOn){ai.newOn=false;det.onsetC=det.clk;}
 const n=ai.res.peak,p=ai.pc;p.fill(0);let bass=-1,mx=0;for(let k=0;k<88;k++){const v=n[k];if(v<AI_LO)continue;const pc=(k+21)%12;if(v>p[pc])p[pc]=v;if(v>mx)mx=v;}
 const nw=ai.res.notes;let mw=0;for(let k=0;k<88;k++)if(nw[k]>mw)mw=nw[k];const bn=mw>=AI_LO?nw:n,bm=mw>=AI_LO?mw:mx;
 for(let k=0;k<88&&bass<0;k++)if(bn[k]>=Math.max(AI_LO,bm*AI_BASS))bass=(k+21)%12;// the bass: the lowest key near the strongest, sounding now (right after an inversion's strike the model adds a faint root below it: C3 under C/E)
 det.active=mx>0;det.bass=bass;let nc=0;for(let k=0;k<12;k++){det.raw[k]=p[k];det.chroma[k]=p[k]>=AI_EX?p[k]:0;if(det.chroma[k])nc++;}if(nc<2||!ai.res.struck)det.chroma.fill(0);scoreChroma();if(det.best&&!aiFits(CH[det.best]))det.best=null,det.bestSim=0;}// the chroma (clear notes only, two or more, after a strike) just names the chord on the HUD; aiMatch judges
// the judge in AI mode, like the apps that check the expected notes (B-1048): a new strike, every note of the asked chord sounding, no other note clearly sounding, and the asked bass lowest
function aiMatch(c){return det.active&&det.ready&&det.onsetC>strikeBar&&ai.res.struck&&aiFits(c);}
function aiFits(c){const p=ai.pc;let lo=1,ex=0,clear=0;for(let k=0;k<12;k++)if(c.pcs.includes(k)){lo=Math.min(lo,p[k]);if(p[k]>=AI_EX)clear++;}else ex=Math.max(ex,p[k]);
 if(lo<AI_LO||clear<2||ex>=AI_EX||ex>=lo*AI_CLEAR)return false;// at least two notes of the chord clearly sounding: noise lights keys only faintly
 return c.bass==null||det.bass==c.bass;}
