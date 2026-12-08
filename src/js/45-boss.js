// 45-boss.js (gameplay): Bosses: the metronome, the echo willow and the giant bell; the finale, victory screen and the results panel.
// ---------- bosses: the metronome (sprites), the echo willow and the giant bell (drawn in code) ----------
const BOSS={metro:{hp:6,x:530,cx:-6,cy:-70},willow:{hp:6,x:520,cx:0,cy:-92},bell:{hp:6,x:520,cx:0,cy:-148}};
const tc=s=>s.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
// boss difficulty by tier (advisor r9): more HP and phases, faster each phase, key changes and memory signs on Hard
const BT=[{hp:1,ph:2,def:3,refill:9,bpm:0,win:[.13,.24],key:0,fade:0,heal:0},{hp:1.5,ph:3,def:4,refill:2,bpm:8,win:[.13,.24],key:1,fade:0,heal:0},{hp:2,ph:4,def:4,refill:1,bpm:12,win:[.10,.20],key:2,fade:1,heal:.5}];
function startBoss(){
 const C=G.chap,D=BOSS[C.boss],bt=BT[tdx(G.tier||0)];
 Object.assign(G,{state:'boss',obs:[],lives:G.run.lives,combo:0,armed:null,queue:[],last:null,last2:null,paused:false,beat0:T,hold:false,ev:null});
 G.boss={bt,phase:0,seqK:0,bpm0:BPM,kind:C.boss,D,hp:Math.round(D.hp*bt.hp),max:Math.round(D.hp*bt.hp),beat0:T,anim:'b_idle',at:0,next:2.4,streak:0,open:false,seq:null,si:0,st:0,cnt:0,cn:0,x:VX1+140,dead:0,flash:0,act:null,fin:null,lift:0,ring:-9,call:-1};
 const sq=G.run.seq.join(' ');
 G.banner={t:T,a:tc(C.bossName)+(bt.ph>2?' · '+bt.ph+' phases':''),b:C.boss=='willow'?'Defend '+bt.def+' times. Then echo her phrase on the beat':C.boss=='bell'?'Defend '+bt.def+' times. Then lift and drop him: '+sq:'Defend '+bt.def+' times. Then play '+sq+' ON THE BEAT'};
 sfx('stage');$('btns').hidden=false;Object.assign(hero,{hurt:0,jt:-1,y:0,atk:0,kx:0,kt:-1});
}
function bossHeal(b){if(!b.bt||!b.bt.heal)return;const floor=b.max*(1-b.phase/b.bt.ph);const nh=Math.min(floor,b.hp+b.bt.heal);if(nh>b.hp){b.hp=nh;popText('The boss heals!',b.x-40,FY-190,'#ff8f6b');}}
function bossPhase(b,ph){b.phase=ph;b.crackT=T;const bt=b.bt;G.lives=Math.min(G.run.lives,G.lives+bt.refill);
 if(bt.bpm){setBpm(BPM+bt.bpm);G.beat0=T;b.beat0=T;}
 let kmsg='';if(bt.key==1)b.seqK=[0,5,7,0][ph%4];else if(bt.key==2)b.seqK=1+Math.floor(Math.random()*11);if(bt.key){kmsg=' · key of '+CH[trans(G.run.seq[0],b.seqK)].name.replace(/m.*$/,'m').replace(/7|maj|sus.*$/g,'');}
 b.streak=Math.max(0,b.streak-1);b.next=2.2;bossAnim(b,'b_hit');b.flash=.3;G.shake=8;sfx('stage');
 G.banner={t:T,a:'Phase '+(ph+1)+' of '+bt.ph,b:(bt.bpm?'Faster: '+BPM+' BPM':'')+kmsg+(b.fadeNext=bt.fade&&ph>=2?' · remember the chords!':'')+(bt.refill<9?' · +'+bt.refill+' heart'+(bt.refill>1?'s':''):' · hearts refilled'),boss:1};}
function bossAnim(b,n){if(b.anim!=n){b.anim=n;b.at=T;}}
const coreXY=b=>({x:b.x+b.D.cx,y:FY+b.D.cy});
// the willow plays her phrase before you echo it (a soft chord and its echo)
function playCall(c){if(!ac||inputNow=='mic')return;for(const pc of c.pcs){const m=57+((pc-9+12)%12);const v=noteOn(m,.45);setTimeout(()=>noteOff(v),380);setTimeout(()=>{const w=noteOn(m,.18);setTimeout(()=>noteOff(w),300);},260);}}
function bossUpdate(dt){
 const b=G.boss;b.x+=(b.D.x-b.x)*Math.min(1,dt*2);b.flash=Math.max(0,b.flash-dt);
 b.lift+=((b.liftT||0)-b.lift)*Math.min(1,dt*8);
 {const k=Math.floor((T-b.beat0)/BEAT);if(!b.dead&&!b.fin&&k!=b.lastBeat){b.lastBeat=k;if(b.kind=='metro')sfx(k%4==0?'tick':'tock');}}
 if(b.dead){bossAnim(b,'b_healed');if(T-b.dead>3.2&&G.state=='boss'){G.state='win';victory();}return;}
 if(b.fin){finaleUpdate(b);return;}
 const lost=1-b.hp/b.max;   // 0 at full health, 1 when beaten
 if(b.open){
  bossAnim(b,'b_core');
  // count-in: 1 2 3 4 (the willow sings her phrase on those beats), then the sequence starts on the next beat
  if(T<b.st-.3){const n=Math.floor((T-b.cnt)/BEAT)+1;
   if(b.kind=='willow'){const i=Math.max(0,Math.min(3,n-1));hint=new Set(n>=1?b.seq[i].pcs:[]);if(n>=1&&n<=4&&n!=b.cn){b.cn=n;b.call=n-1;playCall(b.seq[n-1]);sfx('count');}}
   else{hint=new Set(b.seq[0].pcs);if(n>=1&&n<=4&&n!=b.cn){b.cn=n;sfx('count');}}
   return;}
  b.call=-1;
  const c=b.seq[b.si];hint=new Set(c?c.pcs:[]);
  if(c&&matchNow(c,b.si==0?b.st-.3:b.st)){const off=beatOff(b,inputNow=='mic'?.12:inputNow=='keys'?.03:0),ao=Math.abs(off);const W_=b.bt?b.bt.win:[.13,.24],r=ao<W_[0]?'perfect':ao<W_[1]?'good':'off';b.si++;b.st=T;demoPlay(c);hero.atk=.45;
   if(b.kind=='bell'){if(/sus/.test(c.q))b.liftT=1;else{b.liftT=0;b.ring=T;sfx('bell');}}
   if(r=='off'){popText('Off beat!',b.x-40,FY-170,'#ddd');sfx('hurt');bossHeal(b);}
   else{sfx('ok');const dmg=r=='perfect'?1:.5,cp=coreXY(b);shots.push({n:'x7a',x:TX+26,y:FY-46,o:{type:'core',x:cp.x,y:cp.y,dmg},c,t:0,mult:r=='perfect'?3:1});popText(r=='perfect'?'PERFECT!':'Good',W/2,104,r=='perfect'?'#ffd56b':'#9fd3ff');if(r=='perfect')fx.push({n:'x7e',x:W/2,y:H-34,t:0,fps:16,sc:.7});G.colorT=Math.min(1,G.colorT+.02);G.score+=r=='perfect'?300:150;}
   if(b.si>=b.seq.length){b.open=false;b.next=2.6;G.score+=800;b.liftT=0;
    after(.32,()=>{if(b.fin||b.dead)return;bossAnim(b,'b_hit');b.flash=.15;G.shake=10;G.sdx=1;G.stop=.12;sfx('big');const cp=coreXY(b);fx.push({n:'x7d',x:cp.x-4,y:cp.y-20,t:0,fps:12,sc:1.6});burst(cp.x-4,cp.y-20,30,['#ffd56b','#ff8fb8','#fff']);});}}
  else if(T-b.st>BEAT*6){b.open=false;b.next=1.6;b.liftT=0;bossHeal(b);popText(b.kind=='willow'?'She stopped listening...':'The core closed...',b.x-40,FY-180,'#ddd');}
  return;
 }
 if(b.anim=='b_hit'&&T-b.at<.6)return;
 if(b.act){const a=b.act;
  if(a.k=='warn'){bossAnim(b,'b_warn');if(T-b.at>.65){a.k=a.kind;b.at=T;bossAnim(b,a.kind=='swing'?'b_swing':'b_spit');
    if(a.kind=='swing'){G.obs.push({type:'swing',ch:nextChord(),x:b.x-80,v:130+lost*48+(b.phase||0)*14,st:'come',t:0});sfx('swish');}
    else{const n=1+(lost>.3?1:0)+(lost>.6?1:0)+(b.phase>=3?1:0),y0=b.kind=='bell'?FY-120:FY-150;for(let i=0;i<n;i++)G.obs.push({type:'note',ch:nextChord(),x:b.x-60-i*70,y:y0,y0,vx:-(95+lost*36),st:'come',t:0,w:i});}}}
  else if(T-b.at>.7){b.act=null;bossAnim(b,'b_idle');}
  return;
 }
 if(!G.obs.some(o=>o.st=='come')){b.next-=dt;bossAnim(b,'b_idle');
  if(b.bt&&!b.open){const ph=Math.min(b.bt.ph-1,Math.floor((1-b.hp/b.max)*b.bt.ph+1e-6));if(ph>b.phase){bossPhase(b,ph);return;}}
  if(b.next<=0){
   if(b.streak>=(b.bt?b.bt.def:3)){b.open=true;b.seq=G.run.seq.map(n=>CH[trans(n,b.seqK||0)]);b.fadeOn=b.bt&&b.bt.fade&&b.phase>=2;b.si=0;b.cnt=qBeat(T+.3);b.st=b.cnt+4*BEAT;b.cn=0;b.streak=0;popText(b.kind=='willow'?'Listen to her phrase...':'Core open! Count in...',W/2,110,'#ffd56b');return;}
   b.act={k:'warn',kind:Math.random()<.5?'swing':'spit'};b.at=T;b.next=1.1;
  }
 }
}
// fortissimo: the finishing chord, everyone plays it together
function startFinale(){const b=G.boss;b.open=false;b.liftT=0;b.fin={st:'prompt',t:T};G.obs=[];G.armed=null;bossAnim(b,'b_hit');sfx('stage');G.banner=null;}
function finaleUpdate(b){const f=b.fin,C=CH[G.fin];
 if(f.st=='prompt'){if(T-b.at>.6)bossAnim(b,'b_core');hint=new Set(C.pcs);if(T-f.t>.8&&matchNow(C,f.t+.8)){f.st='blast';f.t=T;G.slow=1.3;demoPlay(C);fortissimo(b);}return;}
 if(f.st=='blast'&&T-f.t>1.2){f.st='done';b.dead=T;G.colorT=1;popText(G.run.healed,W/2,120,'#ffd56b');sfx('fanfare');if(b.kind=='bell')sfx('bell');}
}
function fortissimo(b){
 const cp=coreXY(b),tx=cp.x,ty=cp.y,C=CH[G.fin],tgt=()=>({type:'core',x:tx,y:ty,dmg:0,fin:1});
 hero.atk=.45;muzzle(TX+26,FY-46,'x7a');shots.push({n:'x7a',x:TX+26,y:FY-46,o:tgt(),c:C,t:0,mult:3});
 for(const p of PARTY){if(!G.party.includes(p.id))continue;p.atk=.5;const kind=p.q=='m'?'x7f':p.q=='aug'?'x7h':'claw';const fr={x:p.x+18,y:p.fy-38};muzzle(fr.x,fr.y,kind);if(kind=='claw')fx.push({n:'x7g',x:tx,y:ty,t:0,fps:14,sc:1.4});else shots.push({n:kind,x:fr.x,y:fr.y,o:tgt(),c:C,t:0,mult:3});}
 if(G.help.sev){const s=HELP.sev;s.mode='dive';s.t=T;shots.push({n:'x7a',x:s.x,y:s.y-20,o:tgt(),c:C,t:0,vis:1});}
 if(G.help.mag){const m=HELP.mag;m.mode='re';m.t=T;fx.push({n:'x7j',x:m.hx,y:m.hy-20,t:0,fps:12,sc:1});}
 G.colorT=1;addSplat(TX,700);addSplat(tx,700);G.wflash=.25;G.shake=12;G.sdx=1;sfx('big');sfx('hearts');
 burst(tx,ty,40,['#ff6b8a','#ffd56b','#7be08a','#6bc8ff','#b98aff']);
}
function victory(){$('btns').hidden=true;showKb(false);const s=G.score.toLocaleString('en-US');
 story(G.mode=='party'?[['s6','','Party test complete. '+s+' points, '+G.stats.ok+' chords right.']]:G.run.end,()=>endPanel(s));}
function bStars(n,medal){const d=document.createElement('div');d.className='bstars';if(medal){const m=new Image();m.className='md';m.src=UIK[['','medal_bronze','medal_silver','medal_gold'][n]]||'';m.alt=['','Bronze','Silver','Gold'][n]+' medal';d.append(m);}for(let i=0;i<3;i++){const s=new Image();s.src=UIK[i<n?'star_big_full':'star_big_empty']||'';s.alt=i<n?'star':'no star';d.append(s);}d.setAttribute('aria-label',n+' of 3 stars');return d;}
function plate(t){$('oPl').textContent='';}
function masterCheck(st,box){if(st>=3&&G.tier==2&&!prog.master&&G.mode!='place'&&G.mode!='demo'){prog.master=true;saveProg();badge('master');const p=document.createElement('p');p.className='note';p.innerHTML='<b>Master level unlocked!</b> Jazz chords in every key, very fast. Turn it on in Settings.';box.append(p);}}
function stars(){return G.stats.miss<=2?3:G.stats.miss<=6?2:1;}
function endPanel(s){G.state='menu';const st=stars(),C=G.chap;$('oX').innerHTML='';const cpm=logRun();
 if(G.lastCfg&&G.lastCfg.bonus=='boss'){prog.bonus=prog.bonus||{};prog.bonus[C.n+'boss']=1;saveProg();}
 if(G.mode=='story'){const pc=prog.ch[C.n]||(prog.ch[C.n]={});const r=pc[G.tier]||(pc[G.tier]={stars:0,best:0});r.stars=Math.max(r.stars,st);r.best=Math.max(r.best,G.score);prog.played=true;saveProg();}
 $('oT').textContent=G.mode=='party'?'Party test complete!':'Chapter '+C.n+' complete!';const o=$('oS');o.textContent='';const sp=bStars(st,true);plate('CLEAR!');
 o.append(sp,s+' points · '+G.stats.ok+' chords right · '+G.stats.miss+' missed · '+TIERS[G.tier].name+(cpm?' · '+cpm+' chords/min':''));
 if(G.lastCfg&&G.lastCfg.bonus=='boss')$('oT').textContent='Bonus star: Boss, one heart!';
 masterCheck(st,$('oX'));badgeRun(st);
 if(G.mode=='story'&&CHAPTERS[C.n+1]){const nb=document.createElement('button');nb.className='go';nb.textContent='Next: Chapter '+(C.n+1);nb.onclick=()=>{$('over').hidden=true;begin({mode:'story',ch:C.n+1,how:'story'});};$('oX').append(nb);}
 if(G.mode=='story'&&G.tier>0&&st==1){const p=document.createElement('p');p.className='note';p.textContent='That was a tough one. You can switch to '+TIERS[G.tier-1].name+' any time.';const eb=document.createElement('button');eb.className='ghost';eb.textContent='Switch to '+TIERS[G.tier-1].name;eb.onclick=()=>{opt.tier=G.tier-1;saveOpt();eb.textContent='Switched ✓';hubInfo();};$('oX').append(p,eb);}
 if(G.mode=='story'&&G.tier<2&&st==3){const p=document.createElement('p');p.className='note';p.textContent='Three stars! Ready for '+TIERS[G.tier+1].name+'? Same story, harder chords.';const ub=document.createElement('button');ub.className='ghost';ub.textContent='Switch to '+TIERS[G.tier+1].name;ub.onclick=()=>{opt.tier=G.tier+1;saveOpt();ub.textContent='Switched ✓';hubInfo();};$('oX').append(p,ub);}
 $('bRetry').textContent='Play again';G.retry='again';$('over').hidden=false;}

