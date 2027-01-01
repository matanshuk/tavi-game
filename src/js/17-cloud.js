// 17-cloud.js (cloud): Sign in with Google, progress saved to the account, anonymous play events and the admin check: a small fetch client for Supabase (no library). Nothing touches the network unless CLOUD.url is set (B-1074 to B-1077).
// The publishable (anon) key is public by design: every table is guarded by row-level security (db/schema.sql). The service-role key never goes into this repo.
// Admin emails are not in the page: the server decides (is_admin()). Settings (opt) stay on the device; only prog and stats are synced.
const CLOUD=(typeof window!='undefined'&&window.__TAVI_CLOUD)||(typeof location!='undefined'&&location.protocol=='https:'?{url:'https://kfnejpizhjdjogmufccp.supabase.co',key:'sb_publishable_IHar1sztz1AxLbRO40JBeA_zibr8h0G'}:{url:'',key:''});// the real project only over https (the live site), so local copies and tests never write to it; tests set window.__TAVI_CLOUD to a mock before the page script runs
const cloudOn=()=>!!(CLOUD.url&&CLOUD.key);
const cloudSt={user:null,admin:false,sync:'',pulled:false,dirty:false,sig:''};// user {id,email,name}; sync: '' | 'busy' | 'ok' | 'offline'
let cloudSess=null,cloudTokP=null,cloudEvT=0,cloudSyncT=0;const cloudQ=[];
const cloudAdmin=()=>cloudOn()&&cloudSt.admin;// the admin tools (Visit anyway, Test: unlock Master, Test: the whole party, the listening speed) show only when this is true
// ---------- merge (pure): the better of each value, so signing in on a second device never loses anything ----------
function mergeBest(a,b){
 if(a==null)return b;if(b==null)return a;
 if(typeof a=='number'&&typeof b=='number')return Math.max(a,b);
 if(typeof a=='boolean'&&typeof b=='boolean')return a||b;
 if(typeof a=='object'&&typeof b=='object'&&!Array.isArray(a)&&!Array.isArray(b)){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=mergeBest(a[k],b[k]);return o;}
 return a;}
// l, r = {prog, stats}. prog: max of every number (stars, best score, totals, per-day counts, speed BPM), union of every object (stages, days, roots, told, lib, daily), or for flags;
// badges keep the earlier date. The streak is worked out from prog.days, so the union of the days gives the longest streak with its latest date.
// stats[chord] = [right, wrong, reaction sum, recent results]: the record with more tries wins whole (it stays consistent and merging twice changes nothing).
function mergeProgress(l,r){
 const pa=(l&&l.prog)||{},pb=(r&&r.prog)||{},p=mergeBest(pa,pb),bg={};
 for(const k of Object.keys({...pa.badges,...pb.badges})){const x=(pa.badges||{})[k],y=(pb.badges||{})[k];bg[k]=x&&y?Math.min(x,y):x||y;}
 if(Object.keys(bg).length)p.badges=bg;
 if(pa.trial0&&pb.trial0)p.trial0=Math.min(pa.trial0,pb.trial0);// B-1100: the old free week counts from the earliest first visit on any device (the larger-number rule would give a second device a new week)
 const sa=(l&&l.stats)||{},sb=(r&&r.stats)||{},s={},n=v=>Array.isArray(v)?(v[0]||0)+(v[1]||0):-1;
 for(const k of new Set([...Object.keys(sa),...Object.keys(sb)]))s[k]=n(sb[k])>n(sa[k])?sb[k]:sa[k];
 return {prog:p,stats:s};}
// ---------- the Supabase client ----------
async function cloudReq(method,path,o={}){
 const h={apikey:CLOUD.key},bearer=o.tok||(/^eyJ/.test(CLOUD.key)?CLOUD.key:'');// a legacy anon key is a JWT and may travel as the bearer; a new publishable key goes in apikey only
 if(bearer)h.Authorization='Bearer '+bearer;if(o.body!==undefined)h['Content-Type']='application/json';if(o.prefer)h.Prefer=o.prefer;
 try{return await fetch(CLOUD.url+path,{method,headers:h,body:o.body===undefined?undefined:JSON.stringify(o.body),keepalive:!!o.keep});}catch(e){return null;}}
function cloudStore(s){cloudSess=s;try{s?localStorage.setItem('tavi-auth',JSON.stringify(s)):localStorage.removeItem('tavi-auth');}catch(e){}}
const cloudNow=()=>Math.floor(Date.now()/1000);
// a valid access token (refreshed when it has a minute left); '' when signed out or offline with an expired one
function cloudToken(){const s=cloudSess;if(!s)return Promise.resolve('');if(s.exp-cloudNow()>60)return Promise.resolve(s.at);
 return cloudTokP||(cloudTokP=(async()=>{try{
  const r=await cloudReq('POST','/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:s.rt}});
  if(!r)return s.exp>cloudNow()?s.at:'';
  if(r.ok){const j=await r.json();cloudStore({...s,at:j.access_token,rt:j.refresh_token||s.rt,exp:cloudNow()+(+j.expires_in||3600)});return cloudSess.at;}
  if(r.status>=400&&r.status<500)cloudDrop();return '';}finally{cloudTokP=null;}})());}
function cloudDrop(){premSt.on=false;premSt.founder=false;premSt.plan='';premSt.checked=false;premSt.ending=false;cloudStore(null);cloudSt.user=null;cloudSt.admin=false;cloudSt.pulled=false;cloudSt.dirty=false;cloudSt.sync='';cloudChanged();}
// the implicit flow brings the tokens back in the page's #hash: read them and wipe the address bar
function cloudReadHash(){const h=location.hash;if(!/[#&](access_token|error_description)=/.test('#'+h.replace(/^#/,'')))return false;
 const q=new URLSearchParams(h.replace(/^#/,''));try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}
 const at=q.get('access_token');if(!at)return false;
 cloudStore({at,rt:q.get('refresh_token')||'',exp:cloudNow()+(+q.get('expires_in')||3600),user:null});return true;}
function cloudSignIn(){if(!cloudOn())return;const back=location.href.split('#')[0];location.href=CLOUD.url+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(back);}
// B-1106: the progress on the device belongs to one account (tavi-owner, set once it has been merged with that account). Signing out saves it to the account, then the
// device starts over as a fresh guest, so the next person who signs in here never gets it; keepLocal (after "Delete my cloud data") keeps it on the device as guest progress.
const CLOUD_LOCAL=['tavi-ch1-prog','tavi-stats'],cloudOwner=()=>{try{return localStorage.getItem('tavi-owner')||'';}catch(e){return '';}};
function cloudSetOwner(id){try{id?localStorage.setItem('tavi-owner',id):localStorage.removeItem('tavi-owner');}catch(e){}}
async function cloudSignOut(keepLocal){if(!keepLocal&&cloudSt.pulled&&cloudSt.dirty)await cloudPush();const t=await cloudToken();if(t)cloudReq('POST','/auth/v1/logout',{tok:t,keep:true});cloudDrop();cloudSetOwner('');
 if(keepLocal)return;try{for(const k of CLOUD_LOCAL)localStorage.removeItem(k);}catch(e){}location.reload();}
async function cloudWho(){const t=await cloudToken();if(!t)return;const r=await cloudReq('GET','/auth/v1/user',{tok:t});if(!r||!r.ok){if(r&&r.status==401)cloudDrop();return;}
 const j=await r.json(),m=j.user_metadata||{};cloudSt.user={id:j.id,email:String(j.email||'').toLowerCase(),name:m.full_name||m.name||''};if(cloudSess){cloudSess.user=cloudSt.user;cloudStore(cloudSess);}}
async function cloudAdminCheck(){cloudSt.admin=false;const t=await cloudToken();if(!t)return;const r=await cloudReq('POST','/rest/v1/rpc/is_admin',{tok:t,body:{}});cloudSt.admin=!!(r&&r.ok&&(await r.json())===true);}
// signed in (or still signed in from before): who, whether admin, then the merge with the cloud copy
async function cloudStart(){cloudSt.user=cloudSess&&cloudSess.user||null;cloudChanged();await cloudWho();if(!cloudSt.user)return;
 const ow=cloudOwner();if(ow&&ow!=cloudSt.user.id){try{for(const k of CLOUD_LOCAL)localStorage.removeItem(k);}catch(e){}cloudSetOwner('');location.reload();return;}// another account's progress is on this device (its session ended without a sign-out): start this account from its own cloud copy
 cloudChanged();await Promise.all([cloudAdminCheck(),cloudSync(),premCheck()]);cloudChanged();premCele();premBack();}
function premCele(){if(document.documentElement.classList.contains('boot')){setTimeout(premCele,300);return;}if((prog.celeQ||[]).some(q=>q[0]=='prem')&&$('askO').hidden)celeShow();}// B-1154: bought on another device or in a closed tab: said on the home screen as soon as it is known
// B-1159: signing in from the Premium screen leaves the page; the player comes back to that screen, not to the menu
function premSignIn(){try{sessionStorage.setItem('tavi-prem','1');}catch(e){}cloudSignIn();}
function premBack(){let on=false;try{on=!!sessionStorage.getItem('tavi-prem');}catch(e){}if(!on)return;if(document.documentElement.classList.contains('boot')){setTimeout(premBack,300);return;}
 try{sessionStorage.removeItem('tavi-prem');}catch(e){}if(payOn()&&!premSt.on&&!$('menu').hidden&&$('askO').hidden)openScr('premium');}
// ---------- progress: pull, merge, apply, push ----------
const cloudCopy=()=>({v:1,prog:JSON.parse(JSON.stringify(prog)),stats:JSON.parse(JSON.stringify(stats))});
function cloudApply(m){for(const k of Object.keys(prog))delete prog[k];Object.assign(prog,JSON.parse(JSON.stringify(m.prog)));
 prog.ch=prog.ch||{};prog.ch1=prog.ch1||{};prog.daily=prog.daily||{};prog.lib=prog.lib||{};
 for(const k of Object.keys(stats))delete stats[k];Object.assign(stats,JSON.parse(JSON.stringify(m.stats)));
 try{localStorage.setItem('tavi-ch1-prog',JSON.stringify(prog));localStorage.setItem('tavi-stats',JSON.stringify(stats));}catch(e){}hubInfo();}
async function cloudSync(){clearTimeout(cloudSyncT);cloudSyncT=0;if(!cloudSt.user)return;const t=await cloudToken();if(!t){cloudSt.sync='offline';cloudChanged();return;}
 cloudSt.sync='busy';cloudChanged();
 const r=await cloudReq('GET','/rest/v1/progress?select=data&user_id=eq.'+encodeURIComponent(cloudSt.user.id),{tok:t});
 if(!r||!r.ok){cloudSt.sync='offline';cloudSt.dirty=true;cloudChanged();return;}
 const rows=await r.json(),rd=rows[0]&&rows[0].data;
 if(rd&&rd.prog){const m=mergeProgress({prog,stats},rd);if(JSON.stringify(m.prog)!=JSON.stringify(prog)||JSON.stringify(m.stats)!=JSON.stringify(stats))cloudApply(m);}// merged and applied in one step, nothing the player did in between is lost
 cloudSt.pulled=true;cloudSetOwner(cloudSt.user.id);await cloudPush(t);}
async function cloudPush(tok,keep){if(!cloudSt.pulled||!cloudSt.user)return;cloudSt.dirty=false;const t=tok||(cloudSess&&cloudSess.exp-cloudNow()>5?cloudSess.at:'');
 if(!t){cloudSt.dirty=true;cloudSt.sync='offline';cloudChanged();return;}
 const r=await cloudReq('POST','/rest/v1/progress?on_conflict=user_id',{tok:t,keep,prefer:'resolution=merge-duplicates,return=minimal',body:{user_id:cloudSt.user.id,data:cloudCopy(),updated_at:new Date().toISOString()}});
 if(r&&r.ok)cloudSt.sync='ok';else{cloudSt.sync='offline';cloudSt.dirty=true;}cloudChanged();}
// saveProg and saveStats call this: a push within 8 s of the first change (saves stay local first; offline it waits for the next try)
function cloudDirty(){if(!cloudSt.pulled||!cloudSt.user)return;cloudSt.dirty=true;if(!cloudSyncT)cloudSyncT=setTimeout(cloudSync,8000);}
// "Delete my cloud data": the account's progress and the play numbers sent from this device, then sign out (the local progress stays on the device)
async function cloudDelete(){const t=await cloudToken();if(!t)return false;const r=await cloudReq('POST','/rest/v1/rpc/delete_my_data',{tok:t,body:{p_did:cloudDid()}});if(!r||!r.ok)return false;await cloudSignOut(true);return true;}
// ---------- anonymous play events (B-1075): a random device id, no name or email, numbers only ----------
function cloudDid(){let d='';try{d=localStorage.getItem('tavi-did')||'';if(!d){const a=new Uint8Array(8);crypto.getRandomValues(a);d=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('tavi-did',d);}}catch(e){d=d||'nostore';}return d;}
function cloudEvent(kind,data){if(!cloudOn())return;cloudQ.push({did:cloudDid(),kind,data:data||{}});if(cloudQ.length>200)cloudQ.shift();if(cloudQ.length>=20)cloudFlush();else if(!cloudEvT)cloudEvT=setTimeout(cloudFlush,3000);}
function cloudFlush(){clearTimeout(cloudEvT);cloudEvT=0;if(!cloudOn())return;while(cloudQ.length)cloudReq('POST','/rest/v1/events',{body:cloudQ.splice(0,25),prefer:'return=minimal',keep:true});}// dropped silently when offline
// the run: what was played and how it went (G.runEv is set in begin(), closed once)
function cloudRunStart(cfg){if(!cloudOn())return;G.runEv=null;if(inputNow=='demo'||cfg.mode=='micstage')return;
 const boss=cfg.how=='boss',o={mode:cfg.mode,ch:cfg.ch||null,world:cfg.world||cfg.id||null,how:cfg.how||null,stage:boss?3:(cfg.stage||0),tier:G.tier,input:inputNow,play:inputNow=='mic'?(isGtr()?'guitar':'piano'):null,bpm:BPM};
 G.runEv={o,t0:performance.now(),ch:{}};cloudEvent('run_start',o);}
function cloudRunEnd(result,st){const e=G.runEv;if(!e)return;G.runEv=null;
 const ch={};for(const k of Object.keys(e.ch).slice(0,40))ch[k]=e.ch[k];
 cloudEvent('run_end',{...e.o,stage:G.boss||G.state=='boss'?3:G.stage,result,stars:st||0,ok:G.stats.ok,miss:G.stats.miss,secs:Math.round((performance.now()-e.t0)/1000),chords:ch});}
function cloudStageClear(){const e=G.runEv;if(!e||G.mode!='story')return;cloudEvent('stage_clear',{mode:G.mode,ch:G.ch,stage:G.stage,tier:G.tier,input:inputNow});}
function cloudChord(name,ok){const e=G.runEv;if(!e)return;const a=e.ch[name]||(e.ch[name]=[0,0]);a[0]++;if(ok)a[1]++;}
// ---------- admin numbers (the admin_stats function checks is_admin() on the server) ----------
async function cloudAdminStats(days){const t=await cloudToken();if(!t)return null;const r=await cloudReq('POST','/rest/v1/rpc/admin_stats',{tok:t,body:{days}});return r&&r.ok?await r.json():null;}
// B-1111 "Tell us what you think": anonymous like the play events (a device id, the words, where it was sent from); only admins can read the table
const FEEDBACK_MAX=1000;
// the chapter the player is in: the first one whose boss has not fallen yet (stars are only saved when a boss falls), 7 when the journey is done
function fbChapter(){try{for(let n=1;n<=7;n++){const pc=(prog.ch&&prog.ch[n])||{};if(![0,1,2,3].some(t=>pc[t]&&pc[t].stars))return n;}}catch(e){}return 7;}
async function cloudFeedback(text,screen){const t=String(text||'').trim().slice(0,FEEDBACK_MAX);if(!t||!cloudOn())return false;
 const tok=await cloudToken(),r=await cloudReq('POST','/rest/v1/feedback',{tok,body:{did:cloudDid(),txt:t,chapter:fbChapter(),screen:String(screen||'').slice(0,32)||null,ver:String(TAVI_VERSION).slice(0,32)},prefer:'return=minimal'});
 return !!(r&&r.ok);}
async function cloudFeedbackList(n){const t=await cloudToken();if(!t)return null;const r=await cloudReq('GET','/rest/v1/feedback?select=at,txt,chapter,screen,ver&order=at.desc&limit='+(n||20),{tok:t});return r&&r.ok?await r.json():null;}
// B-1104: the number of players, from real data only (public player_count(): distinct devices that started a run, rounded down by the server). Shown only from PLAYERS_MIN on.
// Cached for a day on the device. Below the threshold (or when nothing is known) playersText() is '' and the line stays hidden.
const PLAYERS_MIN=500,PLAYERS_TTL=86400000;
const playersSt={n:0};
function playersText(){return playersSt.n>=PLAYERS_MIN?playersSt.n.toLocaleString('en-US')+'+ players':'';}
function playersShow(){const e=$('playersLine');if(e){const t=playersText();e.textContent=t;e.hidden=!t;}const q=$('premPlayers');if(q){const t=playersText();q.textContent=t;q.hidden=!t;}}
async function playersLoad(){if(!cloudOn())return;let c=null;try{c=JSON.parse(localStorage.getItem('tavi-players')||'null');}catch(e){}
 if(c&&typeof c.n=='number'){playersSt.n=c.n;playersShow();if(Date.now()-c.t<PLAYERS_TTL)return;}
 const r=await cloudReq('POST','/rest/v1/rpc/player_count',{body:{}});if(!r||!r.ok)return;let n=0;try{n=await r.json();}catch(e){}
 n=Number.isFinite(+n)&&+n>0?Math.floor(+n):0;playersSt.n=n;try{localStorage.setItem('tavi-players',JSON.stringify({n,t:Date.now()}));}catch(e){}playersShow();}
// B-1161: people or link scanners? Security scanners open every new link too and never touch the page, so a visit alone is not a person. Once per page:
// 'menu' when the first screen shows, 'tap' at the first real touch or key, 'leave' when the page is hidden before any touch.
function cloudHere(){if(!cloudOn())return;const secs=()=>Math.round(performance.now()/1000),evs=['pointerdown','keydown'];let over=false;
 const stop=()=>{over=true;evs.forEach(e=>removeEventListener(e,tap,true));document.removeEventListener('visibilitychange',gone,true);};
 const tap=e=>{if(over||!e.isTrusted)return;stop();cloudEvent('tap',{secs:secs()});},gone=()=>{if(over||document.visibilityState!='hidden')return;stop();cloudEvent('leave',{secs:secs()});cloudFlush();};
 cloudEvent('menu',{ms:Math.round(performance.now())});evs.forEach(e=>addEventListener(e,tap,true));document.addEventListener('visibilitychange',gone,true);}
// ---------- startup (called from 99-start.js) ----------
function cloudInit(){if(!cloudOn())return;
 try{cloudSess=JSON.parse(localStorage.getItem('tavi-auth')||'null');}catch(e){cloudSess=null;}
 cloudReadHash();playersLoad();setInterval(premTick,30000);
 cloudEvent('visit',{ver:TAVI_VERSION,tier:opt.tier,input:opt.input,play:opt.play||'piano',...(linkIn.src?{src:linkIn.src}:{})});
 if(cloudSess)cloudStart();
 addEventListener('online',()=>{if(cloudSt.dirty)cloudSync();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState!='hidden')return;cloudFlush();if(cloudSt.dirty)cloudPush(null,true);});}
// ---------- Premium (B-1093): what is paid, the player's state, the Paddle checkout ----------
// Prices are set in Paddle; the labels here only have to match them. price.trial (B-1159) = the monthly price with 7 free days in Paddle (a card is needed, Paddle charges it when the week ends); empty: no free week is offered. Nothing is locked unless PAY is complete and on (mode below).
// The client-side token is public by design (like the Supabase publishable key). The webhook secret and the API key never come here.
// mode 'test': payments are on only in a browser that opened the game with ?paytest=1 (?paytest=0 turns it off), so a new setup can be tried on the live site
// while every other player sees the game unchanged. 'live' = on for everyone (only with a live Paddle account and env 'production').
const PAY=(typeof window!='undefined'&&window.__TAVI_PAY)||{mode:'live',env:'production',token:'live_c7e7f11ad5d292e227a84471f0b',
 price:{monthly:'pri_01majgtf1k9nea3h0as11t65ac',trial:'pri_01maq0x53wr32fwjf51e0nyvg7',lifetime:'pri_01majgvq027ctrg8ped8400w0f'},label:{monthly:'$4.99 a month',lifetime:'$19.99 once, forever'}};
const payTest=(()=>{try{const q=new URLSearchParams(location.search).get('paytest');if(q=='1')localStorage.setItem('tavi-paytest','1');else if(q=='0')localStorage.removeItem('tavi-paytest');return localStorage.getItem('tavi-paytest')=='1';}catch(e){return false;}})();
// B-1157: links from our posts. ?code=TAVI10 keeps a discount code for the checkout (only the codes listed here, which exist in Paddle), ?s=ig says which network the visit came from
// (letters and digits only, sent once with the anonymous visit event). Both stay on the device; the first network wins, the last code wins.
const PROMOS={TAVI10:10};// code: percent off, the same as in Paddle
const linkIn=(()=>{const o={code:'',src:''};try{const q=new URLSearchParams(location.search),c=(q.get('code')||'').toUpperCase(),s=(q.get('s')||'').toLowerCase();
 if(PROMOS[c])localStorage.setItem('tavi-code',c);if(/^[a-z0-9]{1,12}$/.test(s)&&!localStorage.getItem('tavi-src'))localStorage.setItem('tavi-src',s);
 o.code=localStorage.getItem('tavi-code')||'';if(!PROMOS[o.code])o.code='';o.src=localStorage.getItem('tavi-src')||'';}catch(e){}return o;})();
const PADDLE_JS='https://cdn.paddle.com/paddle/v2/paddle.js';
const premSt={on:false,plan:'',status:'',exp:null,ending:false,checked:false,msg:'',founder:false,tried:true};
const payOn=()=>cloudOn()&&!!PAY.token&&!!PAY.price.monthly&&!!PAY.price.lifetime&&(PAY.mode=='live'||payTest);
const premium=()=>!payOn()||premSt.on||trialLeft()>0;// access: everything while payments are off, once Premium started (paid or in its free week, B-1159), and in a free week from before B-1159
const FREE_CHAPTERS=3;// story chapters 1-3 are free
// what needs Premium: story chapters 4-7, the practice worlds except the first (Free practice, the weak-chord drill and the first, Easy world stay free: B-1118), the daily run, Speed Climb
function needsPremium(cfg){if(!cfg)return false;const m=cfg.mode;
 return (m=='story'&&cfg.ch>FREE_CHAPTERS)||(m=='practice'&&!!cfg.world&&cfg.world!='free'&&cfg.world!=PWORLDS[0].id)||m=='daily'||m=='speed';}
// ---------- the free week, the launch bonus and when Premium is offered (B-1100, B-1109, B-1159) ----------
// LAUNCH_END: the one fixed end of the launch bonus (2026-12-31 23:59 Israel time, the same for everyone, never resets). The server has the same date (launch_end() in db/schema.sql); check-data.js keeps the two equal.
// Whoever bought Premium before it is a Founder: the server decides (my_premium().founder, from the purchase time); the page only shows the badge it is told about.
// TODO (art, from PixelLab): a Founder skin for the hero. Only the badge exists today; when the skin exists, grant it from premSt.founder like the badge.
const LAUNCH_END=Date.parse('2026-12-31T23:59:00+02:00'),TRIAL_DAYS=7,TRIAL_MS=TRIAL_DAYS*86400000;
// B-1159: the free week starts Premium, like in other apps: the player starts it at the Paddle checkout with a card, and pays when it ends unless they cancel. One for each account: the server says whether
// this account had Premium or a free week before (my_premium().trial_used). A guest sees the offer too and signs in first.
const trialOffer=()=>payOn()&&!!PAY.price.trial&&!premSt.on&&(!cloudSess||(premSt.checked&&!premSt.tried)),trialing=()=>premSt.on&&premSt.status=='trialing';
const dayText=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric'});
// Before B-1159 every new player got a week by itself from the first visit (prog.trial0). Nobody gets one any more; whoever has one running keeps it to its end.
const trialLeft=()=>payOn()&&prog.trial0?Math.max(0,prog.trial0+TRIAL_MS-Date.now()):0;
const launchLeft=()=>payOn()?Math.max(0,LAUNCH_END-Date.now()):0;
// "3d 4h", "5h 10m", "12m": a real countdown to a real end (never a timer that restarts)
function fmtLeft(ms){const d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d>0?d+'d '+h+'h':h>0?h+'h '+m+'m':Math.max(1,m)+'m';}
// the offers: at most one automatic one a day (prog.offerDay), each kind once (prog.off), only when the player comes back to the main menu (never in a run or a story scene), and only for a player who is not Premium.
//  boss3: the chapter 3 boss fell and chapter 4 needs Premium (a player still in an old free week gets a note on the results panel instead)
let premCtx=null,premCtxLast=null;// what opened the Premium screen: {k:'boss3'|'lock', ch (the chapter tapped), from (the screen to go back to)}
function offerDue(){if(!payOn()||premSt.on||!opt.onb||prog.offerDay==dayNum())return '';const o=prog.off||{};
 if(!premium()&&chBeaten(FREE_CHAPTERS)&&!o.b3)return 'boss3';
 return '';}
function offerMark(k,auto){prog.off=prog.off||{};prog.off[k]=1;if(auto)prog.offerDay=dayNum();saveProg();}
function offerAuto(){const k=offerDue();if(!k)return false;premCtx={k};offerMark('b3',true);openScr('premium');return true;}
// a real purchase (not an admin), and: is this account's state still unknown (signed in, the server has not answered yet)
const premPaid=()=>payOn()&&premSt.on&&premSt.plan!='admin',premAsking=()=>payOn()&&!!cloudSess&&!premSt.checked;
// B-1154: the gold line on the home screen: "Premium" once it is on, else the countdown of a free week from before B-1159 (not while the server is still being asked, so a paying player never sees a countdown)
function trialShow(){const e=$('trialLine');if(!e)return;const on=payOn()&&premSt.on,t=on?'Premium':trialLeft()>0&&!premAsking()?'Free Premium ends in '+fmtLeft(trialLeft()):'';
 e.replaceChildren(...(on?[premStar(),t]:[t]));e.classList.toggle('isPrem',on);e.hidden=!t;}
function premTick(){trialShow();const a=$('premTrial');if(a&&trialLeft()>0)a.textContent='Your free Premium ends in '+fmtLeft(trialLeft());const b=$('premLaunch');if(b&&launchLeft()>0)b.textContent='Launch bonus ends in '+fmtLeft(launchLeft());}
async function premCheck(){const t=await cloudToken();if(!t){premSt.on=false;return;}
 const r=await cloudReq('POST','/rest/v1/rpc/my_premium',{tok:t,body:{}});if(!r||!r.ok)return;// offline: keep what we knew
 let j={};try{j=await r.json()||{};}catch(e){}
 premSt.on=!!j.premium;premSt.plan=j.plan||'';premSt.status=j.status||'';premSt.exp=j.expires_at||null;premSt.ending=!!j.ending;premSt.checked=true;premSt.founder=!!j.founder;premSt.tried=j.trial_used!==false;
 if(premSt.on)premUnconfirmed=false;if(premSt.founder)badge('founder');if(premPaid())celeAdd('prem');trialShow();}// B-1100: the server says whether this account bought before LAUNCH_END; the badge follows
let paddleP=null;
function payLoad(){return paddleP||(paddleP=new Promise((res,rej)=>{if(window.Paddle)return res(window.Paddle);
  const s=document.createElement('script');s.src=PADDLE_JS;s.onload=()=>window.Paddle?res(window.Paddle):rej(new Error('paddle'));s.onerror=()=>rej(new Error('paddle'));document.head.append(s);})
 .then(P=>{if(PAY.env=='sandbox')P.Environment.set('sandbox');P.Initialize({token:PAY.token,eventCallback:payEvent});return P;})
 .catch(e=>{paddleP=null;throw e;}));}
async function payBuy(plan){if(!payOn()||!PAY.price[plan]||premSt.on||premBusy||(plan=='trial'&&cloudSt.user&&!trialOffer()))return;if(!cloudSt.user){premSignIn();return;}
 let P;try{P=await payLoad();}catch(e){premSt.msg='Could not open the checkout. Check your connection and try again.';cloudChanged();return;}
 P.Checkout.open({items:[{priceId:PAY.price[plan],quantity:1}],...(cloudSt.user.email?{customer:{email:cloudSt.user.email}}:{}),...(linkIn.code?{discountCode:linkIn.code}:{}),customData:{user_id:cloudSt.user.id}});}
function payEvent(e){if(e&&e.name=='checkout.completed')premWait(e.data&&(e.data.transaction_id||e.data.id));}
// B-1097: right after the payment the game tells the paddle-confirm function (the signed-in player's token and the transaction id); it checks the payment with Paddle and
// writes the entitlement at once. Meanwhile the game asks the server every 0.5 s for 10 s, then every 2 s (the webhook is the fallback), and the Premium screen says "Unlocking...".
let premBusy=false,premUnconfirmed=false;// premUnconfirmed: paid in this visit, but the server has not confirmed it yet
async function premConfirm(txn){if(!txn)return false;// asks again (up to 4 times, 2 s apart) while Paddle has not finished the payment; a refusal (403) or a missing answer stops it
 for(let k=0;k<4&&!premSt.on;k++){if(k)await new Promise(r=>setTimeout(r,2000));const t=await cloudToken();if(!t)return false;
  const r=await cloudReq('POST','/functions/v1/paddle-confirm',{tok:t,body:{txn}});if(!r)return false;let j={};try{j=await r.json();}catch(e){}
  if(j.ok){await premCheck();return true;}if(!j.pending)return false;}
 return false;}
async function premWait(txn){if(premBusy)return;premBusy=true;premSt.msg='Thank you! Unlocking Premium...';delete (prog.cele||{}).prem;cloudChanged();if(scrKey=='premium'&&!$('scr').hidden)openScr('premium');
 try{const cf=premConfirm(txn);
  for(let i=0;i<40;i++){if(i>0)await new Promise(r=>setTimeout(r,i<=20?500:2000));await premCheck();
   if(premSt.on){premSt.msg='';try{window.Paddle&&window.Paddle.Checkout.close();}catch(e){}cloudChanged();if(!playing())toMenu();return;}}// B-1154: home, where the "You're Premium!" celebration opens (87-celebrate.js)
  await cf;
  premUnconfirmed=true;premSt.msg='Thank you! Premium can take a minute: tap Check again.';cloudChanged();}finally{premBusy=false;if(!premSt.on&&scrKey=='premium'&&!$('scr').hidden)openScr('premium');}}
async function premRestore(){premSt.msg='Checking...';cloudChanged();await premCheck();premSt.msg=premSt.on?'Premium is active.':'No Premium found on this account.';cloudChanged();}

