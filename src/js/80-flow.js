// 80-flow.js (flow): Run flow: building a run (story, party test, practice, daily, speed climb), pause, begin, stage done, run end, and the chord panel.
// ---------- runs: story, party test, practice, daily, speed climb, progression library ----------
function weighted(names){const w=names.map(n=>{const s=stats[n];return 1+(s&&s[0]+s[1]>=2?3*s[1]/(s[0]+s[1]):0);});let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<names.length;i++){r-=w[i];if(r<=0)return names[i];}return names[0];}
// B-1008: 'always' puts another chord tone in the bass every time (Free practice, "Other bass"); otherwise 4 in 10 chords get one (Speed climb Impossible)
function invert(n,always){const c=CH[n];if(c.bass!=null||(!always&&Math.random()<.6))return n;return n+'/'+SP[c.pcs[1+(Math.random()*2|0)]];}
function walk(pool,k=4,inv){const out=[];let last=G.lastPick;for(let i=0;i<k;i++){let n,tries=0;do{n=weighted(pool);}while(n==last&&pool.length>1&&++tries<8);out.push(inv?invert(n,inv==='all'):n);last=n;}G.lastPick=last;return out;}
function freePool(c){if(c.src=='weak'){const w=weakList(8);if(w.length>=2)return w.map(n=>n.split('/')[0]);}
 if(c.src=='random'){const roots=opt.tier>=2?[...Array(12).keys()]:[0,2,4,5,7,9,11],q=c.quals.length?c.quals:['maj','min'];const out=[];for(const r of roots)for(const k of q)for(const s of pquals(k))out.push(SP[r]+s);return out;}
 if(c.src=='scale')return scaleChords(c.skey||0,c.scale||'major',!!c.sev);
 return keyChords(c.key||0,!!c.minor,!!c.sev);}
function makeRun(cfg){
 const tier=cfg.tier!=null?cfg.tier:opt.tier;
 if(cfg.mode=='story'||cfg.mode=='party'){
  const party=cfg.mode=='party',n=party?1:cfg.ch,C=CHAPTERS[n],S_=ST[n];
  const stages=[0,1,2].map(i=>({n:[8,10,12][i],v:[70,82,92][i],imp:party?[.2,.4,.45][i]:tier>=2?0:C.imp[i],flower:party?[.3,.25,.2][i]:C.flower[i],gb:party?[[4],[3],[3,3,2]][i]:gbFor(tier,i,n),P:party?PROGP:C.pools[tdx(tier)][Math.min(i,C.pools[tdx(tier)].length-1)]}));
  return {chap:C,world:C.world,music:C.music||C.world,bpm:party?76:tierBpm(),stages,lives:cfg.lives||(tier==0?5:3),bossLives:5,tier,   // B-1065: road stages 3 hearts (Easy 5), the boss 5
  
   src:()=>pick(STAGES[Math.min(G.stage,2)].P).map(x=>party?x:tier>=3&&Math.random()<.6?upgrade(x):simplify(x,tier,n)),
   party:party?['min','dim','aug']:n>=3?partyFor(n):[],help:party?{sev:true,mag:true}:{sev:n>=5,mag:n>=4},
   bossParty:n==2?['min']:n==6?partyEnd(6):null,partyLate:n==6?partyEnd(6):null,bossHelp:n==3?{sev:false,mag:true}:n>=4?{sev:true,mag:true}:null,helpLate:n>=4?{sev:true,mag:true}:null,gaps:!!C.gaps&&!party,warp:n==7,
   seq:party?['C','F','G','C']:C.seq[tdx(tier)].map(x=>simplify(x,tier,n)),last:!party&&C.last?C.last[tdx(tier)].map(x=>simplify(x,tier,n)):null,fin:C.fin,
   banner:party?[0,1,2].map(i=>['Party test · '+(i+1)+' of 3','Each chord quality calls its own player']):S_.banner,
   lose:S_.lose,bossLose:S_.bossLose,healed:S_.healed,intro:cfg.first&&n==1?S1A:S_.intro,after:party?{}:S_.after,preboss:S_.preboss,end:S_.end};}
 const base={chap:CHAPTERS[1],party:[],help:{sev:false,mag:false},lives:5,tier,lose:'',healed:'',beatBar:true,single:true};
 // running imps are hard to read when it is fast: none on Hard/Master or in Speed climb
 const st=(n,gb,imp=.3,fl=.2)=>[{n,v:80,imp:(tier>=2||cfg.mode=='speed')?0:imp,flower:fl,gb:[gb],P:null}];
 if(cfg.mode=='race')return raceRun(cfg,base,st);// B-1143 (94-race.js)
 if(cfg.mode=='practice'){
  if(cfg.ear)return earRun(cfg,base,st);// B-1138: Ear training (91-ear.js)
  const pw=PWORLDS.find(w=>w.id==cfg.world),len=cfg.len||24;
  const wt=pw?(pw.lvl>=2&&tier>=3?3:pw.lvl):tier;
  const rk=pw&&pw.lvl>=KEYED_LVL?(cfg.rkey!=null?cfg.rkey:Math.random()*12|0):null;// B-1007: one random key of the 12 for the whole round
  const src=rk!=null?()=>{const out=pick(pw.progs).map(x=>simplify(trans(x,rk),wt));return wt>=3?out.map(x=>Math.random()<.75?upgrade(x):x):out;}
   :pw?()=>harden(pick(pw.progs).map(x=>simplify(trans(x,cfg.key||0),wt)),wt):()=>walk(freePool(cfg),4,cfg.bass=='other'?'all':0);
  return {...base,keyName:rk!=null?keyLabel(rk):null,banner:rk!=null?[[pw.name,'Key of '+keyLabel(rk)+' · Play the chord on each sign']]:null,tier:wt,world:pw?pw.skin:'meadow',music:pw?pw.music:'meadow',bpm:cfg.bpm||(pw?(opt.bpm||TIERS[wt].bpm):tierBpm()),stages:st(len,cfg.gb||[4,3,2,2][wt]),src,free:true,len,stop:!!opt.stopEach,title:pw?pw.name:'Free practice'};}
 if(cfg.mode=='lib'){const F=FAMOUS.find(f=>f.id==cfg.id);
  return {...base,world:'pop',music:F.id=='blues12'?'blues':F.id=='twofive'||F.id=='royal'?'jazz':F.id=='andalusian'||F.id=='sadaxis'?'cine':'pop',bpm:tierBpm(),stages:st(24,[4,3,2,2][tier]),src:()=>harden(F.p.map(x=>simplify(x,tier)),tier),free:true,len:24,title:F.name,fam:F};}
 if(cfg.mode=='daily'){const d=dayNum(),F=FAMOUS[Math.floor(rng(d*7919)()*FAMOUS.length)];
  const ws=PWORLDS.filter(w=>w.lvl==tdx(tier)),dw=ws[d%ws.length],dk=tier>=2?Math.floor(rng(d*31+tier)()*12):0,dr=rng(d*97+tier);
  return {...base,world:dw.skin,music:dw.music,bpm:cfg.tier!=null&&!opt.bpm?TIERS[tier].bpm:tierBpm(),stages:st(20,[4,3,3,2][tier]),src:()=>F.p.map(x=>{let y=simplify(trans(x,dk),tier);if(tier>=3&&dr()<.7)y=upgrade(y);return y;}),lives:3,title:'Daily run',fam:F,day:d};}
 // B-1049: the mic check as a stage: one sign per asked chord (MC_STEPS), the world waits at each, no score, no hearts; 25-mic.js (mc) judges what the mic hears
 if(cfg.mode=='micstage'){const ch=(isGtr()?MC_STEPS_G:MC_STEPS).filter(x=>x[0]),n=ch.length;return {...base,world:'meadow',music:'meadow',bpm:60,stages:st(n,2,0,.3),src:()=>ch.map(x=>x[0]),free:true,len:n,stop:true,title:'Mic check',banner:[['Mic check','Play each chord when its sign asks']],lives:99};}
 if(cfg.mode=='place')return {...base,world:'meadow',music:'meadow',bpm:66,stages:st(PLACE.length,4,.2,.3),src:()=>PLACE.slice(),free:true,len:PLACE.length,title:'Level test',tier:2};
 if(cfg.mode=='speed'){const sl=Math.min(tier,4);
  return {...base,tier:Math.min(tier,3),world:['pop','festival_midnight','ember_rooftops','storm_bayou','storm_bayou'][sl],music:['pop','pop','jazz','cine','cine'][sl],bpm:[60,72,84,96,112][sl],stages:st(1e9,2,.2,.1),src:()=>{const lv=Math.min(4,sl+Math.floor(G.stats.ok/12));if(lv!=G.spLv){if(G.spLv!=null){popText('Harder chords: '+SPEED_LV[lv]+'!',W/2,112,'#ff9f4a');}G.spLv=lv;}return walk(speedPool(lv),4,lv>=4);},lives:sl>=4?2:3,title:sl>=4?'Speed climb · Impossible':'Speed climb',speedLv:sl};}
}

// ---------- flow ----------
// B-1036: practice runs only. The eye shows the current chord's notes on the on-screen keys; with "Stop on each chord" (opt.stopEach, set before the run starts) the world waits at each sign until it is played,.
function syncPractice(){const ms=G.mode=='micstage',pr=(G.mode=='practice'&&!earOn())||(ms&&!isGtr());$('bEye').hidden=!pr;$('bKb').hidden=earOn()&&G.run.ear=='guess';$('bSet').hidden=ms;$('bEye').setAttribute('aria-pressed',String(!!G.eye));requestAnimationFrame(resize);}
$('bEye').onclick=()=>{G.eye=!G.eye;if(G.eye&&!kb.classList.contains('on')){if(!kbEls.size)buildKb();showKb(true);}syncPractice();paintKb();};
function pause(on){if(setOver)return;G.paused=on;$('pz').hidden=!(on&&playing());if(!on)releaseAll();}
function togglePause(){pause(!G.paused);}
$('bPause').onclick=togglePause;$('bResume').onclick=()=>pause(false);
$('bRestart').onclick=()=>{pause(false);if(G.run.free||G.run.single){begin(G.lastCfg);return;}if(G.state=='boss')startBoss();else if(G.state=='cage')G.ev.restart();else startStage(G.stage);};
$('bHome').onclick=()=>toMenu();$('bMenuTop').onclick=()=>toMenu();
// B-1010: Settings during a run opens on top of it. The run is paused (the same freeze as Pause, so the beat clock, music, boss and mic state stay untouched) and resumes exactly where it was.
// Volume, hints, music and the like apply live. Level, tempo and input choose how the run was built, so changing them asks first and restarts only after a yes.
const runOpts=()=>[opt.tier,opt.bpm,opt.input];
function openSettingsOver(){
 if(setOver||!playing())return;
 setOver={was:G.paused,snap:runOpts()};
 G.paused=true;$('pz').hidden=true;releaseAll();document.documentElement.classList.add('setOver');
 openScr('settings');syncRot();}
function endSettingsOver(){const o=setOver;setOver=null;document.documentElement.classList.remove('setOver');$('scr').hidden=true;
 if(o&&o.was)pause(true);else{G.paused=false;releaseAll();}syncRot();}
// the run again with the new settings: a story run restarts its current stage or boss, other runs start over
function restartRun(){const c={...G.lastCfg};if(G.mode=='story'||G.mode=='party'){c.how=G.state=='boss'?'boss':'play';c.stage=G.stage;}
 setOver=null;document.documentElement.classList.remove('setOver');$('scr').hidden=true;G.paused=false;begin(c);}
function closeSettingsOver(){
 if(!setOver)return;
 const changed=JSON.stringify(runOpts())!=JSON.stringify(setOver.snap),w=$('runWarn');
 if(!changed||!w){endSettingsOver();return;}
 w.hidden=false;$('scr').querySelector('.panel').scrollTop=0;w.scrollIntoView({block:'nearest'});}
$('bSet').onclick=openSettingsOver;// B-1027: Settings only on the button bar, not on the pause panel
const syncMute=()=>{const i=$('bMute').querySelector('img');if(i)i.src=UIK[opt.mute?'icon_sound_off':'icon_sound_on'];$('bMute').setAttribute('aria-label','Sound '+(opt.mute?'off':'on'));applyVol();};$('bMute').onclick=()=>{opt.mute=!opt.mute;saveOpt();syncMute();};syncMute();
cw.addEventListener('pointerdown',()=>{if(G.paused&&$('cp').hidden)pause(false);});
let beginBusy=false;// B-24: a second tap while the first Play is still starting is ignored
async function begin(cfg){
 if(beginBusy)return;
 if(needsPremium(cfg)&&!premium()){for(const id of ['over','pz'])$(id).hidden=true;premCtx={k:'lock',ch:cfg.mode=='story'?cfg.ch:0,from:$('scr').hidden?'':scrKey};openScr('premium');return;}// B-1093
 beginBusy=true;
 ensureAudio();try{await ac.resume();}catch(e){}
 if(opt.input=='midi')initMidi();
 inputNow=cfg.mode=='micstage'?'mic':opt.input=='demo'?'demo':opt.input=='keys'?'keys':opt.input=='midi'?'midi':'mic';
 if(inputNow=='mic'){try{await startMic();}catch(err){beginBusy=false;micFail(err,cfg);return;}}
 if(cfg.first&&!frWant){frWant=true;syncRot();}// B-1160: turning the phone is asked after the microphone, not under its question
 loadLate();
 // B-24: the late bundle (practice worlds, bosses) may still be loading: show the loading screen at once instead of leaving the tapped button looking dead
 if(!allLoaded){document.documentElement.classList.add('boot');try{await ready;}finally{document.documentElement.classList.remove('boot');}}
 beginBusy=false;cloudRunEnd('quit');// a run left by Restart or Again counts as quit
 for(const id of ['menu','over','scr','pz'])$(id).hidden=true;$('bRetry').textContent='Try again';$('bRetry').hidden=false;
 if(cfg.first){prog.skSeen=dayNum();prog.fr=1;saveProg();}// B-1114: nothing between the first tap and the first chord (the streak card comes on a later day)
 else if(cfg.mode!='place'&&cfg.mode!='micstage'&&cfg.mode!='race')await streakScreen();
 if(cfg.mode!='race')raceLeave();
 frWant=false;
 G.lastCfg=cfg;const R_=makeRun(cfg);G.run=R_;setBpm(R_.bpm);G.runT0=performance.now();
 Object.assign(G,{eye:false,spLv:null,grey:0,metro:!!(R_.warp&&(cfg.how=='boss'||(cfg.stage||0)>=1)),warpI:0,stageHalf:-1,mode:cfg.mode,tier:R_.tier,score:0,stats:{ok:0,miss:0},seen:{},color:0,colorT:0,last:null,last2:null,ev:null,boss:null,obs:[],paused:false,trail:[],runMiss:{},rtSum:0,lastPick:null,
  buddy:cfg.mode!='place'&&cfg.mode!='micstage'&&BUD.st!='none',world:R_.world,music:R_.music,party:[...R_.party],help:{...R_.help},chap:R_.chap,ch:R_.chap.n,fin:R_.fin||'C',src:R_.src});
 metaRun();$('bRestart').hidden=cfg.mode=='race';cloudRunStart(cfg);STAGES=R_.stages;G.tutor=cfg.mode=='story'&&cfg.ch==1&&!prog.played;timers.length=0;splats.length=0;shots.length=0;parts.length=0;pops.length=0;
 for(const k of ['sev','mag']){const x=HELP[k];x.mode=k=='sev'?'home':'hug';x.x=x.hx;x.y=x.hy;}
 if(inputNow=='keys'){buildKb();showKb(true);}
 if(cfg.mode=='micstage'){G.eye=!isGtr();if(G.eye){buildKb();showKb(true);}else showKb(false);mc.begin();}// B-1049: the eye lights the chord's notes on the keys (piano); guitar shows the shape text in the top bar
 if(cfg.how=='boss'){G.color=G.colorT=.85;if(R_.bossParty)G.party=[...R_.bossParty];if(R_.bossHelp)G.help={...R_.bossHelp};startBoss();}
 else if(cfg.how=='story'){if(cfg.mode=='story'){(prog.told=prog.told||{})[cfg.ch]=1;saveProg();}story(R_.intro,()=>startStage(0));}// B-1031: remembered so the map offers "Skip story" afterwards
 else{if(cfg.how!='story'&&(cfg.stage||0)>=1){if(R_.helpLate)G.help={...R_.helpLate};if(R_.partyLate)G.party=[...R_.partyLate];}if(cfg.rest)storyRest(()=>startStage(cfg.stage||0));else startStage(cfg.stage||0);}// cfg.rest (B-1114): a level chosen after stage 1 restarts at stage 2 with the story that was still owed
}
// ---------- B-1049: mic check stage ----------
function micStage(){begin({mode:'micstage',tier:1});}
const inMicStage=()=>G.mode=='micstage'&&playing();
// the chord was heard (or left out): its sign breaks; no score, no hit counted
function micSign(kind){if(G.mode!='micstage')return;const f=front();if(!f)return;f.st=kind=='ok'?'ok':'skip';f.t=T;hitTarget(f,f.ch,1);popText(kind=='ok'?'Heard it!':'Not heard',f.x,FY-96,kind=='ok'?'#7be08a':'#ddd');}
// the bar on top of the stage: which chord, how to play it (the shape for a guitar), what the check heard
function micHud(){const h=$('mcHud');if(!h)return;h.hidden=!(inMicStage()&&mc.learning);if(h.hidden)return;
 const st=mc.state,S=mcSteps()[Math.max(0,mc.i)]||[],nC=mcSteps().filter(x=>x[0]).length;let a,b,c='';
 if(st=='calib'){a='Mic check';b=ai.st=='err'?'Listening could not start. Reload the page and try again.':!det.ready?'Getting ready to listen...':'Getting ready...';}
 else if(st=='quiet'){a='Last step';b=S[1];}
 else{a='Chord '+(mc.i+1)+' of '+nC;b=S[1];c=st=='hold'?'Hold it...':mc.msg||'Waiting for your chord';}
 $('mcA').textContent=a;$('mcB').textContent=b;$('mcC').textContent=c;}
mc.render=micHud;
// the stage is over: the result is saved; the mic is let go and the result panel opens
function micStageEnd(){
 G.state='menu';$('btns').hidden=true;showKb(false);releaseAll();$('mcHud').hidden=true;mc.release();stopMic();
 const tk=mc.takes,heard=tk.filter(t=>t.ok),miss=tk.filter(t=>!t.ok).map(t=>t.ask),o=$('oS'),x=$('oX'),ins=isGtr()?'guitar':'piano';o.textContent='';x.innerHTML='';
 cloudEvent('mic_check',{heard:heard.length,total:tk.length,play:ins});$('oT').textContent='Mic check done';plate('DONE');
 o.append(heard.length>=3?'Your '+ins+' is heard well.':'Only '+heard.length+' chord'+(heard.length==1?'':'s')+' heard. Try again closer to the microphone, in a quieter room.');
 const res=document.createElement('div');res.className='res';
 res.innerHTML='<b>Chords heard</b> '+heard.length+' of '+tk.length+(miss.length?'<br><b>Not heard</b><div class="weak">'+miss.map(n=>'<span>'+n+'</span>').join('')+'</div>':'')+'<br>Your '+ins+' comes through.';
 const sb=document.createElement('button');sb.className='ghost';sb.textContent='Back to Settings';sb.onclick=()=>{toMenu();openScr('settings');};
 x.append(res,sb);$('bRetry').textContent='Run it again';G.retry='again';$('over').hidden=false;}
function stageDone(){
 if(G.mode=='micstage')return;// the mic check ends when it has fitted its settings (micStageEnd), not when the last sign is gone
 sfx('stage');markHard(false);metaStage();cloudStageClear();stageCleared(G.ch,G.stage);
 if(G.run.single){runEnd(true);return;}
 if(G.mode=='story'&&G.ch==1&&G.stage==0&&G.tutor){G.tutor=false;prog.played=true;saveProg();}
 const k=G.stage,nx=()=>{if(k<2)startStage(k+1);else if(G.mode=='party')startBoss();else story(G.run.preboss,startBoss);};
 const af=G.run.after&&G.run.after[k];if(af)af(nx);else nx();
}
function runEnd(win){
 G.state='menu';G.won=!!win;$('btns').hidden=true;showKb(false);releaseAll();
 const a=acc(),st=a>=95?3:a>=80?2:1;cloudRunEnd(win?'win':'lose',st);const R_=G.run,o=$('oS'),x=$('oX');o.textContent='';x.innerHTML='';const cpm=logRun();
 const starEl=n=>bStars(n,true);plate(win?'CLEAR!':'RESULTS');
 const res=document.createElement('div');res.className='res';
 const weak=Object.entries(G.runMiss).sort((p,q)=>q[1]-p[1]).slice(0,6).map(e=>e[0]);
 const rt=G.stats.ok?(G.rtSum/G.stats.ok).toFixed(2):'-';
 res.innerHTML='<b>Chords right</b> '+G.stats.ok+' · <b>missed</b> '+G.stats.miss+' · <b>accuracy</b> '+a+'%<br><b>Average reaction</b> '+rt+' s'+(cpm?' · <b>'+cpm+'</b> chords/min':'')+' · <b>tempo</b> '+BPM+' BPM · '+TIERS[G.tier].name+(weak.length?'<br><b>Practice these</b><div class="weak">'+weak.map(n=>'<span>'+n+'</span>').join('')+'</div>':'');
 if(G.mode=='place'){const okSet=PLACE.filter(n=>!G.runMiss[n]),basic=okSet.filter(n=>PLACE.indexOf(n)<6).length,adv=okSet.length-basic,tier=basic>=5?(adv>=4?2:1):0;
  $('oT').textContent='Your level: '+TIERS[tier].name;plate('LEVEL');o.append('Beginner chords '+basic+'/6 · advanced chords '+adv+'/6');
  const p=document.createElement('p');p.className='note';p.textContent=tier==0?'We start with the basic chords, slowly. You will level up fast.':tier==1?'You know your triads. The story adds more chords and a faster beat.':'Strong! You get 7ths, inversions and a fast tempo.';
  opt.tier=tier;opt.onb=true;saveOpt();hubInfo();const gb=document.createElement('button');gb.className='go';const back=prog.fr==1&&((prog.sc&&prog.sc[1])||0)>=1;gb.textContent=back?'Back to the story':'Start the story';gb.onclick=()=>{$('over').hidden=true;begin(back?{mode:'story',ch:1,how:'play',stage:1,rest:true}:{mode:'story',ch:1,how:'story'});};// B-1114: the test taken after stage 1 goes on at stage 2
  x.append(p,gb);$('bRetry').textContent='Take the test again';G.retry='again';$('over').hidden=false;return;}
 if(G.mode=='daily'){$('oT').textContent='Daily run #'+(R_.day-20793);const best=prog.daily[R_.day+'.'+G.tier]||0;prog.daily[R_.day+'.'+G.tier]=Math.max(best,G.stats.ok);saveProg();
  o.append(starEl(win?st:1),R_.fam.name+' · '+G.stats.ok+' of '+R_.stages[0].n+(win?'':' (out of hearts)'));
  const share='Tavi Daily #'+(R_.day-20793)+' · '+R_.fam.name+'\n'+G.trail.map(v=>v?'🟩':'🟥').join('')+'\n'+G.stats.ok+'/'+R_.stages[0].n+' · '+TIERS[G.tier].name;
  const sb=document.createElement('button');sb.className='ghost';sb.textContent='Copy result to share';sb.onclick=()=>{navigator.clipboard?.writeText(share).then(()=>sb.textContent='Copied ✓',()=>sb.textContent='Copy failed');};x.append(res,sb);}
 else if(G.mode=='speed'){$('oT').textContent='Speed climb';const sk='speed'+(G.run.speedLv>=4?'X':G.tier),best=prog[sk]||0;prog[sk]=Math.max(best,BPM);saveProg();o.append('You reached '+BPM+' BPM'+(BPM>best?' · new best!':' · best '+best+' BPM'));x.append(res);}
 else{$('oT').textContent=R_.title+' complete!';if(G.mode=='lib'){const id=R_.fam.id;prog.lib[id]=Math.max(prog.lib[id]||0,st);saveProg();}
  o.append(starEl(st),R_.fam?R_.fam.name+(R_.fam.heard?' · heard in '+R_.fam.heard:''):'');x.append(res);
  if(weak.length){const wb=document.createElement('button');wb.className='ghost';wb.textContent='Drill my weak chords';wb.onclick=()=>{$('over').hidden=true;begin({mode:'practice',world:'free',src:'weak',len:24,bpm:BPM});};x.append(wb);}}
 masterCheck(st,x);badgeRun(st);metaRunDone(win?st:0);metaResult(x);
 const mb=document.createElement('button');mb.className='ghost';mb.textContent=G.mode=='practice'?'Back to practice':'Back to challenges';mb.onclick=()=>{toMenu();openScr(G.mode=='practice'?'practice':'chal');};x.append(mb);
 $('bRetry').textContent='Again';G.retry='again';$('over').hidden=false;}
$('bRetry').onclick=()=>{$('over').hidden=true;if(G.retry=='again'){begin({...G.lastCfg,how:G.lastCfg.how=='story'?'story':G.lastCfg.how});return;}if(inputNow=='keys')showKb(true);if(G.retry=='boss'){G.colorT=G.color=.85;startBoss();}else startStage(G.retry);};
$('bMenu').onclick=()=>toMenu();
function toMenu(warn){raceLeave();onlineBack();cloudRunEnd('quit');setOver=null;document.documentElement.classList.remove('setOver');mc.leave();stopMic();// B-41: menus hold no microphone, so coming back from another app there never prompts
 $('cp').hidden=true;timers.length=0;G.state='menu';G.won=false;G.obs=[];G.boss=null;G.ev=null;G.paused=false;SQ=[];cur=null;SD=null;
 coachLeave();frWant=false;for(const id of ['over','scr','pz','story','endO','askO','celO'])$(id).hidden=true;$('btns').hidden=true;$('menu').hidden=false;showKb(false);releaseAll();
 // B-1059: the home scene is always the same: the hero idles, nothing of the run is left over (effects, shake, the run buddy: only the home buddy shows)
 Object.assign(hero,{hurt:0,jt:-1,y:0,atk:0,kx:0,kt:-1,win:0});Object.assign(G,{buddy:false,vNow:0,shake:0,sdx:0,flash:0,wflash:0,stop:0,slow:0,banner:null,combo:0});fx.length=parts.length=pops.length=shots.length=splats.length=hfx.length=0;
 G.world='meadow';G.music='meadow';G.grey=0;G.metro=0;G.party=[];G.help={sev:false,mag:false};G.color=G.colorT=.2;
 $('warn').hidden=!warn;if(warn)$('warn').textContent=warn;hubInfo();if(!warn)setTimeout(()=>{const after=()=>{if(!$('menu').hidden&&!playing()&&!goalAsk(offerAuto))offerAuto();};if(!celeShow(after))after();},0);}// B-1123: waiting celebrations come first, then the goal question, then the offer// B-1109: the only place an automatic Premium offer can appear: back on the main menu (not when the caller goes straight on to another screen). B-1120: the daily-goal question comes first (once, after the first boss); the offer follows it


// ---------- B-1114: the first run, the "too easy?" question after stage 1; B-1120: the daily-goal question after the first boss ----------
// One small overlay (#askO): a title, a line and a few buttons, built by the caller.
function ask(title,text,...kids){$('askT').textContent=title;$('askS').textContent=text;const b=$('askB');b.replaceChildren(...kids.filter(Boolean));$('askO').hidden=false;}
const askClose=()=>{$('askO').hidden=true;};
// B-1160: the microphone did not start. Nobody is thrown back to the menu with a line of text: one small question offers the on-screen keys, or another try.
// again: what starts the mic once more; keys: goes on with the on-screen keys; menu: only when a menu makes sense (the first run has none yet).
function micAsk(err,{keys,again,menu}){
 const no=err?.message=='nomedia',b=(t,f,c)=>el('button',{class:c,type:'button',on:{click:()=>{askClose();f();}}},t);
 cloudEvent('mic_fail',{name:no?'nomedia':String(err?.name||'error').slice(0,40)});
 ask(no||err?.name=='NotFoundError'?'No microphone found':err?.name=='NotAllowedError'?'The microphone is off':'The microphone is busy',micErrText(err),
  b('Play on the screen',()=>{opt.input='keys';opt.inPick=true;saveOpt();hubInfo();keys();},'go wide'),
  no?null:b('Try again',again,'ghost'+(menu?'':' wide')),menu?b('Main menu',menu,'ghost'+(no?' wide':'')):null);}
function micFail(err,cfg){
 if(cfg.mode=='micstage'||cfg.mode=='race'){toMenu(micErrText(err));return;}// the mic check needs the mic; a duel has another player waiting
 if(!cfg.first)toMenu(micErrText(err));
 micAsk(err,{keys:()=>{if(cfg.first)frWant=true;begin(cfg);},again:()=>begin(cfg),menu:cfg.first?null:()=>{}});}
// the mic was lost in the middle of a run (another app took it): the run stays, paused, and can go on with the on-screen keys
function micLostAsk(err){
 if(!playing()||G.mode=='micstage'||G.mode=='race'){toMenu(micErrText(err));return;}
 pause(true);$('pz').hidden=true;
 micAsk(err,{keys:()=>{inputNow='keys';buildKb();showKb(true);relayout();pause(false);},again:async()=>{try{await startMic();pause(false);}catch(e){micLostAsk(e);}},menu:()=>toMenu()});}
// The one question of the first run is answered: straight into chapter 1, stage 1, at Easy (no level picker, no map first).
// while the model loads ("Getting ready to listen...", 65-draw.js) the hero plays his listening animation.
function firstRun(inp){opt.input=inp;opt.inPick=true;opt.tier=0;opt.onb=true;saveOpt();hubInfo();cloudEvent('pick',{in:inp});if(inp!='mic'){frWant=true;syncRot();}begin({mode:'story',ch:1,how:'story',first:true});}
// After stage 1 of the first run: keep going, jump to Medium or Hard (the run restarts at stage 2 with the story that was owed), or take the 1-minute test.
function levelAsk(keep){
 G.state='story';$('btns').hidden=true;if(kb.classList.contains('on')){storyKb=true;showKb(false);}// frozen like a story scene; the on-screen keys come back with the next run or scene
 const to=t=>()=>{askClose();storyKb=false;opt.tier=t;saveOpt();hubInfo();begin({...G.lastCfg,first:false,how:'play',stage:1,rest:true});};
 ask('Stage 1 done!','Too easy? Jump ahead. You can change this any time in Settings.',
  el('button',{class:'go wide',type:'button',on:{click:()=>{askClose();keep();}}},'Keep going on Easy'),
  el('button',{class:'ghost',type:'button',on:{click:to(1)}},'Medium'),el('button',{class:'ghost',type:'button',on:{click:to(2)}},'Hard'),
  el('button',{class:'ghost wide',type:'button',on:{click:()=>{askClose();storyKb=false;begin({mode:'place'});}}},'Take the 1-minute test'));}
// Once, on the first return to the main menu after the first boss fell (and only if the player has not chosen a goal in Settings): "How much a day?" Regular is pre-selected.
function goalAsk(then){
 if(opt.goal!=null||!chBeaten(1)||playing())return false;
 let pick=40;const sg=seg([[20,'Casual','20 chords'],[40,'Regular','40 chords'],[80,'Serious','80 chords']],()=>pick,v=>{pick=v;},'seg3 goalSeg');
 ask('How much a day?','A goal you can keep beats a big one. It keeps your streak going. You can change it in Settings and Progress.',sg,
  el('button',{class:'go wide',type:'button',on:{click:()=>{opt.goal=pick;saveOpt();hubInfo();askClose();if(then)then();}}},'Set my goal'));
 return true;}

// ---------- tap a sign: how to play the chord, and how it sounds ----------
const QN={'':'major','m':'minor','7':'dominant 7th','m7':'minor 7th','maj7':'major 7th','sus4':'suspended 4th','sus2':'suspended 2nd','7sus4':'7th, suspended 4th','aug':'augmented','dim':'diminished'};
let cpChord=null;
function voicing(c){let ns=TYPES[c.q].map(i=>60+c.root+i);if(ns[ns.length-1]>79)ns=ns.map(n=>n-12);const out={rh:ns,lh:null};if(c.bass!=null){let b=36+c.bass;while(b+12<ns[0])b+=12;if(b>=ns[0])b-=12;out.lh=b;}return out;}
function openChord(name){const c=CH[name];if(!c)return;cpChord=c;const was=G.paused;G.paused=true;$('pz').hidden=true;releaseAll();
 $('cpT').textContent=c.name;const qn=QN[c.q]||c.q;
 $('cpS').textContent=SP[c.root]+' '+qn+(c.bass!=null?', with '+SP[c.bass]+' as the lowest note':'')+' · notes: '+c.pcs.map(p=>SP[p]).join(' – ');
 const v=voicing(c),lo=Math.floor(((v.lh??v.rh[0])-0)/12)*12,hi=Math.max(lo+23,Math.ceil((v.rh[v.rh.length-1]+1)/12)*12-1);
 const K_=$('cpK');K_.innerHTML='';const whites=[];for(let m=lo;m<=hi;m++)if(![1,3,6,8,10].includes(m%12))whites.push(m);const ww=100/whites.length;
 const fing=v.rh.length==3?[1,3,5]:[1,2,3,5];
 for(let m=lo;m<=hi;m++){const blk=[1,3,6,8,10].includes(m%12),wi=whites.filter(x=>x<m).length;const d=el('div',{class:blk?'b':'w',style:blk?'left:calc('+(wi*ww-ww*.3)+'% );width:'+(ww*.6)+'%':'left:'+(wi*ww)+'%;width:'+ww+'%'});
  const ri=v.rh.indexOf(m);if(ri>=0){d.classList.add('on');d.append(el('i',{},String(fing[ri])),LET[m%12]);}else if(m===v.lh){d.classList.add('bass');d.append(el('i',{},'5'),LET[m%12]);}else if(!blk&&m%12==0)d.append('C'+(m/12-1));
  K_.append(d);}
 $('cpF').textContent='Right hand fingers: '+fing.join(' – ')+' (1 = thumb).'+(v.lh!=null?' Left hand: finger 5 on the green bass key.':'')+' Any octave or inversion counts in the game'+(c.bass!=null?', but the bass note must be the lowest.':'.');
 $('cpH').checked=opt.hints;$('cp').hidden=false;$('cp').dataset.was=was?'1':'';cpPlay();}
function cpPlay(arp){if(!cpChord)return;ensureAudio();const v=voicing(cpChord),ns=(v.lh!=null?[v.lh]:[]).concat(v.rh);
 ns.forEach((m,i)=>setTimeout(()=>{const vo=noteOn(m,.7);setTimeout(()=>noteOff(vo),arp?600:1400);},arp?i*320:i*18));}
$('cpP').onclick=()=>cpPlay(false);$('cpA').onclick=()=>cpPlay(true);
$('cpH').onchange=()=>{opt.hints=$('cpH').checked;saveOpt();};
$('cpX').onclick=()=>{$('cp').hidden=true;if(!$('cp').dataset.was){G.paused=false;}else pause(true);};
function signAt(px,py){const hit=(x,y,w,h)=>px>=x-w/2&&px<=x+w/2&&py>=y&&py<=y+h;
 for(const o of G.obs)if(o.sx!=null&&o.ch&&(o.st=='come'||o.st=='ok')&&hit(o.sx,o.sy,o.sw,o.sh))return o.ch.name;
 const e=G.ev;if(e&&e.sx!=null&&G.state=='cage'&&hit(e.sx,e.sy,e.sw,e.sh))return e.tap||null;
 const b=G.boss;if(b&&b.open&&b.seq){const B=bossGeo(b);for(let i=0;i<b.seq.length;i++)if(hit(B.x[i],B.y,B.w[i],B.h))return b.seq[i];}
 return null;}
$('box').addEventListener('pointerdown',e=>{if(!playing()||!$('cp').hidden||e.target.closest('button,.ov,#kb'))return;const r=cw.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*LW-OX,py=(e.clientY-r.top)/r.height*LH-OY;const n=signAt(px,py);if(n){e.stopPropagation();openChord(n);}},true);
