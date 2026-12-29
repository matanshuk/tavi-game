// 40-game.js (gameplay): Game state: chord stats, badges, saved progress, the day log and streak, the run state G, the hero and party, signs and hits, success and fail.
// chord stats for weak-chord practice (kept on this device)
let stats={};try{stats=JSON.parse(localStorage.getItem('tavi-stats')||'{}');}catch(e){}
const saveStats=()=>{try{localStorage.setItem('tavi-stats',JSON.stringify(stats));}catch(e){}cloudDirty();};
// ---------- badges ----------
const BADGES=[['first','First chord','Play your first chord right'],['c100','100 chords','Play 100 chords right'],['c1000','1,000 chords','Play 1,000 chords right'],
 ['combo25','On fire','A combo of 25'],['combo50','Unstoppable','A combo of 50'],['clean','Clean run','Finish a run with no mistakes (16+ chords)'],
 ['streak3','3-day streak','Hit your daily goal 3 days in a row'],['streak7','7-day streak','Hit your daily goal 7 days in a row'],
 ['keys12','Every key','Play chords on all 12 roots'],['jazz','Jazz hands','Play 25 chords with 7ths or more'],
 ['speed120','Fast fingers','Reach 120 BPM in Speed climb'],['speed150','Lightning','Reach 150 BPM in Speed climb'],
 ['hard','Hard worker','Get 3 stars on a Hard run'],['master','Maestro','Unlock the Master level'],
 ['ch7','Storyteller','Finish chapter 7'],['allstars','Star collector','3 stars on chapters 1 to 7'],
 ['founder','Founder','Bought Premium in the launch weeks']];// B-1100: given by the server's word (my_premium().founder), never by the page alone
// B-1019: a small toast slides in at the side with the badge icon and name for a few seconds (several in a row queue up)
const badgeKey=(id,got)=>!got?'star_big_empty':/^(master|allstars|founder)$/.test(id)?'medal_gold':/^c/.test(id)?'star_big_full':'medal_silver';
const badgeIcon=(id,got=true)=>UIK[badgeKey(id,got)]||'';
const toastQ=[];let toastBusy=false,toastNow=null;
// a stage banner or a boss begins while a note is showing: it steps back and comes again later (B-1153)
function toastPark(){if(!toastNow)return;toastQ.unshift(toastNow);toastNow=null;$('toast').classList.remove('on');}
function toastNext(){const el=$('toast');if(!el||toastBusy||!toastQ.length)return;
 if(playing()&&(G.state=='boss'||bannerOn())){setTimeout(toastNext,500);return;}// B-1153: never over a stage banner or a boss's signs
 toastBusy=true;const [id,nm,lab,img]=toastNow=toastQ.shift();el.replaceChildren();const ic=new Image();ic.src=img||badgeIcon(id);const t=document.createElement('div'),sm=document.createElement('small'),b=document.createElement('b');sm.textContent=lab||'Badge earned!';b.textContent=nm;t.append(sm,b);el.append(ic,t);el.hidden=false;void el.offsetWidth;el.classList.add('on');
 setTimeout(()=>{toastNow=null;el.classList.remove('on');setTimeout(()=>{el.hidden=true;toastBusy=false;toastNext();},450);},3200);}
function badgeToast(id,nm){toastQ.push([id,nm]);toastNext();}
function badge(id){prog.badges=prog.badges||{};if(prog.badges[id])return;prog.badges[id]=Date.now();saveProg();const b=BADGES.find(x=>x[0]==id);if(b)badgeToast(id,b[1]);if(typeof sfx=='function')try{sfx('stage');}catch(e){}}
function badgeChord(name,ok){if(!ok||G.mode=='demo'||(typeof inputNow!='undefined'&&inputNow=='demo'))return;prog.tot=(prog.tot||0)+1;if(CELE_CHORDS.includes(prog.tot))celeAdd('c'+prog.tot);const c=CH[name];prog.roots=prog.roots||{};prog.roots[c.root]=1;if(c.pcs.length>=4)prog.jz=(prog.jz||0)+1;
 badge('first');if(prog.tot>=100)badge('c100');if(prog.tot>=1000)badge('c1000');if(G.combo>=25)badge('combo25');if(G.combo>=50)badge('combo50');if(Object.keys(prog.roots).length>=12)badge('keys12');if(prog.jz>=25)badge('jazz');if(streak()>=3)badge('streak3');if(streak()>=7)badge('streak7');}
function badgeRun(st){if(inputNow=='demo')return;if(G.stats.miss==0&&G.stats.ok>=16)badge('clean');if(st>=3&&G.tier>=2)badge('hard');if(G.mode=='speed'){if(BPM>=120)badge('speed120');if(BPM>=150)badge('speed150');}
 if(G.mode=='story'&&G.chap&&G.chap.n==7)badge('ch7');const ok=[1,2,3,4,5,6,7].every(n=>{const pc=prog.ch[n]||{};return [0,1,2,3].some(t=>pc[t]&&pc[t].stars>=3);});if(ok)badge('allstars');}
function stat(name,ok,rt){badgeChord(name,ok);if(ok&&G.state=='boss'&&G.bossCh&&!G.bossCh.includes(name))G.bossCh.push(name);// B-1112: the chords of the boss fight, for the share card
 if(G.trail)G.trail.push(ok?1:0);if(!ok&&G.runMiss)G.runMiss[name]=(G.runMiss[name]||0)+1;if(ok&&rt)G.rtSum=(G.rtSum||0)+rt;if(typeof inputNow!='undefined'&&inputNow=='demo')return;cloudChord(name,ok);if(ok)metaChord(name,rt);const s=stats[name]||(stats[name]=[0,0,0]);if(ok){s[0]++;s[2]+=rt||0;}else s[1]++;s[3]=((s[3]||'')+(ok?1:0)).slice(-RECENT_MAX);saveStats();logDay(ok);}
// B-1088: a weak chord the player has mastered since can be taken off the list (prog.wkOff[chord] = its misses then); a new miss brings it back
const WK_CLEAR=5;// right in a row (the latest tries) before a weak chord can be removed
const wkMastered=k=>{const r=stats[k]&&stats[k][3]||'';return r.length>=WK_CLEAR&&!r.slice(-WK_CLEAR).includes('0');};
function wkRemove(k){if(!stats[k])return;(prog.wkOff||(prog.wkOff={}))[k]=stats[k][1];saveProg();}
const wkHidden=(k,s)=>!!(prog.wkOff&&prog.wkOff[k]!=null&&s[1]<=prog.wkOff[k]);
function weakList(n=6){return Object.entries(stats).filter(([k,s])=>s[0]+s[1]>=2&&s[1]>0&&!wkHidden(k,s)).map(([k,s])=>[k,s[1]/(s[0]+s[1])]).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]);}
// seeded random for the daily run: everyone gets the same one on the same day
function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const dayNum=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/86400000);

// ---------- game state ----------
// T is the game clock: it only runs while the game is not paused (and not in hit-stop)
let T=0,BPM=76,BEAT=60/76;
function setBpm(b){BPM=Math.max(50,Math.min(170,Math.round(b)));BEAT=60/BPM;}
// timers run on the game clock, so pause and hit-stop also hold them
const timers=[];function after(d,f){timers.push({t:T+d,f});}
function runTimers(){for(let i=timers.length-1;i>=0;i--){const x=timers[i];if(x&&T>=x.t){timers.splice(i,1);try{x.f();}catch(e){console.error(e);}}}}
function beatOff(b,lat=0){const p=((T-lat-b.beat0)%BEAT+BEAT)%BEAT;return p>BEAT/2?p-BEAT:p;}
function qBeat(t){return G.beat0+Math.ceil((t-G.beat0)/BEAT-1e-6)*BEAT;}
// gb = gap between obstacles in beats; every obstacle reaches the kid on a beat
let STAGES=[{n:8,v:70,imp:0,flower:.35,gb:[4]},{n:10,v:82,imp:.4,flower:.25,gb:[3]},{n:12,v:92,imp:.45,flower:.2,gb:[3,3,2]}];
let prog={};try{prog=JSON.parse(localStorage.getItem('tavi-ch1-prog')||'{}');}catch(e){}
const saveProg=()=>{try{localStorage.setItem('tavi-ch1-prog',JSON.stringify(prog));}catch(e){}cloudDirty();};
// ---------- B-1099: the story map opens one step at a time ----------
// prog.ch[n][tier].stars is saved only when chapter n's boss falls; prog.sc[n] = how many stages of chapter n were cleared (the boss counts through the stars).
// prog.lk marks a save made with this rule. A save from before it (no lk) keeps everything it already reached: a chapter it has played (prog.told) is open to the boss.
function chBeaten(n){const pc=(prog.ch&&prog.ch[n])||{};return [0,1,2,3].some(t=>pc[t]&&pc[t].stars);}
if(!prog.lk&&!prog.played&&!prog.told&&!prog.tot&&!Object.keys(prog.ch||{}).length){prog.lk=1;saveProg();}
function stageCleared(n,k){if(G.mode!='story')return;prog.sc=prog.sc||{};if((prog.sc[n]||0)<k+1){prog.sc[n]=k+1;saveProg();}}
// why chapter n's stage k (0-2, boss = 3) cannot be started yet, or '' when it is open. Progress first (Premium is checked on top of this, when the pin is used); only the first reason is given.
function storyLock(n,k){if(chBeaten(n))return '';const sc=(prog.sc&&prog.sc[n])||0,old=!prog.lk&&!!(prog.told&&prog.told[n]);
 if(n>1&&!chBeaten(n-1)&&!sc&&!old)return 'Beat the boss of chapter '+(n-1)+' first';
 if(k>0&&sc<k&&!old)return k==3?'Clear stage 3 first':'Clear stage '+k+' first';
 return '';}
// ---------- B-1119: where "Continue" on the home screen goes ----------
// The first chapter whose boss has not fallen, at its first stage not cleared (3 = the boss). Same rules as the map: begin() checks Premium, storyLock() is open for this stage by construction.
// A player who has not started gets "Start your adventure": the first run of B-1114 (cfg.first: Easy, two story lines, the first chord).
const CH_LAST=7;
function nextStory(){let n=1;while(n<=CH_LAST&&chBeaten(n))n++;if(n>CH_LAST)return {done:true,label:'Story complete',sub:'Pick any stage on the map'};
 const k=Math.min(3,(prog.sc&&prog.sc[n])||0),told=!!(prog.told&&prog.told[n]);
 if(n==1&&k==0&&!told&&!prog.played)return {n,k,fresh:true,label:'Start your adventure',sub:'',cfg:{mode:'story',ch:1,how:'story',first:true}};
 return {n,k,label:'Continue',sub:'Chapter '+n+' \u00b7 '+(k==3?'Fight the boss':'Stage '+(k+1)),
  cfg:k==3?{mode:'story',ch:n,how:'boss'}:k==0?{mode:'story',ch:n,how:told?'play':'story'}:{mode:'story',ch:n,how:'play',stage:k}};}
// ---------- daily log, goal and streak ----------
function dayRec(d=dayNum()){prog.days=prog.days||{};return prog.days[d]||(prog.days[d]={n:0,ok:0,cpm:0});}
function logDay(ok){const r=dayRec();r.n++;if(ok)r.ok++;const was=r.n-1<goal()&&r.n>=goal();saveProg();if(was&&typeof popText=='function'){popText('Daily goal reached!',W/2,96,'#7be08a');sfx('stage');buddyGoal();}}
const goal=()=>opt.goal||40;
const skFrozen=d=>!!(prog.frz&&prog.frz[d]);// B-1141: a missed day covered by a streak freeze from a reward box: it keeps the streak but does not count as a day
// the streak forgives ONE missed day (the buddy freezes); two missed days in a row and it goes out
function bstate(){const D=prog.days||{},today=dayNum(),real=d=>!!D[d]&&D[d].n>=goal(),met=d=>real(d)||skFrozen(d);let d=today;while(d>today-3&&!met(d))d--;if(!met(d)||today-d>=3)return{n:0,st:Object.keys(D).some(k=>D[k].n>=goal())?'out':'none'};
 const gap=today-d;let n=0,x=d;while(true){if(met(x)){if(real(x))n++;x--;}else if(met(x-1))x--;else break;}return{n,st:gap>=2?'frozen':'alive',today:gap==0};}
function streak(){const b=bstate();return b.st=='alive'||b.st=='frozen'?b.n:0;}
// B-1121: a streak in danger = a streak (alive or frozen) whose goal is not met yet today, after 18:00 local time; gives the streak length (0 = not in danger)
const hourNow=()=>new Date().getHours(),SK_RISK_HOUR=18;
function skRisk(){const b=bstate();return (b.st=='alive'||b.st=='frozen')&&!b.today&&b.n>0&&hourNow()>=SK_RISK_HOUR?b.n:0;}
const bStage=n=>n>=30?4:n>=7?3:n>=3?2:1;
function logRun(){if(inputNow=='demo'||!G.runT0)return;const min=Math.max(.25,(performance.now()-G.runT0)/60000),cpm=Math.round(G.stats.ok/min);const r=dayRec();r.cpm=Math.max(r.cpm||0,cpm);prog.cpmBest=Math.max(prog.cpmBest||0,cpm);saveProg();return cpm;}
prog.ch=prog.ch||{};prog.ch1=prog.ch1||{};if(prog.stars&&!prog.ch[1])prog.ch[1]={1:{stars:prog.stars,best:prog.best||0}};prog.daily=prog.daily||{};prog.lib=prog.lib||{};
const G={ch:1,chap:null,tier:1,party:[],help:{sev:false,mag:false},world:'meadow',run:null,src:null,ev:null,music:'meadow',fin:'C',state:'menu',mode:'story',stage:0,obs:[],dist:0,score:0,combo:0,lives:5,maxLives:5,color:0,colorT:0,queue:[],done:0,seen:{},paused:false,shake:0,sdx:0,flash:0,wflash:0,stop:0,slow:0,boss:null,stats:{ok:0,miss:0},banner:null,armed:null,last:null,last2:null,beat0:0,pulse:0,nextArr:0,spawned:0,gi:0,hold:false,wasHold:false,vNow:0,runPh:0,tutor:false,prevSp:null};
const hero={y:0,jt:-1,jd:.62,jh:62,hurt:0,atk:0,kx:0,kt:-1,win:0};
// the orchestra runs scattered behind him; helpers fly above and come down to whoever they help
const PARTY=[{id:'min',q:'m',x:122,fy:FY-2,ph:.3,sc:.82,atk:0},{id:'dim',q:'dim',x:86,fy:FY+3,ph:.7,sc:.8,atk:0},{id:'aug',q:'aug',x:50,fy:FY-1,ph:.1,sc:.8,atk:0}];
const HELP={sev:{hx:132,hy:96,x:132,y:96,mode:'home',t:0},mag:{hx:64,hy:84,x:64,y:84,mode:'hug',t:0}};
const fx=[],parts=[],pops=[],shots=[],splats=[];
let setOver=null;// B-1010: while Settings is open on top of a run: {was: the run was already paused, snap: level, tempo and input when it opened}
const playing=()=>G.state=='play'||G.state=='boss'||G.state=='cage';
// Never the same chord twice in a row (Matan): a chord held or still ringing must not clear the next sign too. A repeat at the front of the queue is dropped (a progression keeps its order);
// only a source that gives nothing else (a one-chord drill) may repeat.
const sameCh=(a,b)=>!!b&&a.key==b.key&&a.bass==b.bass;
function nextChord(){for(let n=0;n<64;n++){if(!G.queue.length)G.queue=[...G.src()];if(!sameCh(CH[G.queue[0]],G.lastCh))break;if(n<63)G.queue.shift();}return G.lastCh=CH[G.queue.shift()];}
const pick=a=>a[Math.random()*a.length|0];
function startStage(i){
 Object.assign(G,{state:'play',dieT:0,stage:i,obs:[],done:0,lives:G.run.lives,maxLives:G.run.lives,combo:0,queue:[],lastCh:null,boss:null,paused:false,armed:null,last:null,last2:null,beat0:T,nextArr:0,gi:0,spawned:0,prevSp:null,pendGap:null,hold:false,wasHold:false,next:0,ev:null});
 earBarSync();// the answer bar of the last run never shows in this one
 if(G.lastCfg&&G.lastCfg.first&&i==0)cloudEvent('first_sign');// B-1160: the new player got through the story to the first chord
 if(G.run.warp){G.grey=1;G.warpI=0;setBpm(G.run.bpm);setStageWorld(i,0);G.staticT=0;}
 if(G.mode=='story'||G.mode=='party')G.color=G.colorT=Math.max(G.color,i/3*.85);Object.assign(hero,{hurt:0,jt:-1,y:0,atk:0,kx:0,kt:-1,win:0});
 {const bn=G.run.banner?G.run.banner[i]:[G.run.title,G.mode=='speed'?'It gets faster every 4 chords':G.mode=='daily'?G.run.fam.name+' · 3 hearts':'Play the chord on each sign'];const b=bannerTip(i,typeof bn=='function'?bn():bn);G.banner={t:T,a:b[0],b:b[1]};}$('btns').hidden=false;syncPractice();toastPark();
}
// tension and its release: sus to its own chord, V7 to I (or i)
function resolves(a,b){if(!a||!b)return false;
 // B-1003: a shaky dim chord steps up a half step (Bdim to C, G#dim7 to Am); a half-diminished m7b5 goes up a fourth to its dominant (Bm7b5 to E7)
 if(a.q=='dim'||a.q=='dim7')return (a.root+1)%12==b.root&&qc(b)!='dim';
 if(a.q=='m7b5')return (a.root+5)%12==b.root&&b.q=='7';
 // B-1004: an augmented chord keeps growing: up a fourth into the next chord (Caug to F, Eaug to Am), or in place into its 6th or 7th (the line cliche C Caug C6 C7)
 if(a.q=='aug')return b.q!='aug'&&((a.root+5)%12==b.root||(a.root==b.root&&(b.q=='6'||b.q=='7')));
if(/sus/.test(a.q))return a.root==b.root&&!/sus/.test(b.q)&&(a.q=='sus2'?(b.q==''||b.q=='m'):a.q=='7sus4'?(b.q=='7'||b.q==''):(b.q==''||b.q=='7'));return a.q=='7'&&(a.root+5)%12==b.root&&['','maj7','m','m7'].includes(b.q);}
function spawn(arr){
 const S=STAGES[G.stage],r=Math.random();
 let type=r<S.imp?'imp':r<S.imp+S.flower?'flower':'rock';
 // soft opening: the first chapter starts with two flowers
 if(G.mode=='story'&&G.ch==1&&G.stage==0&&G.spawned<2)type='flower';
 const c=nextChord();
 // sus peaks: a sus chord lifts stones over a gap, the chord that resolves it sets them down (crystal isles: an aug chord grows crystals the same way)
 let gap=null;
 if(G.pendGap){type='plank';gap=G.pendGap;G.pendGap=null;}
 else if(G.run.gaps&&(/sus/.test(c.q)||c.q=='aug')&&G.queue.length&&resolves(c,CH[G.queue[0]])){type='gap';gap={st:'open',t:0};G.pendGap=gap;}
 if(G.pendGap&&type!='gap')G.pendGap=null;
 // swamp: a dim sign is a rock that sinks into the mud as it comes; play it, then the step up, before it is gone
 const sink=!!(G.chap&&G.chap.sink&&G.state=='play'&&qc(c)=='dim');if(sink)type='rock';
 const x=TX+20+(S.v+(type=='imp'?20:0))*Math.max(0,arr-T);
 const o={type,sink:sink?1:0,ch:c,x,rock:type=='gap'&&G.world=='isles'?'wp_isles_crystal_on':Math.random()<.5?'rock1':'rock2',st:'come',t:0,hp:1,fr:0,tut:G.tutor&&G.stage==0&&G.spawned<2,gap};
 if(type=='gap')gap.a=o;if(type=='plank')gap.b=o;
 if(G.prevSp&&!earOn()&&resolves(G.prevSp.ch,c))o.rope=G.prevSp;// in ear training the rope would give the chord away
 G.prevSp=o;G.spawned++;
 G.obs.push(o);G.seen[c.name]=(G.seen[c.name]||0)+1;o.showNotes=G.mode=='micstage'||G.seen[c.name]<=3||G.mode=='party'||G.tier==0||(G.runMiss&&G.runMiss[c.name]>=2);// B-1029: a chord missed twice in this run gets its notes under the sign again
}
function front(){let f=null;for(const o of G.obs)if(o.st=='come'&&(!f||o.x<f.x))f=o;return f;}

// who answers a chord: its quality picks the player; 7 and sus call the helpers
function attacker(c){const k=qc(c),p=k=='min'?PARTY[0]:k=='dim'?PARTY[1]:k=='aug'?PARTY[2]:null;return p&&G.party.includes(p.id)?p:null;}
function origin(c){const p=attacker(c);if(p)return {x:p.x+18,y:p.fy-38-(p.y||0)};return {x:TX+26+hero.kx,y:FY-46-hero.y};}
function fire(o,c,mult){
 // wind-up first, then the release lands on the attack frame
 const p=attacker(c);const k=p?qc(c):'maj',kind=k=='min'?'x7f':k=='aug'?'x7h':k=='dim'?'claw':'x7a';
 if(p)p.atk=.5;else hero.atk=.45;
 after(.12,()=>{const from=origin(c);muzzle(from.x,from.y,kind);
  if(HELP.mag.mode=='fire')shots.push({n:'x7a',x:HELP.mag.x+12,y:HELP.mag.y-18,o,c,t:0,vis:1});
  if(HELP.sev.mode=='dive')shots.push({n:'x7a',x:HELP.sev.x,y:HELP.sev.y-20,o,c,t:0,vis:1});
  if(kind=='claw'){fx.push({n:'x7g',x:o.x,y:FY-30,t:0,fps:14,sc:1.1});sfx('swish');after(.18,()=>hitTarget(o,c,mult));return;}
  shots.push({n:kind,x:from.x,y:from.y,o,c,t:0,mult,pt:!!p});sfx('swish');
 });
}
function muzzle(x,y,kind){const col=kind=='x7f'?['#9fd3ff','#fff']:kind=='claw'?['#c9a2ff','#fff']:fxCols(['#ffd56b','#fff']);for(let i=0;i<10;i++){const a=(Math.random()-.5)*1.6,s=80+Math.random()*120;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.3,dl:3.3,ng:1,col:col[i%2],sz:2});}fx.push({n:'x7e',x,y,t:0,fps:24,sc:.45});}
function sparks(x,y,n,cols=fxCols(['#fff','#ffd56b','#fff1a8'])){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=120+Math.random()*180;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.28,dl:3.6,ng:1,col:cols[i%cols.length],sz:2,streak:1});}}
// every hit: hit-stop, white flash, a push to the right, sparks; everything is over in under 0.3 s
function impactFx(x,y,big,sc=1){G.stop=Math.max(G.stop,(big?.1:.065)*sc);G.shake=Math.max(G.shake,(big?7:4)*sc);G.sdx=1;G.wflash=Math.max(G.wflash,(big?.16:.08)*sc);if(!atkNow){fx.push({n:'x7b',x,y,t:0,fps:18,sc:(big?1.5:1.15)*Math.max(.7,sc)});fx.push({n:'x7e',x,y,t:0,fps:22,sc:big?1.1:.75});sparks(x,y,big?26:14);}}
// a rock melts into notes that drift away on the wind
function dissolve(o){const m=META[o.rock],s=o.rock=='rock1'?.8:.9,w=m.fw*s*.7,hh=(m.by-m.ty)*s;
 for(let i=0;i<16;i++)parts.push({x:o.x+(Math.random()-.5)*w,y:FY-4-Math.random()*hh,vx:25+Math.random()*70,vy:-25-Math.random()*45,life:1.5,dl:.75,ng:1,note:1,ph:Math.random()*6,col:i%3?'#fff4dc':'#ffd56b'});
 for(let i=0;i<22;i++)parts.push({x:o.x+(Math.random()-.5)*w,y:FY-Math.random()*hh,vx:(Math.random()-.3)*90,vy:-40-Math.random()*80,life:.7,dl:1.6,col:i%2?'#8b7d70':'#6a5f58',sz:2});}
function addSplat(x,R){splats.push({x,d:G.dist,R,t:T});}
function hitTarget(o,c,mult=1,s){
 if(s&&s.vis){sparks(o.x,o.type=='note'?o.y:FY-30,8,['#ff8f8f','#9fd3ff','#fff']);return;}
 if(!o||o.dead||o.hit)return;o.hit=1;const big=mult>1;
 if(o.type=='duel'){duelLand(o);return;}
 if(o.type=='imp'){o.dead=T;o.flash=.12;o.kb=big?26:18;impactFx(o.x,FY-30,big);sfx(big?'big':'impact');addSplat(o.x,big?120:85);after(.1,()=>fx.push({n:'x7d',x:o.x+14,y:FY-40,t:0,fps:14,sc:.9}));}
 else if(o.type=='rock'||o.type=='gap'){o.dead=T;impactFx(o.x,FY-24,big,.75);dissolve(o);sfx('crumble');addSplat(o.x,big?110:75);if(o.gap&&o.gap.st=='open'){o.gap.st='float';o.gap.t=T;}}
 else if(o.type=='plank'){o.hitT=T;const gp=o.gap;gp.st='built';gp.t=T;impactFx(o.x+44,GY+4,big,.7);sfx('impact');addSplat(o.x+40,big?120:90);for(let i=0;i<10;i++)parts.push({x:o.x+16+Math.random()*56,y:GY+2,vx:(Math.random()-.5)*60,vy:-40-Math.random()*40,life:.6,dl:1.6,col:i%2?'#ffd56b':'#fff4dc',sz:2});}
 else if(o.type=='flower'){o.bloom=T;fx.push({n:'x7d',x:o.x,y:FY-38,t:0,fps:14,sc:big?1.3:1});sparks(o.x,FY-30,10,['#ffd56b','#ff8fb8','#fff']);sfx('bloom');addSplat(o.x,big?135:100);}
 else if(o.type=='note'){o.dead=T;impactFx(o.x,o.y,false,.6);sfx('impact');}
 else if(o.type=='thorn'){sparks(o.x,o.y,16,['#cfd8ff','#fff','#9fd3ff']);impactFx(o.x,o.y,false,.5);sfx('crumble');}
 else if(o.type=='swing'){o.dead=T;impactFx(o.x,FY-38,big,.8);sfx('impact');}
 else if(o.type=='core'){const b=G.boss;b.flash=.12;impactFx(b.x-6,FY-70,big||o.fin);sfx(o.fin?'big':'impact');if(o.dmg){b.hp=Math.max(0,b.hp-o.dmg);if(b.hp<=0&&!b.fin&&!b.dead)startFinale();}}
}
// tension that resolves pays double: V7 to I, and sus to its own major
function bonusFor(c){return resolves(G.last2,c)?3:1;}
// helpers: the 7 charges next to the player on a 7 chord and dives on the resolution;
// a sus chord sends the red magnet down to hold the attack; no resolution and it goes home disappointed
function tension(c,mult){
 const m=HELP.mag,s=HELP.sev,L=G.last2;
 if(G.help.mag&&m.mode=='apart'){if(mult==3&&L&&/sus/.test(L.q)){m.mode='fire';m.t=T;}else magSad();}
 if(G.help.sev&&s.mode=='charge'){if(mult==3&&L&&L.q=='7'){s.mode='dive';s.t=T;fx.push({n:'x7i',x:s.x,y:s.y-20,t:0,fps:16,sc:1});sfx('zap7');}else{s.mode='home';popText('Unresolved...',TX-30,FY-112,'#bbb');}}
 if(G.help.mag&&/sus/.test(c.q)){m.mode='apart';m.t=T;popText('Suspended...',TX+10,FY-124,'#9fd3ff');}
 if(G.help.sev&&c.q=='7'){s.mode='charge';s.t=T;sfx('zap7');popText('Tension!',TX-20,FY-124,'#ffe066');}
}
function magSad(){const m=HELP.mag;m.mode='sad';m.t=T;popText('Unresolved...',TX+30,FY-112,'#bbb');sparks(m.x+16,m.y-20,10,['#888','#aaa','#666']);sfx('fizz');}
function loseTension(){if(G.help.mag&&HELP.mag.mode=='apart')magSad();if(HELP.sev.mode=='charge')HELP.sev.mode='home';}

function success(o){
 o.st='ok';o.t=T;o.tut=false;G.combo++;G.stats.ok++;const c=o.ch;
 G.last2=G.last;G.last=c;const mult=bonusFor(c);
 G.score+=(100+Math.min(G.combo,20)*10)*(mult>1?2:1);
 if(G.run.free)G.colorT=Math.min(1,(G.done+1)/STAGES[0].n);else G.colorT=Math.min(G.state=='boss'?1:(G.stage+1)/3*.85,G.colorT+.85/3/STAGES[G.stage].n*(o.type=='flower'?1.6:1));
 stat(c.name,true,T-(o.armT||T));raceHit();buddyReact(true);hitFx((T-(o.armT||T))<1.1?'perfect':'good',o);
 sfx('ok');demoPlay(c);
 if(G.help.mag||G.help.sev)tension(c,mult);
 if(G.mode=='speed'&&G.stats.ok%4==0){setBpm(BPM+4);popText('Faster! '+BPM+' BPM',W/2,96,'#ffd56b');}
 // no jumping at all: every obstacle, the boss pendulum too, is answered with an attack
 if(raceOn())o.dead=T;else fire(o,c,mult);// B-1149: in a duel the hit flies to the other hero (duelStrike)
 if(mult>1)popText('Resolved! x2',TX+20,FY-118,'#ffd56b');
 if(!raceOn()&&!(earOn()&&G.run.earWhat=='prog'))popText(o.type=='flower'?(G.world=='forest'?'Glow!':G.world=='city'?'Light up!':G.world=='swamp'?'Firefly!':G.world=='isles'?'Sparkle!':'Bloom!'):o.type=='rock'?'Poof!':o.type=='swing'?'Blocked!':o.type=='gap'?(G.world=='isles'?'Growing...':'Lifted...'):o.type=='plank'?(G.world=='isles'?'Ping!':'Landed!'):'Nice!',o.x,FY-96,'#fff6c2');
}
function demoPlay(c){if(inputNow!='demo'||!ac)return;for(const pc of c.pcs){const v=noteOn(60+pc,.5);setTimeout(()=>noteOff(v),420);}}
function fail(o,why){
 o.st='bad';o.t=T;G.combo=0;G.stats.miss++;G.last=null;stat(o.ch.name,false);buddyReact(false);hitFx('miss',o);
 if(G.help.mag||G.help.sev)loseTension();
 if(G.boss&&G.boss.kind=='static'&&!G.boss.missSaid){G.boss.missSaid=1;after(.55,()=>{if(G.state!='boss'||!G.boss||G.boss.dead||G.boss.fin)return;story(V_MISS,()=>{G.state='boss';$('btns').hidden=false;});});}
 if(o.type=='flower')why=G.world=='forest'||G.world=='city'||G.world=='swamp'||G.world=='isles'?'Still dark...':'Still grey...';// B-1066: a missed flower costs a heart like every other sign (it used to return before the heart was taken)
 if(o.type=='plank'){const gp=o.gap;gp.st='fell';gp.t=T;after(.7,()=>{gp.st='built';gp.t=T;gp.grey=1;});}
 if(o.type=='imp')o.att=T;
 if(!G.run.free)G.lives--;hero.hurt=.7;hero.kx=o.type=='rock'?-26:-14;if(o.type=='rock')hero.kt=0;G.shake=7;G.sdx=-1;G.flash=1;G.stop=.06;sfx('hurt');
 popText(why||'Ouch!',TX+10,FY-110,'#ffb3a8');
 if(G.lives<=0&&!G.run.free){G.state='dying';G.dieT=T;after(.8,gameOver);}
}
function gameOver(){if(G.state!='dying')return;markHard(true);cloudRunEnd('lose');const wasBoss=!!G.boss;G.state='over';$('btns').hidden=true;showKb(false);
 if(G.mode=='daily'||G.mode=='speed'){runEnd(false);return;}
 $('oT').textContent='Out of hearts';plate('OOPS');$('oS').textContent=wasBoss?G.run.bossLose:G.run.lose+' Try stage '+(G.stage+1)+' again.';$('oX').innerHTML='';G.retry=wasBoss?'boss':G.stage;$('bRetry').textContent='Try again';$('over').hidden=false;}
function popText(t,x,y,c){pops.push({t,x,y,c,life:1});}
const hfx=[];function hitFx(k,o){if(!raceOn()&&o&&o.sx!=null)hfx.push({k,x:o.sx,y:o.sy+o.sh*.5,t:T});}
function burst(x,y,n,cols){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=40+Math.random()*110;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,life:1,col:cols[i%cols.length]});}}
