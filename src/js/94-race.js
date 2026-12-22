// 94-race.js (gameplay): The one-minute race (B-1143, B-1144): two players, the same chords, most right answers in 60 seconds. The other side is a friend's saved run from a link, your own best run, a live player (a room by code, or "Find a player") or an automatic opponent. Also the links that open the game: a race, a room, an invite.
// Live play goes over Supabase Realtime broadcast, straight on a WebSocket (no library). Each side judges its own answers on its own device and sends its count, so the distance to the server never costs a point.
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
// ---------- the race itself ----------
// RACE: {seed, tier, inp, opp:{a,b,skin,r?|live}, kind:'link'|'best'|'live'|'auto', st:'wait'|'count'|'run'|'end', t0, me:[tenths], on: the other side's count}
let RACE=null,ROOM=null;// ROOM: {code, host, ch, peer, last, rdy, peerRdy, again, peerAgain, ended}
const RACE_COUNT_MS=3000,ROOM_LOST_MS=9000,FIND_MS=6000;
const raceOn=()=>G.mode=='race'&&!!RACE;
const raceInput=()=>opt.input=='mic'?'mic':'keys';// the mic is slower to answer than keys or MIDI, so strangers only meet players on the same kind
const raceTier=()=>Math.min(3,opt.tier),meCard=()=>({a:WAL?WAL.na:0,b:WAL?WAL.nb:0,skin:wearing('skin')});
const newSeed=()=>Math.floor(Math.random()*4294967296);
const bestKey=(t,i)=>t+i,raceBest=()=>{try{return JSON.parse(localStorage.getItem('tavi-race')||'{}');}catch(e){return {};}};
function raceStart(o){RACE={st:'wait',me:[],on:0,t0:0,...o};if(o.kind!='live')roomLeave();begin({mode:'race',tier:o.tier,race:1});}
// the run for makeRun(): the world waits at each sign, no hearts, the chords from the seed
function raceRun(cfg,base,st){const s=st(1e9,2,0,.25);s[0].v=105;return {...base,world:'pop',music:'pop',bpm:RACE_BPM,stages:s,src:raceSrc(RACE.seed,RACE.tier,rng),free:true,stop:true,title:'Race',banner:[['Race','Most right chords in '+RACE_S+' seconds']]};}
const raceWait=()=>raceOn()&&RACE.st!='run';// judge() answers nothing before the start and after the end
function raceHit(){if(!raceOn()||RACE.st!='run')return;RACE.me.push(Math.round((performance.now()-RACE.t0)/100));if(ROOM)ROOM.ch.send('n',{n:RACE.me.length});}
const raceReady=()=>playing()&&!G.paused&&(inputNow!='mic'||det.ready);
function raceTick(){roomTick();const h=$('raceHud');if(!raceOn()||!(playing()||G.state=='over')){if(!h.hidden)h.hidden=true;return;}
 const R=RACE,now=performance.now();
 if(R.st=='wait'&&raceReady()){if(R.kind!='live')raceGo();else if(ROOM&&!ROOM.rdy){ROOM.rdy=true;ROOM.ch.send('rdy',{});roomGo();}}
 if(R.st=='count'&&now>=R.t0){R.st='run';G.armed=null;sfx('stage');}
 const t=(now-R.t0)/1000;
 if(R.st=='run'){if(R.opp.r)R.on=R.opp.r.filter(x=>x<=t*10).length;if(t>=RACE_S)raceEnd();}
 if(R.st=='end'&&!R.shown&&(R.kind!='live'||!ROOM||ROOM.ended||now-R.endAt>3000))raceShow();
 if(R.shown){h.hidden=true;return;}
 h.hidden=false;$('raceMe').textContent=String(R.me.length);$('raceOp').textContent=String(R.on);$('raceOpN').textContent=R.kind=='best'?'Your best':nickOf(R.opp.a,R.opp.b);
 $('raceT').textContent=R.st=='wait'?(R.kind=='live'?'Waiting...':'Get ready'):R.st=='count'?String(Math.max(1,Math.ceil(-t))):R.st=='run'?String(Math.max(0,Math.ceil(RACE_S-t))):'Time!';}
function raceGo(){RACE.st='count';RACE.t0=performance.now()+RACE_COUNT_MS;}
function raceEnd(){const R=RACE;R.st='end';R.endAt=performance.now();if(ROOM)ROOM.ch.send('end',{n:R.me.length});
 if(R.me.length){const B=raceBest(),k=bestKey(R.tier,R.inp),b=B[k];if(!b||R.me.length>b.r.length){B[k]={seed:R.seed,r:R.me};try{localStorage.setItem('tavi-race',JSON.stringify(B));}catch(e){}}
  prog.rc=prog.rc||{};prog.rc.n=(prog.rc.n||0)+1;if(R.me.length>=5){const p=opt.racePace||{};p[k]=p[k]?Math.round((p[k]*2+R.me.length)/3):R.me.length;opt.racePace=p;saveOpt();}saveProg();}}
// the result, on the usual results board
function raceShow(){const R=RACE,me=R.me.length,op=R.on,win=me>op,draw=me==op;R.shown=true;G.state='menu';G.won=win;$('btns').hidden=true;showKb(false);releaseAll();cloudRunEnd(win?'win':'lose');
 if(G.mx)xpAdd(XP_RACE[win?2:draw?1:0]);if(win){prog.rc=prog.rc||{};prog.rc.w=(prog.rc.w||0)+1;}metaRunDone(0);logRun();sfx(win?'fanfare':'stage');
 $('oT').textContent=win?'You win!':draw?'A draw!':'So close!';if(!win&&!draw&&op-me>3)$('oT').textContent=R.kind=='best'?'Not this time':nickOf(R.opp.a,R.opp.b)+' wins';const o=$('oS'),x=$('oX');x.innerHTML='';const first=R.kind=='best'&&!R.opp.r.length;
 if(first)$('oT').textContent='First run saved!';o.textContent=first?'You got '+me+'. Now try to beat it.':(R.kind=='best'?'Your best run':nickOf(R.opp.a,R.opp.b))+' got '+op+', you got '+me+'.'+(R.gone?' They left the race.':'');
 if(ROOM&&!R.gone){const say=el('div',{class:'chips raceSay'},...RACE_SAY.map((t,i)=>btn(t,()=>{if(ROOM)ROOM.ch.send('say',{i});},'ghost')));x.append(el('p',{class:'note',id:'raceSaid'},''),say);
  const a=btn('Rematch',()=>{if(!ROOM)return;ROOM.again=true;ROOM.ch.send('again',{});a.textContent='Waiting for them...';a.disabled=true;roomAgain();},'go');a.id='raceAgain';x.append(a);}
 else if(R.kind=='auto'){const a=btn('Rematch',()=>{$('over').hidden=true;raceAutoStart(R.opp);},'go');a.id='raceAgain';x.append(a);}
 else{const a=btn('Race again',()=>{$('over').hidden=true;raceStart({seed:R.seed,tier:R.tier,inp:R.inp,opp:R.opp,kind:R.kind});},'go');a.id='raceAgain';x.append(a);}
 if(me){const s=btn('Challenge a friend with this run',()=>shareLink('?race='+raceCode({seed:R.seed,tier:R.tier,inp:R.inp,...meCard(),r:R.me}),'I got '+me+' chords in a minute in TAVI. Beat me!',s));s.id='raceShare';x.append(s);}
 x.append(btn('Back to Race',()=>{roomLeave();toMenu();openScr('online');}));metaResult(x);
 $('bRetry').hidden=true;G.retry='again';$('over').hidden=false;}
const RACE_SAY=['Good game!','Wow!','That was close!','One more?'];// the only things players can say to each other
function raceAutoStart(opp){const tier=raceTier(),inp=raceInput(),p=(opt.racePace||{})[bestKey(tier,inp)]||RACE_PACE[tier]*(inp=='mic'?.8:1);
 raceStart({seed:newSeed(),tier,inp,kind:'auto',opp:{...(opp||{a:Math.random()*NICK_A.length|0,b:Math.random()*NICK_B.length|0,skin:Math.random()<.5?'':pick(['kit_frost','kit_ever','kit_dusk'])}),r:raceAuto(p*(.82+Math.random()*.33),RACE_S,Math.random)}});}
// toMenu() and a new run end the race; a live opponent is told
function raceLeave(){if(!RACE)return;if(ROOM){ROOM.ch.send('bye',{});roomLeave();}RACE=null;$('raceHud').hidden=true;}
// ---------- live rooms ----------
const ROOM_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';// no 0/O, 1/I/L
const roomCode=()=>Array.from({length:6},()=>ROOM_ABC[Math.random()*ROOM_ABC.length|0]).join('');
const roomClean=s=>{const c=String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);return c.length==6?c:'';};
function roomLeave(){if(!ROOM)return;ROOM.ch.close();ROOM=null;}
function roomOpen(code,host,found){roomLeave();const r=ROOM={code,host,found,at:performance.now(),peer:null,last:0};
 r.ch=rtOpen('tavi-room-'+code,(ev,d)=>{if(ROOM===r)roomMsg(ev,d);},s=>{if(ROOM!==r)return;if(s=='on'){r.on=true;roomHi();}else roomLost('The connection was lost.');});onlineDraw();}
const roomHi=()=>ROOM.ch.send('hi',{...meCard(),host:ROOM.host});
const okInt=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi;
function roomMsg(ev,d){const r=ROOM;r.last=performance.now();
 if(ev=='hi'){if(r.peer||!okInt(d.a,NICK_A.length-1)||!okInt(d.b,NICK_B.length-1))return;r.peer={a:d.a,b:d.b,skin:LOOKS[d.skin]?d.skin:''};roomHi();if(r.host)setTimeout(()=>{if(ROOM===r)roomSet();},400);onlineDraw();}
 else if(!r.peer)return;
 else if(ev=='set'){if(!r.host&&okInt(d.seed,4294967295)&&okInt(d.tier,3))roomStart(d.seed,d.tier);}
 else if(ev=='rdy'){r.peerRdy=true;roomGo();}
 else if(ev=='go'){if(!r.host&&RACE&&RACE.st=='wait')raceGo();}
 else if(ev=='n'||ev=='end'){if(RACE&&RACE.kind=='live'&&okInt(d.n,300))RACE.on=Math.max(RACE.on,d.n);if(ev=='end')r.ended=true;}
 else if(ev=='say'){const p=$('raceSaid');if(p&&RACE_SAY[d.i])p.textContent=nickOf(r.peer.a,r.peer.b)+': '+RACE_SAY[d.i];}
 else if(ev=='again'){r.peerAgain=true;const p=$('raceSaid');if(p&&!r.again)p.textContent=nickOf(r.peer.a,r.peer.b)+' wants a rematch!';roomAgain();}
 else if(ev=='bye')roomLost('left');}
function roomSet(){const seed=newSeed(),tier=raceTier();ROOM.ch.send('set',{seed,tier});roomStart(seed,tier);}
function roomStart(seed,tier){const r=ROOM;r.rdy=r.peerRdy=r.again=r.peerAgain=r.ended=false;r.playing=true;$('over').hidden=true;raceStart({seed,tier,inp:raceInput(),kind:'live',opp:r.peer});}
function roomGo(){const r=ROOM;if(r&&r.host&&r.rdy&&r.peerRdy&&RACE&&RACE.st=='wait'){r.ch.send('go',{});raceGo();}}
function roomAgain(){const r=ROOM;if(r&&r.host&&r.again&&r.peerAgain)roomSet();}
// the other side is gone: in a race it counts as finished, otherwise the Race screen says so
function roomLost(why){const r=ROOM;if(!r)return;const mid=raceOn()&&RACE.kind=='live'&&!RACE.shown,p=$('raceSaid'),a=$('raceAgain');
 if(mid){RACE.gone=true;r.ended=true;if(RACE.st=='wait'||RACE.st=='count'){roomLeave();toMenu();onlineMsg='The other player left before the start.';openScr('online');return;}roomLeave();popText('They left the race',W/2,96,'#ffd56b');return;}
 roomLeave();if(p&&!$('over').hidden){p.textContent='They left the room.';if(a)a.disabled=true;return;}
 onlineMsg=why=='left'?'The other player left.':why;onlineDraw();}
function roomTick(){const r=ROOM;if(!r)return;const now=performance.now();
 if(r.on&&now-(r.beat||0)>2500){r.beat=now;if(r.peer)r.ch.send('hb',{});else roomHi();}// a sign of life; until someone answers, hello again
 if(r.peer&&now-r.last>ROOM_LOST_MS)roomLost('The other player lost the connection.');
 if(!r.peer&&r.found&&now-r.at>5000){roomLeave();raceAutoStart();}}
// ---------- find a player: everyone who looks calls out on one channel per input and level; the lower id opens the room ----------
let FIND=null;
function findStart(){findStop();const id=roomCode()+roomCode(),f=FIND={t0:performance.now(),done:false};
 const to=(code,host)=>{f.done=true;findStop();roomOpen(code,host,true);};
 f.ch=rtOpen('tavi-find-'+raceInput()+'-'+raceTier(),(ev,d)=>{if(FIND!==f||f.done)return;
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
 if(L.k=='race'){const d=raceRead(L.v);if(!d){onlineMsg='This race link is broken. Ask for a new one.';openScr('online');return;}linkRace=d;openScr('online');}
 else if(L.k=='room'){const c=roomClean(L.v);openScr('online');if(c)roomOpen(c,false);}
 else{const g=await metaCall('meta_join',{p_code:L.v.slice(0,16)});onlineMsg=!g||g.error?'Could not use the invite. Open the link again.':{ok:'You joined '+nickOf(g.fa,g.fb)+'! Beat the first boss and you both get a gift.',self:'This is your own invite link. Send it to a friend.',already:'You already joined a friend.',old:'Invites are for new players, but you can still race your friend.',unknown:'This invite does not exist.'}[g.join]||'';openScr('online');}}
async function shareLink(q,text,b){const url=(location.protocol=='https:'?location.origin+location.pathname:GAME_URL)+q,was=b?b.textContent:'',set=t=>{if(b){b.textContent=t;setTimeout(()=>{b.textContent=was;},2500);}};LINK_LAST=url;
 try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:'TAVI',text,url});return;}}catch(e){if(e&&e.name=='AbortError')return;}
 try{await navigator.clipboard.writeText(text+' '+url);set('Link copied \u2713');}catch(e){set('Could not copy');}}
let LINK_LAST='',linkRace=null,onlineMsg='';
// ---------- the Race screen ----------
function onlineDraw(){if(scrKey=='online'&&!$('scr').hidden&&!playing()){const B=$('scrB');B.innerHTML='';SCR.online(B);}}
function onlineBack(){findStop();if(ROOM&&!ROOM.playing)roomLeave();}// leaving the screen stops looking and closes an empty room (openScr, toMenu)
SCR.online=B=>{$('scrT').textContent='Race';if(!metaOn()){toMenu();return;}
 if(onlineMsg){B.append(el('div',{class:'raceMsg'},onlineMsg));onlineMsg='';}
 const who=(c,t)=>el('div',{class:'raceWho'},lookPic(c.skin,2),el('b',{},t||nickOf(c.a,c.b)));
 if(linkRace){const d=linkRace;B.append(el('div',{class:'raceVs'},who(d),el('span',{},d.r.length+' chords in a minute'+(d.inp=='mic'?', on a real piano':'')+', '+TIERS[d.tier].name+'. Can you beat it?')),btn('Take the challenge',()=>{linkRace=null;raceStart({seed:d.seed,tier:d.tier,inp:raceInput(),kind:'link',opp:d});},'go'),btn('Not now',()=>{linkRace=null;onlineDraw();}));return;}
 if(FIND){B.append(el('p',{class:'sub',id:'raceFind'},'Looking for a player...'),btn('Stop',()=>{findStop();onlineDraw();}));return;}
 if(ROOM){const r=ROOM;B.append(r.peer?el('div',{class:'raceVs'},who(meCard(),'You'),el('span',{},'against'),who(r.peer)):el('p',{class:'sub'},r.host?(r.found?'Found a player! Starting...':'Your room is open. Send the link and wait here.'):'Joining the room...'));
  if(!r.peer&&r.host&&!r.found){const s=btn('Send the link',()=>shareLink('?room='+r.code,'Race me in TAVI!',s),'go');B.append(el('div',{class:'roomCode'},r.code),s);}
  B.append(btn('Leave the room',()=>{roomLeave();onlineDraw();}));return;}
 B.append(el('p',{class:'note'},'One minute, the same chords for both. Most right answers wins. Level: '+TIERS[raceTier()].name+' (change it in Settings).'));
 if(!cloudSt.user)B.append(signNote('Sign in to race other players. You can race your own best run and friends\' links without it.'));
 else if(!WAL)B.append(signNote());
 else{const inp=el('input',{type:'text',id:'roomIn',maxlength:'6',autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-label':'Room code',placeholder:'CODE'}),j=btn('Join',()=>{const c=roomClean(inp.value);if(c)roomOpen(c,false);else inp.focus();});
  B.append(btn('Find a player',findStart,'go raceFindBtn'),el('div',{class:'lab'},'With a friend, live'),btn('Open a room',()=>roomOpen(roomCode(),true)),el('div',{class:'roomRow'},inp,j));}
 const best=raceBest()[bestKey(raceTier(),raceInput())];
 B.append(el('div',{class:'lab'},'Any time'),best?btn('Race your best run ('+best.r.length+')',()=>raceStart({seed:best.seed,tier:raceTier(),inp:raceInput(),kind:'best',opp:{...meCard(),r:best.r}})):btn('Set your first run',()=>raceStart({seed:newSeed(),tier:raceTier(),inp:raceInput(),kind:'best',opp:{...meCard(),r:[]}})),el('p',{class:'note'},'After a race you can send it to a friend as a challenge. They play the same chords whenever they like.'));
 if(WAL){const a=pickBox('nickA','First word',NICK_A.map((n,i)=>[i,n]),()=>WAL.na,v=>nickSave(+v,WAL.nb)),b=pickBox('nickB','Second word',NICK_B.map((n,i)=>[i,n]),()=>WAL.nb,v=>nickSave(WAL.na,+v)),
   s=btn('Invite a friend',()=>shareLink('?inv='+WAL.code,'Play TAVI with me, a piano chord adventure!',s));s.id='invBtn';
  B.append(el('div',{class:'lab'},'Your name in races and the league'),el('div',{class:'row'},a,b),el('div',{class:'lab'},'Bring a friend'),el('div',{class:'invBox'},lookPic('kit_duet',2),el('p',{class:'note'},'When your friend beats the first boss, you get the Duet look (it is not in the shop) and they get 100 coins.'+(WAL.friends?' Friends so far: '+WAL.friends+'.':''))),s);}};
async function nickSave(a,b){await metaCall('meta_nick',{p_a:a,p_b:b});}
setInterval(raceTick,100);
