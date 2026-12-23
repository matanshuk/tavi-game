// 94-race.js (gameplay): The duel (B-1143, B-1144, B-1149): two heroes on one stage, the same chords, every right answer hits the other one (rules: DUEL and duelState in 36-meta.js). The other side is a friend's saved duel from a link, a live player (a room by code, or "Find a rival") or an automatic opponent. Also the links that open the game: a duel, a room, an invite.
// Live play goes over Supabase Realtime broadcast, straight on a WebSocket (no library). Each side judges its own answers on its own device and sends their times, so the distance to the server never costs a point and both sides work out the same result.
// ---------- the live channel: rtOpen(topic, onMsg(event, data), onState('on'|'off')) -> {send, close} ----------
function rtOpen(topic,onMsg,onState){let ws=null,ref=1,hb=0,on=false,shut=false;const tp='realtime:'+topic,raw=(topic_,event,payload,j)=>{if(ws&&ws.readyState==1)ws.send(JSON.stringify({topic:topic_,event,payload,ref:String(ref++),join_ref:j?'1':null}));};
 const off=()=>{clearInterval(hb);if(!shut){shut=true;onState('off');}};
 try{ws=new WebSocket(CLOUD.url.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(CLOUD.key)+'&vsn=1.0.0');}catch(e){setTimeout(off,0);return {send(){},close(){}};}
 ws.onopen=()=>{raw(tp,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},private:false}},1);hb=setInterval(()=>raw('phoenix','heartbeat',{}),20000);};
 ws.onmessage=e=>{if(shut)return;let m;try{m=JSON.parse(e.data);}catch(x){return;}if(m.topic!=tp)return;
  if(m.event=='phx_reply'&&!on){if(m.payload&&m.payload.status=='ok'){on=true;onState('on');}else{off();ws.close();}}
  else if(m.event=='phx_error'||m.event=='phx_close')off();
  else if(m.event=='broadcast'&&m.payload)onMsg(m.payload.event,m.payload.payload||{});};
 ws.onclose=ws.onerror=off;
 return {send:(event,payload)=>raw(tp,'broadcast',{type:'broadcast',event,payload},1),close(){if(!shut){raw(tp,'phx_leave',{},1);shut=true;}clearInterval(hb);const w=ws;setTimeout(()=>{try{w.close();}catch(e){}},50);}};}
// ---------- the duel itself ----------
// RACE: {seed, tier, inp, me:[tenths], opp:{a,b,skin,tier,mic,r:[tenths]}, kind:'link'|'live'|'auto', st:'wait'|'count'|'run'|'end', t0, s: duelState, seen: hits already shown}
let RACE=null,ROOM=null;// ROOM: {code, host, ch, peer, last, rdy, peerRdy, again, peerAgain, ended}
const RACE_COUNT_MS=3000,ROOM_LOST_MS=9000,FIND_MS=6000,DUEL_END_MS=2200,RIVAL_X=W-86;
const raceOn=()=>G.mode=='race'&&!!RACE;
const raceInput=()=>opt.input=='mic'?'mic':'keys';
const raceTier=()=>Math.min(3,opt.tier),meCard=()=>({a:WAL?WAL.na:0,b:WAL?WAL.nb:0,skin:wearing('skin'),tier:raceTier(),mic:raceInput()=='mic'});
const newSeed=()=>Math.floor(Math.random()*4294967296);
const paceKey=()=>raceTier()+raceInput();
function raceStart(o){RACE={st:'wait',me:[],t0:0,seen:[0,0],atk:-9,hurt:-9,...o,tier:raceTier(),inp:raceInput()};if(RACE.opp.skin==meCard().skin)RACE.opp={...RACE.opp,skin:RACE.opp.skin=='kit_frost'?'kit_dusk':'kit_frost'};RACE.s=duelState(duelMe(),RACE.opp,0);if(o.kind!='live')roomLeave();$('raceHud').replaceChildren();begin({mode:'race',tier:RACE.tier,race:1});}
const duelMe=()=>({r:RACE.me,tier:RACE.tier,mic:RACE.inp=='mic'});
// the run for makeRun(): the arena stands still, the signs wait in G.obs as always but are shown on the plank in the middle; no hearts, the chords from the seed
function raceRun(cfg,base,st){const s=st(1e9,2,1,0);s[0].v=150;s[0].imp=1;return {...base,world:'pop',music:'pop',bpm:RACE_BPM,stages:s,src:raceSrc(RACE.seed,RACE.tier,rng),free:true,stop:true,beatBar:false,title:'Duel'};}
// the chord to play and the next one are always ready: an answer never waits for a sign to arrive
function duelSpawn(){if(G.state!='play')return;G.obs=G.obs.filter(o=>o.st=='come');while(G.obs.length<2){if(!G.queue.length)G.queue=[...G.src()];spawn(T);G.obs[G.obs.length-1].x=W+G.spawned;}if($('duelCh'))duelSign();}
const raceWait=()=>raceOn()&&RACE.st!='run';// judge() answers nothing before the start and after the end
function raceHit(){if(!raceOn()||RACE.st!='run')return;RACE.me.push(Math.round((performance.now()-RACE.t0)/100));if(ROOM)ROOM.ch.send('n',{r:RACE.me});}
const raceReady=()=>playing()&&!G.paused&&(inputNow!='mic'||det.ready);
const raceNow=()=>Math.min(RACE_S*10,Math.round((performance.now()-RACE.t0)/100));
function raceTick(){roomTick();const h=$('raceHud');if(!raceOn()||!(playing()||G.state=='over')){if(!h.hidden)h.hidden=true;return;}
 const R=RACE,now=performance.now();
 if(R.st=='wait'&&raceReady()){if(R.kind!='live')raceGo();else if(ROOM&&!ROOM.rdy){ROOM.rdy=true;ROOM.ch.send('rdy',{});roomGo();}}
 if(R.st=='count'&&now>=R.t0){R.st='run';G.armed=null;sfx('stage');}
 if(R.st=='run'||R.st=='end'){R.s=duelState(duelMe(),R.opp,R.st=='end'?R.endT:raceNow());
  if(R.s.n[0]>R.seen[0])duelStrike(0,R.s.kind[0]);if(R.s.n[1]>R.seen[1])duelStrike(1,R.s.kind[1]);R.seen=[...R.s.n];}
 if(R.st=='run'&&(R.s.over!=null||now-R.t0>=RACE_S*1000))raceEnd();
 if(R.st=='end'&&!R.shown&&now-R.endAt>DUEL_END_MS&&(R.kind!='live'||!ROOM||ROOM.ended||now-R.endAt>4000))raceShow();
 if(R.shown){h.hidden=true;return;}
 duelHud(h);}
// two health bars with the heads, the row that fills up to a heavy hit, the clock
function duelHud(h){const R=RACE;h.hidden=false;
 if(!h.children.length){const side=(c,k)=>el('div',{class:'dS '+k},el('span',{class:'dP'},lookPic(c.skin,1,true)),el('span',{class:'dB'},el('i')),el('span',{class:'dR'},...Array.from({length:DUEL.pips-1},()=>el('i'))));
  h.append(side(meCard(),'me'),el('b',{id:'raceT'}),side(R.opp,'op'),el('b',{id:'raceBig'}),el('div',{id:'duelCh'},el('b'),el('span'),el('small')));}
 h.querySelectorAll('.dS').forEach((d,i)=>{d.querySelector('.dB i').style.width=R.s.hp[i]+'%';d.classList.toggle('low',R.s.hp[i]<DUEL.low);d.querySelectorAll('.dR i').forEach((p,k)=>p.classList.toggle('on',k<R.s.row[i]));});
 const t=(performance.now()-R.t0)/1000,big=R.st=='wait'?'...':R.st=='count'?String(Math.max(1,Math.ceil(-t))):R.st=='end'?(R.s.over!=null?'K.O.':'TIME'):'';
 $('raceT').textContent=String(R.st=='run'?Math.max(0,Math.ceil(RACE_S-t)):R.st=='end'?Math.ceil(RACE_S-R.endT/10):RACE_S);$('raceBig').textContent=big;duelSign();}// (also every frame, from duelSpawn)
// the plank in the middle: the chord to play now with its notes (as on any sign: only when they are shown), and the next one, small. Notes still held from the last chord don't count against this one
function duelSign(){const q=G.obs.filter(o=>o.st=='come').sort((a,b)=>a.x-b.x),o=RACE.st=='run'&&q[0],p=$('duelCh');p.hidden=!o;if(!o)return;const [b,s,n]=p.children;
 if(b.textContent!=o.ch.name){b.textContent=o.ch.name;b.className='';void b.offsetWidth;b.className='pop';}n.textContent=q[1]?q[1].ch.name:'';
 const fb=inputNow!='mic'&&G.armed===o?freshPcs(o.armT-.5):new Set(),show=o.showNotes&&hintsOn();
 const t=show||fb.size?o.ch.pcs.map(x=>[show||fb.has(x)?LET[x]:'?',fb.has(x)?'ok':'']).concat([...fb].filter(x=>!o.ch.pcs.includes(x)).map(x=>['x'+LET[x],'no'])):[],k=t.join();if(s.dataset.k!=k){s.dataset.k=k;s.replaceChildren(...t.map(x=>el('i',{class:x[1]},x[0])));}}
// a hit as you see it: 0: the note flies from my hero to the other one, 1: the other way
function duelStrike(i,kind){const big=kind=='heavy',o={type:'duel',x:i?TX:RIVAL_X,y:FY-34,who:1-i,big};if(i)RACE.atk=T;else hero.atk=.45;
 after(.12,()=>{if(!raceOn())return;const x=i?RIVAL_X-26:TX+26;muzzle(x,FY-46,big?'x7f':'x7a');shots.push({n:big?'x7f':'x7a',x,y:FY-46,o,c:null,t:0,mult:1,own:!i});});}
function duelLand(o){impactFx(o.x,FY-34,o.big,o.big?1:.6);sfx(o.big?'big':'impact');if(!raceOn())return;if(o.who){RACE.hurt=T;}else{hero.hurt=.4;hero.kx=o.big?-16:-8;}}
// the other hero, facing mine (called by draw())
function drawRival(){if(!raceOn()||!playing()&&G.state!='over')return;const R=RACE,e=R.st=='end',w=duelWin(R.s);let n='h_idle',f=Math.floor(T*5+2);
 if(e&&w<0){n='h_victory';f=Math.floor(T*8)%8;}else if(e&&w>0&&im.h_lose){n='h_lose';f=Math.min(7,Math.floor((performance.now()-R.endAt)/100));}
 else if(T-R.hurt<.4){n='h_hurt';f=Math.floor((T-R.hurt)*14);}else if(T-R.atk<.45){n='h_attack';f=Math.min(7,Math.floor((T-R.atk)/.45*8));}
 const kx=T-R.hurt<.3?Math.round((1-(T-R.hurt)/.3)*8):0;shadow(RIVAL_X+kx,FY,28);spr(lookStrip(n,R.opp.skin),f,RIVAL_X+kx,FY,1,true,1,T-R.hurt<.1?.1:0);}
// my hero after the last hit: [strip, frame], or null
const duelPose=()=>{if(!raceOn()||RACE.st!='end')return null;const w=duelWin(RACE.s);return w>0?['h_victory',Math.floor(T*8)%8]:w<0&&im.h_lose?['h_lose',Math.min(7,Math.floor((performance.now()-RACE.endAt)/100))]:null;};
function raceGo(){RACE.st='count';RACE.t0=performance.now()+RACE_COUNT_MS;}
function raceEnd(){const R=RACE;R.st='end';R.endAt=performance.now();R.endT=R.s.over!=null?R.s.over:RACE_S*10;if(R.gone)R.endT=raceNow();if(ROOM)ROOM.ch.send('end',{r:R.me});sfx('big');
 prog.rc=prog.rc||{};prog.rc.n=(prog.rc.n||0)+1;if(R.me.length>=4&&R.endT>150){const v=Math.round(R.me.length/(R.endT/600)),p=opt.racePace||{},k=paceKey();p[k]=p[k]?Math.round((p[k]*2+v)/3):v;opt.racePace=p;saveOpt();}saveProg();}
// the result, on the usual results board: two heroes and what is left of their health
function raceShow(){const R=RACE,res=R.gone?1:duelWin(R.s),hp=R.s.hp;R.shown=true;R.res=res;G.state='menu';G.won=res>0;$('btns').hidden=true;showKb(false);releaseAll();cloudRunEnd(res>0?'win':'lose');
 if(G.mx&&(R.me.length||res>0))xpAdd(XP_RACE[res+1]);if(res>0)prog.rc.w=(prog.rc.w||0)+1;if(R.kind=='auto'){opt.duelAdj=duelNext(opt.duelAdj,res);saveOpt();}metaRunDone(0);logRun();sfx(res>0?'fanfare':'stage');
 $('oT').textContent=res>0?'You win!':res?'So close!':'Draw!';const x=$('oX');x.innerHTML='';
 const who=(c,i,k,n)=>el('span',{class:'dW '+k},lookPic(c.skin,2,true),el('span',{class:'dB'},el('i',{style:'width:'+hp[i]+'%'})),el('span',{class:'dN'},n));
 $('oS').replaceChildren(el('span',{class:'dRes'},who(meCard(),0,'me','You'),who(R.opp,1,'op',R.gone?'They left':nickOf(R.opp.a,R.opp.b))));
 const live=ROOM&&!R.gone;
 if(live)x.append(el('div',{class:'raceSay'},...RACE_SAY.map((t,i)=>el('button',{type:'button','aria-label':RACE_SAID[i],on:{click:()=>{if(ROOM)ROOM.ch.send('say',{i});}}},pxImg(t,33)))),el('p',{class:'note',id:'raceSaid'},''));
 const a=btn('Rematch',()=>{if(live){if(!ROOM)return;ROOM.again=true;ROOM.ch.send('again',{});a.textContent='...';a.disabled=true;roomAgain();return;}
  $('over').hidden=true;if(R.kind=='auto')raceAutoStart(R.opp);else raceStart({seed:R.seed,opp:R.opp,kind:R.kind});},'go');a.id='raceAgain';if(!R.gone)x.append(a);
 if(R.found||R.kind=='auto'){const f=btn('New rival',()=>{toMenu();openScr('online');findStart();},R.gone?'go':'ghost');f.id='raceNew';x.append(f);}
 if(R.me.length&&!R.found&&R.kind!='auto'){const s=btn('Challenge a friend',()=>shareLink('?race='+raceCode({seed:R.seed,tier:R.tier,inp:R.inp,...meCard(),r:R.me}),'Beat me in a TAVI duel!',s));s.id='raceShare';x.append(s);}
 metaResult(x);$('bRetry').hidden=true;G.retry='again';$('over').hidden=false;}
const RACE_SAY=['clap','wow','phew','flame'],RACE_SAID=['Well played','Wow','That was close','Again'];// the only things players can say to each other
function raceAutoStart(opp){const t=raceTier(),inp=raceInput(),p=(opt.racePace||{})[paceKey()]||RACE_PACE[t]*(inp=='mic'?.8:1);
 raceStart({seed:newSeed(),kind:'auto',opp:{...(opp||{a:Math.random()*NICK_A.length|0,b:Math.random()*NICK_B.length|0,skin:Math.random()<.5?'':pick(['kit_frost','kit_ever','kit_dusk'])}),tier:t,mic:inp=='mic',r:raceAuto(p*(opt.duelAdj||.9)*(.88+Math.random()*.24),RACE_S,Math.random)}});}
// toMenu() and a new run end the race; a live opponent is told
function raceLeave(){if(!RACE)return;if(ROOM){ROOM.ch.send('bye',{});roomLeave();}RACE=null;$('raceHud').hidden=true;$('raceHud').replaceChildren();}
// ---------- live rooms ----------
const ROOM_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';// no 0/O, 1/I/L
const roomCode=()=>Array.from({length:6},()=>ROOM_ABC[Math.random()*ROOM_ABC.length|0]).join('');
const roomClean=s=>{const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);return c.length==6?c:'';};
function roomLeave(){if(!ROOM)return;ROOM.ch.close();ROOM=null;}
function roomOpen(code,host,found){roomLeave();const r=ROOM={code,host,found,at:performance.now(),peer:null,last:0};
 r.ch=rtOpen('tavi-room-'+code,(ev,d)=>{if(ROOM===r)roomMsg(ev,d);},s=>{if(ROOM!==r)return;if(s=='on'){r.on=true;roomHi();}else roomLost('off');});onlineDraw();}
const roomHi=()=>ROOM.ch.send('hi',{...meCard(),host:ROOM.host});
const okInt=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi,okRun=r=>Array.isArray(r)&&r.length<=200&&r.every((t,i)=>okInt(t,RACE_S*10+5)&&(!i||t>=r[i-1]));
function roomMsg(ev,d){const r=ROOM;r.last=performance.now();
 if(ev=='hi'){if(r.peer||!okInt(d.a,NICK_A.length-1)||!okInt(d.b,NICK_B.length-1))return;r.peer={a:d.a,b:d.b,skin:LOOKS[d.skin]?d.skin:'',tier:okInt(d.tier,3)?d.tier:0,mic:!!d.mic};roomHi();if(r.host)setTimeout(()=>{if(ROOM===r)roomSet();},400);onlineDraw();}
 else if(!r.peer)return;
 else if(ev=='set'){if(!r.host&&okInt(d.seed,4294967295))roomStart(d.seed);}
 else if(ev=='rdy'){r.peerRdy=true;roomGo();}
 else if(ev=='go'){if(!r.host&&RACE&&RACE.st=='wait')raceGo();}
 else if(ev=='n'||ev=='end'){if(RACE&&RACE.kind=='live'&&okRun(d.r)&&d.r.length>=RACE.opp.r.length)RACE.opp.r=d.r;if(ev=='end')r.ended=true;}
 else if(ev=='say'){const p=$('raceSaid');if(p&&RACE_SAY[d.i])p.replaceChildren(pxImg(RACE_SAY[d.i],33,RACE_SAID[d.i]));}
 else if(ev=='again'){r.peerAgain=true;const a=$('raceAgain');if(a&&!r.again)a.classList.add('call');roomAgain();}
 else if(ev=='bye')roomLost('left');}
function roomSet(){const seed=newSeed();ROOM.ch.send('set',{seed});roomStart(seed);}
function roomStart(seed){const r=ROOM;r.rdy=r.peerRdy=r.again=r.peerAgain=r.ended=false;r.playing=true;$('over').hidden=true;raceStart({seed,kind:'live',found:r.found,opp:{...r.peer,r:[]}});}
function roomGo(){const r=ROOM;if(r&&r.host&&r.rdy&&r.peerRdy&&RACE&&RACE.st=='wait'){r.ch.send('go',{});raceGo();}}
function roomAgain(){const r=ROOM;if(r&&r.host&&r.again&&r.peerAgain)roomSet();}
// the other side is gone: whoever stays in a duel wins it (unless it was my own connection that broke: then the health decides)
function roomLost(why){const r=ROOM;if(!r)return;const mid=raceOn()&&RACE.kind=='live'&&!RACE.shown,a=$('raceAgain'),off=why=='off';r.ended=true;roomLeave();
 if(mid){if(RACE.st=='wait'||RACE.st=='count'){toMenu();onlineMsg=off?'No connection':'They left';openScr('online');return;}if(RACE.st=='run'){RACE.gone=!off;raceEnd();}return;}
 if(a&&!$('over').hidden){a.textContent='They left';a.disabled=true;return;}
 onlineMsg=off?'No connection':'They left';onlineDraw();}
function roomTick(){const r=ROOM;if(!r)return;const now=performance.now();
 if(r.on&&now-(r.beat||0)>2500){r.beat=now;if(r.peer)r.ch.send('hb',{});else roomHi();}// a sign of life; until someone answers, hello again
 if(r.peer&&now-r.last>ROOM_LOST_MS)roomLost('left');
 if(!r.peer&&r.found&&now-r.at>5000){roomLeave();raceAutoStart();}}
// ---------- find a player: everyone who looks calls out on one channel (the hits even out levels and inputs); the lower id opens the room ----------
let FIND=null;
function findStart(){findStop();const id=roomCode()+roomCode(),f=FIND={t0:performance.now(),done:false};
 const to=(code,host)=>{f.done=true;findStop();roomOpen(code,host,true);};
 f.ch=rtOpen('tavi-find',(ev,d)=>{if(FIND!==f||f.done)return;
  if(ev=='look'&&typeof d.id=='string'&&id<d.id){const code=roomCode();f.ch.send('take',{to:d.id,code});to(code,true);}
  else if(ev=='take'&&d.to==id&&roomClean(d.code))to(roomClean(d.code),false);},()=>{});
 const look=()=>{if(FIND!==f||f.done)return;if(performance.now()-f.t0>FIND_MS){findStop();raceAutoStart();return;}f.ch.send('look',{id});f.tm=setTimeout(look,700);};look();onlineDraw();}
function findStop(){const f=FIND;if(!f)return;FIND=null;clearTimeout(f.tm);setTimeout(()=>f.ch.close(),300);}
// ---------- links: ?race= (a friend's run), ?room= (a live room), ?inv= (an invite) ----------
const LINK_DAYS=7;
function linkRead(){try{const q=new URLSearchParams(location.search),k=['race','room','inv'].find(x=>q.get(x));if(!k)return;localStorage.setItem('tavi-link',JSON.stringify({k,v:q.get(k).slice(0,2000),t:Date.now()}));
  q.delete(k);const s=q.toString();history.replaceState(null,'',location.pathname+(s?'?'+s:'')+location.hash);}catch(e){}}
// opened once the new layer is on and the menu shows (kept until then, through a sign-in, for a week)
async function linkOpen(){let L=null;try{L=JSON.parse(localStorage.getItem('tavi-link')||'null');}catch(e){}if(!L||!metaOn()||playing())return;
 if(Date.now()-L.t>LINK_DAYS*864e5){localStorage.removeItem('tavi-link');return;}
 if(L.k!='race'&&!WAL)return;localStorage.removeItem('tavi-link');
 if(L.k=='race'){const d=raceRead(L.v);if(!d){onlineMsg='This link is broken';openScr('online');return;}linkRace=d;openScr('online');}
 else if(L.k=='room'){const c=roomClean(L.v);openScr('online');if(c)roomOpen(c,false);}
 else{const g=await metaCall('meta_join',{p_code:L.v.slice(0,16)});onlineMsg=!g||g.error?'No connection. Open the link again.':{ok:'You joined '+nickOf(g.fa,g.fb)+'! Beat the first boss: a gift for you both.',self:'This is your own link',already:'You already joined a friend',old:'Invites are for new players',unknown:'This link is broken'}[g.join]||'';openScr('online');}}
async function shareLink(q,text,b){const url=(location.protocol=='https:'?location.origin+location.pathname:GAME_URL)+q,was=b?b.textContent:'',set=t=>{if(b){b.textContent=t;setTimeout(()=>{b.textContent=was;},2500);}};LINK_LAST=url;
 try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'TAVI',text,url});return;}}catch(e){if(e&&e.name=='AbortError')return;}
 try{await navigator.clipboard.writeText(text+' '+url);set('Link copied \u2713');}catch(e){set('Could not copy');}}
let LINK_LAST='',linkRace=null,onlineMsg='';
// ---------- the Race screen ----------
function onlineDraw(){if(scrKey=='online'&&!$('scr').hidden&&!playing()){const B=$('scrB');B.innerHTML='';SCR.online(B);}}
function onlineBack(){nickOpen=false;findStop();if(ROOM&&!ROOM.playing)roomLeave();}// leaving the screen stops looking and closes an empty room (openScr, toMenu)
// two heroes face to face; without a second one a dark figure waits
const duelPic=o=>{const c=lookPic(o?o.skin:'',2);if(!o)c.classList.add('none');return c;};
// (B-1151: the names stand on a plank under the picture, not on the grass; mine opens the two pickers)
let nickOpen=false;
const duelVs=(me,op,cls='',edit)=>el('div',{class:'duelVs '+cls},el('div',{class:'dPic'},duelPic(me),el('em',{},'VS'),el('span',{class:'op'},duelPic(op))),
 me.nm===false&&!op?null:el('div',{class:'dNm'},edit?el('button',{type:'button',class:'nickB','aria-label':'Change your name','aria-expanded':String(nickOpen),on:{click:()=>{nickOpen=!nickOpen;onlineDraw();}}},nickOf(me.a,me.b)):el('b',{},me.nm===false?'You':nickOf(me.a,me.b)),el('b',{},op?nickOf(op.a,op.b):'?')));
const duelTwo=(pic,...k)=>el('div',{class:'duelHome'},pic,el('div',{class:'duelR'},...k));// the picture, and the buttons under it (beside it on a phone held sideways)
SCR.online=B=>{$('scrT').textContent='Duel';if(!metaOn()){toMenu();return;}
 if(onlineMsg){B.append(el('div',{class:'raceMsg'},onlineMsg));onlineMsg='';}
 const me={...meCard(),nm:WAL?undefined:false};
 if(linkRace){const d=linkRace;B.append(duelTwo(duelVs(me,d),btn('Fight!',()=>{linkRace=null;raceStart({seed:d.seed,kind:'link',opp:{...d,mic:d.inp=='mic'}});},'go'),btn('Not now',()=>{linkRace=null;onlineDraw();})));return;}
 if(FIND){B.append(duelTwo(duelVs(me,null,'wait'),btn('Cancel',()=>{findStop();onlineDraw();})));return;}
 if(ROOM){const r=ROOM,K=[];
  if(!r.peer&&r.host&&!r.found){const s=btn('Send the link',()=>shareLink('?room='+r.code,'Duel me in TAVI!',s),'go');K.push(el('div',{class:'roomCode'},r.code),s);}
  B.append(duelTwo(duelVs(me,r.peer,r.peer?'':'wait'),...K,btn('Cancel',()=>{roomLeave();onlineDraw();})));return;}
 if(!WAL){B.append(duelVs(me,null),signNote('Sign in to duel'));return;}
 const inp=el('input',{type:'text',id:'roomIn',maxlength:'6',autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-label':'Room code',placeholder:'CODE'}),j=btn('Join',()=>{const c=roomClean(inp.value);if(c)roomOpen(c,false);else inp.focus();}),
  a=pickBox('nickA','First word of your name',NICK_A.map((n,i)=>[i,n]),()=>WAL.na,v=>nickSave(+v,WAL.nb)),b=pickBox('nickB','Second word of your name',NICK_B.map((n,i)=>[i,n]),()=>WAL.nb,v=>nickSave(WAL.na,+v)),
  s=btn('Invite a friend',()=>shareLink('?inv='+WAL.code,'Play TAVI with me, a piano chord adventure!',s));s.id='invBtn';
 B.append(el('div',{class:'duelHome'},el('div',{class:'duelL'},duelVs(me,null,'',true),nickOpen?el('div',{class:'row nickRow'},a,b):null),el('div',{class:'duelR'},btn('Find a rival',findStart,'go raceFindBtn'),el('div',{class:'duelFriend'},btn('Play a friend',()=>roomOpen(roomCode(),true)),el('div',{class:'roomRow'},inp,j)),
  el('div',{class:'invBox'},lookPic('kit_duet',1),s,coinEl('+100')))));};
async function nickSave(a,b){await metaCall('meta_nick',{p_a:a,p_b:b});onlineDraw();}
setInterval(raceTick,100);
