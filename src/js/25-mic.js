// 25-mic.js (detection): Microphone: starting and stopping the mic, what the detector heard (det), the judge, and the mic check stage (B-1049). The chord model itself is in 27-ai.js (B-1053: the only detector).
// ---------- microphone ----------
const det={on:false,ready:false,clk:0,rms:0,onsetC:-9,chroma:new Float32Array(12),raw:new Float32Array(12),bass:-1,active:false,best:null,bestSim:0,sims:{},flat:0};
let micStream=null,micSrc=null,strikeBar=-10;// strikeBar: a chord counts only if it was struck after this time (det.clk, seconds of listening) (B-43: every sign needs its own strike)
const MIC_HUD=.74;// the HUD names a chord ("Hearing: C") from this similarity
function stopMic(){if(!det.on)return;micLost=false;det.on=false;det.ready=false;det.active=false;det.best=null;det.bestSim=0;if(micStream)for(const t of micStream.getTracks())t.stop();micStream=null;micSrc=null;aiStop();setSession('playback');} // releases the microphone (the browser's recording indicator goes off)
async function startMic(){ensureAudio();if(det.on&&micEnded())stopMic();if(det.on)return;if(!navigator.mediaDevices?.getUserMedia)throw new Error('nomedia');setSession('play-and-record');let st;try{st=micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});}catch(e){setSession('playback');throw e;}const src=micSrc=ac.createMediaStreamSource(st);det.on=true;det.ready=false;for(const t of st.getTracks())t.onended=syncSnd;aiStart(src);wakeAudio();}
// B-1021: a guitar in front of the mic (opt.play=='guitar', Settings next to the input choice): the same model, judged after the strum (27-ai.js AI_G)
const isGtr=()=>opt.play=='guitar',micKey=()=>isGtr()?'micG':'mic';// micG: the guitar's own mic check result
function analyse(dt){if(det.on)aiAnalyse(dt);}
// the chord templates against det.chroma: det.sims, det.best and det.bestSim (names the chord on the HUD; aiFits in 27-ai.js judges)
function scoreChroma(){let n=0;for(let k=0;k<12;k++)n+=det.chroma[k]**2;n=Math.sqrt(n);det.best=null;det.bestSim=0;
 if(n>1e-4&&det.active){for(const nm in TPL){const t=TPL[nm];let d=0;for(let k=0;k<12;k++)d+=t[k]*det.chroma[k];d/=n;det.sims[nm]=d;const dd=d-(EXT_RE.test(nm)?.12:PEN.has(nm)?.04:0);if(dd>det.bestSim){det.bestSim=dd;det.best=nm;}}}else for(const nm in TPL)det.sims[nm]=0;
}
// a chord that fit stays accepted for MIC_HOLD seconds of the same strike, so one answer that wobbles (a ringing note, a late string) does not take the hit away.
// A guitar must fit in two answers in a row first (unless the strike is older than .45 s): a strum's last string can still be missing from the first answer, and a chord with one more note (Cmaj7 for C) would pass as the plain chord
const MIC_HOLD=.2,micFit={};
function micMatch(c){if(!(det.active&&det.ready&&det.onsetC>strikeBar&&!!ai.res&&ai.res.struck))return false;
 let f=micFit[c.name];if(!f||f.o!=det.onsetC)f=micFit[c.name]={o:det.onsetC,n:0,r:null,c:-9};const need=isGtr()&&ai.res.age<.45?2:1;
 if(aiFits(c)){if(f.r!==ai.res){f.r=ai.res;f.n++;}f.c=det.clk;return f.n>=need;}
 if(f.r!==ai.res){f.r=ai.res;f.n=0;}// an answer that does not fit starts the count again
 return f.n>=need&&det.clk-f.c<MIC_HOLD;}

// ---------- mic check (settings): a stage you play (B-1049). The game asks for chords; each one counts when the model hears it held for a moment (B-1051: a ring fills around the sign) ----------
const MC_STEPS=[['C','Play C major (C, E, G).'],['Am','Play A minor (A, C, E).'],['F','Play F major (F, A, C).'],['G','Play G major (G, B, D).'],['E','Play E major (E, G#, B).'],['Bb','Play B-flat major (Bb, D, F).'],['F#m','Play F-sharp minor (F#, A, C#).'],['Eb','Play E-flat major (Eb, G, Bb).'],
 ['C','Now C major again, softly.',1],['G','Now G major, softly.',1],['Am','Now A minor, softly.',1],[null,'Stay quiet for 3 seconds.']];
// guitar: open shapes a beginner knows (fingering after the chord), strummed once each; the same chords the piano check uses where they have an open shape
const MC_STEPS_G=[['C','Strum an open C chord (x32010).'],['Am','Strum an open A minor (x02210).'],['G','Strum an open G chord (320003).'],['Em','Strum an open E minor (022000).'],['D','Strum an open D chord (xx0232).'],['E','Strum an open E chord (022100).'],['A','Strum an open A chord (x02220).'],['Dm','Strum an open D minor (xx0231).'],
 ['C','Now C again, strum it softly.',1],['G','Now G, strum it softly.',1],['Am','Now A minor, strum it softly.',1],[null,'Stay quiet for 3 seconds.']];
// B-1073: the calibration the mic check saves: per pitch class, the median (lower middle) of the strongest levels the model reached for that note while an asked chord
// containing it sounded (null = the check never asked it). aiFits (27-ai.js) uses it to let this piano's weak notes count.
function micLev(){const out=[];for(let k=0;k<12;k++){const a=mc.lev&&mc.lev[k];out.push(a&&a.length?+[...a].sort((x,y)=>x-y)[(a.length-1)>>1].toFixed(3):null);}return out;}
const mcSteps=()=>mc.steps||MC_STEPS;
const MC_HOLD=.45,MC_LOST=.3,MC_LISTEN=1500,MC_QUIET=3000,MC_IDLE=25000,MC_TRIES=3;// the chord must sound right for MC_HOLD seconds (the ring), may wobble for MC_LOST; a struck chord that never fits ends the try after MC_LISTEN ms, silence after MC_IDLE ms; tries per chord
const mc={idle:MC_IDLE,learning:false,state:'idle',i:0,takes:[],quiet:0,cur:null,t0:0,tt:0,iv:0,render:null,msg:'',tries:0,armC:0,hold:0,lost:0,sawAt:0,
 // the mic check is a stage you play (micStage in 80-flow.js builds the run and starts the mic); start only asks for it. begin runs once the stage exists: signs wait for each chord, the steps below drive them.
 start(){return micStage();},
 begin(){mc.steps=isGtr()?MC_STEPS_G:MC_STEPS;mc.learning=true;mc.ownMic=false;mc.takes=[];mc.lev=[];mc.quiet=0;mc.i=0;mc.msg='';mc.state='calib';mc.cur=null;mc.tries=0;mc.hold=0;mc.render&&mc.render();
  clearInterval(mc.iv);mc.tt=0;mc.iv=setInterval(mc.tick,30);},
 next(){mc.i++;mc.cur=null;mc.tries=0;mc.msg='';mc.state='wait';mc.armC=det.clk;mc.hold=0;mc.lost=0;mc.sawAt=0;mc.t0=performance.now();if(mc.i>=mcSteps().length){mc.fit();return;}const st=mcSteps()[mc.i];mc.cur={ask:st[0],soft:!!st[2],rms:0};if(!st[0]){mc.state='quiet';mc.cur={rms:0};}mc.render&&mc.render();},
 tick(){const now=performance.now(),dt=Math.min(.1,(now-(mc.tt||now))/1000),st=mcSteps()[mc.i];mc.tt=now;
  if(G.paused||mc.state=='done'||mc.state=='idle'){if(G.paused&&(mc.state=='hold'||mc.state=='wait')){mc.state='wait';mc.hold=0;mc.sawAt=0;mc.armC=det.clk;mc.t0=now;mc.render&&mc.render();}else if(G.paused&&mc.state=='quiet'){mc.t0=now;mc.cur={rms:0};}return;}// paused: a take in progress starts over
  if(mc.state=='calib'){if(det.ready){mc.i=-1;mc.next();}else mc.render&&mc.render();return;}
  if(mc.state=='wait'||mc.state=='hold'){if(!mc.cur||!st)return;// a step is being swapped (or the stage was left): nothing to judge yet
   const c=CH[st[0]],heard=det.ready&&det.onsetC>mc.armC&&!!ai.res&&ai.res.struck,fit=heard&&aiFits(c);mc.cur.rms=Math.max(mc.cur.rms,det.rms);if(heard&&!mc.sawAt)mc.sawAt=now;
   if(heard){const pk=mc.cur.pk||(mc.cur.pk=new Array(12).fill(0));for(const k of c.pcs)pk[k]=Math.max(pk[k],ai.pcl[k]);}// B-1073: how strongly this piano's notes are heard
   if(mc.state=='wait'){if(fit){mc.state='hold';mc.hold=0;mc.lost=0;mc.render&&mc.render();}else if(mc.sawAt&&now-mc.sawAt>MC_LISTEN)mc.take(false);else if(now-mc.t0>mc.idle)mc.take(false);}
   else{if(fit){mc.lost=0;mc.hold=Math.min(1,mc.hold+dt/MC_HOLD);}else if((mc.lost+=dt)>MC_LOST){mc.state='wait';mc.hold=0;mc.render&&mc.render();}
    if(mc.hold>=1)mc.take(true);}
   return;}
  if(mc.state=='quiet'){const c=mc.cur;if(now-mc.t0>1000){c.sum=(c.sum||0)+det.rms;c.n=(c.n||0)+1;}if(now-mc.t0>MC_QUIET){mc.quiet=c.n?c.sum/c.n:c.rms;mc.next();}else c.rms=Math.max(c.rms,det.rms);}},// the room level: the average after the first second (a chord's last ring-out doesn't count)
 // a chord step ended: heard (the ring was full) or not; not heard asks again, after MC_TRIES tries the chord is left out
 take(ok){const c=mc.cur,now=performance.now();if(c.pk){for(const k of CH[c.ask].pcs)if(c.pk[k]>0)(mc.lev[k]=mc.lev[k]||[]).push(c.pk[k]);c.pk=null;}
  if(ok){mc.takes.push({ask:c.ask,soft:c.soft,rms:+c.rms.toFixed(4),heard:det.best||c.ask,ok:true});micSign('ok');mc.next();return;}
  if(++mc.tries>=MC_TRIES){mc.takes.push({ask:c.ask,soft:c.soft,rms:+c.rms.toFixed(4),heard:'',ok:false});micSign('skip');mc.next();return;}
  mc.msg=mc.sawAt?'That did not sound like '+CH[c.ask].name+'. Try again.':'I did not hear that. Try again.';mc.state='wait';mc.armC=det.clk;mc.sawAt=0;mc.t0=now;mc.hold=0;mc.render&&mc.render();},
 // the result is saved (so Settings can offer "Run it again" and "Reset"), the stage ends on its result panel (80-flow.js)
 fit(){opt[micKey()]={quiet:+mc.quiet.toFixed(4),when:Date.now(),takes:mc.takes,lev:micLev()};saveOpt();mc.learning=false;mc.state='done';clearInterval(mc.iv);micStageEnd();},
 // the check turns the mic off again when it ends, unless a run with the mic is going
 release(){mc.learning=false;clearInterval(mc.iv);if(mc.ownMic&&!(playing()&&inputNow=='mic'))stopMic();mc.ownMic=false;},
 leave(){if(mc.state!='idle')mc.cancel();},
 cancel(){mc.release();mc.state='idle';mc.msg='';mc.render&&mc.render();},
 reset(){mc.release();delete opt[micKey()];saveOpt();mc.state='idle';mc.msg='';mc.render&&mc.render();}};
