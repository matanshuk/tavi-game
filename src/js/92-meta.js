// 92-meta.js (gameplay): The new layer's switch, XP and levels, daily quests, the reward box, the coins (the server's answer) and the "Your journey" screen (B-1140, B-1141). Tables in 36-meta.js.
// The switch: until META_LIVE only an admin sees anything, and only after turning it on with the button on the home screen (opt.preview, this device). While it is off nothing is counted and nothing is sent.
const metaOn=()=>META_LIVE||(cloudAdmin()&&!!opt.preview);
let WAL=null,walBusy=false;// what the server holds: coins, freezes, items, the look worn, the name (meta_out in db/schema.sql); null = not signed in or not loaded
const utcDay=()=>Math.floor(Date.now()/864e5),toMidnight=()=>864e5-Date.now()%864e5;
async function metaCall(fn,args){const t=await cloudToken();if(!t)return null;const r=await cloudReq('POST','/rest/v1/rpc/'+fn,{tok:t,body:args||{}});if(!r)return null;
 let j=null;try{j=await r.json();}catch(e){}if(!r.ok)return {error:(j&&j.message)||'error'};
 if(j&&j.coins!=null&&j.code)WAL=j;return j;}
// ---------- coming in, going out ----------
let metaWas=false;
// called whenever the account or the switch may have changed (cloudChanged, hubInfo)
function metaSync(){const on=metaOn();metaBar();if(on==metaWas)return;metaWas=on;if(on)metaLoad();else WAL=null;}
async function metaLoad(){if(!metaOn()||walBusy||!cloudSt.user)return;walBusy=true;
 try{await metaCall('meta_state');await metaPay();await metaFreeze();const g=await metaCall('meta_invite_check');if(g&&g.got)metaToast('A friend\'s gift','+'+g.got+' coins',coinURL());}finally{walBusy=false;}
 metaBar();metaDraw();if(metaOn())linkOpen();}
function metaDraw(){if(/^(club|shop|online|league)$/.test(scrKey)&&!$('scr').hidden){const p=$('scr').querySelector('.panel'),y=p.scrollTop;openScr(scrKey);p.scrollTop=y;}}
// the coins for new levels
async function metaPay(){if(!WAL||!metaOn())return;const l=xpLevel(prog.xp||0);if(l<=WAL.paid_lv)return;const g=await metaCall('meta_level',{p_level:l});if(g&&g.got)metaToast('Level reward','+'+g.got+' coins',coinURL());metaBar();}
// a streak that two or more missed days would end is saved with freezes, one for each missed day after the free one (bstate in 40-game.js forgives one)
async function metaFreeze(){if(!WAL||!WAL.freezes)return;const D=prog.days||{},today=dayNum(),met=d=>D[d]&&D[d].n>=goal()||skFrozen(d);let d=today-1;while(d>today-2-WAL.freezes&&!met(d))d--;
 const gap=today-1-d;if(!met(d)||gap<2||gap-1>WAL.freezes)return;
 for(let x=d+1;x<=d+gap-1;x++){const g=await metaCall('meta_freeze',{p_day:x});if(!g||!g.ok)return;(prog.frz=prog.frz||{})[x]=1;saveProg();}
 metaToast('Streak saved',gap-1+(gap==2?' freeze used':' freezes used'),UIK.medal_silver);buddySync();hubInfo();}
// ---------- toasts: the badge toast with its own words ----------
function metaToast(label,text,img){toastQ.push(['',text,label,img]);toastNext();}
let coinU='';function coinURL(){return coinU||(coinU=mapSprite(12,12,x=>{const P=['...####...','.##yyyy##.','.#yhyyyo#.','#yhy##yyo#','#yhy#y#yo#','#yyy#yyyo#','#y###yyyo#','.#y##yyo#.','.##yooo##.','...####...'],C={'#':'#5a3010',y:'#ffc23d',h:'#fff6c2',o:'#d98a14'};P.forEach((r,j)=>[...r].forEach((c,i)=>{if(C[c]){x.fillStyle=C[c];x.fillRect(i+1,j+1,1,1);}}));}));}
const coinEl=n=>el('span',{class:'coins'},el('img',{src:coinURL(),alt:'coins',width:24,height:24}),el('b',{},Number(n).toLocaleString('en-US')));
// ---------- XP (B-1140) ----------
const metaCounts=()=>metaOn()&&inputNow!='demo'&&G.mode!='place'&&G.mode!='micstage';
const xpKey=()=>G.mode=='story'?'s'+G.ch+'.'+(G.boss?3:G.stage)+'.'+G.tier:G.mode=='practice'&&!earOn()&&G.lastCfg&&G.lastCfg.src!='weak'?'p'+G.lastCfg.world:'';// what pays less when it is played again today; the weak-chord drill, Ear training, races and the daily run always pay in full
const xpTimes=k=>((prog.xr||{})[dayNum()]||{})[k]||0;
function xpAgain(k){if(!k)return;const d=dayNum(),R=prog.xr=prog.xr||{};for(const x in R)if(+x<d-1)delete R[x];const r=R[d]=R[d]||{};r[k]=(r[k]||0)+1;saveProg();}
function xpAdd(n){if(!(n>0)||!metaOn())return;const was=xpLevel(prog.xp||0);prog.xp=Math.round(((prog.xp||0)+n)*100)/100;
 const w=weekOf(utcDay()),W_=prog.wx=prog.wx||{};W_[w]=Math.round(((W_[w]||0)+n)*100)/100;if(G.mx)G.mx.xp+=n;saveProg();
 const l=xpLevel(prog.xp);if(l>was){metaToast('Level up!','Level '+l,UIK.star_big_full);sfx('stage');metaPay();}}
// called by begin() for every run
function metaRun(){G.mx=metaCounts()?{xp:0,from:prog.xp||0,roots:{}}:null;}
// a right chord (from stat() in 40-game.js)
function metaChord(name,rt){if(!G.mx||!metaCounts())return;const c=CH[name],k=xpKey();
 xpAdd(XP_CHORD[Math.min(3,G.tier)]*xpTempo(BPM)*(k?XP_AGAIN[Math.min(XP_AGAIN.length-1,xpTimes(k))]:1));
 metaEv('chord',1);metaEv('combo',G.combo);if(rt&&rt<2)metaEv('fast',1);if(G.lastCfg&&G.lastCfg.src=='weak')metaEv('weak',1);if(earOn())metaEv('ear',1);if(qc(c)=='min')metaEv('minor',1);
 const q=qToday();q.r=q.r||{};q.r[c.root]=1;metaEv('roots',Object.keys(q.r).length);}
// a stage is cleared (before stageCleared() saves it)
function metaStage(){if(!G.mx||G.mode!='story')return;if(((prog.sc&&prog.sc[G.ch])||0)<G.stage+1)xpAdd(XP_STAGE);xpAgain(xpKey());metaEv('stage',1);}
// a boss fell (before its stars are saved)
function metaBoss(n,st){if(!G.mx||G.mode!='story')return;const pc=(prog.ch&&prog.ch[n])||{};if(!chBeaten(n))xpAdd(XP_BOSS);if(st==3&&![0,1,2,3].some(t=>pc[t]&&pc[t].stars>=3))xpAdd(XP_STARS);
 xpAgain(xpKey());metaEv('stage',1);metaRunDone(st);if(n==1)setTimeout(async()=>{if(!cloudSt.user)return;await cloudSync();const g=await metaCall('meta_invite_check');if(g&&g.got)metaToast('A friend\'s gift','+'+g.got+' coins',coinURL());},1500);}
function metaRunDone(st){if(!G.mx)return;if(G.mode!='story')xpAgain(xpKey());metaEv('run',1);if(st>=3)metaEv('three',1);}
// the line on the results board: what this run paid, and the level bar
function metaResult(box){if(!G.mx||!(G.mx.xp>0))return;const a=prog.xp||0;box.prepend(el('div',{class:'xpRes',id:'xpRes'},el('b',{},'+'+Math.round(G.mx.xp)+' XP'),xpBar(a)));}
function xpBar(xp){const l=xpLevel(xp),a=xpFor(l),b=xpFor(l+1);return el('div',{class:'xpBar',role:'img','aria-label':'Level '+l+', '+Math.floor(xp-a)+' of '+(b-a)+' XP'},el('span',{class:'xpL'},String(l)),el('span',{class:'xpT'},el('i',{style:'width:'+((xp-a)/(b-a)*100).toFixed(1)+'%'}),el('em',{},Math.floor(xp-a)+' / '+(b-a)+' XP')));}
// ---------- daily quests (B-1141) ----------
// prog.q[day] = {i:{kind: quest id}, n:{quest id: count}, r: roots played, sw: 1 after the swap}
function qToday(){const d=dayNum(),Q=prog.q=prog.q||{};for(const x in Q)if(+x<d-1)delete Q[x];
 if(!Q[d]){const wk=weakList(8).length>=2;Q[d]={i:{},n:{}};for(const k of QKINDS)Q[d].i[k]=questPick(d,k,0,wk);}return Q[d];}
const qList=()=>{const q=qToday();return QKINDS.map(k=>{const o=questOf(q.i[k])||QUESTS.find(x=>x.k==k);return {...o,at:Math.min(o.n,q.n[o.id]||0)};});};
const qDone=()=>qList().filter(q=>q.at>=q.n).length;
function metaEv(ev,n){if(!G.mx&&ev!='test')return;const q=qToday();for(const o of qList()){if(o.ev!=ev||o.at>=o.n)continue;const v=o.max?Math.max(o.at,n):o.at+n;q.n[o.id]=Math.min(o.n,v);
  if(v>=o.n){xpAdd(XP_QUEST);metaToast('Quest done!',o.t,UIK.medal_gold);if(qDone()==3)metaToast('All 3 quests done','A box is waiting',UIK.medal_gold);}}}
function qSwap(k){const q=qToday();if(q.sw)return;const wk=weakList(8).length>=2,d=dayNum(),was=q.i[k];for(let s=1;s<6;s++){const id=questPick(d,k,s,wk);if(id!=was){q.i[k]=id;break;}}q.sw=1;saveProg();}
// ---------- the reward box ----------
const boxLeft=k=>!!WAL&&(WAL.day!=utcDay()||!(WAL.boxes||[]).includes(k));// WAL.day: the server's day (UTC) of that answer
let boxBusy=false;
async function boxOpen(kind){if(boxBusy)return;boxBusy=true;const g=await metaCall('meta_box',{p_kind:kind});boxBusy=false;
 if(!g||g.error){if(g&&/already/.test(g.error))await metaCall('meta_state');metaToast('The box','Try again later',UIK.medal_bronze);metaDraw();return;}
 const s=g.item&&SHOP.find(x=>x.id==g.item),lines=['+'+(g.got+(g.dup?60:0))+' coins'];if(g.freeze)lines.push('Streak freeze');if(s&&!g.dup)lines.push(s.n+'!');
 boxShow(lines,s&&!g.dup?s:null);}
// the chest opens over the screen (the overlay of the celebrations)
function boxShow(lines,s){$('celT').textContent='Box open!';$('celS').textContent=lines.join(' \u00b7 ');$('celM').textContent='';if(s)$('celM').append(lookPic(s.id,2));$('celShare').hidden=true;
 const c=$('celC'),x=c.getContext('2d');x.imageSmoothingEnabled=false;const t0=performance.now();let run=true;
 const tick=()=>{if(!run)return;const m=META.chest;x.clearRect(0,0,128,112);if(m&&im.chest){const f=Math.min(m.n-1,Math.floor((performance.now()-t0)/125)),k=Math.min(1.5,96/Math.max(m.fw,m.fh));x.drawImage(im.chest,f*m.fw,0,m.fw,m.fh,Math.round(64-m.fw*k/2),Math.round(100-m.by*k),Math.round(m.fw*k),Math.round(m.fh*k));}requestAnimationFrame(tick);};tick();
 $('celO').hidden=false;sfx('fanfare');$('celGo').onclick=()=>{run=false;$('celO').hidden=true;metaDraw();};}
// ---------- the home strip and the admins' button ----------
function metaBar(){const p=$('pvBtn'),b=$('metaBar');if(!p||!b)return;p.hidden=META_LIVE||!cloudAdmin();$('pvT').textContent='New: '+(opt.preview?'on':'off');p.setAttribute('aria-pressed',String(!!opt.preview));
 const on=metaOn();b.hidden=!on;if(!on)return;b.replaceChildren(xpBar(prog.xp||0),el('span',{class:'mbR'},WAL?coinEl(WAL.coins):null,el('span',{class:'mbQ'},'Quests '+qDone()+'/3')));}
$('pvBtn').onclick=()=>{opt.preview=!opt.preview;saveOpt();metaSync();hubInfo();};
$('metaBar').onclick=()=>{ensureAudio();openScr('club');};
// ---------- the "Your journey" screen: level, quests, box, and the way to the shop, the races and the league ----------
const signNote=t=>cloudSt.user?el('p',{class:'note'},'Loading...'):el('div',{class:'signNote'},el('p',{class:'note'},t),btn('Sign in with Google',cloudSignIn,'go'));
// the drawn part of a strip's first frame (the shut chest is lower than the open one, so the strip's own box would put it under the middle)
let chestBox=null;
function inkBox(i,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(i,0,0,w,h,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let l=w,t=h,r=0,b=0;for(let j=0;j<h;j++)for(let q=0;q<w;q++)if(d[(j*w+q)*4+3]>40){l=Math.min(l,q);r=Math.max(r,q+1);t=Math.min(t,j);b=Math.max(b,j+1);}return r>l?[l,t,r,b]:[0,0,w,h];}
const chestPic=()=>{const c=el('canvas',{class:'chestPic',width:32,height:28}),x=c.getContext('2d');x.imageSmoothingEnabled=false;const d=()=>{const m=META.chest;if(!im.chest||!m)return;const [l,t,r,b]=chestBox||(chestBox=inkBox(im.chest,m.fw,m.fh)),k=Math.min(32/(r-l),28/(b-t));x.drawImage(im.chest,l,t,r-l,b-t,Math.round(16-(r-l)*k/2),Math.round(14-(b-t)*k/2),Math.round((r-l)*k),Math.round((b-t)*k));};d();if(!im.chest)ready.then(d);return c;};
SCR.club=B=>{$('scrT').textContent='Your journey';if(!metaOn()){toMenu();return;}const L=qList(),dn=qDone(),q=qToday();
 B.append(el('div',{class:'clubTop'},xpBar(prog.xp||0),WAL?coinEl(WAL.coins):null));
 B.append(el('div',{class:'quests'},...L.map(o=>el('div',{class:'quest'+(o.at>=o.n?' done':''),'data-q':o.id},el('b',{},o.t),el('span',{class:'xpT'},el('i',{style:'width:'+o.at/o.n*100+'%'}),el('em',{},o.at>=o.n?'\u2713':o.at+' / '+o.n)),
  o.at<o.n&&!q.sw?el('button',{class:'ghost qSwap',type:'button','aria-label':'Another quest',on:{click:()=>{qSwap(o.k);metaDraw();}}},'\u21bb'):null))));
 if(!cloudSt.user)B.append(signNote('Sign in to open the box'));
 else if(WAL){const bx=(k,t,ready,why)=>{const b=btn(el('span',{class:'bxT'},chestPic(),el('span',{},t,why?el('small',{},why):null)),()=>boxOpen(k),ready?'go':'ghost');b.disabled=!ready;b.dataset.box=k;return b;},bl=boxLeft('box'),pl=boxLeft('pbox'),nx=fmtLeft(toMidnight()),pr=payOn()?premSt.on:true;
  const odds=el('p',{class:'note',id:'odds',hidden:''},'In every box: 20 to 40 coins. Streak freeze 12%, new look 8%.');
  B.append(el('div',{class:'boxRow'},el('div',{class:'row boxes'},bx('box','Daily box',dn==3&&bl,!bl?nx:dn==3?'':dn+' / 3'),pr?bx('pbox','Premium box',pl,pl?'':nx):btn(el('span',{class:'bxT'},chestPic(),el('span',{},'Premium box')),()=>openScr('premium'))),
   el('div',{class:'boxInfo'},el('span',{class:'frz',role:'img','aria-label':'Streak freezes: '+WAL.freezes+' of '+FREEZE_MAX,title:'Streak freezes'},...Array.from({length:FREEZE_MAX},(_,i)=>{const s=pxImg('snow',22);if(i>=WAL.freezes)s.classList.add('no');return s;})),el('button',{type:'button',class:'ghost oddsB','aria-label':'What is in a box',on:{click:()=>{odds.hidden=!odds.hidden;}}},'?'))),odds);}
 else B.append(signNote());
 const card=(k,img,t)=>el('button',{class:'card',type:'button','data-go':k,on:{click:()=>openScr(k)}},el('img',{src:img?UIK[img]:coinURL(),alt:''}),el('b',{},t));
 B.append(el('div',{class:'hub clubHub'},card('shop','','Shop'),card('online','card_challenge','Duel'),card('league','card_progress','League')));};
