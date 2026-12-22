// 36-meta.js (gameplay): Tables and pure rules of the new layer (B-1140 to B-1146): XP and levels, daily quests, the reward box, the shop, coin packs, nicknames, the league, race opponents. Pure like 35-data.js: definitions only, nothing runs at load, no DOM, storage, G, opt or prog.
// META_LIVE: false = only the admins (Matan and Bar) see any of it, after they switch it on (metaOn() in 92-meta.js). The server has the same switch, meta_live() in db/schema.sql (check-data.js keeps the two equal).
const META_LIVE=false;
// ---- XP and levels (B-1140) ----
const XP_CHORD=[1,1.5,2,2.5],XP_STAGE=20,XP_BOSS=50,XP_STARS=20,XP_QUEST=20,XP_RACE=[10,12,20];// per right chord at Easy to Master; the first clear of a stage, a boss, the first 3 stars; a quest; a race lost, drawn, won
const XP_AGAIN=[1,.5,.25];// the same stage or practice world again on the same day pays less each time
const xpTempo=bpm=>Math.max(.8,Math.min(1.5,bpm/80));// faster is worth more
const xpFor=l=>(l-1)*60+10*(l-1)*(l-2);// the total XP level l starts at: 60 for level 2, then each level costs 20 more than the one before
function xpLevel(xp){let l=1;while(xp>=xpFor(l+1))l++;return l;}
const COINS_LEVEL=50;
// ---- daily quests (B-1141): one of each kind a day. ev: what counts (metaEv in 92-meta.js); max: the best value counts, not the sum; need: only offered when it can be done ----
const QUESTS=[
 {id:'n20',k:'play',t:'Play 20 chords right',ev:'chord',n:20},{id:'n40',k:'play',t:'Play 40 chords right',ev:'chord',n:40},{id:'st2',k:'play',t:'Clear 2 stages',ev:'stage',n:2},{id:'run2',k:'play',t:'Finish 2 runs',ev:'run',n:2},
 {id:'cb10',k:'skill',t:'Get 10 chords in a row',ev:'combo',n:10,max:1},{id:'cb15',k:'skill',t:'Get 15 chords in a row',ev:'combo',n:15,max:1},{id:'star3',k:'skill',t:'Finish a run with 3 stars',ev:'three',n:1},{id:'fast',k:'skill',t:'Play 10 chords in under 2 seconds each',ev:'fast',n:10},
 {id:'weak',k:'learn',t:'Play 12 chords in the weak-chord drill',ev:'weak',n:12,need:'weak'},{id:'ear',k:'learn',t:'Get 8 Ear training answers right',ev:'ear',n:8},{id:'min10',k:'learn',t:'Play 10 minor chords',ev:'minor',n:10},{id:'root6',k:'learn',t:'Play chords on 6 different roots',ev:'roots',n:6,max:1}];
const QKINDS=['play','skill','learn'];
// the quest of kind k for day d (swap: the next one in line); weak: whether the player has weak chords to drill
function questPick(d,k,swap,weak){const L=QUESTS.filter(q=>q.k==k&&(!q.need||weak));return L[(d*7+QKINDS.indexOf(k)*3+(swap||0))%L.length].id;}
const questOf=id=>QUESTS.find(q=>q.id==id);
// ---- the shop (B-1142): the prices are the server's (meta_shop() in db/schema.sql); check-data.js keeps this table equal to it. how: shop (coins), box (only in a reward box), invite (only for bringing a friend) ----
const SHOP=[
 {id:'kit_frost',kind:'skin',n:'Frost',price:150,how:'shop'},{id:'kit_ever',kind:'skin',n:'Evergreen',price:150,how:'shop'},{id:'kit_dusk',kind:'skin',n:'Dusk',price:300,how:'shop'},{id:'kit_gold',kind:'skin',n:'Golden Maestro',price:600,how:'shop'},
 {id:'e_ice',kind:'fx',n:'Ice notes',price:300,how:'shop'},{id:'e_rose',kind:'fx',n:'Rose notes',price:600,how:'shop'},
 {id:'kit_night',kind:'skin',n:'Nightfall',price:0,how:'box'},{id:'e_lime',kind:'fx',n:'Lime notes',price:0,how:'box'},
 {id:'kit_duet',kind:'skin',n:'Duet',price:0,how:'invite'}];
// how each look is made from the hero's own art: the hair and the coat get a new colour ramp [dark, middle, light]; an effect has a ramp for the notes and the spark colours
const LOOKS={
 kit_frost:{hair:['#123a6b','#4fa8e8','#e4f8ff'],coat:['#26324a','#6f86a8']},kit_ever:{hair:['#123b1c','#3fa34a','#d2f59a'],coat:['#3a2413','#8a5a30']},
 kit_dusk:{hair:['#2c1257','#8a4fd8','#f0c8ff'],coat:['#2a1030','#7a3a78']},kit_gold:{hair:['#7a4a08','#f0b429','#fff6c2'],coat:['#8a8494','#f4f0e6']},
 kit_night:{hair:['#0c0c16','#34344e','#9a9ac0'],coat:['#4a0c14','#c02a34']},kit_duet:{hair:['#6b1240','#f0609c','#ffd6e8'],coat:['#0c4a4a','#2ab0a4']},
 e_ice:{ramp:['#1c4f8a','#6bc8ff','#ffffff']},e_rose:{ramp:['#8a1c52','#ff7ab0','#ffffff']},e_lime:{ramp:['#2c6b12','#a4e83c','#ffffff']}};
const DEAL_OFF=.2;// the deal of the day: 20% off one shop item until midnight UTC
const dealOf=day=>{const L=SHOP.filter(s=>s.how=='shop');return L[day%L.length].id;};
const dealPrice=p=>Math.round(p*(1-DEAL_OFF));
// coin packs: a test purchase only (admins, no real money) until the products exist in Paddle
const PACKS=[{id:'p1',coins:100,label:'$0.99'},{id:'p2',coins:550,label:'$3.99'},{id:'p3',coins:1200,label:'$7.99'}];
const FREEZE_MAX=3;
// ---- names (never typed): two words from these lists ----
const NICK_A=['Swift','Golden','Quiet','Brave','Sunny','Velvet','Cosmic','Lucky','Gentle','Bold','Misty','Electric','Happy','Silver','Wild','Clever','Dreamy','Mighty','Crystal','Jolly','Midnight','Royal','Dancing','Humming'];
const NICK_B=['Fox','Otter','Sparrow','Panda','Tiger','Owl','Dolphin','Wolf','Koala','Falcon','Turtle','Lynx','Raven','Badger','Heron','Gecko','Moose','Robin','Puffin','Beaver','Cricket','Hare','Seal','Finch'];
const nickOf=(a,b)=>(NICK_A[a]||NICK_A[0])+' '+(NICK_B[b]||NICK_B[0]);
// ---- the weekly league (B-1145) ----
const LEAGUES=['Bronze','Silver','Gold','Crystal','Harmonia'],LEAGUE_UP=3;
const weekOf=utcDay=>Math.floor((utcDay+3)/7);// weeks start on Monday (day 0 was a Thursday)
// ---- the duel (B-1143, B-1144, B-1149) ----
// Two heroes, 100 health each, the same row of signs. A right chord hits the other hero; whoever is down first loses, and after 60 seconds the healthier one wins.
// Everything is worked out from the times of the right answers, so both devices (and a friend's saved duel) always reach the same result.
const RACE_S=60,RACE_BPM=100;
const DUEL={hp:100,base:[5,5.5,6.5,8],mic:1.2,// a hit by level (a harder level answers slower and hits harder), and more when listening through the mic, which answers later
 quick:2.5,fast:1.25,// an answer within 2.5 seconds of the last one
 pips:5,heavy:2,slow:10,// every 5th answer in a row is a heavy hit; a pause of 10 seconds empties the row
 low:35,rage:1.3};// under 35 health the hits get stronger: a duel is open until the end
// a, b: {r: [tenths], tier, mic}; the state after `upto` tenths: health, hits, the row (0 to 4), the kind of the last hit, and when someone went down
function duelState(a,b,upto){const S=[a,b].map(p=>({r:p.r,hit:DUEL.base[p.tier]*(p.mic?DUEL.mic:1),hp:DUEL.hp,n:0,row:0,at:0,kind:''}));let over=null;
 for(;;){const t=Math.min(...S.map(p=>p.n<p.r.length?p.r[p.n]:1e9));if(t>upto||over!=null)break;
  const now=S.map(p=>p.n<p.r.length&&p.r[p.n]==t),low=S.map(p=>p.hp<DUEL.low);
  S.forEach((p,i)=>{if(!now[i])return;const gap=(t-p.at)/10;if(gap>DUEL.slow)p.row=0;p.row++;p.n++;p.at=t;p.kind=p.row==DUEL.pips?'heavy':gap<=DUEL.quick?'fast':'hit';if(p.row==DUEL.pips)p.row=0;
   S[1-i].hp-=p.hit*(p.kind=='heavy'?DUEL.heavy:p.kind=='fast'?DUEL.fast:1)*(low[i]?DUEL.rage:1);});
  if(S.some(p=>p.hp<=0))over=t;}
 return {hp:S.map(p=>Math.max(0,Math.round(p.hp))),n:S.map(p=>p.n),row:S.map(p=>p.row),kind:S.map(p=>p.kind),at:S.map(p=>p.at),over};}
const duelWin=s=>Math.sign(s.hp[0]-s.hp[1]||s.at[1]-s.at[0]);// 1: the first player won, 0: a draw, -1: lost; with equal health whoever got there first
// how strong the next automatic opponent is: close to the player, easier after a loss and harder after a win
const duelNext=(adj,won)=>Math.max(.7,Math.min(1.3,(adj||.9)*(won>0?1.06:won<0?.9:1)));
// a race plays the same chords for both sides: they come from the seed
function raceSrc(seed,tier,rnd){const r=rnd(seed),P=speedPool(tier);let last='';return ()=>{const o=[];while(o.length<4){const c=P[Math.floor(r()*P.length)];if(c!=last)o.push(last=c);}return o;};}
// the times (in tenths of a second) an automatic opponent answers at: about `pace` chords a minute, uneven like a person, now and then a stumble
function raceAuto(pace,secs,r){const t=[];let x=1+r();for(;;){x+=Math.max(.7,60/pace*(.65+r()*.6)+(r()<.08?1.5+r()*2:0));if(x>=secs)return t;t.push(Math.round(x*10));}}
const RACE_PACE=[12,13,12,10];// chords a minute at Easy to Master, before we know the player's own pace: a gentle first duel
// a race in a link: the seed, the level, the input, the name, the look and the gaps between the right answers (tenths of a second)
function raceCode(d){const g=[];let p=0;for(const t of d.r){g.push(t-p);p=t;}return btoa(JSON.stringify([1,d.seed,d.tier,d.inp=='mic'?1:0,d.a,d.b,d.skin||'',g])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function raceRead(s){try{const j=JSON.parse(atob(String(s).slice(0,2000).replace(/-/g,'+').replace(/_/g,'/'))),int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 if(j[0]!==1||!int(j[1],0,4294967295)||!int(j[2],0,3)||!int(j[4],0,NICK_A.length-1)||!int(j[5],0,NICK_B.length-1)||!Array.isArray(j[7])||j[7].length>200||!j[7].every(v=>int(v,0,RACE_S*10)))return null;
 let p=0;const r=j[7].map(v=>p+=v);if(p>RACE_S*10)return null;return {seed:j[1],tier:j[2],inp:j[3]?'mic':'keys',a:j[4],b:j[5],skin:LOOKS[j[6]]?j[6]:'',r};}catch(e){return null;}}
