// 50-loop.js (gameplay): Judging a played chord, the beat clock and backing music, and the per-frame update.
// ---------- judging ----------
// chords count even if pressed up to half a second before the sign is armed.
// B-43: every sign needs its own strike. The first call for a new sign (a different `since`) commits the previous sign's hit time as the bar: keys must have been pressed after it,
// the mic must have heard a strike after it. A strike counts anywhere inside the sign's window, so a chord played a bit early still counts, a chord still held or ringing does not.
let hitSince=null,hitT=-9,hitC=-9,keyBar=-9;
function matchNow(c,since){
 if(inputNow=='demo'){if(G.boss&&G.boss.open)return T-since>.3&&Math.abs(beatOff(G.boss))<.025;return T-since>.5+((c.root*7)%5)*.08;}
 if(hitT>T||hitC>det.clk+1){hitSince=null;hitT=-9;hitC=-9;keyBar=-9;strikeBar=-10;}   // a new run (the clocks restarted)
 if(hitSince!==null&&since!==hitSince){keyBar=hitT;strikeBar=hitC+.08;hitSince=null;}
 const r=inputNow=='mic'?micMatch(c)||(held.size>0||recent.size>0)&&keysMatch(c,since-.5,keyBar):keysMatch(c,since-.5,keyBar);   // on-screen keys (or a computer keyboard) also count while listening to the mic (B-21)
 if(r){hitSince=since;hitT=T;hitC=det.clk;}
 return r;
}
function judge(dt){
 if(earOn()){earJudge();return;}// B-1138: an ear training sign is judged in 91-ear.js
 if(raceWait()){G.armed=null;hint=new Set();return;}// B-1143: before the start and after the end of a race nothing is judged
 const f=front();hint=new Set();
 if(!f){G.armed=null;return;}
 const dist=f.x-TX-20;
 const win=f.type=='note'||f.type=='swing'?250:STAGES[G.stage].v*2.1;
 // signs can be played as soon as they are on screen (not only when close); falling notes and swings keep their short window
 const early=f.type!='note'&&f.type!='swing'&&(f.x<W-24||raceOn());
 if((dist<win||early)&&G.armed!==f){G.armed=f;f.armT=T;f.win=Math.max(win,dist);}
 if(G.armed===f){hint=new Set(f.ch.pcs);
  if(G.mode=='micstage')return;// B-1049: the mic check (mc in 25-mic.js) hears the chord, not the judge
  if(matchNow(f.ch,f.armT)){success(f);if(G.boss)G.boss.streak++;}}   // B-1050: no extra stability wait; the model's answer already covers the strike
 if(f.st=='come'&&dist<(f.type=='note'?4:2)&&!(inputNow=='mic'&&aiPending())){const bk=G.boss&&G.boss.kind;fail(f,f.type=='imp'?'Imp attack!':f.type=='note'?(bk=='jukebox'?'Neon crash!':bk=='shadow'?'Shadow!':bk=='prism'?'Split note!':bk=='static'?'Static!':'Broken note!'):f.type=='swing'?(bk=='willow'?'Roots!':bk=='bell'?'Gust!':bk=='jukebox'?'Record!':bk=='shadow'?'Claws!':bk=='prism'?'Rainbow!':bk=='static'?'Glitch!':'Pendulum!'):f.sink?'It sank!':f.type=='rock'||f.type=='gap'?'Bonk!':f.type=='plank'?(G.world=='isles'?'It cracked!':'The stones fell!'):null);}
}

// ---------- music: a groove per world; with the mic only high ticks, so it never confuses detection ----------
let lastE=null;

// soft piano comping in each world's style (never in mic mode, so it cannot confuse the listener)
function comp(M,ib,c,sw){if(!Object.keys(PB).length)return;const v=voicing(c).rh.map(n=>n-12),vol=.16,hit=(dt,ns,vv=vol)=>ns.forEach((n,i)=>pianoVoice(n,vv,dt+i*.008,bus));
 if(M=='pop'){if(ib==0||ib==3||ib==6)hit(0,v);}
 else if(M=='blues'){if(ib==2||ib==6)hit(sw,v,vol*1.1);if(ib==5)hit(sw,[v[0]+12],vol*.7);}
 else if(M=='jazz'){if(ib==1||ib==4)hit(ib==1?sw:0,v.concat(c.q==''?[v[0]+11]:[]),vol*.9);}
 else if(M=='forest'){pianoVoice(v[ib%v.length]+12,vol*.8,0,bus);}
 else if(M=='peaks'){if(ib==0)hit(0,v,vol*.8);if(ib==4)pianoVoice(v[v.length-1]+12,vol*.6,0,bus);}
 else if(M=='cine'){if(ib==0)hit(0,v,vol);}
 else{if(ib==0||ib==4)hit(0,v,vol*.85);if(ib==2||ib==6)pianoVoice(v[2]+12,vol*.5,0,bus);}}
function beatTick(){const e=Math.floor((T-G.beat0)/(BEAT/2));if(e===lastE)return;lastE=e;const ib=((e%8)+8)%8;if(ib%2==0)G.pulse=1;
 if(!ac||G.state=='dying')return;const boss=G.state=='boss';if(boss&&G.boss&&(G.boss.dead||G.boss.fin))return;
 if(ib%2==0&&!(boss&&G.boss.kind=='metro'))tone(ib==0?4186:3520,0,.03,inputNow=='mic'?.02:.03,'triangle');
 if(opt.music===false||earOn())return;// B-1138: no backing in ear training: its bass would give the chord away
 const mtone=(f,dt,d,v,ty,f2)=>tone(f,dt,d,v,ty,f2,musicBus),mnoise=(dt,d,v,hp)=>noise(dt,d,v,hp,musicBus);
 if(inputNow=='mic')return;   // with the mic only the ticks above: any groove the speakers play is heard by the mic, and hats alone already pushed false chords over the threshold (B-22 test)
 const f=G.armed||front(),c=f?f.ch:G.last,r=c?c.root:0,root=65.4*2**(r/12),M=G.music,sw=BEAT*.17;
 const third=c&&(c.q=='m'||c.q=='m7'||c.q=='dim')?3:4;
 if(M=='pop'){if(ib%2==0)mtone(120,0,.14,.16,'sine',45);if(ib==2||ib==6)mnoise(0,.08,.07,1800);else if(ib%2)mnoise(0,.025,.025,7000);if(ib%2==0)mtone(root*(ib==4?1.5:1),0,.2,.08,'triangle');}
 else if(M=='blues'){if(ib==0||ib==4)mtone(110,0,.16,.15,'sine',45);if(ib==2||ib==6)mnoise(0,.07,.06,2200);if(ib%2)mnoise(sw,.025,.025,6500);if(ib%2==0){const w=[0,third,7,9][ib/2];mtone(root*2**(w/12),0,.22,.08,'triangle');}}
 else if(M=='jazz'){if(ib==0||ib==3||ib==4||ib==7)mtone(5200,ib%2?sw:0,.05,.012,'triangle');if(ib==2||ib==6)mnoise(0,.03,.02,5000);if(ib%2==0){const w=[0,third,7,10][ib/2];mtone(root*2**(w/12),0,.3,.085,'sine');}}
 else if(M=='cine'){if(ib==0)mtone(70,0,.5,.2,'sine',35);if(ib==4)mtone(90,0,.25,.1,'sine',40);if(ib%2==1)mnoise(0,.02,.012,8000);if(ib==0)mtone(root,0,1.2,.09,'triangle');}
 else if(M=='forest'){if(ib==0)mtone(100,0,.3,.12,'sine',45);if(ib%2==1)mnoise(0,.02,.012,7500);if(ib==0||ib==4)mtone(root,0,.6,.07,'triangle');}
 else if(M=='peaks'){if(ib==0)mtone(110,0,.18,.1,'sine',50);if(ib%2==1)mnoise(0,.05,.015,6000);if(ib==0||ib==6)mtone(root*(ib==6?1.5:1),0,.4,.07,'triangle');}
 // backing = bass + light drums only; no piano, so it never clashes with the player's chords
 if(M=='pop'||M=='blues'||M=='jazz'||M=='cine'||M=='forest'||M=='peaks'){}
 else{if(ib==0||ib==4)mtone(120,0,.16,.15,'sine',45);if(ib==2||ib==6)mnoise(0,.06,.05,2500);else if(ib%2)mnoise(0,.025,.02,7000);if(ib==0||ib==4||ib==6)mtone(root,0,ib==6?.18:.32,.08,'triangle');}
}

// ---------- update ----------
let last=performance.now();
function update(rdt){
 if(inputNow=='mic'||det.on)analyse(rdt);
 if(G.paused){paintKb();return;}
 if(G.stop>0){G.stop-=rdt;return;}   // hit-stop freezes the action for a beat
 let dt=rdt;if(G.slow>0){G.slow-=rdt;dt*=.35;}   // slow motion for the fortissimo
 T+=dt;runTimers();
 for(const [m,x] of recent)if(T-x.r>.8)recent.delete(m);
 if(!playing()&&G.state!='dying'&&G.state!='win'){G.dist+=24*dt;G.runPh+=dt*4;stepFx(dt);paintKb();return;}
 const S=STAGES[Math.min(G.stage,2)];
 // first time ever: the world waits at the first two signs until the chord is played
 G.hold=G.state=='play'&&G.obs.some(o=>(o.tut||G.run.stop)&&o.st=='come'&&o.x<=TX+130);// B-1036: with "Stop on each chord" (practice) every sign waits like the first two ever do
 const v=!raceOn()&&((G.state=='play'&&!G.hold)||(G.state=='cage'&&G.ev&&G.ev.x>TX+210))?S.v:0;G.vNow=v;
 G.dist+=G.vNow*dt;G.runPh+=dt*12*Math.min(1.25,v/78);
 beatTick();
 if(G.state=='play'){
  if(raceOn())duelSpawn();
  if(G.run.warp){const j=G.done>=Math.ceil(S.n/2)?1:0;if(j!=G.stageHalf)setStageWorld(G.stage,j);}
  const trav=(VX1+40-TX-20)/S.v,come=G.obs.filter(o=>o.st=='come').length;
  if(!G.nextArr)G.nextArr=qBeat(T+trav);
  if(G.hold)G.nextArr+=dt;else if(G.wasHold)G.nextArr=qBeat(G.nextArr);G.wasHold=G.hold;
  if(!raceOn()&&T>=G.nextArr-trav&&G.done+come<S.n){spawn(G.nextArr);let gb=S.gb[G.gi++%S.gb.length];if(!G.queue.length&&G.src)G.queue=[...G.src()];const lo=G.obs[G.obs.length-1],nx=G.queue[0];if(lo&&lo.ch&&nx){const need=signW(lo.ch.name)/2+signW(nx)/2+14;gb=Math.max(gb,Math.ceil(need/(S.v*BEAT)));}G.nextArr+=gb*BEAT;if(G.run.warp&&!G.metro)warpTempo();}
  for(const o of G.obs){o.x-=v*dt;if(o.type=='imp'&&o.st=='come'&&v>0)o.x-=20*dt;if(o.kb){o.x+=o.kb*dt*8;o.kb=Math.max(0,o.kb-dt*60);}}
  judge(dt);
  for(const o of G.obs)if(o.st!='come'&&!o.counted){o.counted=true;G.done++;}
  if(G.done>=S.n&&!G.obs.some(o=>o.st=='come')&&!G.next){G.next=1;after(.9,()=>{G.next=0;if(G.state!='play')return;stageDone();});}
 }else if(G.state=='cage'){
  for(const o of G.obs)o.x-=v*dt;cageUpdate(dt,v);
 }else if(G.state=='boss'){
  // at the boss the world stands still: the fight happens in place
  for(const o of G.obs){if(o.type=='swing'&&!o.dead)o.x-=o.v*dt;
   if(o.type=='note'&&o.st=='come'){o.x+=o.vx*dt;const k=Math.max(0,Math.min(1,(o.x-TX)/(G.boss.x-60-TX)));o.y=G.boss.kind=='bell'||G.boss.kind=='jukebox'||G.boss.kind=='shadow'||G.boss.kind=='prism'?o.y0+(FY-26-o.y0)*(1-k)-Math.sin(T*6+o.w)*4:FY-26-Math.sin(k*Math.PI*.5)*120-Math.sin(T*6+o.w)*4;}}
  if(!G.boss.open&&!G.boss.dead&&!G.boss.fin)judge(dt);
  bossUpdate(dt);
 }
 // obstacles stay until they leave the screen; only beaten rocks, dead imps and missed hazards fade out
 G.obs=G.obs.filter(o=>o.x>-90&&!(o.dead&&T-o.dead>1.2)&&!(o.st=='bad'&&o.type!='flower'&&o.type!='imp'&&o.type!='plank'&&T-o.t>1.3));
 paintKb();
 G.color+=(G.colorT-G.color)*Math.min(1,dt*(G.boss&&G.boss.fin?5:2));
 // hero
 if(hero.jat&&T>=hero.jat){hero.jt=0;hero.jat=0;sfx('jump');}
 if(hero.jt>=0){hero.jt+=dt;const k=hero.jt/hero.jd;if(k>=1){hero.jt=-1;hero.y=0;}else hero.y=Math.sin(k*Math.PI)*hero.jh;}
 if(hero.kt>=0){hero.kt+=dt;if(hero.kt>.35)hero.kt=-1;}
 hero.hurt=Math.max(0,hero.hurt-dt);hero.atk=Math.max(0,hero.atk-dt);hero.kx+=(0-hero.kx)*Math.min(1,dt*5);
 const party=G.boss&&G.boss.dead;
 for(const p of PARTY){p.atk=Math.max(0,p.atk-dt);if(party&&p.jt==null&&!p.jat)p.jat=T+.2+Math.random()*.9;if(p.jat&&T>=p.jat){p.jt=0;p.jat=0;p.jh=party?24:50;}if(p.jt>=0&&p.jt!=null){p.jt+=dt;const k=p.jt/.6;if(k>=1){p.jt=null;p.y=0;}else p.y=Math.sin(k*Math.PI)*(p.jh||50);}}
 stepHelpers(dt);
 stepFx(dt);
}
function stepHelpers(dt){
 const s=HELP.sev;let tx=s.hx,ty=s.hy+Math.sin(T*3)*5;
 if(s.mode=='charge'||s.mode=='dive'){tx=TX-34+hero.kx;ty=FY-42-hero.y+(s.mode=='charge'?Math.sin(T*10)*2:0);}
 if(s.mode=='dive'&&T-s.t>.7)s.mode='home';
 {const k=Math.min(1,dt*(s.mode=='home'?4:9));s.x+=(tx-s.x)*k;s.y+=(ty-s.y)*k;}
 const m=HELP.mag;let rx=m.hx,ry=m.hy+Math.sin(T*2.5)*4;
 if(m.mode=='apart'||m.mode=='fire'){rx=TX+24+hero.kx;ry=FY-58-hero.y+Math.sin(T*6)*2;}
 if(m.mode=='sad')ry=m.hy+8;
 if(m.mode=='fire'&&T-m.t>.5)m.mode='back';
 const sp=m.mode=='sad'?1.8:m.mode=='back'?6:9;
 m.x+=(rx-m.x)*Math.min(1,dt*sp);m.y+=(ry-m.y)*Math.min(1,dt*sp);
 if((m.mode=='back'||m.mode=='sad')&&Math.hypot(m.x-rx,m.y-ry)<6){if(m.mode=='back'){m.mode='re';m.t=T;fx.push({n:'x7j',x:m.hx,y:m.hy-20,t:0,fps:12,sc:.9});sfx('hearts');}else{m.mode='sadhome';m.t=T;}}
 if(m.mode=='re'&&T-m.t>.7)m.mode='hug';
 if(m.mode=='sadhome'&&T-m.t>1)m.mode='hug';
}
function stepFx(dt){
 if(G.world=='forest'||G.world=='indigo'||G.world=='jazz')stepRain(dt);
 for(const s of shots){s.t+=dt;const tx=s.o.x,ty=s.o.type=='note'||s.o.type=='core'?s.o.y:FY-30;const sp=s.n=='x7h'?900:520;const dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);
  if(s.n=='x7h'){s.tx=tx;s.ty=ty;if(s.t>.25){s.done=1;atkLand(s,()=>hitTarget(s.o,s.c,s.mult,s));}}
  else if(d<sp*dt+6){s.done=1;atkLand(s,()=>hitTarget(s.o,s.c,s.mult,s));}
  else{s.x+=dx/d*sp*dt;s.y+=dy/d*sp*dt;if(!shotSkin(s)&&Math.random()<.8)parts.push({x:s.x,y:s.y+(Math.random()-.5)*8,vx:-40-Math.random()*40,vy:(Math.random()-.5)*30,life:.35,dl:2.9,ng:1,col:s.n=='x7f'?'#9fd3ff':Math.random()<.5?fxCols(['#ffd56b'])[0]:'#fff4dc',sz:2});}}
 for(let i=shots.length-1;i>=0;i--)if(shots[i].done)shots.splice(i,1);
 atkStep(dt);
 for(const f of fx)f.t+=dt;for(let i=fx.length-1;i>=0;i--){const f=fx[i];if(f.t*f.fps>=META[f.n].n)fx.splice(i,1);}
 for(const p of parts){p.life-=dt*(p.dl||1.3);if(!p.ng)p.vy+=200*dt;if(p.note){p.vy-=8*dt;p.x+=Math.sin(T*4+p.ph)*24*dt;}if(p.streak){p.vx*=1-Math.min(1,dt*6);p.vy*=1-Math.min(1,dt*6);}p.x+=p.vx*dt;p.y+=p.vy*dt;}for(let i=parts.length-1;i>=0;i--)if(parts[i].life<=0)parts.splice(i,1);
 for(const p of pops){p.life-=dt*.8;p.y-=20*dt;}for(let i=pops.length-1;i>=0;i--)if(pops[i].life<=0)pops.splice(i,1);
 G.shake=Math.max(0,G.shake-dt*28);G.flash=Math.max(0,G.flash-dt*3);G.wflash=Math.max(0,G.wflash-dt);G.pulse=Math.max(0,G.pulse-dt*5);
 for(const o of G.obs)if(o.flash)o.flash=Math.max(0,o.flash-dt);
}
