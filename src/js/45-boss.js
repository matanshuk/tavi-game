// 45-boss.js (gameplay): Bosses: the metronome, the echo willow and the giant bell; the finale, victory screen and the results panel.
// ---------- bosses: the metronome (sprites), the echo willow and the giant bell (drawn in code) ----------
const BOSS={metro:{hp:6,x:530,cx:-6,cy:-70},willow:{hp:6,x:520,cx:0,cy:-92},bell:{hp:6,x:508,cx:0,cy:-90},jukebox:{hp:6,x:520,cx:0,cy:-88},shadow:{hp:6,x:490,cx:0,cy:-100},prism:{hp:6,x:500,cx:0,cy:-124},static:{hp:6,x:500,cx:0,cy:-122}};
const tc=s=>s.toLowerCase().replace(/(^|\s)\w/g,c=>c.toUpperCase());
// boss difficulty by tier (advisor r9): more HP and phases, faster each phase, key changes and memory signs on Hard
const BT=[{hp:1,ph:2,def:3,refill:9,bpm:0,win:[.13,.24],key:0,fade:0,heal:0,gap:1.8},{hp:1.5,ph:3,def:4,refill:2,bpm:8,win:[.13,.24],key:1,fade:0,heal:0,gap:1.5},{hp:2,ph:4,def:4,refill:1,bpm:12,win:[.10,.20],key:2,fade:1,heal:.5,gap:1.2}];
// gap (B-1087): the least time in seconds between two notes of one volley reaching the hero. The volley grows to 3-4 notes as the boss weakens; they used to fly 70 px apart (about .55 s), too fast to play with the mic, so in the last phase they could not be played in time
function startBoss(){
 const C=G.chap,D=BOSS[C.boss],bt0=BT[tdx(G.tier||0)],bt=C.boss=='static'?{...bt0,ph:bt0.ph+1}:bt0;   // B-1016: Static has one phase more than the others (Easy 3, Medium 4, Hard 5), the last one is the storm
 Object.assign(G,{state:'boss',dieT:0,bossCh:[],obs:[],lives:G.run.bossLives||G.run.lives,maxLives:G.run.bossLives||G.run.lives,combo:0,armed:null,queue:[],last:null,last2:null,paused:false,beat0:T,hold:false,ev:null});
 G.boss={bt,phase:0,seqK:0,bpm0:BPM,kind:C.boss,D,hp:Math.round(D.hp*bt.hp),max:Math.round(D.hp*bt.hp),beat0:T,anim:'b_idle',at:0,next:2.4,streak:0,open:false,seq:null,si:0,st:0,cnt:0,cn:0,x:VX1+140,dead:0,flash:0,act:null,fin:null,lift:0,ring:-9,call:-1};
 if(C.boss=='static'){Object.assign(G.boss,{mech:0,base:0,sw:1});G.world='volcano';G.grey=0;G.stage=0;G.staticT=T;}
 const sq=G.run.seq.join(' ');
 const bossTip=C.boss=='willow'?'Defend '+bt.def+' times. Then echo her phrase on the beat':C.boss=='bell'?'Defend '+bt.def+' times. Then lift and drop him: '+sq:C.boss=='jukebox'?'Defend '+bt.def+' times. Then finish his song on the beat: '+sq:C.boss=='shadow'?'Defend '+bt.def+' times. Then freeze him and land him: '+sq:C.boss=='prism'?'Defend '+bt.def+' times. Then play the true chord of each sign: '+sq:'Defend '+bt.def+' times. Then play '+sq+' ON THE BEAT';
 toastPark();G.banner={t:T,a:tc(C.bossName)+(bt.ph>2?' · '+bt.ph+' phases':''),b:G.mode=='story'?(tipOnce('bossb.'+C.n,bossTip,C.n)||'Defend '+bt.def+' times'):bossTip};
 sfx('stage');$('btns').hidden=false;Object.assign(hero,{hurt:0,jt:-1,y:0,atk:0,kx:0,kt:-1});
}
// B-1004: the Crystal Prism and the Auggie reflections: fake chord names that sound different from the true one (an aug chord has the same notes in three roots, so Caug and Eaug can never be each other's fake)
const pcKey=c=>[...c.pcs].sort((a,b)=>a-b).join(',');
function fakeNames(real,n,near){const r=real.root,base=['','m','7','sus4','dim','6','m7'].map(q=>SP[r]+q);
 if(!near)for(const d of [5,7,2,9,4])for(const q of ['','m'])base.push(SP[(r+d)%12]+q);else for(const d of [5,7])base.push(SP[(r+d)%12]);
 const seen=new Set([pcKey(real)]),out=[];
 for(const nm of base.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])){const k=pcKey(CH[nm]);if(seen.has(k))continue;seen.add(k);out.push(nm);if(out.length>=n)break;}
 return out;}
// B-1015: from phase 3 on Hard the two fake copies only show "?" (the true copy keeps its readable name and its chord is also played), so a name is always readable (not with the mic: the game stays silent so the mic is not confused)
const prismEcho=(b,ph=b.phase)=>!!(b.bt&&b.bt.fade&&ph>=2)&&inputNow!='mic';
function prismTrio(c,b,live){const echo=prismEcho(b),fk=fakeNames(c,2,!!(b.bt&&b.bt.fade)),slot=Math.floor(Math.random()*3),names=[];let j=0;for(let k=0;k<3;k++)names.push(k==slot?c.name:fk[j++]);
 if(live!=null&&echo)after(live,()=>{if(G.state=='boss')playCall(c);});return {slot,names,echo};}
// B-1005: Static, the frozen Conductor. One phase per pair of lands (mech = the phase number): 0 the beat swings faster and slower (staticOpen), 1 call and answer (he plays his phrase, you echo it: the willow's count-in),
// 2 hold and land (a chord that wants home is held, the next one lands it), 3 shaky and growing chords (signs shake, aug signs swell). Each phase asks the chords of its pair of lands (G.stage 0, 0, 1, 2).
const STATIC_MECH=['tempo swings','call and answer','hold and land','shaky and growing chords','THE STORM: swings, shaking signs and noise together'];
// B-1016: the last phase of every difficulty is the storm (mech 4); the earlier ones keep their own mechanic in order
const staticMech=(b,ph)=>ph>=b.bt.ph-1?4:Math.min(3,ph);
const bCall=b=>b.kind=='willow'||(b.kind=='static'&&b.mech==1);
// noise may cover part of a sign while it is still far from the hero (it clears for the last ~1 s, and it flickers): 1 = the right half, 2 = the left half
const staticNz=b=>b.phase>=1&&Math.random()<[.25,.35,.45][tdx(G.tier)]?(Math.random()<.5?1:2):0;
// the beat swings before each count-in in the first phase, and settles back after the sequence
function staticOpen(b){b.base=BPM;if(b.mech!=0&&b.mech!=4)return;b.sw=-(b.sw||1);const d=[8,10,12][tdx(G.tier)]*(b.mech==4?1.3:1)|0;setBpm(b.base+b.sw*d);G.beat0=T;b.beat0=T;popText(b.sw>0?'Faster!':'Slower!',W/2,126,'#ffb36b');}
function staticClose(b){if(b.base){setBpm(b.base);G.beat0=T;b.beat0=T;b.base=0;}}
// stage 1 of the finale: Static warps the tempo a little with every sign, until the Metronome steadies it. The next arrival keeps its place; the beat grid is re-anchored on it
function warpTempo(){const k=G.warpI=(G.warpI||0)+1,d=[-8,6,-5,8,-7,5,-8,4][k%8];setBpm(G.run.bpm*(1+d*.011));G.beat0=G.nextArr;if(k==1)popText('Static warps the beat!',W/2,126,'#ffb36b');}
function setStageWorld(i,j){G.world=G.chap.stageWorlds[Math.min(i,2)][j];G.stageHalf=j;G.staticT=T;}
// B-1016: the mid-fight moment: the colour bursts back, the six healed bosses run in and cheer for a few seconds, then the storm starts
function staticStorm(b){b.cheerT=T;G.colorT=Math.min(1,G.colorT+.15);G.wflash=.3;G.shake=14;sfx('fanfare');popText('Your friends cheer you on!',W/2,126,'#ffd56b');
 for(let i=0;i<6;i++)after(i*.15,()=>burst(150+i*70,FY-60-(i%2)*30,18,['#ff6b8a','#ffd56b','#7be08a','#6bc8ff','#b98aff','#fff']));}
function bossHeal(b){if(!b.bt||!b.bt.heal)return;const floor=b.max*(1-b.phase/b.bt.ph);const nh=Math.min(floor,b.hp+b.bt.heal);if(nh>b.hp){b.hp=nh;popText('The boss heals!',b.x-40,FY-190,'#ff8f6b');}}
function bossPhase(b,ph){b.phase=ph;b.crackT=T;const bt=b.bt;G.lives=Math.min(G.maxLives,G.lives+bt.refill);
 if(bt.bpm){setBpm(BPM+bt.bpm);G.beat0=T;b.beat0=T;}
 let kmsg='';if(bt.key==1)b.seqK=[0,5,7,0][ph%4];else if(bt.key==2)b.seqK=1+Math.floor(Math.random()*11);if(bt.key){kmsg=' · key of '+CH[trans(G.run.seq[0],b.seqK)].name.replace(/m.*$/,'m').replace(/7|maj|sus.*$|aug|6/g,'');}
 if(b.kind=='shadow'){b.seqK=bt.key?(ph*3)%12:0;kmsg=bt.key?' · the shadow slides: signs shift 3 keys':' · the shadow slides';b.x=b.D.x+(ph%2?44:-44);b.freeze=0;}
 if(b.kind=='prism'&&prismEcho(b,ph))kmsg+=' · two copies are fakes (?): play the named one!';
 if(b.kind=='static'){b.mech=staticMech(b,ph);G.stage=[0,0,1,2,2][b.mech];G.queue=[];kmsg=' · '+STATIC_MECH[b.mech]+kmsg;if(b.mech==4)staticStorm(b);}
 b.streak=Math.max(0,b.streak-1);b.next=2.2;bossAnim(b,'b_hit');b.flash=.3;G.shake=8;sfx('stage');
 G.banner={t:T,a:'Phase '+(ph+1)+' of '+bt.ph,b:(bt.bpm?'Faster: '+BPM+' BPM':'')+kmsg+(b.fadeNext=bt.fade&&ph>=2?' · remember the chords!':'')+(bt.refill<9?' · +'+bt.refill+' heart'+(bt.refill>1?'s':''):' · hearts refilled')+(lastSong(b)?' · the last song: ii V I':''),boss:1};}
// the Stuck Jukebox ends on a ii V I in its last phase
const lastSong=b=>!!(G.run.last&&b.bt&&b.bt.ph>1&&b.phase>=b.bt.ph-1);
function bossAnim(b,n){if(b.anim!=n){b.anim=n;b.at=T;}}
const coreXY=b=>({x:b.x+b.D.cx,y:FY+b.D.cy});
// the willow plays her phrase before you echo it (a soft chord and its echo)
function playCall(c){if(!ac||inputNow=='mic')return;for(const pc of c.pcs){const m=57+((pc-9+12)%12);const v=noteOn(m,.45);setTimeout(()=>noteOff(v),380);setTimeout(()=>{const w=noteOn(m,.18);setTimeout(()=>noteOff(w),300);},260);}}
// B-1087: send the notes of a volley that are due
function bossPend(b){if(!b.pend)return;while(b.pend.length&&T>=b.pend[0].at)G.obs.push(b.pend.shift().mk());}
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
   if(bCall(b)){const i=Math.max(0,Math.min(3,n-1));hint=new Set(n>=1?b.seq[i].pcs:[]);if(n>=1&&n<=4&&n!=b.cn){b.cn=n;b.call=n-1;playCall(b.seq[n-1]);sfx('count');}}
   else{hint=new Set(b.seq[0].pcs);if(n>=1&&n<=4&&n!=b.cn){b.cn=n;sfx('count');}}
   return;}
  b.call=-1;
  if(b.kind=='prism'&&b.callI!=b.si&&b.si<b.seq.length&&prismEcho(b)){b.callI=b.si;playCall(b.seq[b.si]);}
  const c=b.seq[b.si];hint=new Set(c?c.pcs:[]);
  if(c&&matchNow(c,b.si==0?b.st-.3:b.st)){const off=beatOff(b,inputNow=='mic'?micAge()+.04:inputNow=='keys'?.03:0),ao=Math.abs(off);const W_=b.bt?b.bt.win:[.13,.24],r=ao<W_[0]?'perfect':ao<W_[1]?'good':'off';b.si++;b.st=T;demoPlay(c);hero.atk=.45;
   if(b.kind=='bell'){if(/sus/.test(c.q))b.liftT=1;else{b.liftT=0;b.ring=T;sfx('bell');}}
   if(b.kind=='shadow'){const pv=b.si>=2?b.seq[b.si-2]:null;if(qc(c)=='dim'){b.freeze=T;popText('Frozen!',b.x-40,FY-200,'#9fd3ff');sfx('count');}else if(pv&&resolves(pv,c)){b.freeze=0;b.land=T;popText('Landed!',b.x-40,FY-200,'#7be08a');sfx('hearts');}}
   if(b.kind=='jukebox'){const pv=b.si>=2?b.seq[b.si-2]:null;if(c.q=='7')popText('Stuck on a 7...',b.x-40,FY-190,'#ff9fd0');else if(pv&&resolves(pv,c)){popText('Home!',b.x-40,FY-190,'#7be08a');sfx('hearts');}}
   if(b.kind=='static'&&b.mech==2){const nx=b.seq[b.si],pv=b.si>=2?b.seq[b.si-2]:null;if(nx&&resolves(c,nx)){b.liftT=1;popText('Held...',b.x-40,FY-206,'#bfe6ff');sfx('count');}else{b.liftT=0;if(pv&&resolves(pv,c)){b.land=T;popText('Landed!',b.x-40,FY-206,'#7be08a');sfx('hearts');}}}
   if(r=='off'){popText('Off beat!',b.x-40,FY-170,'#ddd');sfx('hurt');bossHeal(b);}
   else{sfx('ok');const dmg=r=='perfect'?1:.5,cp=coreXY(b);shots.push({n:'x7a',x:TX+26,y:FY-46,o:{type:'core',x:cp.x,y:cp.y,dmg},c,t:0,mult:r=='perfect'?3:1});popText(r=='perfect'?'PERFECT!':'Good',W/2,104,r=='perfect'?'#ffd56b':'#9fd3ff');if(r=='perfect')fx.push({n:'x7e',x:W/2,y:H-34,t:0,fps:16,sc:.7});G.colorT=Math.min(1,G.colorT+.02);G.score+=r=='perfect'?300:150;}
   if(b.si>=b.seq.length){b.open=false;b.next=2.6;G.score+=800;b.liftT=0;if(b.kind=='static')staticClose(b);
    after(.32,()=>{if(b.fin||b.dead)return;bossAnim(b,'b_hit');b.flash=.15;G.shake=10;G.sdx=1;G.stop=.12;sfx('big');const cp=coreXY(b);fx.push({n:'x7d',x:cp.x-4,y:cp.y-20,t:0,fps:12,sc:1.6});burst(cp.x-4,cp.y-20,30,['#ffd56b','#ff8fb8','#fff']);});}}
  else if(T-b.st>BEAT*6){b.open=false;b.next=1.6;b.liftT=0;if(b.kind=='static')staticClose(b);bossHeal(b);popText(b.kind=='willow'?'She stopped listening...':'The core closed...',b.x-40,FY-180,'#ddd');}
  return;
 }
 if(b.anim=='b_hit'&&T-b.at<.6)return;
 if(b.act){const a=b.act;
  if(a.k=='warn'){bossAnim(b,'b_warn');if(T-b.at>.65){a.k=a.kind;b.at=T;bossAnim(b,a.kind=='swing'?'b_swing':'b_spit');
    if(a.kind=='swing'){const so={type:'swing',ch:nextChord(),x:b.x-80,v:130+lost*48+(b.phase||0)*14,st:'come',t:0};if(b.kind=='prism')so.pr=prismTrio(so.ch,b,0);if(b.kind=='static')so.nz=staticNz(b);G.obs.push(so);sfx('swish');}
    else{const n=1+(lost>.3?1:0)+(lost>.6?1:0)+(b.phase>=3?1:0),y0=b.kind=='bell'?FY-120:b.kind=='jukebox'?24:b.kind=='shadow'?FY-130:b.kind=='prism'?FY-100:FY-150,vx=-(95+lost*36),sp=b.kind=='prism'?96:70,gap=Math.max(sp/-vx,(b.bt&&b.bt.gap)||1.5);b.pend=[];
     // B-1087: the notes of a volley leave the boss one after another, gap seconds apart, all from the same spot (spaced in place they would start next to the hero)
     for(let i=0;i<n;i++)b.pend.push({at:T+i*gap,mk:()=>{const no={type:'note',ch:nextChord(),x:b.x-60,y:y0,y0,vx,st:'come',t:0,w:i};if(b.kind=='prism')no.pr=prismTrio(no.ch,b,i*.9);if(b.kind=='static')no.nz=staticNz(b);return no;}});bossPend(b);}}}
  else if(T-b.at>.7){b.act=null;bossAnim(b,'b_idle');}
  return;
 }
 bossPend(b);if(b.pend&&b.pend.length)return;// B-1087: a volley still leaving the boss
 if(!G.obs.some(o=>o.st=='come')){b.next-=dt;bossAnim(b,'b_idle');
  if(b.bt&&!b.open){const ph=Math.min(b.bt.ph-1,Math.floor((1-b.hp/b.max)*b.bt.ph+1e-6));if(ph>b.phase){bossPhase(b,ph);return;}}
  if(b.next<=0){
   if(b.streak>=(b.bt?b.bt.def:3)){b.open=true;if(b.kind=='static')staticOpen(b);b.seq=(lastSong(b)?G.run.last:G.run.seq).map(n=>CH[trans(n,b.seqK||0)]);b.fadeOn=b.bt&&b.bt.fade&&b.phase>=2;b.si=0;b.callI=-1;if(b.kind=='prism')b.tri=b.seq.map(c=>prismTrio(c,b));if(b.kind=='static')b.nzs=b.seq.map((c,i)=>i>=1?staticNz(b):0);b.cnt=qBeat(T+.3);b.st=b.cnt+4*BEAT;b.cn=0;b.streak=0;popText(bCall(b)?(b.kind=='willow'?'Listen to her phrase...':'Listen to his phrase...'):'Core open! Count in...',W/2,110,'#ffd56b');return;}
   b.act={k:'warn',kind:Math.random()<.5?'swing':'spit'};b.at=T;b.next=1.1;
  }
 }
}
// fortissimo: the finishing chord, everyone plays it together
function startFinale(){const b=G.boss;b.open=false;b.liftT=0;b.fin={st:'prompt',t:T};if(b.kind=='static'){staticClose(b);b.fin.cnt=qBeat(T+.9);b.liftT=1;}G.obs=[];G.armed=null;bossAnim(b,'b_hit');sfx('stage');G.banner=null;}
function finaleUpdate(b){const f=b.fin,C=CH[G.fin];
 if(f.st=='prompt'){if(T-b.at>.6)bossAnim(b,'b_core');hint=new Set(C.pcs);const t0=b.kind=='static'?f.cnt+4*BEAT-.3:f.t+.8;if(T>t0&&matchNow(C,t0)){f.st='blast';f.t=T;G.slow=1.3;demoPlay(C);fortissimo(b);}return;}
 if(f.st=='blast'&&T-f.t>1.2){f.st='done';b.dead=T;G.colorT=1;popText(G.run.healed,W/2,120,'#ffd56b');sfx('fanfare');if(b.kind=='bell')sfx('bell');}
}
function fortissimo(b){
 const cp=coreXY(b),tx=cp.x,ty=cp.y,C=CH[G.fin],tgt=()=>({type:'core',x:tx,y:ty,dmg:0,fin:1});
 hero.atk=.45;muzzle(TX+26,FY-46,'x7a');shots.push({n:'x7a',x:TX+26,y:FY-46,o:tgt(),c:C,t:0,mult:3});
 for(const p of PARTY){if(!G.party.includes(p.id))continue;p.atk=.5;const kind=p.q=='m'?'x7f':p.q=='aug'?'x7h':'claw';const fr={x:p.x+18,y:p.fy-38};muzzle(fr.x,fr.y,kind);if(kind=='claw')fx.push({n:'x7g',x:tx,y:ty,t:0,fps:14,sc:1.4});else shots.push({pt:1,n:kind,x:fr.x,y:fr.y,o:tgt(),c:C,t:0,mult:3});}
 if(G.help.sev){const s=HELP.sev;s.mode='dive';s.t=T;shots.push({n:'x7a',x:s.x,y:s.y-20,o:tgt(),c:C,t:0,vis:1});}
 if(G.help.mag){const m=HELP.mag;m.mode='re';m.t=T;fx.push({n:'x7j',x:m.hx,y:m.hy-20,t:0,fps:12,sc:1});}
 if(b.kind=='static')for(let i=1;i<5;i++)after(i*.12,()=>burst(tx+(i%2?-30:30),ty-20+i*8,22,['#ff6b8a','#ffd56b','#7be08a','#6bc8ff','#b98aff','#fff']));
 G.colorT=1;addSplat(TX,700);addSplat(tx,700);G.wflash=b.kind=='static'?.6:.25;G.shake=b.kind=='static'?20:12;G.sdx=1;sfx('big');sfx('hearts');if(b.kind=='static'){after(.4,()=>{G.shake=16;sfx('big');burst(tx,ty,50,['#fff','#ffd56b','#6bc8ff']);});after(.8,()=>{G.wflash=.5;sfx('fanfare');burst(tx,ty,60,['#ff6b8a','#7be08a','#b98aff','#fff']);});}
 burst(tx,ty,40,['#ff6b8a','#ffd56b','#7be08a','#6bc8ff','#b98aff']);
}
function victory(){markHard(false);$('btns').hidden=true;showKb(false);const s=G.score.toLocaleString('en-US');
 story(G.mode=='party'?[['s6','','Party test complete. '+s+' points, '+G.stats.ok+' chords right.']]:G.run.end,()=>G.mode=='story'&&G.chap.n==7?theEnd(()=>endPanel(s)):endPanel(s));}
// the very end of the story: a clear card, then the results and the way back to the menu
function theEnd(done){$('endO').hidden=false;sfx('fanfare');$('endGo').onclick=()=>{$('endO').hidden=true;done();};}
function bStars(n,medal){const d=document.createElement('div');d.className='bstars';if(medal){const m=new Image();m.className='md';m.src=UIK[['','medal_bronze','medal_silver','medal_gold'][n]]||'';m.alt=['','Bronze','Silver','Gold'][n]+' medal';d.append(m);}for(let i=0;i<3;i++){const s=new Image();s.src=UIK[i<n?'star_big_full':'star_big_empty']||'';s.alt=i<n?'star':'no star';d.append(s);}d.setAttribute('aria-label',n+' of 3 stars');return d;}
function plate(t){$('oPl').textContent='';}
function masterCheck(st,box){if(st>=3&&G.tier==2&&!prog.master&&G.mode!='place'&&G.mode!='demo'){prog.master=true;saveProg();badge('master');const p=document.createElement('p');p.className='note';p.innerHTML='<b>Master level unlocked!</b> Jazz chords in every key, very fast. Turn it on in Settings.';box.append(p);}}
// B-1057: no mistakes = 3 stars, 1-2 mistakes = 2, 3 or more = 1
function stars(){return G.stats.miss==0?3:G.stats.miss<=2?2:1;}
// B-1122: a near miss makes the player retry: with 1 or 2 stars the line says how many misses less give the next star and Retry comes first, next to Next; with 3 stars only Next. B-1112: Share after the boss win.
function stageButtons(st,C){const x=$('oX'),mk=(cls,t,f)=>{const b=document.createElement('button');b.className=cls;b.type='button';b.textContent=t;b.onclick=f;return b;};
 const next=CHAPTERS[C.n+1]?mk(st<3?'ghost':'go','Next: Chapter '+(C.n+1),()=>{$('over').hidden=true;begin({mode:'story',ch:C.n+1,how:'story'});}):null;
 if(st<3){const need=G.stats.miss-(st==2?0:2),p=document.createElement('p');p.className='note';p.id='nearMiss';p.textContent=(need==1?'One miss':need==2?'Two misses':need+' misses')+' less for '+(st+1)+' stars!';
  x.append(p,mk('go','Retry',()=>{$('over').hidden=true;begin({...G.lastCfg,how:'play',stage:undefined,first:false});}));$('bRetry').hidden=true;}
 if(next)x.append(next);if(st==3&&next)$('bRetry').hidden=true;
 const sb=mk('ghost','Share',()=>shareCard(bossCardSpec(C,st,G.tier,G.bossCh||[],G.stats.ok),sb));sb.id='shareBoss';x.append(sb);}
function endPanel(s){G.state='menu';G.won=true;$('bRetry').hidden=false;const st=stars(),C=G.chap;cloudRunEnd('win',st);$('oX').innerHTML='';const cpm=logRun();metaBoss(G.chap.n,st);
 if(G.mode=='story'){const pc=prog.ch[C.n]||(prog.ch[C.n]={});const r=pc[G.tier]||(pc[G.tier]={stars:0,best:0});r.stars=Math.max(r.stars,st);r.best=Math.max(r.best,G.score);prog.played=true;saveProg();celeAdd('ch'+C.n);}
 $('oT').textContent=G.mode=='party'?'Party test complete!':'Chapter '+C.n+' complete!';const o=$('oS');o.textContent='';const sp=bStars(st,true);plate('CLEAR!');
 o.append(sp,s+' points · '+G.stats.ok+' chords right · '+G.stats.miss+' missed · '+TIERS[G.tier].name+(cpm?' · '+cpm+' chords/min':''));
 masterCheck(st,$('oX'));badgeRun(st);
 if(G.mode=='story'&&C.n==FREE_CHAPTERS&&payOn()&&!premSt.on&&trialLeft()>0){const p=document.createElement('p');p.className='note';p.textContent='Chapter 4 is in your free week: '+fmtLeft(trialLeft())+' left.';$('oX').append(p);}// B-1100: no paywall while the free week runs
 if(G.mode=='story')stageButtons(st,C);
 if(G.mode=='story'&&G.tier>0&&st==1){const p=document.createElement('p');p.className='note';p.textContent='That was a tough one. You can switch to '+TIERS[G.tier-1].name+' any time.';const eb=document.createElement('button');eb.className='ghost';eb.textContent='Switch to '+TIERS[G.tier-1].name;eb.onclick=()=>{opt.tier=G.tier-1;saveOpt();eb.textContent='Switched ✓';hubInfo();};$('oX').append(p,eb);}
 if(G.mode=='story'&&G.tier<2&&st==3){const p=document.createElement('p');p.className='note';p.textContent='Three stars! Ready for '+TIERS[G.tier+1].name+'? Same story, harder chords.';const ub=document.createElement('button');ub.className='ghost';ub.textContent='Switch to '+TIERS[G.tier+1].name;ub.onclick=()=>{opt.tier=G.tier+1;saveOpt();ub.textContent='Switched ✓';hubInfo();};$('oX').append(p,ub);}
 metaResult($('oX'));$('bRetry').textContent='Play again';G.retry='again';$('over').hidden=false;}
