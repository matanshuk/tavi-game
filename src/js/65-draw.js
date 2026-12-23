// 65-draw.js (drawing): Drawing the run: the hero, party, signs, beat bar, boss and the HUD.
const cl=mk(W,H),cx=cl.getContext('2d');cx.imageSmoothingEnabled=false;
function draw(){
 g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.fillStyle='#1a1020';g.fillRect(0,0,LW,LH);g.setTransform(1,0,0,1,OX,OY);
 if(!coreLoaded)return;
 // directional shake: a kick along the hit, then it settles
 if(G.shake>0){const s=G.shake;const dx=G.sdx?G.sdx*s*(.3+Math.random()*.7)*(Math.floor(T*60)%2?1:-.4):(Math.random()-.5)*s;g.translate(Math.round(dx),Math.round((Math.random()-.5)*s*.5));}
 drawWorld(g,false);
 // local colour: every success splashes colour from that spot
 for(let i=splats.length-1;i>=0;i--){const s=splats[i];if(s.x-(G.dist-s.d)+s.R<-40||G.color>=.995)splats.splice(i,1);}
 if(splats.length){cx.globalCompositeOperation='source-over';cx.setTransform(1,0,0,1,OX,OY);cx.clearRect(VX0,VY0,LW,LH);drawWorld(cx,true);cx.globalCompositeOperation='destination-in';cx.beginPath();
  for(const s of splats){const k=Math.min(1,(T-s.t)/.5),e=1-(1-k)**3,r=Math.max(1,s.R*e+(T-s.t)*3),x=s.x-(G.dist-s.d),y=FY-12;cx.moveTo(x+r*.84,y);cx.ellipse(x,y,r*.84,r*.62,0,0,7);
   // ragged pixel edge so the splash reads as paint, not a circle
   for(let j=0;j<3;j++){const rb=.86+j*.07,keep=.85-j*.3,step=4/(r*rb);for(let a=0;a<6.283;a+=step){const hsh=Math.abs(Math.sin(a*91.7+j*13.1+s.d*.37)*43758.5)%1;if(hsh>keep)continue;const px=Math.round((x+Math.cos(a)*r*rb)/4)*4,py=Math.round((y+Math.sin(a)*r*rb*.74)/4)*4;cx.rect(px-2,py-2,4,4);}}}
  cx.fillStyle='#000';cx.fill();cx.globalCompositeOperation='source-over';g.drawImage(cl,VX0,VY0);}
 for(const o of G.obs)if(o.type=='plank')drawGap(o);
 signsAt=[];if(!raceOn())for(const o of G.obs)drawObs(o);// a duel shows its chords on the plank (duelHud)
 drawRival();
 if(G.ev&&G.state=='cage')drawCageSign(G.ev);
 drawRopes();
 if(G.boss)drawBoss();
 if(G.party.length||G.help.mag||G.help.sev)drawParty();
 drawBuddy();
 drawHomeBuddy();
 drawHero();
 for(const s of shots){if(atkShot(s))continue;if(s.n=='x7h'){const m=META.x7h,x0=s.x,len=Math.max(20,(s.tx||s.x)-x0);g.drawImage(im.x7h,((T*14|0)%m.n)*m.fw,0,m.fw,m.fh,Math.round(x0),Math.round(s.y-16),Math.round(len),32);}else fxDraw(s.own===false?s.n:fxSkin(s.n),(s.t*16)%META[s.n].n,s.x,s.y,s.vis?.4:s.n=='x7f'?.8:.7);}
 atkDraw();
 for(const f of fx)fxDraw(fxSkin(f.n),f.t*f.fps,f.x,f.y,f.sc);
 for(const p of parts){g.globalAlpha=Math.max(0,Math.min(1,p.life*1.5));g.fillStyle=p.col;const x=Math.round(p.x),y=Math.round(p.y);
  if(p.note){g.fillRect(x,y+8,6,4);g.fillRect(x+4,y,2,10);g.fillRect(x+6,y,4,2);g.fillRect(x+8,y+2,2,2);}
  else if(p.streak){g.fillRect(x,y,2,2);g.fillRect(Math.round(x-p.vx*.02),Math.round(y-p.vy*.02),2,2);}
  else g.fillRect(x,y,p.sz||2,p.sz||2);}g.globalAlpha=1;
 drawFG(g);
 if(playing()||G.state=='dying'||G.state=='win'){if(!G.run.free)for(let i=0;i<G.maxLives;i++)g.drawImage(im[i<G.lives?'heart':'heart0'],VX1-24-i*18,hudRow()-8,16,16);
  if(G.boss){const b=G.boss,BG=bossGeo(b);g.fillStyle='#2b1a12';g.fillRect(W/2-62,BG.bar,124,9);g.fillStyle='#e8323c';g.fillRect(W/2-60,BG.bar+2,Math.round(120*b.hp/b.max),5);
   if(b.open){const hh=BG.h;b.seq.forEach((c,i)=>{const x=BG.x[i],w=BG.w[i];if(b.kind=='prism'&&i==b.si&&T>=b.st-.3&&b.tri&&b.tri[i]){for(let k=0;k<3;k++){g.globalAlpha=k==b.tri[i].slot||b.tri[i].echo?1:.62;sign3(g,Math.round(x-w/2),BG.y+k*(hh+2),w,hh);}g.globalAlpha=1;return;}const gs=stSwell(b,c);g.globalAlpha=i<b.si?.5:1;sign3(g,Math.round(x-w*gs/2)+stJit(b,i),BG.y-(i==b.si&&T>=b.st-.3?2:0)-Math.round(hh*(gs-1)/2),Math.round(w*gs),Math.round(hh*gs));});g.globalAlpha=1;}}}
 if((G.boss&&!G.boss.dead&&!G.boss.fin&&G.state=='boss')||(G.state=='play'&&(G.stage==2||G.run.beatBar||G.metro)))drawBeat();
 g.setTransform(1,0,0,1,OX,OY);
 if(G.flash>0){g.fillStyle='rgba(232,50,60,'+G.flash*.22+')';g.fillRect(VX0,VY0,LW,LH);}
 if(G.wflash>0){g.fillStyle='rgba(255,250,235,'+Math.min(.45,G.wflash*2.4)+')';g.fillRect(VX0,VY0,LW,LH);}
 drawHud();
}
function drawHero(){
 const still=playing()&&G.vNow==0;
 let n='h_run',fr=Math.floor(G.runPh);
 if(G.state=='win'||(G.boss&&G.boss.dead)||(G.won&&G.state=='menu'&&!$('over').hidden)){n='h_victory';const t=T-(G.boss?G.boss.dead:0);fr=t<1?Math.floor(t*8):Math.floor(t*8)%8;}
 else if(G.dieT&&(G.state=='dying'||G.state=='over')&&im.h_lose){n='h_lose';fr=Math.min(7,Math.floor((T-G.dieT)*10));}// round 12: he sinks to his knees and stays there under the results
 else if(hero.hurt>0){n='h_hurt';fr=Math.floor((.7-hero.hurt)*10);}
 else if(hero.jt>=0){n='h_jump';const k=hero.jt/hero.jd;fr=k<.1?0:k<.25?1:k<.42?2:k<.58?3:k<.75?4:k<.9?5:6;}
 else if(hero.atk>0){n='h_attack';fr=Math.max(0,Math.min(7,Math.floor((.45-hero.atk)/.45*8)));}
 else if(still&&inputNow=='mic'&&!det.ready&&ai.st!='err'&&im.h_listen){const t=T-(hero.lsT||(hero.lsT=T));if(t<.3&&im.h_listen0){n='h_listen0';fr=Math.floor(t*10);}else{n='h_listen';fr=Math.floor(t*6);}}// B-1114: while the model gets ready the hero listens, hand at his ear
 else if(still||(!playing()&&G.state!='dying'))n='h_idle',fr=Math.floor(T*5);
 if(n!='h_listen'&&n!='h_listen0')hero.lsT=0;
 {const p=duelPose();if(p)[n,fr]=p;}
 const a=hero.hurt>0&&Math.floor(T*14)%2?.5:1,hop=hero.kt>=0?Math.sin(hero.kt/.35*Math.PI)*12:0;
 shadow(TX+hero.kx,FY,28,hero.y+hop);
 spr(heroSkin(n),fr,TX+hero.kx,FY-hero.y-hop,1,false,a);
}
function streakScreen(){buddySync();const b=bstate(),today=dayNum();if(navigator.webdriver&&!localStorage.getItem('tavi-sk'))return Promise.resolve();
 if(prog.skSeen==today&&!(b.st=='out'&&!prog.outSeen))return Promise.resolve();
 prog.skSeen=today;let anim,title,sub;const D=prog.days||{},met=d=>D[d]&&D[d].n>=goal();
 if(b.st=='out'){prog.outSeen=1;anim=['sb_out',6,5,true];title='Your flame went out';sub='You missed 2 days in a row, so the streak is over. A new spark is waiting: reach today\'s goal ('+goal()+' chords) to light it again.';}
 else if(b.st=='frozen'){anim=['sb'+bStage(b.n)+'_freeze',7,8,false];title='Your buddy froze!';sub='You missed yesterday. Your '+b.n+'-day streak is frozen, not lost. Reach today\'s goal ('+goal()+' chords) to thaw it. Miss today too and it goes out.';}
 else if(b.st=='none'){anim=['sb1',6,8,true];title='A spark is waiting';sub='Reach today\'s goal ('+goal()+' chords) to hatch it, and it will fly with you. Keep a daily streak and it grows into a big flame. Miss a day and it freezes; miss two in a row and it goes out.';}
 else{const stg=bStage(b.n),grew=(prog.skStg||1)<stg;prog.skStg=stg;anim=grew&&stg==2?['sb_hatch',9,9,false]:['sb'+stg,6,8,true];title=b.n+'-day streak'+(grew?' · it grew!':'');sub=b.today?'Today\'s goal is done. Keep playing for fun!':'Reach today\'s goal ('+goal()+' chords) to make it '+(b.n+1)+' days.'+(stg<4?' Next growth at '+({1:3,2:7,3:30}[stg])+' days.':'');}
 if(b.st=='out')prog.outSeen=1;else prog.outSeen=0;saveProg();
 $('skT').textContent=title;$('skS').textContent=sub;const dd=$('skD');dd.textContent='';
 for(let d=today-6;d<=today;d++){const sp=el('span',{},['S','M','T','W','T','F','S'][((d+4)%7+7)%7]);if(met(d))sp.className='on';else if(b.st!='out'&&d<today&&met(d-1)&&met(d+1))sp.className='fz';if(d==today)sp.classList.add('td');dd.append(sp);}
 const c=$('skC'),x=c.getContext('2d');x.imageSmoothingEnabled=false;const t0=performance.now();let run=true;
 const tick=()=>{if(!run)return;const e=(performance.now()-t0)/1000,[n,cnt,fps,loop]=anim,m=META[n];if(m&&im[n]){let f=Math.floor(e*fps);f=loop?f%m.n:Math.min(m.n-1,f);x.clearRect(0,0,96,96);x.drawImage(im[n],f*m.fw,0,m.fw,m.fh,16,16+Math.round(Math.sin(e*2.5)*3),64,64);}requestAnimationFrame(tick);};tick();
 $('skO').hidden=false;sfx('stage');
 return new Promise(r=>{$('skGo').onclick=()=>{run=false;$('skO').hidden=true;r();};});}
// ---------- the streak buddy: a little flame that flies with the hero ----------
const BUD={st:'none',stg:1,anim:null,at:0,x:TX-34,y:FY-96};
function buddySync(){const b=bstate();BUD.st=b.st=='out'?'none':b.st;BUD.n=b.n;BUD.stg=bStage(b.n);}
function buddyGoal(){const was=BUD.st,ws=BUD.stg;buddySync();if(G.mode!='place')G.buddy=true;
 if(was=='frozen'){BUD.anim='thaw';BUD.at=T;popText('Your buddy thawed!',W/2,112,'#ffb347');}
 else if(BUD.stg>ws||was=='none'){BUD.anim='sb_hatch';BUD.at=T;popText(was=='none'?'Streak started!':'Your buddy grew!',W/2,112,'#ffb347');}
 else{BUD.anim='happy';BUD.at=T;}
 // B-1121: a forgiven day was used and the goal is met again: the buddy saved the streak; the next visit to the menu celebrates it. Milestone days celebrate too.
 if(was=='frozen')celeAdd('sv'+dayNum(),BUD.n);if(CELE_STREAK.includes(BUD.n))celeAdd('sk'+BUD.n,BUD.n);}
function buddyReact(ok){if(BUD.st!='alive'||(BUD.anim&&T-BUD.at<.6))return;BUD.anim=ok?'happy':'sad';BUD.at=T;}
function drawBuddy(){if(!G.buddy)return;const b=BUD,still=playing()&&G.vNow==0;
 const tx=TX-34+Math.sin(T*1.3)*6,ty=FY-100+Math.sin(T*2.6)*4;b.x+=(tx-b.x)*.1;b.y+=(ty-b.y)*.1;const sc=.72,el=T-b.at;
 if(b.anim&&el>({sb_hatch:1.1,thaw:.6,happy:.6,sad:.5}[b.anim]||.6))b.anim=null;
 shadow(b.x,FY,14,FY-b.y);
 const fz='sb'+b.stg+'_freeze';if(b.st=='frozen'){spr(fz,6,b.x,b.y,sc);return;}
 if(b.anim=='thaw'){spr(fz,6-Math.min(6,Math.floor(el*12)),b.x,b.y,sc);return;}
 if(b.anim=='sb_hatch'){spr('sb_hatch',Math.min(8,Math.floor(el*9)),b.x,b.y,sc);if(Math.random()<.5)sparks(b.x,b.y-20,1,['#ffb347','#ffe066']);return;}
 const base='sb'+b.stg;
 if(b.anim=='happy'){spr(base+'_happy',Math.floor(el*12),b.x,b.y,sc);if(Math.random()<.3)sparks(b.x,b.y-24,1,['#ffe066']);return;}
 if(b.anim=='sad'){spr(base+'_sad',Math.floor(el*10),b.x,b.y,sc);return;}
 spr(base,Math.floor(T*8),b.x,b.y,sc);
 if(b.stg>=3&&Math.random()<.04)parts.push({x:b.x+(Math.random()-.5)*10,y:b.y-30,vx:0,vy:-20,life:1,dl:1.2,ng:1,col:b.stg==4?'#ffe066':'#ffb347',sz:2});}
// B-1024: on the home screen the streak buddy walks back and forth in the corner of the world (beside the menu panel, never on it) with the streak number above it
let HB=null;
// B-1108: the buddy roams the free space round the menu panel: a path along the strips beside and above the panel (left side up, along the top, right side down),
// back and forth with a short pause at each corner; never over the panel. Where no strip has room (a small phone held upright) it is hidden.
function homeBuddySpot(){const pn=document.querySelector('#menu .panel'),cr=cw.getBoundingClientRect();if(!pn||!cr.width)return null;const k=cr.width/LW,pr=pn.getBoundingClientRect(),
 pl=(pr.left-cr.left)/k-OX,prr=(pr.right-cr.left)/k-OX,pt=(pr.top-cr.top)/k-OY,
 Lw=pl-8-VX0,Rw=VX1-8-prr,Th=pt-VY0,hasL=Lw>=70,hasR=Rw>=70,hasT=Th>=58,
 Lx=Math.round(VX0+Lw/2),Rx=Math.round(prr+8+Rw/2),Ty=Math.round(VY0+Th/2+22),By=Math.round(Math.min(VY1-40,GY-16)),Sy=Math.round(VY0+88);
 const P=[];
 if(hasT){if(hasL)P.push([Lx,By],[Lx,Ty]);P.push([hasL?Lx:VX0+30,Ty],[hasR?Rx:VX1-70,Ty]);if(hasR)P.push([Rx,Ty],[Rx,By]);}
 else if(hasL||hasR){const lft=Lw>=Rw,big=lft?[VX0+22,pl-30]:[prr+30,VX1-22],edge=lft?big[0]:big[1];P.push([lft?big[1]:big[0],Sy],[edge,Sy]);if(By>Sy+60)P.push([edge,By]);}// no room above: along the wider side and down its outer edge
 else return null;
 const Q=P.filter((q,i)=>!i||q[0]!=P[i-1][0]||q[1]!=P[i-1][1]);return Q.length>1?{path:Q,tm:hasT&&!hasL&&!hasR,top:hasT}:null;}
const HB_SP=22,HB_REST=1.2;// px per second, seconds of rest at each corner
// where the buddy is on the path at time t: walking back and forth, resting at each corner; dir = 1 right, -1 left, 0 resting
function hbAt(P,t){const seg=[];let tot=0;for(let i=1;i<P.length;i++){const d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);seg.push(d);tot+=d/HB_SP+HB_REST;}
 const back=[...P].reverse(),segB=[...seg].reverse();let u=t%(2*tot);const Pp=u<tot?P:back,S=u<tot?seg:segB;if(u>=tot)u-=tot;
 for(let i=0;i<S.length;i++){const w=S[i]/HB_SP;if(u<HB_REST)return {x:Pp[i][0],y:Pp[i][1],dir:0};u-=HB_REST;if(u<w){const f=u/w,a=Pp[i],b=Pp[i+1];return {x:Math.round(a[0]+(b[0]-a[0])*f),y:Math.round(a[1]+(b[1]-a[1])*f),dir:Math.sign(b[0]-a[0])||0};}u-=w;}
 const e=Pp[Pp.length-1];return {x:e[0],y:e[1],dir:0};}
let hbFace=1;
function drawHomeBuddy(){HB=null;if(G.state!='menu'||$('menu').hidden)return;const S=homeBuddySpot();if(!S)return;buddySync();const n=streak(),b=BUD,asleep=n==0,fz=b.st=='frozen',stg=asleep?1:b.stg,sad=!asleep&&!fz&&skRisk()>0;
 const still=asleep||sad||fz,p=still?{x:S.path[0][0],y:S.path[0][1],dir:0}:hbAt(S.path,T);if(p.dir)hbFace=p.dir;
 const x=p.x,fy=p.y+(still?0:Math.round(Math.sin(T*2.6)*3));
 HB=S.tm?{x:x+30,n,y:fy-14,tm:1,sad}:{x,n,y:fy-44,sad};shadow(x,fy+22,14,22);
 // B-1121: after 18:00 on a day not yet played the buddy sits still and looks sad (the streak is in danger); happy again once the goal is met
 if(asleep)spr('sb1',0,x,fy,.8,false,.5);else{const base='sb'+stg;if(fz)spr(base+'_freeze',6,x,fy,.8,hbFace<0);else if(sad)spr(base+'_sad',Math.floor(T*6),x,fy,.8,false);
  else if(p.dir)spr(base+'_walk',Math.floor(T*9),x,fy,.8,hbFace<0);else spr(base,Math.floor(T*8),x,fy,.8,hbFace<0);}}
function drawParty(){
 const still=playing()&&G.vNow==0&&!(G.boss&&G.boss.dead);
 for(const p of PARTY){if(!G.party.includes(p.id))continue;const y=p.fy-(p.y||0)+(still?0:Math.round(Math.sin(T*9+p.ph*6)));shadow(p.x,p.fy,24,p.y||0);
  if(p.atk>0)spr(p.id+'_atk',Math.max(0,Math.floor((.5-p.atk)/.5*8)),p.x,y,p.sc);
  else if(still)spr(p.id+'_run',0,p.x,y,p.sc);
  else spr(p.id+'_run',Math.floor(G.runPh+p.ph*8),p.x,y,p.sc);}
 // the 7 helper
 const s=HELP.sev;if(G.help.sev){shadow(s.x,FY,18,FY-s.y);
 if(s.mode=='dive')spr('sev_dive',Math.min(7,Math.floor((T-s.t)/.6*8)),s.x,s.y,.8);
 else{spr('sev_fly',Math.floor(T*10),s.x,s.y,.8);if(s.mode=='charge'){fxDraw('x7i',(T*16)%META.x7i.n,s.x,s.y-20,.55,.75);if(Math.random()<.4)sparks(s.x+(Math.random()-.5)*20,s.y-24+(Math.random()-.5)*20,1,['#ffe066']);}}
 }
 // the sus magnets
 const m=HELP.mag;if(!G.help.mag)return;shadow(m.x,FY,22,FY-m.y);
 const sc=.85,tear=(x,y)=>{const k=((T*0.8)%1);if(k<.7){g.fillStyle='#9fd8ff';g.fillRect(Math.round(x),Math.round(y+k*14),2,3);g.fillStyle='#e6f6ff';g.fillRect(Math.round(x),Math.round(y+k*14),1,1);}};
 if(m.mode=='hug')spr('mag_hug',Math.floor(T*8),m.x,m.y,sc);
 else if(m.mode=='re'){const k=(T-m.t)/.7;if(k<.3){const d=Math.round(16*(1-k/.3));sprRot('mag_r',m.hx-8-d,m.hy,sc,.12*(1-k/.3));sprRot('mag_b',m.hx+8+d,m.hy,sc,-.12*(1-k/.3));}
  else{const bump=1+.18*Math.max(0,Math.sin((k-.3)/.7*Math.PI*2))*(1-k);spr('mag_hug',0,m.hx,m.hy,sc*bump);if(Math.random()<.25)popHeart(m.hx+(Math.random()-.5)*30,m.hy-30);}}
 else if(m.mode=='sadhome'){sprRot('mag_r',m.hx-11,m.hy+2,sc,-.18);sprRot('mag_b',m.hx+11,m.hy+2,sc,.18);}
 else{// apart: the blue one waits alone at home, crying a little, pulling toward the red one
  const bx=m.hx+8,by=m.hy+Math.sin(T*1.6)*2;sprRot('mag_b',bx,by,sc,-.14);tear(bx-4,by-16);
  const sad=m.mode=='sad';
  if(!sad){g.fillStyle='rgba(255,140,160,.55)';const n=8;for(let i=1;i<n;i++){const t_=((i/n)+T*.8)%1,x=bx+(m.x-bx)*t_,y=by-12+(m.y-12-by+12)*t_+Math.sin(t_*Math.PI)*-10;g.fillRect(Math.round(x),Math.round(y),2,2);}}
  sprRot('mag_r',m.x,m.y,sc,sad?.35:Math.sin(T*8)*.08,sad?.75:1);
  if(m.mode=='apart'){const r=5+Math.sin(T*10)*1.5;g.fillStyle='rgba(255,213,107,.35)';g.beginPath();g.arc(Math.round(m.x+14),Math.round(m.y-20),r+4,0,7);g.fill();g.fillStyle='#fff1a8';g.beginPath();g.arc(Math.round(m.x+14),Math.round(m.y-20),r,0,7);g.fill();}}
}
let signsAt=[];// the boxes of the signs drawn so far in this frame
// B-1152: on a small stage two signs can be wider than the way between them: the later one hangs above the earlier one (eased, so it comes down gently when that one is gone)
function signLift(o,sy,w,hh){const l=o.x-w/2,r=o.x+w/2;let y=sy;
 const hit=y=>signsAt.find(p=>l<p.r+4&&r>p.l-4&&y<p.b+2&&y+hh>p.t-2);
 for(let i=0;i<4;i++){const p=hit(y);if(!p)break;y=p.t-hh-4;}
 const free=y,to=sy-y;o.lift=o.lift==null||to>o.lift?to:o.lift+(to-o.lift)*.2;if(Math.abs(to-o.lift)<1)o.lift=to;y=Math.round(sy-o.lift);if(hit(y)){y=free;o.lift=to;}if(G.boss)y=Math.max(y,bossGeo(G.boss).bar+13);
 signsAt.push({l,r,t:y,b:y+hh});return y;}
function drawObs(o){
 const sk=o.sink?Math.max(0,Math.min(1,(VX1-o.x)/(VX1-TX))):0;
 const fade=o.st=='bad'&&o.type!='flower'&&o.type!='imp'?Math.max(0,1-(T-o.t)/1.2):1;
 if(o.type=='rock'||o.type=='gap'){const rk=o.type=='gap'&&o.st=='come'&&o.rock=='wp_isles_crystal_on'&&im.wp_isles_crystal_off?'wp_isles_crystal_off':o.rock,rn=tn(rk),m=META[rk],s=o.rock=='rock1'?.8:.9,w=Math.round(m.fw*s),hh=Math.round(m.fh*s),X=Math.round(o.x-w/2),Y=Math.round(FY-m.by*s);o.top=FY-(m.by-m.ty)*s;
  if(o.dead){const k=(T-o.dead)/.32;if(k<1){const sq=Math.round(hh*k*.4);g.globalAlpha=1-k;g.drawImage(im[rn],X,Y+sq,w,hh-sq);if(k<.4){g.globalAlpha=(1-k/.4)*.8;g.drawImage(wht(rn),X,Y+sq,w,hh-sq);}g.globalAlpha=1;}}
  else if(o.sink){const dn=Math.round(sk*hh*.55);o.top+=dn;shadow(o.x,FY,w*.7);g.save();g.beginPath();g.rect(VX0-20,VY0-20,LW+40,FY+1-VY0+20);g.clip();g.globalAlpha=fade;g.drawImage(im[rn],X,Y+dn,w,hh);g.globalAlpha=1;g.restore();mudRings(o.x,sk,fade);}
  else{shadow(o.x,FY,w*.7);g.globalAlpha=fade;g.drawImage(im[rn],X,Y,w,hh);g.globalAlpha=1;}}
 else if(o.type=='plank'){o.top=FY-30;}
 else if(o.type=='flower'){const gm=META.grass;if(o.bloom){const k=Math.min(1,(T-o.bloom)*3),w=Math.round(gm.fw*.7*k);if(w>0)g.drawImage(im[tn('grass')],Math.round(o.x-w/2),Math.round(FY-gm.by*.7+2),w,Math.round(gm.fh*.7));
   if(G.world=='forest'){const gl=.5+.3*Math.sin(T*4+o.x);g.globalAlpha=gl*.35;pxDisc(g,o.x,FY-34,14,'#bfe6ff');g.globalAlpha=1;}}
  let n='fl_a';if(o.bloom){const k=(T-o.bloom)*8;n=k<1?'fl_b':k<2?'fl_c':'fl_d';}const sc=.9,stem={fl_a:26,fl_b:20,fl_c:8.5,fl_d:7.5}[n];spr(tn(n),0,o.x+(24-stem)*sc,FY-(o.bloom?6:0),sc);o.top=FY-40;}
 else if(o.type=='imp'){let n='imp_walk',fr=Math.floor(T*10),a=1;if(o.dead){n='imp_death';fr=Math.floor((T-o.dead)*14);a=Math.max(0,1-(T-o.dead-.35)/.3);}else if(o.att&&T-o.att<.6){n='imp_attack';fr=Math.floor((T-o.att)*14);}if(a>.3)shadow(o.x,FY,30);spr(tn(n),fr,o.x,FY,.8,false,a,o.flash);o.top=FY-50;}
 else if(o.type=='swing'){const bk=G.boss?G.boss.kind:'metro';if(!o.dead&&o.x>TX-40){const al=o.x<TX?Math.max(0,(o.x-TX+40)/40):1;if(['willow','bell','shadow','prism','static','jukebox'].includes(bk)){g.globalAlpha=al;drawSwing(o,bk);g.globalAlpha=1;}else fxDraw('x7k',Math.floor(T*12)%6,o.x,FY-38,.8,al);}o.top=FY-80;}
 else if(o.type=='note'){if(!o.dead)drawNote(o.x,o.y,G.boss&&G.boss.kind);o.top=o.y-30;}
 // chord sign: plank above the obstacle, text on the HUD layer
 const ef=earShown(o);if(o.st=='come'||(o.st=='ok'&&T-o.t<.4)||ef){const m=META.sign,hh=signH(ef?ef.nm:earHide(o)?'?':o.ch.name,Math.round(m.fh*(earOn()?EAR_SIGN_S:.75)));let w=ef?earSignW(ef.nm):signW(earHide(o)?'?':o.ch.name),sy=Math.round(Math.min(o.top-6,FY-70)-hh+(o===G.armed?Math.sin(T*8):0)+(o.sink?Math.round(sk*34):0));
  // the Crystal Prism shows the sign three times (two fake): a stack of three, the true one in a random slot; the lowest slot sits where a normal sign would
  if(o.pr&&o.st=='come'){const P=o.pr,st=hh+2;P.slots=[];for(let k=0;k<3;k++){const y=sy-(2-k)*st,nm=P.names[k],ww=P.echo&&k!=P.slot?signW('??'):signW(nm);P.slots.push({y,w:ww,nm,real:k==P.slot});g.globalAlpha=fade*(k==P.slot||P.echo?1:.62);sign3(g,Math.round(o.x-ww/2),y,ww,hh);}g.globalAlpha=1;sy=P.slots[P.slot].y;w=P.slots[P.slot].w;o.sx=o.x;o.sy=sy;o.sw=w;o.sh=hh;}
  else{sy=signLift(o,sy,w,hh);o.sx=o.x;o.sy=sy;o.sw=w;o.sh=hh;g.globalAlpha=fade;sign3(g,Math.round(o.x-w/2),sy,w,hh);g.globalAlpha=1;}}
}
// mud rings and bubbles where a dim sign is sinking: more of them the lower it is
function mudRings(x,k,a=1){g.lineWidth=2;for(let i=0;i<2;i++){const r=((T*14+i*14)%28),al=(1-r/28)*(.25+.6*k)*a;g.strokeStyle='rgba(170,140,230,'+al.toFixed(3)+')';g.beginPath();g.ellipse(Math.round(x),FY+2,6+r,2+r*.28,0,0,7);g.stroke();}
 g.fillStyle='rgba(200,255,150,'+(.25+.6*k).toFixed(2)+')';for(let i=0;i<3;i++){const t=(T*1.3+i*.37)%1;g.fillRect(Math.round(x-14+i*14),Math.round(FY-2-t*16*(.4+k)),2,2);}}
// a golden rope ties a tense sign (sus or 7) to the sign that resolves it
// a sign wide enough for its chord name (3-slice: the wooden ends keep their shape, the middle stretches)
// B-1127: the size a canvas text is really drawn at (game px): a whole multiple of the 8-px grid in screen pixels, at least 12 CSS px
const txtPx=size=>Math.max(Math.ceil(12*dpr/8)*8,Math.round(size*K/8)*8)/K;
const nmSz=n=>n.length<=3?16:n.length<=5?12:8;// the size of a chord name by its length
function signW(n){return Math.max(63,Math.ceil(n.length*txtPx(nmSz(n))+16));}// Press Start 2P: every letter is one em wide
// B-1152: on a small stage the text keeps its readable size, so the sign grows with it: its board (rows 7 to 33 of the 36-px art) clears the letters by 3 px above and below
function signH(n,base){return Math.max(base,Math.ceil((txtPx(nmSz(n))*7/8+6)*36/26));}
// the baseline that puts a line of Press Start 2P (letters fill 7 of the 8 rows, a blank row under them) in the middle of the board of a sign, or around a centre line
const midY=(y,size)=>y+txtPx(size)*9/16,signTxtY=(y,hh,size)=>midY(y+hh*20/36,size);
function sign3(c,x,y,w,h){const m=META.sign,e=20,es=Math.round(e*h/m.fh);c.drawImage(im.sign,0,0,e,m.fh,x,y,es,h);c.drawImage(im.sign,e,0,m.fw-2*e,m.fh,x+es,y,w-2*es,h);c.drawImage(im.sign,m.fw-e,0,e,m.fh,x+w-es,y,es,h);}
function drawRopes(){for(const o of G.obs){const p=o.rope;if(!p||o.st!='come'||p.sx==null||!(p.st=='come'||(p.st=='ok'&&T-p.t<.4))||o.sx==null)continue;
 const x0=p.sx+p.sw/2-2,y0=p.sy+p.sh*.5,x1=o.sx-o.sw/2+2,y1=o.sy+o.sh*.5,n=Math.max(4,Math.round((x1-x0)/6));
 for(let i=0;i<=n;i++){const k=i/n,x=x0+(x1-x0)*k,y=y0+(y1-y0)*k+Math.sin(k*Math.PI)*12;g.fillStyle=i%2?'#ffd56b':'#b07a1c';g.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);}}}
// beat bar: markers slide into the centre on every beat
function drawBeat(){const z=hudZone(220);if(!z)return;const b=G.boss,open=b&&b.open,cx=z.x,y=H-38,hw=z.w/2-4;g.fillStyle='rgba(20,10,24,.75)';g.fillRect(cx-hw-4,y-9,hw*2+8,18);g.fillStyle='#5a4a5a';g.fillRect(cx-hw,y-1,hw*2,2);
 const p=((T-G.beat0)%BEAT+BEAT)%BEAT/BEAT,pz=open?1:.55,pu=G.pulse;
 g.fillStyle=pu>.5?'#fff':'#ffd56b';g.fillRect(cx-6-Math.round(pu*2),y-7-Math.round(pu*2),12+Math.round(pu*4),14+Math.round(pu*4));g.fillStyle='#2b1a12';g.fillRect(cx-3,y-4,6,8);
 for(let i=0;i<3;i++){const d=(1-p+i)*hw/2.2;if(d>hw)continue;g.globalAlpha=pz*(1-d/hw*.6);g.fillStyle=open?'#ff8f6b':'#fff4dc';g.fillRect(Math.round(cx-d)-2,y-5,4,10);g.fillRect(Math.round(cx+d)-2,y-5,4,10);}g.globalAlpha=1;}
// broken boss notes, drawn in pixels so they read on any background
// the ground attacks of the bosses (B-1014): the Willow's root whip, the Bell's gust, claws, a rainbow, a glitch band, a record; each loops its strip while it travels
function drawSwing(o,bk){const f=Math.floor(T*12),x=Math.round(o.x);o.b0=o.b0||T;const age=T-o.b0;
 if(bk=='willow'){const ro=(a)=>a<.3?Math.floor(a*10):3+Math.floor((a-.3)*10)%7;bspr('wt_root',ro(age),x,FY+2,1.5);if(age>.15)bspr('wt_root',ro(age-.15),x+34,FY+2,1.15);}
 else if(bk=='bell')pj('bn_gust',f,x,FY-44,1.7);
 else if(bk=='shadow'){pj('sd_slash',f,x,FY-52,2.1);g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=.6;pj('sd_slash',f,x,FY-52,2.1);g.restore();}
 else if(bk=='prism')pj('pm_rainbow',f,x,FY-54,1.9);
 else if(bk=='static')pj('st_glitch',f,x+10,FY-50,1.3);
 else{const y=FY-40-Math.abs(Math.sin(T*6+o.x*.03))*12;g.fillStyle='rgba(232,50,60,.4)';for(let i=0;i<4;i++)g.fillRect(Math.round(x+14+i*7),Math.round(y)+i*3-4,6-i,2);pj('jk_record',Math.floor(T*14),x,y,.9);}}
function drawNote(x,y,k){x=Math.round(x);y=Math.round(y);const f=Math.floor(T*8+x*.02),N={jukebox:['jk_neon',.9],shadow:['sd_wisp',.9],prism:['pm_shard',1],static:['st_cube',.8],willow:['wt_leaf',.9],bell:['bn_ring',1.1]}[k];
 if(N&&META[N[0]]){const sw=Math.round(Math.sin(T*6+x*.05)*2);if(k=='prism'){pj(N[0],f,x,y+sw,1.05);pj(N[0],f+1,x-20,y+8-sw,.65);pj(N[0],f+2,x+20,y+8-sw,.65);}else pj(N[0],f,x,y+sw,N[1]);return;}
 const P=['....XXX','....X.XX','....X..X','....X...','....X...','.XXXX...','XXXXX...','XXXXX...','.XXX....'];const cl=k=='willow'?['#d8f0ff','#1d4a5c','#9fd3ff']:k=='bell'?['#fff4c8','#6b4a14','#ffb347']:['#fff4dc','#3a1640','#e8323c'];g.fillStyle=cl[0];for(let r=0;r<P.length;r++)for(let c=0;c<7;c++)if(P[r][c]=='X')g.fillRect(x-8+c*2-1,y-14+r*2-1,4,4);g.fillStyle=cl[1];for(let r=0;r<P.length;r++)for(let c=0;c<7;c++)if(P[r][c]=='X')g.fillRect(x-8+c*2,y-14+r*2,2,2);g.fillStyle=cl[2];g.fillRect(x-4,y-1,2,2);g.fillRect(x+1,y-6,2,2);}
function drawBoss(){const b=G.boss;if(b.kind=='willow'){drawWillow(b);return;}if(b.kind=='bell'){drawBell(b);return;}if(b.kind=='jukebox'){drawJukebox(b);return;}if(b.kind=='shadow'){drawShadow(b);return;}if(b.kind=='prism'){drawPrism(b);return;}if(b.kind=='static'){drawStatic(b);if(b.cheerT&&T-b.cheerT<4.5)drawCheer(b);return;}const m=META[b.anim];let fr;
 // idle: the pendulum swings with the beat (one side per beat)
 if(b.anim=='b_idle')fr=Math.floor((((T-b.beat0)/(2*BEAT))%1+1)%1*m.n);
 else if(b.anim=='b_healed')fr=Math.floor((T-b.at)*5);
 else fr=Math.min(m.n-1,Math.floor((T-b.at)*12));
 const sc=1.25;shadow(b.x,FY+2,100);if(b.crackT&&T-b.crackT<1.1&&META.bf_crack)spr('bf_crack',Math.min(8,Math.floor((T-b.crackT)*9)),b.x,FY+2,sc,false,1,b.flash);else spr(b.anim,fr,b.x,FY+2,sc,false,1,b.flash);
 if(b.open||(b.fin&&b.fin.st=='prompt')){g.fillStyle='rgba(255,90,40,'+(.2+.15*Math.sin(T*10))+')';g.beginPath();g.arc(b.x-6,FY-70,30,0,7);g.fill();}}

let K=1,dpr=1;
// ---- B-1152: where things of the HUD go. Texts keep a readable size on every screen (txtPx), so on a small stage they take more of it: every place is worked out from the real text size, never fixed ----
const HUD_X=10;// from the sides of the picture
const hudRow=()=>Math.max(16,4+txtPx(16)*7/16);// the centre line of the top row: score, title or count, combo and hearts
const bannerOn=()=>!!(G.banner&&T-G.banner.t<2.8&&playing()&&!raceOn());
// the boss's health bar and the signs of the tune under it (also used by signAt, 80-flow.js); three stacked signs for the Prism take the widest name
function bossGeo(b){const bar=Math.round(hudRow()+txtPx(8)*7/16+5),R={bar,y:bar+16,h:22,w:[],x:[]};if(!b.seq)return R;
 b.seq.forEach((c,i)=>{const N=b.tri&&b.tri[i]?[c.name,...b.tri[i].names]:[c.name];R.w.push(Math.max(50,...N.map(n=>Math.ceil(n.length*txtPx(nmSz(n))+14))));R.h=Math.max(R.h,...N.map(n=>signH(n,22)));});
 const gap=6;let x=W/2-(R.w.reduce((a,v)=>a+v+gap,-gap))/2;for(const w of R.w){R.x.push(x+w/2);x+=w+gap;}return R;}
// a place `want` wide in the strip of ground next to the button bar, as near the middle as it gets; null when less than 60% of it is free
function hudZone(want){const l=Math.max(VX0,BARL)+8,r=Math.min(VX1,BARR)-8,w=Math.min(want,r-l);return w<want*.6?null:{w,x:Math.max(l+w/2,Math.min(r-w/2,W/2))};}
function drawHud(){
 h.setTransform(1,0,0,1,0,0);h.clearRect(0,0,ch.width,ch.height);h.setTransform(K,0,0,K,OX*K,OY*K);
 h.textAlign='center';h.textBaseline='alphabetic';
 // B-1127: canvas text stays sharp and readable: Press Start 2P is drawn only at whole multiples of its 8-pixel grid in real screen pixels (the HUD canvas is at
 // device resolution, K screen px per game px), never under 12 CSS px, with the baseline on a whole screen pixel; the dark outline stays (no glow)
 const drawn=[];// the box of every text of this frame, so a floating word can step aside (float)
 const boxOf=(s,x,y,f)=>{const w=s.length*f,l=h.textAlign=='left'?x:h.textAlign=='right'?x-w:x-w/2;return {l:l-3,r:l+w+3,t:y-f-3,b:y+1};};
 const txt=(s,x,y,size,col,stroke)=>{const f=txtPx(size);h.font=f+'px '+PX;y=Math.round((y+OY)*K)/K-OY;x=Math.round((x+OX)*K)/K-OX;drawn.push(boxOf(s,x,y,f));
  if(stroke){h.lineWidth=Math.max(stroke*f/size,2/K*Math.ceil(dpr));h.strokeStyle='#2b1a12';h.lineJoin='miter';h.strokeText(s,x,y);}h.fillStyle=col;h.fillText(s,x,y);};
 // a word that floats up over the world (points, "Miss", a prompt): inside the picture, and above any text already there. `o.up` remembers how far it moved, so it doesn't jump back
 const float=(s,x,y,col,o={})=>{const f=txtPx(8),w=s.length*f/2+6;x=Math.max(VX0+w,Math.min(VX1-w,x));let yy=y-(o.up||0);
  for(let i=0;i<8;i++){const q=boxOf(s,x,yy,f),c=drawn.find(d=>q.l<d.r&&q.r>d.l&&q.t<d.b&&q.b>d.t);if(!c)break;yy=c.t-2;}
  if(yy-f<VY0+2)return;o.up=Math.max(o.up||0,y-yy);txt(s,x,yy,8,col,3);};
 const free=(s,x,y)=>{const q=boxOf(s,x,y,txtPx(8));return !drawn.some(d=>q.l<d.r&&q.r>d.l&&q.t<d.b&&q.b>d.t);};
 // lines of [text, size, colour, stroke] one under the other, the first one's top at y
 const stack=(L,y)=>{for(const [s,size,col,st] of L){y+=txtPx(size);txt(s,W/2,y,size,col,st);y+=6;}};
 const row=(toks,x,y)=>{const f=txtPx(8),sp=f,ws=toks.map(t=>t[0].length*f),tot=ws.reduce((a,b)=>a+b,0)+sp*(toks.length-1);let cx=x-tot/2;h.textAlign='left';toks.forEach((t,i)=>{txt(t[0],cx,y,8,t[1],3);cx+=ws[i]+sp;});h.textAlign='center';};
 const under=o=>o.sy+o.sh+txtPx(8)+3;// the line of note letters under a sign
 const notesY=(o,w)=>{const y=under(o),f=txtPx(8),l=o.sx-w/2,r=o.sx+w/2;return signsAt.some(p=>l<p.r&&r>p.l&&y>p.t&&y-f<p.b&&!(Math.abs(p.t-o.sy)<1&&Math.abs((p.l+p.r)/2-o.sx)<1))?o.sy-3:y;};// a sign that hangs above another one shows its notes over it, not on the lower sign
 const fb=inputNow=='keys'||inputNow=='midi';
 {const e=$('toast');if(e.classList.contains('on')){const q=e.getBoundingClientRect(),c=ch.getBoundingClientRect(),k=LW/c.width;drawn.push({l:(q.left-c.left)*k-OX,r:(q.right-c.left)*k-OX,t:(q.top-c.top)*k-OY,b:(q.bottom-c.top)*k-OY});}}// a badge note counts as text already there
 for(const o of G.obs){const ef=earShown(o);if(raceOn()||o.sx==null||!(o.st=='come'||(o.st=='ok'&&T-o.t<.4)||ef))continue;const cx=o.sx,cy=o.sy+o.sh*.56,at=n=>signTxtY(o.sy,o.sh,nmSz(n));
  if(ef){txt(ef.nm,cx,at(ef.nm),nmSz(ef.nm),ef.col,nmSz(ef.nm)>=12?4:3);continue;}// B-1138: after the answer the ear training sign shows its chord instead of "?"
  if(o.st=='ok'){txt(o.ch.name,cx,at(o.ch.name),nmSz(o.ch.name),'#7be08a',nmSz(o.ch.name)>=12?4:3);continue;}// played: the name turns green
  const pr=o.pr&&o.pr.slots?o.pr:null,nm=earHide(o)?'?':o.ch.name,sz=nmSz(nm),armed=o===G.armed;txt(nm,cx,at(nm),sz,armed?'#ffd56b':'#fff4dc',sz>=12?4:3);if(o.nz&&o.x-TX-20>110)staticCover(h,cx-o.sw/2,o.sy,o.sw,o.sh,o.nz,o.x);
  if(pr)for(const k of pr.slots){if(k.real)continue;const n2=pr.echo?'?':k.nm,s2=nmSz(n2);h.globalAlpha=pr.echo?1:.7;txt(n2,cx,signTxtY(k.y,o.sh,s2),s2,'#d8d0f0',s2>=12?4:3);h.globalAlpha=1;}
  let shown=false;
  // mistake feedback: right notes in green, missing ones dim, wrong ones in red
  if(armed&&fb&&!pr&&!earOn()){const s=freshPcs(o.armT-.5);for(const [m] of held)s.add(m%12);if(s.size){shown=true;const toks=o.ch.pcs.map(p=>[hintsOn()||s.has(p)?LET[p]:'?',s.has(p)?'#7be08a':'#9a8f99']);for(const p of [...s].filter(p=>!o.ch.pcs.includes(p)).slice(0,2))toks.push(['x'+LET[p],'#ff6b6b']);row(toks,cx,notesY(o,toks.reduce((a,t)=>a+t[0].length+1,-1)*txtPx(8)));}}
  if(!shown&&!pr&&o.showNotes&&hintsOn()){const s=o.ch.pcs.map(p=>LET[p]).join(' ');const y=notesY(o,s.length*txtPx(8));if(armed||free(s,cx,y))txt(s,cx,y,8,'#fff4dc',3);}// the notes of a later sign wait until there is room
  // time ring: how long until it reaches you
  if(armed&&o.win){const k=Math.max(0,Math.min(1,(o.x-TX-20)/o.win)),rx=cx-o.sw/2-9,ry=cy;h.lineWidth=3;h.strokeStyle='#2b1a12';h.beginPath();h.arc(rx,ry,6,0,7);h.stroke();h.strokeStyle=k>.5?'#7be08a':k>.25?'#ffd56b':'#ff6b4a';h.lineWidth=2;h.beginPath();h.arc(rx,ry,6,-Math.PI/2,-Math.PI/2+k*Math.PI*2);h.stroke();}
 }
 {const e=G.ev;if(e&&e.kind=='mirror'&&G.state=='cage'&&e.pl){for(const p of e.pl){const sz=nmSz(p.nm);txt(p.nm,p.x,signTxtY(p.y,p.h,sz),sz,p.on?'#9fd3ff':'#fff4dc',4);}
  if(!bannerOn()&&(e.ph=='ans'||(e.ph=='call'&&T>=e.t)))txt(e.ph=='ans'?'Copy the real Auggie!':'Auggie plays...',e.x,FY-180,8,e.ph=='ans'?'#ffd56b':'#bfe6ff',3);}}
 {const e=G.ev;if(e&&e.sx!=null&&G.state=='cage'){const sh=cageShow(e),nm=sh.nm,sz=nmSz(nm);txt(nm,e.sx,signTxtY(e.sy,e.sh,sz),sz,sh.col,4);if(opt.hints&&nm!='?')txt(CH[nm].pcs.map(p=>LET[p]).join(' '),e.sx,under({sy:e.sy,sh:e.sh}),8,'#fff4dc',3);if(!bannerOn())txt(sh.lab,e.sx,e.sy-6,8,sh.col,3);}}
 if(playing()||G.state=='dying'||G.state=='win'){
  const ms=G.mode=='micstage'||raceOn(),R_=G.run,b=G.boss,y1=hudRow(),u=txtPx(8);
  // the top row: the score at the left edge, combo and hearts at the right edge, and in the middle the boss's name, the tempo (Speed climb), or how far the round is
  let L_=VX0+HUD_X,R1=VX1-HUD_X;
  if(!ms){const s=G.score.toLocaleString('en-US');h.textAlign='left';txt(s,L_,midY(y1,16),16,'#fff6c2',4);h.textAlign='center';L_+=s.length*txtPx(16);}
  if(!R_.free)R1=VX1-24-(G.maxLives-1)*18;
  // B-1028: the combo sits on the hearts' line, a flame and its number, ending just left of the hearts
  if(G.combo>=3&&!raceOn()){const s=String(G.combo),he=R1-(R_.free?0:8),z=Math.max(16,Math.round(u*1.7)),I=UIIMG.combo_flame;h.textAlign='right';txt(s,he,midY(y1,8),8,G.combo>=10?'#ff9f4a':'#ffd56b',3);h.textAlign='center';R1=he-s.length*u-z-4;
   if(I&&I.complete){h.imageSmoothingEnabled=false;h.drawImage(I,(Math.floor(T*12)%6)*32,0,32,32,Math.round(R1),Math.round(y1-z/2),z,z);}}
  const mid=ms?'':b?G.chap.bossName:G.mode=='speed'?BPM+' BPM':R_.free?(R_.len<1e6?Math.min(G.done+1,R_.len)+' / '+R_.len:String(G.done+1))+(R_.keyName?'  ·  KEY '+R_.keyName:''):'';
  if(mid){const w=mid.length*u/2+12,fits=W/2-w>L_&&W/2+w<R1;txt(mid,fits?W/2:Math.max(L_+w,Math.min(R1-w,W/2)),midY(y1,8),8,'#fff6c2',3);}
  if(G.hold&&!ms&&!bannerOn()&&Math.floor(T*2)%2==0)float('Play the chord on the sign',W/2,100,'#fff6c2');
  if(b&&b.open){const B=bossGeo(b),sh=B.h;b.seq.forEach((c,i)=>{const x=B.x[i];if(b.kind=='prism'&&i==b.si&&T>=b.st-.3&&b.tri&&b.tri[i]){const P=b.tri[i];for(let k=0;k<3;k++){const n2=P.echo&&k!=P.slot?'?':P.names[k],s2=nmSz(n2);h.globalAlpha=k==P.slot||P.echo?1:.75;txt(n2,x,signTxtY(B.y+k*(sh+2),sh,s2),s2,'#fff4dc',4);h.globalAlpha=1;}return;}const hid=b.fadeOn&&T>=b.st-.3&&i>=b.si,nm=hid?'?':c.name,sz=nmSz(nm);txt(nm,x+stJit(b,i),signTxtY(B.y-(i==b.si&&T>=b.st-.3?2:0),sh,sz),sz,i<b.si?'#7be08a':i==b.call?'#9fd3ff':i==b.si&&T>=b.st-.3?'#ffd56b':'#fff4dc',4);if(b.nzs&&b.nzs[i]&&i>b.si&&!hid)staticCover(h,x-B.w[i]/2,B.y,B.w[i],sh,b.nzs[i],i*7);});
   if(T<b.st-.3){const n=Math.floor((T-b.cnt)/BEAT)+1;if(bCall(b))txt(n>=1&&n<=4?'Listen...':b.kind=='willow'?'She is about to sing...':'He is about to conduct...',W/2,160,8,'#bfe6ff',3);else if(n>=1&&n<=4){const I=UIIMG.countdown_bg,p=1+Math.max(0,.15-((T-b.cnt)%BEAT))*1.2;h.imageSmoothingEnabled=false;h.save();h.translate(W/2,152);h.scale(p,p);if(I&&I.complete)h.drawImage(I,-48,-49,96,96);h.font='32px '+PX;h.textAlign='left';h.textBaseline='alphabetic';const ns=String(n),mm=h.measureText(ns),gx=(mm.actualBoundingBoxLeft-mm.actualBoundingBoxRight)/2,gy=(mm.actualBoundingBoxAscent-mm.actualBoundingBoxDescent)/2;h.fillStyle=n==4?'#c8402a':'#6b3a12';h.fillText(ns,Math.round(gx),Math.round(gy));h.textAlign='center';h.restore();}else txt('Get ready...',W/2,160,8,'#fff6c2',3);}
   else if(bCall(b)&&b.si==0)txt('Now echo it!',W/2,160,8,'#ffd56b',3);}
  if(b&&b.kind=='static'&&b.fin&&b.fin.st=='prompt'&&T<b.fin.cnt+4*BEAT-.3){const n=Math.floor((T-b.fin.cnt)/BEAT)+1;stack([['STATIC HOLDS G7...',16,'#9fd3ff',4],[n>=1&&n<=4?String(n):'...',16,'#fff6c2',4],['Then play  '+G.fin+'  on the beat',8,'#fff6c2',3]],96);}
  else if(b&&b.fin&&b.fin.st=='prompt')stack([['FORTISSIMO!',16,Math.sin(T*8)>0?'#ff8f6b':'#ffb36b',4],['Play  '+G.fin,16,'#ffd56b',4],[G.party.length?'Everyone together!':'One last chord!',8,'#fff6c2',3]],100);
  let lab='';if(inputNow=='mic')lab=!det.ready?(ai.st=='err'?'Reload to listen':'Getting ready...'):det.best&&det.bestSim>MIC_HUD?'Hearing: '+det.best:'Listening...';else if(inputNow=='demo')lab='DEMO';
  if(lab&&!(raceOn()&&(inputNow!='mic'||det.ready))){const w=lab.length*u,z=hudZone(w+8);if(z&&z.w>=w)txt(lab,z.x,VY1-4,8,'#fff6c2',3);else float(lab,W/2,midY(y1,8)+u*1.6+(b?48:0),'#fff6c2');}
  if(G.mode=='micstage'&&mc.state=='hold'){const f=front();if(f&&f.sx!=null&&f.st=='come'){const cx=f.sx,cy=f.sy+f.sh*.5,r=Math.max(f.sw,f.sh)*.5+8,a0=-Math.PI/2;h.save();h.lineWidth=5;h.lineCap='round';h.strokeStyle='rgba(30,18,12,.7)';h.beginPath();h.arc(cx,cy,r,0,6.2832);h.stroke();h.strokeStyle='#7be08a';h.beginPath();h.arc(cx,cy,r,a0,a0+6.2832*Math.min(1,mc.hold));h.stroke();h.restore();}}// B-1051: the ring fills while the chord is held; full = the sign breaks
 }
 if(HB){h.globalAlpha=HB.n?1:.6;if(HB.tm)h.textAlign='left';txt(String(HB.n),HB.x,HB.y,16,HB.n?'#ffd56b':'#c9c0c9',4);h.textAlign='center';h.globalAlpha=1;}
 if(bannerOn())drawBanner(txt,drawn);
 h.imageSmoothingEnabled=false;for(let i=hfx.length-1;i>=0;i--){const f=hfx[i],a=T-f.t,fr=Math.floor(a/.06);if(fr>=6||a<0){hfx.splice(i,1);continue;}const I=UIIMG['fx_'+f.k];if(I&&I.complete)h.drawImage(I,fr*64,0,64,64,Math.round(f.x-48),Math.round(f.y-48),96,96);
  if(a<.3){h.globalAlpha=1-a/.3;float(f.k=='perfect'?'PERFECT':f.k=='good'?'GOOD':'MISS',f.x,Math.round(f.y-40-a*30),f.k=='perfect'?'#ffd56b':f.k=='good'?'#7be0b4':'#c9c0c9',f);h.globalAlpha=1;}}
 for(const p of pops){h.globalAlpha=Math.min(1,p.life*2);float(p.t,p.x,p.y,p.c,p);}h.globalAlpha=1;
}
// the wooden board that opens a stage: the title and up to three lines; the board grows with the text, which stays inside its frame (B-1152)
function drawBanner(txt,drawn){const k=(T-G.banner.t)/2.8,boss=G.state=='boss'||G.banner.boss,pl=UIIMG[boss?'banner_boss':'banner_plaque'],u=txtPx(8),u2=txtPx(16),LH_=u*1.5;
 const wrap=(s,n)=>{const out=[''];for(const w of (s||'').split(' ')){const i=out.length-1;if(out[i]&&(out[i]+' '+w).length>n)out.push(w);else out[i]=out[i]?out[i]+' '+w:w;}return out.filter(Boolean);};
 let s=1,L=[],ts=16;for(;;s+=.08){const iw=320*s;ts=G.banner.a.length*u2<=iw?16:8;L=wrap(G.banner.b,Math.floor(iw/u));if((G.banner.a.length*txtPx(ts)<=iw&&txtPx(ts)+L.length*LH_<=50*s)||416*s>LW-20||s>2.2)break;}
 const w=Math.round(416*s),hh=Math.round(83*s),top=Math.max(Math.round(hudRow()+u+6+(G.boss?16:0)),Math.round(147-hh/2)),drop=k<.1?Math.round((1-k*10)*-24):0,cy=top+hh*(boss?35:33)/64+drop;
 h.globalAlpha=k<.1?k*10:k>.8?(1-k)*5:1;h.imageSmoothingEnabled=false;if(pl&&pl.complete)h.drawImage(pl,Math.round(W/2-w/2),top+drop,w,hh);else{h.fillStyle='rgba(20,10,24,.9)';h.fillRect(W/2-w/2,top+drop,w,hh);}
 const f=txtPx(ts),tot=f*7/8+L.length*LH_;let y=cy-tot/2+f;txt(G.banner.a,W/2,y,ts,boss?'#ff8f6b':'#ffc23d',4);y+=f/8*-1;for(const l of L){y+=LH_;txt(l,W/2,y,8,'#fff4dc',3);}
 h.globalAlpha=1;drawn.push({l:W/2-w/2,r:W/2+w/2,t:top,b:top+hh});}
function acc(){const n=G.stats.ok+G.stats.miss;return n?Math.round(G.stats.ok/n*100):100;}
