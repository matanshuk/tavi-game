// 25-mic.js (detection): Microphone chord detection: the chroma analyser, bass note, thresholds and the mic check settings.
// ---------- microphone (chroma) ----------
const det={on:false,ready:false,cal:0,calN:0,chroma:new Float32Array(12),floor:new Float32Array(128),rmsFloor:0,rms:0,rmsAvg:0,onsetC:-9,gateC:-9,clk:0,eh:[],raw:new Float32Array(12),bass:-1,active:false,best:null,bestSim:0,sims:{}};
let an=null,fft=null,td=null;const sem=new Float32Array(128),sb=new Float32Array(128),cc=new Float32Array(12);
let micStream=null,micSrc=null,strikeBar=-10;// strikeBar: a chord counts only if it was struck after this time (det.clk, seconds of listening) (B-43: every sign needs its own strike)
const ONSET_JUMP=1.4;// a strike: the short-window level jumps this much above everything of the last .3 s (B-43). A chord must also be micCfg().snr times above the room's level (B-29, learned by the mic check)
function stopMic(){if(!det.on)return;micLost=false;det.on=false;det.ready=false;det.active=false;det.best=null;det.bestSim=0;if(micStream)for(const t of micStream.getTracks())t.stop();micStream=null;an=null;micSrc=null;aiStop();setSession('playback');} // releases the microphone (the browser's recording indicator goes off)
async function startMic(){ensureAudio();if(det.on&&micEnded())stopMic();if(det.on)return;if(!navigator.mediaDevices?.getUserMedia)throw new Error('nomedia');setSession('play-and-record');let st;try{st=micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}catch(e){setSession('playback');throw e;}const src=micSrc=ac.createMediaStreamSource(st);an=ac.createAnalyser();an.fftSize=16384;an.smoothingTimeConstant=0;an.minDecibels=-120;an.maxDecibels=0;src.connect(an);fft=new Float32Array(an.frequencyBinCount);td=new Float32Array(an.fftSize);det.on=true;det.cal=1.2;det.calN=0;det.ready=false;for(const t of st.getTracks())t.onended=syncSnd;if(aiOn())aiStart(src);wakeAudio();}
const NOISE_FLAT=.6;// share of semitones that may be lit (0 to 1) before the sound counts as noise, not a chord
// B-1021: a guitar in front of the mic (opt.play=='guitar', Settings next to the input choice). Piano mode (PNO) is exactly the detector above; it never reads GTR.
// Guitar: strong overtones and doubled notes (an open C has two Cs and two Es), so the harmonic subtraction takes nothing from the octave; strings arrive 10-40 ms apart, so the chroma settles slower and a match
// waits for the strum to finish (settle, seconds after the last strike); the sound dies fast, so the last chord is held a little after it falls under the gate (hold); the low E string (MIDI 40) is a real note.
// sub = [semitones below, weight]: how much of the sound that many semitones lower (its overtone) is taken away. The weights were fitted on synthesized strums (tests/browser/detectGuitar.js).
const GTR={sub:[[19,.1],[28,.8],[31,.4],[34,.6],[38,.4]],lowW:.5,rate:.4,settle:.15,hold:.3,bassMin:.08,penRival:true};
const PNO={sub:[[12,.4],[19,.35],[24,.15]],lowW:.5,rate:.55,settle:0,hold:0,penRival:false};
const isGtr=()=>opt.play=='guitar',MD=()=>isGtr()?GTR:PNO,micKey=()=>isGtr()?'micG':'mic';// micG: the guitar's own mic check result, so the piano's is untouched
function analyse(dt){
 if(!det.on)return;if(aiActive()){aiAnalyse(dt);return;}an.getFloatFrequencyData(fft);an.getFloatTimeDomainData(td);
 let ss=0;for(let i=td.length-4096;i<td.length;i++)ss+=td[i]*td[i];det.rms=Math.sqrt(ss/4096);
 const bin=ac.sampleRate/an.fftSize;
 for(let m=36;m<=96;m++){const f=440*2**((m-69)/12),lo=Math.max(1,Math.floor(f*.9715/bin)),hi=Math.ceil(f*1.0293/bin);let mx=0;for(let k=lo;k<=hi;k++){const v=fft[k];if(v>-200){const a=10**(v/20);if(a>mx)mx=a;}}sem[m]=mx;}
 if(det.cal>0){if(det.calN==0){for(let m=36;m<=96;m++)det.floor[m]=sem[m];det.rmsFloor=det.rms;}else{for(let m=36;m<=96;m++)det.floor[m]=Math.min(det.floor[m],sem[m]);det.rmsFloor=Math.min(det.rmsFloor,det.rms);}det.cal-=dt;det.calN++;if(det.cal<=0)det.ready=true;return;}
 for(let m=36;m<=96;m++){const f=det.floor[m];det.floor[m]=sem[m]<f?f+(sem[m]-f)*.2:f*(1+.04*dt);}
 det.rmsFloor=det.rms<det.rmsFloor?det.rmsFloor+(det.rms-det.rmsFloor)*.2:det.rmsFloor*(1+.04*dt);
 // a strike (B-43): the level of the last 1024 samples (about 20 ms) jumps above everything heard in the .3 s before, however soft the chord and even while another chord still rings
 {let s1=0;for(let i=td.length-1024;i<td.length;i++)s1+=td[i]*td[i];const e1=Math.sqrt(s1/1024);det.clk+=dt;det.eh.push([det.clk,e1]);while(det.eh.length&&det.eh[0][0]<det.clk-.3)det.eh.shift();
  let ref=0;for(const h of det.eh)if(h[0]<det.clk-.04&&h[1]>ref)ref=h[1];if(e1>ref*ONSET_JUMP&&e1>Math.max(MIC_LIM.gate[0],det.rmsFloor*2))det.onsetC=det.clk;}
 for(let m=36;m<=96;m++)sb[m]=Math.max(0,sem[m]-det.floor[m]*2.2);
 const md=MD();
 cc.fill(0);let tot=0;
 for(let m=40;m<=92;m++){let v=sb[m];for(const [o,w] of md.sub)v-=w*sb[m-o];if(v<=0)continue;v=Math.sqrt(v)*(m<45?md.lowW:m>84?.5:1);cc[m%12]+=v;tot+=v;}
 // broadband noise (a clap, a fan, rain) lights up almost every semitone; a chord lights up only its notes and their overtones
 {let mx=0;for(let m=40;m<=92;m++)if(sb[m]>mx)mx=sb[m];let c=0;if(mx>0)for(let m=40;m<=92;m++)if(sb[m]>.2*mx)c++;det.flat=c/53;}
 const cfg=micCfg(),gate=det.rms>Math.max(cfg.gate,det.rmsFloor*cfg.snr)&&tot>0&&det.flat<NOISE_FLAT;
 if(gate)for(let k=0;k<12;k++)cc[k]/=tot;
 // guitar: for a moment after the sound drops under the gate, keep the chord (and its bass) that was just heard
 if(gate)det.gateC=det.clk;const held=!gate&&md.hold>0&&det.clk-det.gateC<md.hold,bp=bassPc();if(bp>=0||!held)det.bass=bp;
 if(!held)for(let k=0;k<12;k++)det.raw[k]+=((gate?cc[k]:0)-det.raw[k])*(gate?md.rate:.25);
 det.active=gate||held;const corr=cfg.corr;for(let k=0;k<12;k++)det.chroma[k]=det.raw[k]*corr[k];scoreChroma();
}
// the chord templates against det.chroma: det.sims, det.best and det.bestSim (the classic detector above and the AI one in 27-ai.js)
function scoreChroma(){let n=0;for(let k=0;k<12;k++)n+=det.chroma[k]**2;n=Math.sqrt(n);det.best=null;det.bestSim=0;
 if(n>1e-4&&det.active){for(const nm in TPL){const t=TPL[nm];let d=0;for(let k=0;k<12;k++)d+=t[k]*det.chroma[k];d/=n;det.sims[nm]=d;const dd=d-(EXT_RE.test(nm)?.12:PEN.has(nm)?.04:0);if(dd>det.bestSim){det.bestSim=dd;det.best=nm;}}}else for(const nm in TPL)det.sims[nm]=0;
}
// lowest strong pitch (MIDI 36-66, from sb): its pitch class is the bass of the chord, or -1. The chroma has no octave, so this is how an inversion (C/E) is told from the root position.
function bassPc(){if(isGtr())return bassPcGuitar();let mx=0;for(let m=36;m<=66;m++)if(sb[m]>mx)mx=sb[m];if(mx<=0)return -1;for(let m=36;m<=66;m++)if(sb[m]>=.3*mx&&sb[m]>=sb[m-1]&&sb[m]>=sb[m+1])return m%12;return -1;}
// Guitar bass: below E3 the semitone bins of sb are too coarse (the FFT window is about 9 Hz wide, a semitone at 100 Hz only 6 Hz), so F#2 and A2 look like one plateau. Look at the raw FFT bins instead:
// the lowest real peak (at least bassMin of the strongest, floor taken off), its pitch refined by a parabola through the three bins around it. Only slash chords ask for it.
function bassPcGuitar(){const bin=ac.sampleRate/an.fftSize,k0=Math.ceil(78/bin),k1=Math.floor(400/bin),v=new Float32Array(k1+2);let mx=0;
 for(let k=k0-1;k<=k1+1;k++){const a=fft[k]>-200?10**(fft[k]/20):0,mm=Math.round(69+12*Math.log2(k*bin/440)),x=Math.max(0,a-(mm>=36&&mm<=70?det.floor[mm]*2.2:0));v[k]=x;if(k>=k0&&k<=k1&&x>mx)mx=x;}
 if(mx<=0)return -1;for(let k=k0;k<=k1;k++)if(v[k]>=GTR.bassMin*mx&&v[k]>=v[k-1]&&v[k]>v[k+1]){const l=v[k-1],c=v[k],r=v[k+1],d=l-2*c+r?.5*(l-r)/(l-2*c+r):0;return ((Math.round(69+12*Math.log2((k+d)*bin/440))%12)+12)%12;}return -1;}
// Per-player mic settings from the mic check (opt.mic). No check done: the defaults. Always clamped, so a bad check can't make wrong chords pass:
// thr (chord similarity) never above the default and not below .68 (wrong chords score about .6); gate (quietest sound counted, on top of "SNR times the room level"; default .0004) .0001 to .02;
// mar (how far a rival chord may score above the asked one) .02 to .03; snr (how many times above the room's level a chord must be) 1.5 to 2.5; corr (a per-note gain for how this piano, speaker and mic colour the sound) .4 to 2.5.
const MIC_DEF={thr:.74,gate:.0004,mar:.025,snr:2.5},MIC_LIM={thr:[.68,.74],gate:[.0001,.02],mar:[.02,.03],snr:[1.5,2.5],corr:[.4,2.5]},MIC_ONE=Object.freeze(Array(12).fill(1));
// while the mic check learns it listens with the most sensitive limits, so even a very quiet piano can be heard and measured
const MC_CFG=Object.freeze({thr:MIC_DEF.thr,gate:MIC_LIM.gate[0],mar:MIC_DEF.mar,snr:MIC_LIM.snr[0],corr:MIC_ONE});
function micCfg(m){if(!m&&aiActive())return AI_CFG;if(!m&&mc.learning)return MC_CFG;m=m||opt[micKey()];if(!m)return {thr:MIC_DEF.thr,gate:MIC_DEF.gate,mar:MIC_DEF.mar,snr:MIC_DEF.snr,corr:MIC_ONE};const c=(v,l,d)=>typeof v=='number'&&isFinite(v)?Math.min(l[1],Math.max(l[0],v)):d;
 return {thr:c(m.thr,MIC_LIM.thr,MIC_DEF.thr),gate:c(m.gate,MIC_LIM.gate,MIC_DEF.gate),mar:c(m.mar,MIC_LIM.mar,MIC_DEF.mar),snr:c(m.snr,MIC_LIM.snr,MIC_DEF.snr),corr:Array.isArray(m.corr)&&m.corr.length==12?m.corr.map(v=>c(v,MIC_LIM.corr,1)):MIC_ONE};}
const penOf=nm=>EXT_RE.test(nm)?.12:PEN.has(nm)?.04:0;// the HUD's penalty for a coloured chord name
// what a smoothed chroma (12 values summing to 1) sounds like under a setting: the best chord, its similarity, the asked chord's similarity and its strongest rival (the HUD / micMatch rules)
function micHear(raw,corr,askKey,gtr=isGtr()){let n=0;const v=raw.map((x,k)=>x*corr[k]);for(const x of v)n+=x*x;n=Math.sqrt(n);let best=null,bs=0,own=0,riv=0;if(n<1e-4)return {best,sim:0,own,riv};
 for(const nm in TPL){const t=TPL[nm];let d=0;for(let k=0;k<12;k++)d+=t[k]*v[k];d/=n;if(nm==askKey)own=d;else{const dr=gtr?d-penOf(nm)+penOf(askKey):d;if((gtr||!(PEN.has(nm)&&!PEN.has(askKey)))&&dr>riv)riv=dr;}const dd=d-(EXT_RE.test(nm)?.12:PEN.has(nm)?.04:0);if(dd>bs){bs=dd;best=nm;}}return {best,sim:bs,own,riv};}
// Learns from the mic check: takes = [{ask, soft, raw (12), rms, ok}], quiet = loudest level of the silent step.
// (1) corr: for every note, how strong it came out against what the asked chord's template expects, averaged over the chords that contain it (geometric mean), inverted;
// (2) thr and mar from how well the chords separate from their nearest rival; (3) gate from the softest real chord and the room.
// The note correction is kept only if it makes the takes clearer without making any take's rival closer, and no wrong chord gets near the threshold.
function micFit(takes,quiet){const good=(takes||[]).filter(t=>t&&t.ok!==false&&Array.isArray(t.raw)&&t.raw.length==12&&CH[t.ask]);if(!good.length)return {thr:MIC_DEF.thr,gate:MIC_DEF.gate,mar:MIC_DEF.mar,snr:MIC_DEF.snr,corr:null};
 const cl=(v,l)=>Math.min(l[1],Math.max(l[0],v)),lg=new Float32Array(12),cn=new Float32Array(12);
 for(const t of good){const T_=TPL[CH[t.ask].key];let rt=0,tt=0;for(let k=0;k<12;k++){rt+=t.raw[k]*T_[k];tt+=T_[k]*T_[k];}const sc=rt/tt;if(!(sc>0))continue;for(let k=0;k<12;k++)if(T_[k]>.25&&t.raw[k]>1e-4){lg[k]+=Math.log(t.raw[k]/(sc*T_[k]));cn[k]++;}}
 let cor=Array(12).fill(1),m0=0,mc0=0;for(let k=0;k<12;k++)if(cn[k]){cor[k]=Math.exp(-lg[k]/cn[k]);m0+=Math.log(cor[k]);mc0++;}
 if(mc0){const g=Math.exp(m0/mc0);cor=cor.map(v=>cl(v/g,MIC_LIM.corr));}
 const stat=cr=>{const gaps=[],owns=[];let riv=0;for(const t of good){const h=micHear(t.raw,cr,CH[t.ask].key);gaps.push(h.own-h.riv);owns.push(h.own);riv=Math.max(riv,h.riv);}return {gaps,owns,riv};};
 const a=stat(MIC_ONE),b=stat(cor),avg=x=>x.reduce((p,q)=>p+q,0)/x.length;
 const useCorr=avg(b.owns)>avg(a.owns)+.01&&b.gaps.every((g,i)=>g>=a.gaps[i]-.03)&&b.riv<=.66;
 const st=useCorr?b:a,okOwn=st.owns.filter(v=>v>=.6),thr=okOwn.length?cl(Math.min(...okOwn)-.08,MIC_LIM.thr):MIC_DEF.thr;
 const mg=Math.min(...st.gaps),mar=mg>=.08?.02:mg<.03?.03:MIC_DEF.mar;
 const soft=Math.min(...good.map(t=>t.rms||1)),gate=cl(Math.min(Math.max((quiet||0)*1.2,MIC_LIM.gate[0]),Math.max(soft*.3,MIC_LIM.gate[0])),MIC_LIM.gate);
 // snr: a chord only has to stand out of the room as much as this player's softest real chord does (never stricter than the default)
 const snr=quiet>0?cl(soft/quiet*.6,MIC_LIM.snr):MIC_DEF.snr;
 return {thr:Math.max(thr,Math.min(MIC_DEF.thr,st.riv+.04)),gate,mar,snr,corr:useCorr?cor:null};}
function micMatch(c){if(aiActive())return aiMatch(c);if(!det.active||!det.ready||det.onsetC<=strikeBar)return false;const g=micCfg(),s=det.sims[c.key]||0;if(s<g.thr)return false;
 if(isGtr()&&det.clk-det.onsetC<GTR.settle)return false;// guitar: let the strum finish first
 if(c.bass!=null)return det.bass==c.bass;
 // piano: a plain chord asked, a coloured one heard (Dsus4 for D) still counts. Guitar (penRival): every near chord is compared with the same small penalty the HUD name uses, so Dsus4 is not a D
 const gt=isGtr();for(const o in det.sims){if(o==c.key||(!gt&&PEN.has(o)&&!PEN.has(c.key)))continue;if(gt?det.sims[o]-penOf(o)>s-penOf(c.key)+g.mar:det.sims[o]>s+g.mar)return false;}return true;}

// ---------- mic check (settings): the game asks for chords, so it knows what each take is; it learns this piano and microphone from them (B-30) ----------
const MC_STEPS=[['C','Play C major (C, E, G).'],['Am','Play A minor (A, C, E).'],['F','Play F major (F, A, C).'],['G','Play G major (G, B, D).'],['E','Play E major (E, G#, B).'],['Bb','Play B-flat major (Bb, D, F).'],['F#m','Play F-sharp minor (F#, A, C#).'],['Eb','Play E-flat major (Eb, G, Bb).'],
 ['C','Now C major again, softly.',1],['G','Now G major, softly.',1],['Am','Now A minor, softly.',1],[null,'Stay quiet for 3 seconds.']];
// guitar: open shapes a beginner knows (fingering after the chord), strummed once each; the same chords the piano check uses where they have an open shape
const MC_STEPS_G=[['C','Strum an open C chord (x32010).'],['Am','Strum an open A minor (x02210).'],['G','Strum an open G chord (320003).'],['Em','Strum an open E minor (022000).'],['D','Strum an open D chord (xx0232).'],['E','Strum an open E chord (022100).'],['A','Strum an open A chord (x02220).'],['Dm','Strum an open D minor (xx0231).'],
 ['C','Now C again, strum it softly.',1],['G','Now G, strum it softly.',1],['Am','Now A minor, strum it softly.',1],[null,'Stay quiet for 3 seconds.']];
const mcSteps=()=>mc.steps||MC_STEPS;
const MC_LISTEN=1500,MC_SKIP=350,MC_QUIET=3000,MC_OWN=.45,MC_RIV=.1,MC_TRIES=3,MC_TESTS=6;// listen window and the attack part skipped; a take counts if it looks like the asked chord (similarity at least MC_OWN and not more than MC_RIV below its closest rival chord), otherwise the player is asked again; tries per chord; plays in the free test
const mc={learning:false,state:'idle',i:0,takes:[],quiet:0,cur:null,t0:0,iv:0,render:null,box:null,msg:'',tries:0,tests:[],armC:0,
 // B-1049: the mic check is a stage you play (micStage in 80-flow.js builds the run and starts the mic); start only asks for it. begin runs once the stage exists: signs wait for each chord, the steps below drive them.
 start(){return micStage();},
 begin(){mc.steps=isGtr()?MC_STEPS_G:MC_STEPS;mc.learning=true;mc.ownMic=false;mc.takes=[];mc.quiet=0;mc.i=0;mc.tests=[];mc.msg='';mc.state='calib';mc.cur=null;mc.tries=0;mc.render&&mc.render();
  clearInterval(mc.iv);mc.iv=setInterval(mc.tick,50);},
 next(){mc.i++;mc.cur=null;mc.tries=0;mc.msg='';mc.state='wait';mc.armC=det.clk;if(mc.i>=mcSteps().length){mc.fit();return;}if(!mcSteps()[mc.i][0]){mc.state='quiet';mc.t0=performance.now();mc.cur={rms:0};}mc.render&&mc.render();},
 tick(){const now=performance.now(),st=mcSteps()[mc.i];
  if(G.paused||mc.state=='done'||mc.state=='idle'){if(G.paused&&mc.state=='listen'){mc.state='wait';mc.cur=null;mc.armC=det.clk;mc.render&&mc.render();}else if(G.paused&&mc.state=='quiet'){mc.t0=now;mc.cur={rms:0};}return;}// paused: a take in progress starts over
  if(mc.state=='calib'&&det.ready){mc.i=-1;mc.next();return;}
  if(mc.state=='wait'&&det.active&&det.onsetC>mc.armC){mc.state='listen';mc.t0=now;mc.cur={ask:st[0],soft:!!st[2],rms:0,sum:Array(12).fill(0),n:0};mc.render&&mc.render();}
  if(mc.state=='listen'){const c=mc.cur;c.rms=Math.max(c.rms,det.rms);if(det.active&&now-mc.t0>MC_SKIP){for(let k=0;k<12;k++)c.sum[k]+=det.raw[k];c.n++;c.lv=(c.lv||0)+det.rms;}
   if(now-mc.t0>MC_LISTEN)mc.take();}
  if(mc.state=='quiet'){const c=mc.cur;if(now-mc.t0>1000){c.sum=(c.sum||0)+det.rms;c.n=(c.n||0)+1;}if(now-mc.t0>MC_QUIET){mc.quiet=c.n?c.sum/c.n:c.rms;mc.next();}else c.rms=Math.max(c.rms,det.rms);}},// the room level: the average after the first second (a chord's last ring-out doesn't count)
 // a chord step ended: keep the take if the sound sat on the asked chord's notes, otherwise ask again
 take(){const c=mc.cur,raw=c.n>=4?c.sum.map(v=>v/c.n):null,h=raw&&micHear(raw,MIC_ONE,CH[c.ask].key);
  if(raw&&h.own>=MC_OWN&&h.own>=h.riv-MC_RIV){mc.takes.push({ask:c.ask,soft:c.soft,raw:raw.map(v=>+v.toFixed(3)),rms:+c.rms.toFixed(4),heard:h.best||'',sim:+h.sim.toFixed(3),own:+h.own.toFixed(3),ok:true});micSign('ok');mc.next();return;}
  if(++mc.tries>=MC_TRIES){mc.takes.push({ask:c.ask,soft:c.soft,raw:raw?raw.map(v=>+v.toFixed(3)):null,rms:+c.rms.toFixed(4),heard:'',sim:0,own:0,ok:false});micSign('skip');mc.next();return;}
  mc.msg=raw?'That did not sound like '+CH[c.ask].name+'. Try again.':'I did not hear that. Try again.';mc.state='wait';mc.armC=det.clk;mc.cur=null;mc.render&&mc.render();},
 // Skip: this chord (or the quiet step) is left out; the settings are fitted from the chords that were heard
 skip(){const st=mcSteps()[mc.i];if(!mc.learning||!st)return;
  if(mc.state=='quiet'){mc.quiet=0;mc.next();return;}
  if(mc.state!='wait'&&mc.state!='listen')return;
  mc.takes.push({ask:st[0],soft:!!st[2],raw:null,rms:0,heard:'',sim:0,own:0,ok:false,skipped:true});micSign('skip');mc.next();},
 // the fit is saved, the stage ends on its result panel (80-flow.js)
 fit(){const f=micFit(mc.takes,mc.quiet);opt[micKey()]={thr:+f.thr.toFixed(3),gate:+f.gate.toFixed(4),mar:+f.mar.toFixed(3),snr:+f.snr.toFixed(2),...(f.corr?{corr:f.corr.map(v=>+v.toFixed(3))}:{}),quiet:+mc.quiet.toFixed(4),floor:+det.rmsFloor.toFixed(4),takes:mc.takes};saveOpt();mc.learning=false;mc.state='done';clearInterval(mc.iv);micStageEnd();},
 // numbers only, no audio: for sending to Bar and Matan (B-31)
 json(){const o=opt[micKey()]||{};return JSON.stringify({v:1,app:'tavi-mic',inst:isGtr()?'guitar':'piano',when:new Date().toISOString(),ua:(navigator.userAgent||'').slice(0,160),sr:ac?ac.sampleRate:0,cfg:o.thr?{thr:o.thr,gate:o.gate,mar:o.mar,snr:o.snr,corr:o.corr||null}:null,quiet:o.quiet||0,floor:o.floor||0,takes:(o.takes||[]).map(t=>({ask:t.ask,soft:!!t.soft,ok:t.ok!==false,rms:t.rms,heard:t.heard,sim:t.sim,own:t.own,raw:t.raw})),free:o.free||mc.tests||[]});},
 async copy(){const t=mc.json();let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch(e){}
  if(!ok){const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-999px;top:0;opacity:0';document.body.append(a);a.select();a.setSelectionRange(0,t.length);try{ok=document.execCommand('copy');}catch(e){}a.remove();}
  mc.msg=ok?'Copied. Paste it into a message to Bar or Matan.':'Could not copy on this browser.';mc.render&&mc.render();return ok;},
 // the check turns the mic off again when it ends, unless a run with the mic is going
 release(){mc.learning=false;clearInterval(mc.iv);if(mc.ownMic&&!(playing()&&inputNow=='mic'))stopMic();mc.ownMic=false;},
 leave(){if(mc.state!='idle')mc.cancel();},
 cancel(){mc.release();mc.state='idle';mc.msg='';mc.render&&mc.render();},
 reset(){mc.release();delete opt[micKey()];saveOpt();mc.state='idle';mc.msg='';mc.render&&mc.render();}};
