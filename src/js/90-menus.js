// 90-menus.js (screens): Menus: the UI kit images and CSS variables, the logo, element helpers, every screen (SCR.*), the version stamp and the free-play settings.
// ---------- UI kit: CSS images, the logo, icons ----------
const UIIMG={};for(const k in UIK){const i=new Image();i.src=UIK[k];UIIMG[k]=i;}
{const r=document.documentElement.style,v={'--ui-pp':'panel_parchment','--ui-pw':'panel_wood','--ui-gn':'btn_gold_normal','--ui-gh':'btn_gold_hover','--ui-gp':'btn_gold_pressed','--ui-wn':'btn_wood_normal','--ui-wh':'btn_wood_hover','--ui-wp':'btn_wood_pressed','--ui-toff':'toggle_off','--ui-ton':'toggle_on','--ui-strk':'slider_track','--ui-knob':'slider_knob','--ui-dlg':'dialog_box','--ui-nxt':'next_arrow','--ui-rb':'results_board','--ui-khw':'piano_key_hl_white','--ui-khb':'piano_key_hl_black','--ui-pf':'progress_frame','--ui-pfill':'progress_fill','--ui-map':'map_parchment_bg'};for(const k in v)if(UIK[v[k]])r.setProperty(k,'url('+UIK[v[k]]+')');}
if(UIK.cursor_baton){const ci=new Image();ci.onload=()=>{const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(ci,0,0,48,48);const st=document.createElement('style');st.textContent='body,body *{cursor:url('+c.toDataURL()+') 8 8,auto!important}';document.head.append(st);};ci.src=UIK.cursor_baton;}
document.querySelectorAll('img[data-ui]').forEach(i=>{if(UIK[i.dataset.ui])i.src=UIK[i.dataset.ui];});
function drawLogo(){const c=$('logo');if(!c)return;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.clearRect(0,0,256,96);const e=UIIMG.logo_emblem;
 const F5={T:'11111001000010000100001000010000100',A:'01110100011000111111100011000110001',V:'10001100011000110001010100101000100',I:'11111001000010000100001000010011111'};
 const pf5=(s,X,Y,sc,col,hi)=>{for(const ch of s){const m=F5[ch];for(let i=0;i<35;i++)if(m[i]=='1'){const cx=X+(i%5)*sc,cy=Y+((i/5)|0)*sc;x.fillStyle=col;x.fillRect(cx,cy,sc,sc);if(hi){const up=((i/5)|0)==0||m[i-5]!='1';if(up){x.fillStyle=hi;x.fillRect(cx,cy,sc,2);}}}X+=6*sc;}};
 const go=()=>{x.drawImage(e,0,0);const s='TAVI',sc=5,w=s.length*6*sc-sc,X=Math.floor(128-w/2),Y=Math.round(48-7*sc/2)-1;
  pf5(s,X+2,Y+2,sc,'#2b1a12');pf5(s,X-1,Y,sc,'#2b1a12');pf5(s,X+1,Y,sc,'#2b1a12');pf5(s,X,Y-1,sc,'#2b1a12');pf5(s,X,Y+1,sc,'#2b1a12');pf5(s,X,Y,sc,'#d4502a','#ffc23d');};
 e.complete?go():e.onload=go;}
drawLogo();
// ---------- menus ----------
function el(tag,attrs={},...kids){const e=document.createElement(tag);for(const k in attrs){if(k=='on')for(const ev in attrs.on)e.addEventListener(ev,attrs.on[ev]);else if(k=='html')e.innerHTML=attrs.html;else e.setAttribute(k,attrs[k]);}for(const c of kids)if(c!=null)e.append(c);return e;}
const btn=(txt,f,cls='ghost')=>el('button',{class:cls,on:{click:f}},txt);
function seg(opts,val,set,cls='seg3'){const box=el('div',{class:cls});const sync=()=>{for(const b of box.children)b.setAttribute('aria-pressed',String(b.dataset.v==String(val())));};opts.forEach(([v,t,s])=>{const b=el('button',{'data-v':String(v)},t,s?el('small',{},s):null);b.onclick=()=>{set(v);sync();};box.append(b);});sync();return box;}
// B-1060: the Settings input row follows opt.input (a MIDI keyboard connecting switches it by itself, 30-input.js)
function inputChanged(){const b=$('inSeg');if(b)for(const x of b.children)x.setAttribute('aria-pressed',String(x.dataset.v==opt.input));const pr=$('playRow');if(pr)pr.hidden=opt.input!='mic';const md=$('midiRow');if(md)md.hidden=opt.input!='midi';}
// B-1151: little pixel pictures drawn in code, instead of the phone's own emoji (which look different on every device): pxIcon(name) is a data URL, one picture pixel = 1
const PXI={flame:['.....#.....','....##.....','....#o#....','..#.#oo#...','.##oooo##..','.#oooyoo#..','#ooyyyyoo#.','#oyywyyyo#.','#oyywwyyo#.','.#oywwyo#..','..#oyyo#...','...####....'],
 snow:['.....#.....','.#.#b#b#.#.','.##.#b#.##.','.##..b..##.','#bb#.b.#bb#','.#bbbbbbb#.','#bb#.b.#bb#','.##..b..##.','.##.#b#.##.','.#.#b#b#.#.','.....#.....'],
 clap:['...#####...','..#yyyyy#..','.#yyyyyyy#.','#yy#yyy#yy#','#y#y#y#y#y#','#yyyyyyyyy#','#y#######y#','#y#wwwww#y#','.#y#ooo#y#.','..#y###y#..','...#####...'],
 wow:['...#####...','..#yyyyy#..','.#y##y##y#.','#yyyyyyyyy#','#yy#yyy#yy#','#yy#yyy#yy#','#yyyyyyyyy#','#yyy###yyy#','.#yy#o#yy#.','..#y###y#..','...#####...'],
 phew:['...#####.b.','..#yyyyybbb','.#yyyyyybbb','#y##yyy##b#','#yyyyyyyyy#','#yy#yyy#yy#','#yyyyyyyyy#','#yy#####yy#','.#y#www#y#.','..#y###y#..','...#####...']},
 PXC={flame:{'#':'#a32c0a'},snow:{'#':'#2a6fb0'},'':{'#':'#5a3010',o:'#ff7a1c',y:'#ffd23d',w:'#fff6c2',b:'#8fd8ff'}},pxU={};
function pxIcon(n){if(!pxU[n]){const P=PXI[n],C={...PXC[''],...PXC[n]};pxU[n]=mapSprite(P[0].length,P.length,x=>P.forEach((r,j)=>[...r].forEach((c,i)=>{if(C[c]){x.fillStyle=C[c];x.fillRect(i,j,1,1);}})));}return pxU[n];}
const pxImg=(n,w,alt='')=>el('img',{class:'pxI',src:pxIcon(n),alt,style:'width:'+w+'px'});
function hubInfo(){const r=(prog.days||{})[dayNum()],n=r?r.n:0,sk=streak(),h=$('hubInfo');
 // each setting is one nowrap pair (label + value), so a line break can only fall between pairs (B-18)
 // B-1023: the streak and the difficulty; B-1120: today's progress to the daily goal once the player has started (not for a new player)
 const started=n>0||!!prog.played||!!prog.told,g=goal();
 const pairs=[...(sk?[['Streak',sk+(sk==1?' day':' days')]]:[]),...(started?[['Today',Math.min(n,g)+' / '+g+(n>=g?' \u2713':'')]]:[]),['Difficulty',TIERS[opt.tier].name]];
 h.innerHTML='';for(const [k,v] of pairs)h.append(el('span',{class:'kv',style:k=='Streak'?'padding-left:20px;background:url('+pxIcon('flame')+') left center/16px auto no-repeat':''},el('i',{},k+': '),el('b',{},v)));
 const tg=document.querySelector('#menu .sub');if(tg)tg.hidden=started;// B-1151: what the game is, only for someone who has not started
 const risk=skRisk();if(risk)h.append(el('span',{class:'kv skRisk',id:'skRisk'},'Play one stage to keep your '+risk+'-day streak'));// B-1121: after 18:00 on a day not yet played
 contShow();a2hShow();metaSync();const st=document.querySelector('#menu [data-go="settings"]'),ad=$('adminCard');if(st&&ad)st.classList.toggle('wide',ad.hidden);// B-1119: an odd card out takes the whole row
 const fb=$('fbHome');if(fb)fb.hidden=!cloudOn()||cloudAdmin();playersShow();trialShow();}// B-1111 the feedback link and B-1104 the players line show only with the cloud on (and the players line only above its threshold)
// B-1119: the Continue button (the wide gold card): where the next unfinished story stage is; the Story card beside Practice is the map
function contShow(){const c=nextStory(),b=$('contBtn');if(!b)return;$('contT').textContent=c.label;const s=$('contS');s.textContent=c.sub;s.hidden=!c.sub;b.classList.toggle('hasSub',!!c.sub);b.dataset.k=c.fresh?'fresh':c.done?'done':'next';}
$('contBtn').onclick=()=>{ensureAudio();const c=nextStory();if(c.done)openScr('story');else begin(c.cfg);};
// ---------- B-1113: "Add to home screen" on phones ----------
// After the player has played on a second day (never the first visit), a small dismissible card on the home screen (never in a run: the menu is hidden then).
// Android/Chrome: the browser's beforeinstallprompt event gives an Install button. iPhone Safari has no such event: the card shows the steps (Share, then Add to Home Screen) and the app icon.
// Hidden when the game already runs as an app (display-mode: standalone), after two "Not now", or once installed. The event `install` goes to the admin numbers.
const A2H_DAYS=2,A2H_MAX_NO=2;
const isIOSdev=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let a2hEvt=null,a2hHid=false;
const a2hDays=()=>Object.values(prog.days||{}).filter(d=>d&&d.n>0).length;
function a2hDue(){return !!matchMedia('(pointer:coarse)').matches&&!a2hHid&&!isStandalone()&&!opt.a2hDone&&(opt.a2hNo||0)<A2H_MAX_NO&&a2hDays()>=A2H_DAYS&&(!!a2hEvt||isIOSdev);}
function a2hShow(){const c=$('a2h');if(!c)return;
 if(isStandalone()&&!opt.a2hSent){opt.a2hSent=1;saveOpt();cloudEvent('install',{via:'standalone'});}// the app was opened from the home screen: counts as an install (iPhone has no install event)
 const on=a2hDue()&&!playing();c.hidden=!on;if(!on)return;
 const ios=!a2hEvt;$('a2hS').textContent=ios?'Tap the Share button, then "Add to Home Screen".':'It opens like an app, full screen, one tap from your home screen.';$('a2hGo').hidden=ios;c.dataset.k=ios?'ios':'android';}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();a2hEvt=e;a2hShow();});
addEventListener('appinstalled',()=>{opt.a2hDone=1;opt.a2hSent=1;saveOpt();cloudEvent('install',{via:'appinstalled'});a2hEvt=null;a2hShow();});
$('a2hGo').onclick=async()=>{const e=a2hEvt;if(!e)return;a2hEvt=null;try{e.prompt();const r=await e.userChoice;if(r&&r.outcome=='accepted'){opt.a2hDone=1;saveOpt();}else{opt.a2hNo=(opt.a2hNo||0)+1;saveOpt();}}catch(err){}a2hHid=true;a2hShow();};
$('a2hX').onclick=()=>{opt.a2hNo=(opt.a2hNo||0)+1;saveOpt();a2hHid=true;a2hShow();};
const SCR={},LAND_Q='(orientation:landscape) and (max-height:520px)';// a phone held sideways (or any short, wide window): B-32 layouts
const TAVI_VERSION='/*VERSION*/';$('ver').textContent=TAVI_VERSION;// written by build.py: round version + short commit (B-26)
let scrKey='',fbBack='';// fbBack: where the feedback screen was opened from ('settings' or '' for the main menu)
function openScr(k){if(k!='online')onlineBack();scrKey=k;$('askO').hidden=true;if(k!='premium')premCtxLast=null;if(k!='settings')mc.leave();$('menu').hidden=true;$('scr').hidden=false;$('warn').hidden=true;const B=$('scrB');B.innerHTML='';$('bBack').hidden=k=='onb'&&!opt.onb;const backTo={free:'practice',ear:'practice',onb:'settings',feedback:fbBack,shop:'club',online:'club',league:'club'}[k];$('bBack').textContent=backTo?'‹ Back':'‹ Menu';$('bBack').onclick=()=>backTo?openScr(backTo):toMenu();if(setOver&&k=='settings'){$('bBack').textContent='‹ Back';$('bBack').onclick=closeSettingsOver;}$('scr').querySelector('.panel').scrollTop=0;SCR[k](B);coachLeave();hintFor(k);}// reset the scroll first, so a screen can scroll itself (the story map scrolls to the player)
document.querySelectorAll('#menu [data-go]').forEach(b=>b.onclick=()=>{ensureAudio();openScr(b.dataset.go);});
$('fbHome').onclick=()=>{fbBack='';openScr('feedback');};
$('trialLine').onclick=()=>openScr('premium');
const starTxt=n=>'★'.repeat(n||0)+'☆'.repeat(3-(n||0));
// ---------- story map (B-1011): a winding road through the 7 worlds, painted in code ----------
// Layout in CSS px: world i spans MAP.TOP+i*SEC .. +SEC; its banner sits just under the gate, then 4 pins (3 stages + boss); the gate to the next world is on the boundary.
const MAP={PS:3,SEC:424,TOP:24,PIN0:182,PIN:56,BAN:40,AMP:.25,PER:260,PATHR:13,GATE:[128,80],GATEUP:14,GATEOPEN:27,BOSSUP:14};// B-1058: a gate's box centre sits GATEUP px above the world boundary; its opening (where the road passes) is GATEOPEN px below the box centre, so the road crosses the boundary inside the opening (7 px under it). B-1136: the boss pin sits BOSSUP px higher than the even pin spacing, so a 48 px pin keeps clear of the gate below it
const gateRoadY=y=>y+MAP.GATEOPEN-MAP.GATEUP;// the y where the road runs through the gate opening, for the boundary y
const mulb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// g ground [base,dark,light] · p road [fill,edge,speck] (the small scenery is PixelLab art now, B-1042)
const MAPW=[
 {id:'meadow',g:['#6fbf4a','#5aa63c','#92d65f'],p:['#ead59c','#b8975a','#fff0c0']},
 {id:'forest',g:['#2c6b57','#225649','#3a8a6c'],p:['#8a7560','#5e4c3c','#b09a80']},
 {id:'peaks',g:['#b9b4c8','#9a94ae','#dcd8e8'],p:['#8b84a0','#615a78','#b0a9c4']},
 {id:'city',g:['#3b4468','#2f3757','#4e5a85'],p:['#9096ac','#5b6178','#b9bdd0']},
 {id:'swamp',g:['#4b6a3a','#3a552d','#5f8248'],p:['#7b6446','#4f3f2a','#9d8560']},
 {id:'isles',g:['#2f78b8','#2866a0','#58a0dc'],p:['#d8b878','#9c7e46','#f2dca0']},
 {id:'volcano',g:['#3b2020','#2b1616','#5a2e28'],p:['#6b4a40','#3c2620','#94675a']}];
const mapPx=(c,col,pts)=>{c.fillStyle=col;for(const [x,y,w=1,h=1] of pts)c.fillRect(x,y,w,h);};
// B-1042: the small scenery is PixelLab art (assets/pl/map); w,h = its size in art px. DS = CSS px per art pixel (the gate is 64x40 drawn at 128x80, i.e. 2); the sprites are painted on their own canvas at that scale so every pixel stays a clean square. bell = where a hanging bell attaches (art px)
const MAPI_DS=2,MAPI={
 nstone:{img:'note_stone',w:26,h:24},nstone2:{img:'clef_stone',w:24,h:28},drum:{img:'drum',w:29,h:22},trumpet:{img:'trumpet',w:30,h:15},guitar:{img:'guitar',w:28,h:29},cello:{img:'cello',w:23,h:45},rec3:{img:'records',w:46,h:25},rock:{img:'rock',w:24,h:20},
 round:{img:'tree_round',w:34,h:42,bell:[24,28]},pine:{img:'tree_pine',w:26,h:43,bell:[19,24]},dead:{img:'tree_dead',w:36,h:44,bell:[28,18]},crystal:{img:'crystal',w:33,h:39,bell:[25,24]},burnt:{img:'tree_burnt',w:29,h:43,bell:[22,20]},lamp:{img:'lamp',w:14,h:43,bell:[11,12]},bld:{img:'building',w:28,h:40}};
const MAPSND=new Map([['drum','drum'],['trumpet','trumpet'],['guitar','guitar'],['cello','cello'],['rec3','rec3']]);// B-1069: scenery that plays a sound when tapped (the bell is a hanging bell, see .bell)
const MAPBF_R=70;// B-1069: a tap this close (CSS px) to a butterfly sends it flying
const mapImg=n=>{const I=UIIMG['map_'+n];return I&&I.complete&&I.naturalWidth?I:null;};
const MAPPLAN=[// per world: what gets scattered beside the road (variety, so no two worlds look alike). B-1069: at most 4 instruments a world, each kind once, so a 320 px map can hold all of them
 [['round',4],['nstone',2],['drum',1],['trumpet',1],['guitar',1],['rec3',1]],
 [['pine',6],['nstone2',2],['guitar',1],['cello',1],['drum',1]],
 [['rock',4],['pine',3],['nstone',2],['nstone2',1],['trumpet',1],['drum',1],['rec3',1]],
 [['bld',3],['lamp',3],['nstone2',2],['trumpet',1],['cello',1],['guitar',1]],
 [['dead',4],['nstone',2],['guitar',1],['rec3',1],['drum',1]],
 [['crystal',4],['nstone',2],['nstone2',1],['rec3',1],['drum',1],['trumpet',1]],
 [['burnt',3],['rock',3],['nstone',2],['nstone2',1],['trumpet',1],['rec3',1],['cello',1]]];

function mapSprite(w,h,f,sc=1){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x);return c.toDataURL();}
const mapCloudURL=()=>UIK.map_cloud_A;// B-1042: PixelLab clouds, gates and ground/road tiles (assets/pl/map)
let mapBf=null;const mapButterURL=()=>{if(mapBf)return mapBf;const A=mapImg('butterfly_note_1'),B=mapImg('butterfly_note_2');if(!A||!B)return '';// the two flap frames side by side, each centred in a 27x27 cell
 mapBf=mapSprite(54,27,x=>{x.drawImage(A,0,Math.round((27-A.height)/2));x.drawImage(B,27+Math.round((27-B.width)/2),Math.round((27-B.height)/2));});return mapBf;};
let mapHero=null;const mapHeroURL=()=>{if(mapHero)return mapHero;const m=META.h_idle,i=im.h_idle;if(!m||!i)return '';try{mapHero=mapSprite(40,40,x=>{x.drawImage(i,0,0,m.fw,m.fh,-26,-14,m.fw,m.fh);});}catch(e){mapHero='';}return mapHero;};
const mapGate=open=>UIK[open?'map_gate_A_open':'map_gate_A_closed'];
const mapFinURL=done=>UIK[done?'map_finish_flag_done':'map_finish_flag']||'';
function mapEll(c,cx,cy,rx,ry,col){c.fillStyle=col;ry=Math.max(1,Math.round(ry));for(let j=-ry;j<=ry;j++){const w=Math.floor(rx*Math.sqrt(1-j*j/(ry*ry+.01))+.5);c.fillRect(Math.round(cx-w),Math.round(cy+j),w*2+1,1);}}
const MAPF={// ground details per world (painted before the road, so the road simply covers them)
 meadow:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/60;k++){const x=2+r()*(aw-4)|0,y=y0+3+(r()*(y1-y0-6)|0);if(r()<.4){mapPx(c,P.g[1],[[x,y,1,2],[x-1,y+1],[x+1,y+1]]);}else{mapPx(c,'#fff4dc',[[x-1,y],[x+1,y],[x,y-1],[x,y+1]]);mapPx(c,['#e0563a','#ffd56b','#ff9fd0','#ffc23d'][r()*4|0],[[x,y]]);}}},
 forest:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/110;k++){const x=2+r()*(aw-4)|0,y=y0+3+(r()*(y1-y0-6)|0);mapPx(c,r()<.2?P.g[2]:P.g[1],[[x,y,3,1],[x+1,y+1]]);}},// B-1045: only dark and light grass tufts, no red mushrooms (they read as confetti)
 peaks:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/380;k++){const x=r()*aw,y=y0+4+r()*(y1-y0-8),rx=3+r()*5,ry=1+r()*2;mapEll(c,x,y,rx+1,ry+1,'#c9c4d8');mapEll(c,x,y,rx,ry,'#f4f4fa');}for(let k=0;k<aw*(y1-y0)/90;k++)mapPx(c,P.g[1],[[r()*aw|0,y0+(r()*(y1-y0)|0),2,1]]);},
 city:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/500;k++)mapEll(c,r()*aw,y0+4+r()*(y1-y0-8),3+r()*3,1,'#5a6aa0');},
 swamp:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/260;k++){const x=r()*aw,y=y0+5+r()*(y1-y0-10),rx=5+r()*6,ry=2+r()*2;mapEll(c,x,y,rx+1,ry+1,'#2a3d26');mapEll(c,x,y,rx,ry,'#2f4f4a');mapPx(c,'#4f7a70',[[x-rx/2|0,y|0,3,1],[x+rx/3|0,(y|0)+1,2,1]]);}
  for(let k=0;k<aw*(y1-y0)/120;k++){const x=r()*aw|0,y=y0+4+(r()*(y1-y0-8)|0);mapPx(c,'#7a9a52',[[x,y,1,4],[x+2,y+1,1,3]]);mapPx(c,'#6b4a2a',[[x,y-1,1,1],[x+2,y,1,1]]);}},
 isles:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/70;k++){const x=r()*aw|0,y=y0+(r()*(y1-y0)|0);mapPx(c,P.g[2],[[x,y,3,1],[x+3,y+1,2,1]]);}
  for(let k=0;k<aw*(y1-y0)/700;k++){const x=r()*aw,y=y0+8+r()*(y1-y0-16),rx=5+r()*4;mapEll(c,x,y+1,rx+1,3,'#9c7e46');mapEll(c,x,y,rx,3,'#e8d8a0');mapEll(c,x,y-1,rx-2,2,'#6fbf4a');}},
 volcano:(c,r,aw,y0,y1,P)=>{// B-1045: fewer and dimmer lava (dark red-orange, never brighter than the pins and labels)
  for(let k=0;k<aw*(y1-y0)/1500;k++){let x=r()*aw|0,y=y0+(r()*(y1-y0-20)|0);for(let s=0;s<6+r()*6;s++){mapPx(c,r()<.3?'#b0541e':'#8a3a1a',[[x,y]]);x+=(r()*3|0)-1;y+=r()<.7?1:0;}}
  for(let k=0;k<aw*(y1-y0)/2400;k++){const x=r()*aw,y=y0+6+r()*(y1-y0-12),rx=4+r()*3;mapEll(c,x,y,rx+1,3,'#2b1616');mapEll(c,x,y,rx,2,'#9a4a1c');mapPx(c,'#c06a28',[[x|0,y|0,3,1]]);}
  for(let k=0;k<aw*(y1-y0)/260;k++)mapPx(c,'#7a3a22',[[r()*aw|0,y0+(r()*(y1-y0)|0)]]);}
};
// paints everything that depends on the map's width: ground, road, scenery, clouds and the little animated things
function mapBuild(mp,W,S){
 const {PS,SEC,TOP,PIN0,PIN,PATHR,BAN}=MAP,H=S.H,aw=Math.ceil(W/PS),ah=Math.ceil(H/PS),B=i=>TOP+i*SEC,cx=y=>W*(.5+MAP.AMP*Math.sin(y*6.2832/MAP.PER)),rnd=mulb(1234+W);
 mp.querySelectorAll('.mg,.mgd,.mcl,.pf,.bell,.bf,.mtap').forEach(e=>e.remove());
 // the tiles come from the core bundle; if one is still decoding (the map opened in the first moments), draw once more when they are ready
 const late=Object.keys(UIK).filter(k=>k.startsWith('map_')&&!UIIMG[k].complete);if(late.length&&!mp._wait){mp._wait=1;Promise.all(late.map(k=>UIIMG[k].decode().catch(()=>0))).then(()=>{if(mp.isConnected)mapBuild(mp,W,S);});}
 const cv=el('canvas',{class:'mg',width:aw,height:ah}),c=cv.getContext('2d');
 const pat=n=>{const I=UIIMG['map_'+n];try{return I&&I.complete&&I.naturalWidth?c.createPattern(I,'repeat'):null;}catch(e){return null;}};// a 32x32 tile painted at art-pixel scale, so every pixel stays a clean PS x PS square
 const by=(i,x)=>Math.round(B(i)/PS+1.6*Math.sin(x*.7+i*2)+((x*31+i*17)%3)-1);
 for(let i=0;i<7;i++){c.fillStyle=pat('ground_'+MAPW[i].id)||MAPW[i].g[0];for(let x=0;x<aw;x++){const y0=i?by(i,x):0,y1=i<6?by(i+1,x):ah;c.fillRect(x,y0,1,y1-y0);}}
 for(let i=0;i<7;i++){const P=MAPW[i],y0=Math.round(B(i)/PS),y1=i<6?Math.round(B(i+1)/PS):ah;
  MAPF[P.id](c,rnd,aw,y0,y1,P);}
 // B-1045: the same ragged fringe on every boundary: a dark edge line and grass-like tufts of the world below poking into the one above
 for(let i=1;i<7;i++){const L=MAPW[i];for(let x=0;x<aw;x++){const y0=by(i,x),h=(x*7+i*5)%4==0?3:(x*5+i)%3==0?2:1;c.fillStyle=L.g[0];c.fillRect(x,y0-h,1,h);c.fillStyle=L.g[1];c.fillRect(x,y0-h-1,1,1);}}
 // the road
 const pts=[];for(let y=B(0);y<=B(7);y+=6)pts.push([cx(y),y]);mp._pts=pts;
 for(let ay=Math.floor(B(0)/PS);ay<=Math.floor(B(7)/PS);ay++){const y=ay*PS,w=Math.min(6,Math.max(0,Math.floor((y-TOP)/SEC))),P=MAPW[w],a=cx(y+1)/PS,b=cx(y+PS+1)/PS,l=Math.floor(Math.min(a,b))-4,rr=Math.ceil(Math.max(a,b))+4;
  c.fillStyle=P.p[1];c.fillRect(l-1,ay,rr-l+3,1);
  c.fillStyle=pat('road_'+P.id)||P.p[0];c.fillRect(l,ay,rr-l+1,1);
  if(w<S.r0&&ay%6==0)mapPx(c,'#ffd56b',[[Math.round((a+b)/2),ay]]);}
 // scenery beside the road, never on a pin, a banner or a gate
 const occ=[],add=(x,y,w,h)=>occ.push({x,y,w,h}),inRoad=(x,y,w,h,m=6)=>{for(let yy=y;yy<=y+h+5;yy+=6)if(x<cx(yy)+PATHR+m&&x+w>cx(yy)-PATHR-m)return true;return false;};
 for(let i=0;i<7;i++){add((W-196)/2,B(i)+BAN-2,196,122);if(i)add(cx(gateRoadY(B(i)))-66,B(i)-MAP.GATEUP-42,132,84);for(let k=0;k<4;k++){const ny=B(i)+PIN0+k*PIN-(k==3?MAP.BOSSUP:0);add(cx(ny)-30,ny-32,60,78);}}
 add(cx(B(7))-50,B(7)-36,100,90);
 const ok=(x,y,w,h,g=3,m=6)=>x>=4&&x+w<=W-4&&!inRoad(x,y,w,h,m)&&!occ.some(o=>x<o.x+o.w+g&&x+w>o.x-g&&y<o.y+o.h+g&&y+h>o.y-g);
 const placed=[],bells=[],miss=[];// B-1069: the instruments are placed first in every world and get many more tries, so none is dropped on a narrow screen (miss lists any that still found no spot)
 for(let i=0;i<7;i++){const P=MAPW[i],ya=B(i)+36,yb=B(i+1)-30;let bl=2;
  const plan=[...MAPPLAN[i]].sort((a,b)=>(MAPSND.has(b[0])?1e4+MAPI[b[0]].w*MAPI[b[0]].h:0)-(MAPSND.has(a[0])?1e4+MAPI[a[0]].w*MAPI[a[0]].h:0));
  for(const [nm,cnt] of plan)for(let n=0;n<cnt;n++){const it=MAPI[nm],w=it.w*MAPI_DS,h=it.h*MAPI_DS,tries=MAPSND.has(nm)?600:90;let got=false;
   for(let t=0;t<tries&&!got;t++){const y=ya+h+rnd()*(yb-ya-h),x=cx(y)+(rnd()<.5?-1:1)*(PATHR+8+rnd()*Math.max(10,W*.3))-w/2;
    if(ok(x,y-h,w,h)){add(x,y-h,w,h);placed.push({nm,it,x,y,w,h});got=true;if(it.bell&&bl>0&&rnd()<.75){bl--;bells.push([x+it.bell[0]*MAPI_DS,y-h+it.bell[1]*MAPI_DS]);}}}
   // an instrument that found no spot by chance: scan the whole world for any free place (a little closer to the road and to its neighbours), so a narrow map still gets all of them
   if(!got&&MAPSND.has(nm))for(let y=ya+h;y<=yb&&!got;y+=6)for(let x=4;x+w<=W-4&&!got;x+=6)if(ok(x,y-h,w,h,1,3)){add(x,y-h,w,h);placed.push({nm,it,x,y,w,h});got=true;}
   if(!got&&MAPSND.has(nm))miss.push(nm+' (world '+(i+1)+')');}}
 if(!bells.length){const q=placed.find(p=>p.it.bell);if(q)bells.push([q.x+q.it.bell[0]*MAPI_DS,q.y-q.h+q.it.bell[1]*MAPI_DS]);}// the map always has at least one swinging bell, whatever the dice said (the layout moved when the labels grew)
 mp._miss=miss;
 mp._deco=placed.map(p=>({x:p.x,y:p.y-p.h,w:p.w,h:p.h}));// B-1046: where the scenery stands, so the stage labels stay off it
 // B-1069: a tap target over each instrument (under the pins, gates and clouds, so those keep their taps)
 for(const p of placed)if(MAPSND.has(p.nm))mp.append(el('button',{class:'mtap',type:'button','data-k':MAPSND.get(p.nm),'aria-label':MAPSND.get(p.nm)=='cello'?'violin':MAPSND.get(p.nm)=='rec3'?'records':MAPSND.get(p.nm),style:'left:'+Math.round(p.x)+'px;top:'+Math.round(p.y-p.h)+'px;width:'+p.w+'px;height:'+p.h+'px'}));
 mp.prepend(cv);
 // the scenery on its own canvas, one art pixel = MAPI_DS CSS px, drawn from the back (top) to the front, no smoothing
 const DS=MAPI_DS,dw=Math.ceil(W/DS),dh=Math.ceil(H/DS),dv=el('canvas',{class:'mgd',width:dw,height:dh,style:'width:'+dw*DS+'px;height:'+dh*DS+'px'}),dc=dv.getContext('2d');dc.imageSmoothingEnabled=false;
 placed.sort((p,q)=>p.y-q.y).forEach(p=>{const I=mapImg(p.it.img);if(I)dc.drawImage(I,Math.round(p.x/DS),Math.round((p.y-p.h)/DS));});
 cv.after(dv);
 // the little animated things: swinging bells and notes that flutter like butterflies
 const bellU='url('+UIK.map_bell+')',bfU='url('+mapButterURL()+')';
 for(const [x,y] of bells)mp.append(el('i',{class:'bell','data-k':'bell','aria-label':'bell',style:'left:'+Math.round(x-10)+'px;top:'+Math.round(y)+'px;background-image:'+bellU+';animation-delay:-'+(rnd()*2).toFixed(2)+'s;animation-duration:'+(1.8+rnd()*1.2).toFixed(1)+'s'}));
 for(let i=0;i<7;i++)for(let n=0;n<(W<300?2:3);n++){const y=B(i)+44+rnd()*(SEC-100),x=6+rnd()*(W-60);
  mp.append(el('i',{class:'bf',style:'left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;background-image:'+bfU+';animation-duration:.5s,'+(7+rnd()*6).toFixed(1)+'s;animation-delay:-'+(rnd()*5).toFixed(1)+'s,-'+(rnd()*8).toFixed(1)+'s'}));}
 // clouds over the worlds the player has not reached yet (from the closed gate down to the end)
 if(S.r0<=5){const top=B(S.r0+1)-14,chh=H-top,ach=Math.ceil(chh/PS),cc=el('canvas',{class:'mcl',width:aw,height:ach,style:'top:'+top+'px;height:'+chh+'px'}),g=cc.getContext('2d');
  const edge=x=>5+Math.round(5*Math.sin(x*.21)+3.5*Math.sin(x*.57+1)+2*Math.sin(x*1.3+2));// B-1045: an irregular top edge
  const wc=y=>MAPW[Math.min(6,Math.max(0,Math.floor((top+y*PS-TOP)/SEC)))].g[2],cloudTone=(col,y,k)=>mixc(col,wc(y),k);
  // a thin veil, not a wall: transparent at the edge and about half see-through below, tinted by the land under it, so the worlds show faintly
  const bands=[];for(let y=0;y<ach;y+=6)bands.push(cloudTone('#cfdcf0',y,.35));
  for(let x=0;x<aw;x++){const e=edge(x);for(let y=e;y<ach;y+=6){g.globalAlpha=.5*Math.min(1,(y-e+3)/18);g.fillStyle=bands[y/6|0]||bands[bands.length-1];g.fillRect(x,y,1,Math.min(6,ach-y));}}
  g.globalAlpha=.92;
  const CI=UIIMG.map_cloud_A;if(CI&&CI.complete&&CI.naturalWidth){// B-1042: cloud_A stamped along the edge and sparsely over the rest (the puff sits at x 18..46, y 5..26 of its 64x32)
   const st=(x,y,k=1)=>g.drawImage(CI,Math.round(x-32*k),Math.round(y-16*k),Math.round(64*k),Math.round(32*k));
   for(let x=-8;x<aw+24;x+=9+(rnd()*9|0)){const k=.55+rnd()*.45;st(x,edge(x)+2+rnd()*6,k);}
   for(let k=0,n=aw*ach/1300;k<n;k++)st(rnd()*(aw+20)-4,16+rnd()*(ach-16),.45+rnd()*.4);}
  g.globalAlpha=1;
  // every gate under the clouds stands on a clearing, so it sits on the land instead of floating in the white
  g.globalCompositeOperation='destination-out';
  for(let j=S.r0+1;j<=6;j++){const gx=cx(gateRoadY(B(j)))/PS,gy=(B(j)-MAP.GATEUP-top)/PS;
   g.globalAlpha=.4;mapEll(g,gx,gy,34,16,'#000');g.globalAlpha=1;mapEll(g,gx,gy,26,12,'#000');}
  g.globalCompositeOperation='source-over';
  cc.onclick=e=>mp._cloud&&mp._cloud(e);mp.append(cc);
  const pu='url('+mapCloudURL()+')',n=Math.min(14,Math.round(chh/130)+2);
  for(let k=0;k<n;k++){const d=24+rnd()*26;mp.append(el('i',{class:'pf',style:'top:'+Math.round(top-8+(k?rnd()*(chh-20):0))+'px;background-image:'+pu+';--dx:'+Math.max(20,W-134)+'px;animation-duration:'+d.toFixed(0)+'s;animation-delay:-'+(rnd()*d).toFixed(1)+'s'}));}}
}
SCR.story=B=>{$('scrT').textContent='Story';
 // B-1011: a world map. One winding road through the 7 chapter worlds, a gate after each boss, clouds over the worlds not reached yet
 const CHN=[[1,'Major Meadow'],[2,'Minor Forest'],[3,'Sus Peaks'],[4,'Sevenths City'],[5,'Dim Swamp'],[6,'Crystal Isles'],[7,'Noise Volcano']],{SEC,TOP,PIN0,PIN}=MAP,Bk=i=>TOP+i*SEC,H=Bk(7)+70;
 const beaten=n=>{const pc=prog.ch[n]||{};return [0,1,2,3].some(t=>pc[t]&&pc[t].stars);};// stars are only saved when a chapter's boss falls
 const bt=CHN.map(([n])=>beaten(n));let r0=bt.indexOf(false);if(r0<0)r0=7;// r0: the world the player is in (7 = the whole journey is done)
 // B-1034: the first time the map is shown after a boss fell, the gate after that world opens and the clouds over the world fly away; remembered in prog.gateSeen so it plays once
 if(prog.gateSeen==null){prog.gateSeen=r0;saveProg();}
 const gateAnim=r0>prog.gateSeen&&r0<=6&&!matchMedia('(prefers-reduced-motion:reduce)').matches;if(r0!=prog.gateSeen){prog.gateSeen=r0;saveProg();}
 let gateDone=!gateAnim;const gopen=i=>bt[i]&&!(i==r0-1&&!gateDone);
 const px=y=>(50+MAP.AMP*100*Math.sin(y*6.2832/MAP.PER)).toFixed(2)+'%';
 const mp=el('div',{class:'jmap long',style:'height:'+H+'px','data-reached':r0,'data-worlds':CHN.length}),info=el('div',{class:'jinfo',hidden:''});
 const say=(title,text,y,acts)=>{info.innerHTML='';info.hidden=false;info.append(el('h3',{},title),el('p',{},text));if(acts)info.append(acts);info.append(btn('Close',()=>{info.hidden=true;}));info.style.top=Math.min(H-200,Math.max(0,y))+'px';};
 CHN.forEach(([n,nm],i)=>mp.append(el('div',{class:'wb','data-world':n,style:'top:'+(Bk(i)+MAP.BAN)+'px'},n+' · '+nm,n>FREE_CHAPTERS?premTag():null,...(CHAPTERS[n]?[el('small',{},'Learn: '+CHAPTERS[n].learn[tdx(opt.tier)]),el('small',{},'Boss: '+tc(CHAPTERS[n].bossName))]:[]))));// B-1031: what the world teaches and its boss
 for(let i=0;i<6;i++){const open=gopen(i),n=i+1;mp.append(el('button',{class:'gate '+(open?'open':'closed'),'data-after':n,style:'left:'+px(gateRoadY(Bk(i+1)))+';top:'+(Bk(i+1)-MAP.GATEUP)+'px','aria-label':'Gate after chapter '+n+(open?' (open)':' (closed)'),
  on:{click:()=>say(gopen(i)?'The gate is open':'The gate is closed',gopen(i)?'The boss of chapter '+n+' is beaten. On to '+CHN[i+1][1]+'!':'Beat the boss of chapter '+n+' to open it.',Bk(i+1)+34)}},el('img',{src:mapGate(open),alt:''})));}
 mp.append(el('div',{class:'fin'+(bt[6]?' done':''),role:'img','aria-label':bt[6]?'The journey is done':'The end of the journey','style':'left:'+px(Bk(7))+';top:'+Bk(7)+'px'},el('img',{src:mapFinURL(!!bt[6]),alt:''})));
 const nodes=[];for(const [n,nm] of CHN){for(let k=0;k<4;k++)nodes.push({n,k,nm,y:Bk(n-1)+PIN0+k*PIN-(k==3?MAP.BOSSUP:0)});}
 nodes.forEach(d=>{const live=!!CHAPTERS[d.n],pc=prog.ch[d.n]||{},done=[0,1,2,3].some(t=>pc[t]&&pc[t].stars),bs=d.k==3;
  const lk=live?storyLock(d.n,d.k):'';// B-1099: progress first (Premium is checked on top, when the pin is used)
  const src=!live||lk?'map_node_locked':bs?'map_node_boss':done?'map_node_done':'map_node_open';
  const b=el('button',{class:'nd'+(bs?' bs':'')+(lk?' lk':'')+(d.n-1==r0&&d.k==0?' cur':''),style:'left:'+px(d.y)+';top:'+d.y+'px','aria-label':live?'Chapter '+d.n+(bs?' boss':' stage '+(d.k+1))+(lk?' (locked)':''):'Chapter '+d.n+' (coming soon)'},el('img',{src:UIK[src]||'',alt:''}),el('b',{},bs?'BOSS':'Stage '+(d.k+1)));
  if(live)b.onclick=()=>lk?showLock(d,b,lk):showInfo(d,b);else b.disabled=true;mp.append(b);});
 const nodeY=r0<7?nodes[r0*4].y:Bk(7),curY=nodeY-(r0<7?24:34);
 // B-1043: the hero stands beside the stage-1 pin (on the side with more room), not above it, so it never covers the world banner; at the finish it stands above the flag
 const hx=50+MAP.AMP*100*Math.sin(nodeY*6.2832/MAP.PER),hs=r0<7?'left:calc('+hx.toFixed(2)+'% '+(hx>50?'-':'+')+' 40px);top:'+(nodeY+10)+'px':'left:'+px(nodeY)+';top:'+curY+'px';
 mp.append(el('i',{class:'here','aria-hidden':'true',style:hs+';background-image:url('+mapHeroURL()+')'}));
 // a locked pin says why (the first reason only); an admin can still visit
 function showLock(d,b,why){info.innerHTML='';info.hidden=false;info.append(el('h3',{},'Chapter '+d.n+(d.k==3?' · Boss':' · Stage '+(d.k+1))+' is locked'),el('p',{},why+'.'));
  if(cloudAdmin())info.append(el('div',{class:'acts'},btn('Visit anyway',()=>begin({mode:'story',ch:d.n,how:d.k==3?'boss':d.k==0?'story':'play',stage:d.k}),'go')));
  info.append(btn('Close',()=>{info.hidden=true;}));info.style.top=Math.min(H-200,Math.max(0,parseFloat(b.style.top)+30))+'px';}
 function showInfo(d,b){const C=CHAPTERS[d.n],pc=prog.ch[d.n]||{},told=!!(prog.told||{})[d.n]||[0,1,2,3].some(t=>pc[t]&&pc[t].stars);info.innerHTML='';info.hidden=false;
  // B-1031: Play first and big; the stars compact (one nowrap pair per level, clear gaps); the Learn and Boss line lives on the world banner
  info.append(el('h3',{},'Chapter '+d.n+': '+C.title+(d.k==3?' · Boss':' · Stage '+(d.k+1))));
  const acts=el('div',{class:'acts big'});
  if(d.k==3)acts.append(btn('Fight the boss',()=>begin({mode:'story',ch:d.n,how:'boss'}),'go'));
  else if(d.k==0){acts.append(btn(told?'Play with story':'Play',()=>begin({mode:'story',ch:d.n,how:'story'}),'go'));if(told)acts.append(btn('Skip story',()=>begin({mode:'story',ch:d.n,how:'play'})));}// B-1031: "Skip story" only after the story was played once
  else acts.append(btn('Play stage '+(d.k+1),()=>begin({mode:'story',ch:d.n,how:'play',stage:d.k}),'go'));
  const tl=[0,1,2,3].filter(t=>t<3||prog.master),stars=el('div',{class:'jstars',style:'--n:'+tl.length});for(const t of tl)stars.append(el('span',{class:'lv'},el('i',{},TIERS[t].name),el('b',{},starTxt(pc[t]&&pc[t].stars))));
  info.append(acts,stars,btn('Close',()=>{info.hidden=true;}));
  info.style.top=Math.min(H-220,Math.max(0,parseFloat(b.style.top)+30))+'px';}
 // a tap on the clouds says what hides there (the stages stay playable: every land is open from the start)
 mp._cloud=e=>{const y=e.clientY-mp.getBoundingClientRect().top,w=Math.min(6,Math.max(r0+1,Math.floor((y-TOP)/SEC)));
  say('Chapter '+(w+1)+' is hidden in the clouds','The clouds clear when you beat the boss of chapter '+(r0+1)+'.'+(cloudAdmin()?' You can still visit early.':''),y-20,cloudAdmin()?el('div',{class:'acts'},btn('Visit anyway',()=>begin({mode:'story',ch:w+1,how:'story'}),'go')):null);};
 mp.append(info);
 mp.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.mtap,.bell');if(t){ensureAudio();mp.dataset.sound=mapSound(t.dataset.k)?t.dataset.k:'';}mapScare(mp,e);});// B-1069; data-sound = what the last tap played ('' = nothing, a sound was still going)
 const party=el('div',{class:'item'},el('div',{},el('h3',{},'Test: the whole party'),el('p',{},'Minor, diminished and augmented players, the 7 and the sus magnets, all at once.')),el('div',{class:'acts'},btn('Play',()=>begin({mode:'party',how:'play'}))));
 const hint=el('div',{class:'scrHint'},'▼ Scroll for more ▼');
 B.append(el('p',{class:'note'},'Difficulty: '+TIERS[opt.tier].name),mp,...(cloudAdmin()?[party]:[]),hint);
 let bw=mp.clientWidth;mapBuild(mp,bw,{H,r0});
 if(gateAnim){// the clouds of the world that just opened, in their own layer on top, clipped to that world. B-1072: they part from the gate outward:
  // the left half drifts off to the left, the right half to the right, both rising and thinning, while a warm light spreads from the gate and gold
  // sparkles rise over the land that comes back (replaces one block sliding off to the right)
  const ot=Bk(r0)-14,nt=Bk(r0+1)-14,mid=+(50+MAP.AMP*100*Math.sin(gateRoadY(Bk(r0))*6.2832/MAP.PER)).toFixed(1),gx=bw*mid/100,gy=Bk(r0)-MAP.GATEUP,halves=[];
  for(const side of ['L','R']){const tmp=el('div'),h=el('div',{class:'cloudsOld half'+side,'aria-hidden':'true'});mapBuild(tmp,bw,{H,r0:r0-1});tmp.querySelectorAll('.mcl,.pf').forEach(e=>h.append(e));
   const m=side=='L'?'linear-gradient(90deg,#000 calc('+mid+'% - 36px),transparent calc('+mid+'% + 36px))':'linear-gradient(90deg,transparent calc('+mid+'% - 36px),#000 calc('+mid+'% + 36px))';
   h.style.cssText='height:'+H+'px;clip-path:inset('+ot+'px 0 '+Math.max(0,H-nt)+'px 0);-webkit-mask-image:'+m+';mask-image:'+m;/* soft seam at the gate, no straight cut */mp.append(h);halves.push(h);}
  setTimeout(()=>{if(!mp.isConnected)return;gateDone=true;const g=mp.querySelector('.gate[data-after="'+r0+'"]');
   if(g){g.className='gate open opening';g.setAttribute('aria-label','Gate after chapter '+r0+' (open)');g.querySelector('img').src=mapGate(true);}
   const glow=el('i',{class:'mapGlow','aria-hidden':'true',style:'left:'+Math.round(gx)+'px;top:'+Math.round(gy)+'px'});mp.append(glow);
   for(let k=0;k<18;k++){const x=gx+(Math.random()-.5)*bw*.9,y=gy+30+Math.random()*(nt-gy-40);mp.append(el('i',{class:'mapSpark','aria-hidden':'true',style:'left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;animation-delay:'+(.3+Math.random()*1.4).toFixed(2)+'s'}));}
   requestAnimationFrame(()=>halves.forEach(h=>h.classList.add('away')));
   setTimeout(()=>{halves.forEach(h=>h.remove());glow.remove();mp.querySelectorAll('.mapSpark').forEach(e=>e.remove());},3600);},900);}
 // B-19: each label goes to the first spot (below, beside, above the pin) that stays on the map and clear of the road and the other pins
 const SPOTS=[{top:'100%',left:'50%',transform:'translateX(-50%)'},{top:'100%',left:'50%',transform:'translateX(-100%)'},{top:'100%',left:'50%',transform:'none'},
  {top:'50%',left:'100%',transform:'translate(5px,-50%)'},{top:'50%',left:'0',transform:'translate(calc(-100% - 5px),-50%)'},
  {top:'0',left:'50%',transform:'translate(-50%,-100%)'},{top:'0',left:'50%',transform:'translate(-100%,-100%)'},{top:'0',left:'50%',transform:'translate(0,-100%)'},
  {top:'100%',left:'100%',transform:'translate(2px,-30%)'},{top:'100%',left:'0',transform:'translate(calc(-100% - 2px),-30%)'},{top:'0',left:'100%',transform:'translate(2px,-70%)'},{top:'0',left:'0',transform:'translate(calc(-100% - 2px),-70%)'},
  {top:'50%',left:'100%',transform:'translate(14px,-50%)'},{top:'50%',left:'0',transform:'translate(calc(-100% - 14px),-50%)'},{top:'100%',left:'100%',transform:'translate(14px,2px)'},{top:'100%',left:'0',transform:'translate(calc(-100% - 14px),2px)'},
  {top:'0',left:'100%',transform:'translate(14px,-100%)'},{top:'0',left:'0',transform:'translate(calc(-100% - 14px),-100%)'},{top:'100%',left:'50%',transform:'translate(-50%,12px)'},{top:'0',left:'50%',transform:'translate(-50%,calc(-100% - 12px))'}];// B-1126: more places to try, since the labels are bigger now
 function placeLabels(){if(!mp.isConnected||!mp.clientWidth)return;const M=mp.getBoundingClientRect(),pins=[...mp.querySelectorAll('.nd,.here,.gate,.fin')],pts=mp._pts;
  const hit=(a,r,g)=>a.left<r.right+g&&a.right>r.left-g&&a.top<r.bottom+g&&a.bottom>r.top-g;
  const road=r=>{let n=0;for(const [x,y] of pts){const px_=x+M.left,py=y+M.top,dx=Math.max(r.left-px_,0,px_-r.right),dy=Math.max(r.top-py,0,py-r.bottom),d=Math.hypot(dx,dy);if(d<MAP.PATHR+2)n+=MAP.PATHR+2-d;}return n;};// how far the label dips into the road (0 = clear)
  const placed=[];// labels already placed: a label also keeps off the others (the bigger text made neighbours overlap)
  for(const nd of mp.querySelectorAll('.nd')){const b=nd.querySelector('b');let best=null;
   for(const sp of SPOTS){Object.assign(b.style,sp);const r=b.getBoundingClientRect();let bad=road(r);
    if(r.left<M.left+2||r.right>M.right-2)bad+=1000;
    for(const o of pins)if(o!==nd&&hit(r,o.getBoundingClientRect(),2))bad+=60;
    for(const q of placed)if(hit(r,q,2))bad+=60;
    bad*=1000;for(const d of mp._deco||[])if(hit(r,{left:M.left+d.x,right:M.left+d.x+d.w,top:M.top+d.y,bottom:M.top+d.y+d.h},1))bad+=1;// the road, the pins and the map edge come first; the scenery only breaks a tie
    if(!best||bad<best.bad)best={bad,sp};if(!bad)break;}
   Object.assign(b.style,best.sp);placed.push(b.getBoundingClientRect());}}
 // place now (Safari can hold back animation frames for a while), again after two frames and once the fonts are in, since label widths depend on them
 placeLabels();requestAnimationFrame(()=>requestAnimationFrame(placeLabels));if(document.fonts&&document.fonts.ready)document.fonts.ready.then(placeLabels);
 let rq=0;addEventListener('resize',function rs(){if(!mp.isConnected){removeEventListener('resize',rs);return;}cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{if(mp.clientWidth&&mp.clientWidth!=bw){bw=mp.clientWidth;mapBuild(mp,bw,{H,r0});}placeLabels();});});
 // the scroll hint goes away once the player has scrolled (or when nothing scrolls); on open the map scrolls to where the player is
 const pnl=$('scr').querySelector('.panel');let auto=true;
 // B-1090: also gone at the bottom (it said "scroll for more" with nothing left below, e.g. after the map scrolled itself down to the player)
 let top0=0;const hintUpd=()=>{if(auto)top0=pnl.scrollTop;if(pnl.scrollTop+pnl.clientHeight>=pnl.scrollHeight-40||(!auto&&Math.abs(pnl.scrollTop-top0)>30))hint.hidden=true;};pnl.onscroll=hintUpd;// top0: where the map scrolled itself; the player's own scroll away from it hides the hint
 // scroll now and again after two frames (Safari can hold back animation frames for a while)
 const toHere=()=>{const top=mp.getBoundingClientRect().top-pnl.getBoundingClientRect().top+pnl.scrollTop+curY;if(top>pnl.clientHeight-90)pnl.scrollTop=Math.round(top-pnl.clientHeight*.45);};
 toHere();requestAnimationFrame(()=>requestAnimationFrame(()=>{toHere();hintUpd();}));setTimeout(()=>{top0=pnl.scrollTop;auto=false;hintUpd();},300);};
// B-1069: a tap near the little note butterflies sends them flying away from it; later they drift back (CSS translate, apart from their own fluttering animation)
function mapScare(mp,e){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 for(const b of mp.querySelectorAll('.bf')){const r=b.getBoundingClientRect(),dx=r.left+r.width/2-e.clientX,dy=r.top+r.height/2-e.clientY,d=Math.hypot(dx,dy);if(d>MAPBF_R)continue;
  const f=140/(d||1),ang=d?0:Math.random()*6.28;b.style.transition='translate .6s ease-out';b.style.translate=(d?Math.round(dx*f):Math.round(Math.cos(ang)*140))+'px '+(d?Math.round(dy*f):Math.round(Math.sin(ang)*140))+'px';
  clearTimeout(b._bt);b._bt=setTimeout(()=>{b.style.transition='translate 4s ease-in-out';b.style.translate='0 0';},2500);}}
// B-1036: "Stop on each chord" for practice runs (worlds and Free practice): the world waits at every sign until it is played right
const stopRow=()=>{const c=el('input',{type:'checkbox',id:'stopEach'});c.checked=!!opt.stopEach;c.onchange=()=>{opt.stopEach=c.checked;saveOpt();};return el('label',{class:'chk'},c,'Stop on each chord');};
SCR.practice=B=>{$('scrT').textContent='Practice';
 const secs=[],my=tdx(opt.tier);// B-1006: easier levels above the player's own worlds, harder ones below, each behind a normal-size button
 for(const lv of [0,1,2]){const tiles=el('div',{class:'tiles'}),mine=lv==my;
  if(mine)secs.push(el('div',{class:'lab'},TIERS[lv].name+' worlds'+(lv==2&&opt.tier>=3?' · Master chords':'')),tiles);
  else{const box=el('div',{class:'more',hidden:''},tiles),tg=btn('▸ Show '+TIERS[lv].name+' worlds',()=>{box.hidden=!box.hidden;tg.textContent=(box.hidden?'▸ Show ':'▾ Hide ')+TIERS[lv].name+' worlds';},'ghost lvTog');secs.push(tg,box);}
 for(const w of PWORLDS.filter(w=>w.lvl==lv)){const locked=opt.tier<w.lvl,img=el('img',{alt:w.name});w.rec=w.lvl;const wt=w.lvl>=2&&opt.tier>=3?3:w.lvl;
  const play=()=>begin({mode:'practice',world:w.id,len:24});
  const tb=el('div',{class:'tb'},el('b',{},w.name,needsPremium({mode:'practice',world:w.id})?premTag():null),el('small',{},w.desc),el('span',{class:'lv'},TIERS[wt].name+' · '+TIERS[wt].bpm+' BPM · e.g. '+harden(pick(w.progs).slice(0,4),wt).join(' ')));
  const T_=el('div',{class:'tile'+(locked?' lock':''),role:'button',tabindex:'0'},img,tb);
  if(locked){T_.append(el('div',{class:'lk'},el('img',{src:UIK.icon_lock,alt:''}),TIERS[w.rec].name+' level'));
   T_.onclick=()=>{if(T_.querySelector('.any'))return;tb.append(el('small',{},w.lvl>=2?'Hard: every key, jazz chords, fast, no hints. You can still try it.':'This world uses 7th chords. You can still try it.'),btn('Play anyway',e=>{e.stopPropagation();play();},'go any'));};}
  else T_.onclick=play;
  tiles.append(T_);
  const shot=()=>{try{img.src=worldShot(w.skin,1,380,320,180).toDataURL();}catch(e){}};allLoaded?shot():ready.then(shot);}}
 const L=el('div',{class:'list'});
 const w=weakList(6);if(w.length){const anyM=w.some(wkMastered);L.append(el('div',{class:'item wkItem'},el('div',{},el('h3',{},'Your weak chords'),el('div',{class:'weak'},...w.map(n=>wkMastered(n)?el('span',{class:'got'},n,el('button',{type:'button',class:'wkX','aria-label':'Remove '+n+' from weak chords',title:'Right '+WK_CLEAR+' times in a row: remove it',on:{click:e=>{e.stopPropagation();wkRemove(n);openScr('practice');}}},'\u00D7')):el('span',{},n))),anyM?el('p',{class:'note'},'\u2713 = right '+WK_CLEAR+' times in a row. Tap \u00D7 to remove it; a new miss brings it back.'):null),el('div',{class:'acts'},btn('Drill them',()=>begin({mode:'practice',world:'free',src:'weak',len:24})))));}// B-1088: a mastered chord gets a remove button
 // B-1151: the two ways that are not a world come first (they were under all the worlds), and nothing explains what the pictures show
 B.append(el('div',{class:'row two'},btn('Free practice',()=>openScr('free'),'go freeGo'),btn('Ear training',()=>openScr('ear'),'go earGo')),...(L.children.length?[L]:[]),stopRow(),...secs);};// B-1138
let FREE={src:'scale',skey:0,scale:'major',key:0,minor:false,sev:false,quals:['maj','min'],bass:'root',len:16,bpm:0};
try{Object.assign(FREE,JSON.parse(localStorage.getItem('tavi-free')||'{}'));}catch(e){}
if(FREE.inv)FREE.bass='other';delete FREE.inv;delete FREE.roots;
if(FREE.src=='key'){FREE.src='scale';FREE.skey=FREE.key||0;FREE.scale=FREE.minor?'minor':'major';}// B-1131: "A key" left the menu (Matan): a saved key becomes the same key as a scale (major or natural minor)
// B-1008: the old Inversions box became the bass choice, the old Roots choice is gone
SCR.free=B=>{$('scrT').textContent='Free practice';const save=()=>{try{localStorage.setItem('tavi-free',JSON.stringify(FREE));}catch(e){}};
 const keyBox=el('div',{style:'display:grid;gap:8px'}),rndBox=el('div',{style:'display:grid;gap:8px'}),scBox=el('div',{style:'display:grid;gap:8px'});
 const showSrc=()=>{keyBox.style.display=FREE.src=='key'?'grid':'none';rndBox.style.display=FREE.src=='random'?'grid':'none';scBox.style.display=FREE.src=='scale'?'grid':'none';};
 const L=el('div',{class:'earL left'}),R=el('div',{class:'earR'});// B-1153: held sideways it is two halves, so Start is in sight without scrolling
 L.append(seg([['random','Random'],['scale','A scale']],()=>FREE.src,v=>{FREE.src=v;save();showSrc();},'seg3 two'));
 keyBox.append(el('div',{class:'lab'},'Key'),seg([0,7,2,9,4,5,10,3].map(k=>[k,SP[k]]),()=>FREE.key,v=>{FREE.key=v;save();},'chips'),seg([[false,'Major'],[true,'Minor']],()=>FREE.minor,v=>{FREE.minor=v;save();},'chips'),
  el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.sev;c.onchange=()=>{FREE.sev=c.checked;save();};return c;})(),'Use 7th chords (Cmaj7, Dm7, G7...)'));
 const qb=el('div',{class:'chips earG g3'});for(const k of Object.keys(PQUAL)){const b=el('button',{'aria-pressed':String(FREE.quals.includes(k))},PQN[k]);b.onclick=()=>{const i=FREE.quals.indexOf(k);if(i>=0){if(FREE.quals.length>1)FREE.quals.splice(i,1);}else FREE.quals.push(k);b.setAttribute('aria-pressed',String(FREE.quals.includes(k)));save();};qb.append(b);}
 rndBox.append(qb);
 // B-1037: one row, two small pickers (key, scale); off unless "A scale" is chosen
 {const pk=(id,lab,opts,get,set)=>pickBox(id,lab,opts,get,v=>{set(v);save();});
  scBox.append(el('div',{class:'pkRow'},pk('scKey','Key',[...Array(12).keys()].map(k=>[k,keyLabel(k)]),()=>FREE.skey,v=>FREE.skey=+v),pk('scScale','Scale',SCALES.map(x=>[x.id,x.name]),()=>FREE.scale,v=>FREE.scale=v)),
   el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.sev;c.onchange=()=>{FREE.sev=c.checked;save();};return c;})(),'7th chords'));}
 L.append(scBox,rndBox,stopRow());showSrc();
 const bv=el('span',{},''),sl=tempoSlider(50,160);sl.value=FREE.bpm||tierBpm();const sb=()=>bv.textContent=sl.value+' BPM';sl.oninput=()=>{FREE.bpm=+sl.value;sb();save();};sb();
 R.append(el('div',{class:'sl'},el('span',{},'Slow'),sl,bv),
  seg([[16,'16'],[32,'32'],[1e9,'Endless']],()=>FREE.len,v=>{FREE.len=v;save();},'chips earG g3'),
  seg([['root','Root bass','C'],['other','Other bass','C/E']],()=>FREE.bass,v=>{FREE.bass=v;save();},'seg3 two'));const go=btn('Start practice',()=>begin({mode:'practice',world:'free',...FREE,bpm:FREE.bpm||tierBpm()}),'go');B.append(el('div',{class:'earTwo'},L,R,go));};
SCR.chal=B=>{$('scrT').textContent='Challenges';const lvl=f=>el('div',{class:'acts lv'},...tiersOpen().map(t=>btn(TIERS[t].name,()=>f(t),t==opt.tier?'go':'ghost')));const d=dayNum(),F=FAMOUS[Math.floor(rng(d*7919)()*FAMOUS.length)];
// the records, only of the levels that have one
 const best=a=>{const r=a.filter(x=>x[1]!=null);return r.length?el('p',{},'Best: '+r.map(x=>x[0]+' '+x[1]+x[2]).join(' · ')):null;};
 const L=el('div',{class:'list'});
 L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Daily run #'+(d-20793),premTag()),el('p',{},F.name),el('p',{class:'chl'},F.p.slice(0,8).map(x=>simplify(x,opt.tier)).join(' ')),best(tiersOpen().map(t=>[TIERS[t].name,prog.daily[d+'.'+t],'/20']))),lvl(t=>begin({mode:'daily',tier:t}))));
 L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Speed climb',premTag()),el('p',{},'Faster every 4 chords'),best([...tiersOpen(),4].map(t=>[t==4?'Impossible':TIERS[t].name,prog['speed'+(t==4?'X':t)]||null,' BPM']))),(()=>{const a=lvl(t=>begin({mode:'speed',tier:t}));a.append(btn('IMPOSSIBLE',()=>begin({mode:'speed',tier:4}),'ghost imp'));return a;})()));
 B.append(L);};

// B-1071: a drop-down in the game's own look (a native <select> opens the system's white list with a blue bar, which can't be styled on every
// phone). A wood button shows the value; tapping it opens a parchment list under it; a tap outside, Escape or a choice closes it. .value / .dataset.value
// hold the chosen value as a string, like a select.
function pickBox(id,lab,opts,get,set){const cur=()=>String(get()),name=v=>{const o=opts.find(o=>String(o[0])==v);return o?o[1]:v;};
 const box=el('div',{id,class:'pk pkBox'}),bt=el('button',{class:'pkBtn',type:'button','aria-haspopup':'listbox','aria-expanded':'false','aria-label':lab},el('span',{},name(cur()))),
  ls=el('div',{class:'pkList',role:'listbox','aria-label':lab,hidden:''});
 const close=()=>{ls.hidden=true;bt.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',out,true);},
  out=e=>{if(!box.contains(e.target))close();},
  pick=v=>{box.value=box.dataset.value=v;bt.firstChild.textContent=name(v);ls.querySelectorAll('[role=option]').forEach(o=>o.setAttribute('aria-selected',String(o.dataset.v==v)));close();set(v);bt.focus();};
 for(const [v,t] of opts){const o=el('button',{type:'button',role:'option','data-v':String(v),'aria-selected':String(String(v)==cur()),on:{click:()=>pick(String(v))}},t);ls.append(o);}
 bt.onclick=()=>{if(!ls.hidden)return close();ls.hidden=false;bt.setAttribute('aria-expanded','true');document.addEventListener('pointerdown',out,true);const s=ls.querySelector('[aria-selected=true]');if(s){s.scrollIntoView({block:'nearest'});s.focus();}};
 box.onkeydown=e=>{if(e.key=='Escape'&&!ls.hidden){e.stopPropagation();close();bt.focus();}
  else if((e.key=='ArrowDown'||e.key=='ArrowUp')&&!ls.hidden){e.preventDefault();const os=[...ls.children],i=os.indexOf(document.activeElement);os[Math.max(0,Math.min(os.length-1,i+(e.key=='ArrowDown'?1:-1)))].focus();}};
 box.value=box.dataset.value=cur();box.append(bt,ls);return box;}
SCR.progress=B=>{$('scrT').textContent='Progress';const D=prog.days||{},today=dayNum(),r=D[today]||{n:0,ok:0},sk=streak();
 const bar=(v,max,lab)=>el('div',{class:'pbar'},el('span',{},lab),el('div',{class:'fr'},el('i',{style:'width:'+(Math.min(1,v/max)*83.33).toFixed(2)+'%'})));
 B.append(el('div',{class:'pstat'},el('div',{},el('b',{},sk?pxImg('flame',22):null,String(sk||0)),el('small',{},'day streak')),el('div',{},el('b',{},String(prog.cpmBest||0)),el('small',{},'best per min')),
  el('div',{},el('b',{},String(Object.values(stats).reduce((a,s)=>a+s[0],0))),el('small',{},'chords right'))));
 B.append(el('div',{class:'lab'},'Today'),bar(r.n,goal(),Math.min(r.n,goal())+' / '+goal()+' chords'+(r.n>=goal()?' ✓ goal reached':'')));
 B.append(el('div',{class:'lab'},'Daily goal'),seg([[20,'Casual','20 chords'],[40,'Regular','40 chords'],[80,'Serious','80 chords']],()=>goal(),v=>{opt.goal=v;saveOpt();hubInfo();openScr('progress');},'seg3 goalSeg'));// B-1120: changeable here and in Settings (the screen draws again with the new goal)
 const days=[];for(let d=today-13;d<=today;d++)days.push([d,D[d]]);const mx=Math.max(goal(),...days.map(x=>x[1]?x[1].n:0));
 const ch=el('div',{class:'pchart'});for(const [d,x] of days){const n=x?x.n:0,acc=x&&x.n?Math.round(x.ok/x.n*100):0;ch.append(el('div',{class:'pcol'+(n>=goal()?' met':''),title:n+' chords · '+acc+'% right'},el('i',{style:'height:'+Math.round(n/mx*100)+'%'}),el('small',{},['S','M','T','W','T','F','S'][new Date((d)*86400000).getUTCDay()])));}
 B.append(el('div',{class:'lab'},'Last 14 days'),ch);
 // B-1035: every chord with a verdict (Weak, Shaky, Solid, Mastered), its first-try rate and a small trend of the recent results; worst first, the first CROWS shown and the rest behind a button
 const rows=Object.entries(stats).map(([k,s])=>({k,v:chordVerdict(s[0],s[1]),p:Math.round(s[0]/(s[0]+s[1]||1)*100),n:s[0]+s[1],t:chordTrend(s[3]),rt:s[0]?s[2]/s[0]:0})).filter(x=>x.v).sort((a,b)=>VERDICTS.indexOf(a.v)-VERDICTS.indexOf(b.v)||a.p-b.p||a.rt-b.rt);
 if(rows.length){const CROWS=8,weak=rows.filter(x=>x.v=='Weak'||x.v=='Shaky');
  if(weak.length)B.append(btn('Drill my weak chords',()=>begin({mode:'practice',world:'free',src:'weak',len:24}),'go'));
  const row=x=>el('div',{class:'crow v'+x.v},el('b',{},x.k),el('span',{class:'vd'},x.v),el('span',{class:'pc'},x.p+'%'),
   el('span',{class:'tr',title:x.t.dir==null?'Not enough tries for a trend yet':x.t.dir>0?'Getting better':x.t.dir<0?'Getting worse':'Steady'},...x.t.pts.map(q=>el('i',{style:'height:'+Math.max(2,Math.round(q*14))+'px'})),x.t.dir==null?'-':x.t.dir>0?'\u25B2':x.t.dir<0?'\u25BC':'='));
  const W=el('div',{class:'crows'},...rows.slice(0,CROWS).map(row));
  B.append(el('div',{class:'lab'},'Your chords'),W);
  if(rows.length>CROWS){const more=btn('Show all '+rows.length+' chords',()=>{W.replaceChildren(...rows.map(row));more.remove();});B.append(more);}}
 else B.append(el('p',{class:'note'},'Play a few runs and your chord stats show up here.'));
 // B-1082: no per-chapter stars list here (the story map shows them); badges and Daily stay
 const bg=prog.badges||{},BG=el('div',{class:'badges'});for(const [id,nm,ds] of BADGES)BG.append(el('div',{class:'bdg'+(bg[id]?' got':''),title:ds},el('img',{src:badgeIcon(id,!!bg[id]),alt:''}),el('b',{},nm),el('small',{},ds)));
 B.append(el('div',{class:'lab'},'Badges '+BADGES.filter(b_=>bg[b_[0]]).length+' / '+BADGES.length),BG);};
SCR.settings=B=>{$('scrT').textContent='Settings';const over=!!setOver;// B-1010: over = opened on top of a run
 if(over){B.append(el('div',{class:'warn',id:'runWarn',hidden:''},el('p',{style:'margin:0 0 8px'},'You changed the level, tempo or input. This run was built with the old ones, so it has to restart to use the new ones. Restart the run now?'),
  el('div',{class:'row'},btn('Restart the run',restartRun,'go'),btn('Keep playing (undo)',()=>{[opt.tier,opt.bpm,opt.input]=setOver.snap;saveOpt();endSettingsOver();}))));}
 const tn=el('p',{class:'note tierNote'},tierText(opt.tier));
 B.append(el('div',{class:'lab'},'Difficulty'),seg(tiersOpen().map(i=>[i,TIERS[i].name]),()=>opt.tier,v=>{opt.tier=v;saveOpt();syncT();tn.textContent=tierText(v);},tiersOpen().length>3?'seg3 seg4':'seg3'),tn);
 if(!prog.master)B.append(el('p',{class:'note lockN'},el('img',{src:UIK.icon_lock,alt:''}),'Master: 3 stars on any Hard run'),...(cloudAdmin()?[btn('Test: unlock Master',()=>{prog.master=true;saveProg();badge('master');openScr('settings');})]:[]));
 const hc=el('input',{type:'checkbox'});hc.checked=opt.hints;hc.onchange=()=>{opt.hints=hc.checked;saveOpt();};// B-1025: the hints sit next to the difficulty
 B.append(el('label',{class:'chk hintChk'},hc,'Show the notes of each chord'));
 const syncT=()=>{};// B-1133: the Story tempo slider is gone (Matan): the difficulty always sets the tempo
 {const is=seg([['mic','Mic','real piano'],...(NO_MIDI?[]:[['midi','MIDI','piano']]),['keys','Keys','on screen'],['demo','Demo','just watch']],()=>NO_MIDI&&opt.input=='midi'?'mic':opt.input,v=>{opt.input=v;opt.inPick=true;saveOpt();if(v=='midi')initMidi();inputChanged();},NO_MIDI?'seg3':'seg');is.id='inSeg';B.append(el('div',{class:'lab'},'How do you play?'),is);}
 // B-1021: with the mic, what is in front of it: a piano (default) or a guitar
 {const pw=el('div',{id:'playRow'},el('div',{class:'lab'},'Playing'),seg([['piano','Piano'],['guitar','Guitar']],()=>isGtr()?'guitar':'piano',v=>{if(mc.state!='idle')mc.cancel();opt.play=v;saveOpt();mc.box&&mc.box();},'seg seg4'));pw.hidden=opt.input!='mic';B.append(pw);}
 const mn=el('p',{class:'note midiNote'}),mb=el('button',{class:'ghost midiBtn',type:'button',on:{click:initMidi}},'Connect MIDI piano');B.append(el('div',{id:'midiRow'},mn,mb));$('midiRow').hidden=opt.input!='midi';midiStatus();
 // B-1133: the mic check button is gone from Settings (Matan); a calibration already saved stays in use
 if(!over){
  // B-1052 (6): how fast the game listens on this device, refreshed while Settings is open (never says how: no "AI")
  if(cloudAdmin()){const sp=el('p',{class:'note',id:'listenSpeed'});const upd=()=>{sp.textContent=aiSpeedText();if(sp.isConnected)setTimeout(upd,1500);};upd();B.append(sp);setTimeout(upd,1500);}}
 B.append(el('div',{class:'lab'},'Text size'),seg([[0,'Normal'],[1,'Large']],()=>opt.big?1:0,v=>{opt.big=!!v;saveOpt();document.documentElement.classList.toggle('big',!!opt.big);},'seg seg4 textSeg'));// B-1128
B.append(el('div',{class:'lab'},'Daily goal'),seg([[20,'Casual','20 chords'],[40,'Regular','40 chords'],[80,'Serious','80 chords']],()=>goal(),v=>{opt.goal=v;saveOpt();hubInfo();},'seg3 goalSeg'));
 const mu=el('input',{type:'checkbox'});mu.checked=opt.music!==false;mu.onchange=()=>{opt.music=mu.checked;saveOpt();};
 B.append(el('label',{class:'chk'},mu,'Backing music (off with the mic)'));
 for(const [k,name] of [['vol','Master volume'],['musicVol','Music']]){const sl=el('input',{type:'range',min:'0',max:'100',step:'5','aria-label':name}),tv=el('span',{});
  const sync=()=>{tv.textContent=Math.round(sl.value)+'%';};sl.value=Math.round((opt[k]??1)*100);sync();
  sl.oninput=()=>{opt[k]=+sl.value/100;applyVol();sync();};sl.onchange=saveOpt;   // live while dragging, saved when let go
  B.append(el('div',{class:'lab'},name),el('div',{class:'sl'},el('span',{},'0'),sl,tv));}
 if(!over&&cloudOn())B.append(...acctRows());
 if(!over){// B-1133: "Find my level" and "Show the tips again" are gone (Matan); the 1-minute test is offered after stage 1 ("Too easy?")
 {const ti=el('input',{type:'text',id:'rsWord',autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-label':'Type DELETE to confirm',placeholder:'DELETE'}),yes=btn('Yes, delete everything',()=>{if(ti.value.trim().toUpperCase()!='DELETE')return;for(const k of ['tavi-ch1-prog','tavi-stats'])localStorage.removeItem(k);location.reload();},'ghost danger');yes.id='rsYes';yes.disabled=true;
  ti.oninput=()=>{yes.disabled=ti.value.trim().toUpperCase()!='DELETE';};// B-1025: the delete button works only after the word DELETE is typed
  B.append(el('div',{class:'row',style:'grid-template-columns:1fr'},btn('Reset progress',()=>{const w=$('rsConf');if(w){w.hidden=false;ti.value='';yes.disabled=true;w.scrollIntoView({block:'nearest'});}},'ghost danger')),
  el('div',{class:'warn',id:'rsConf',hidden:''},el('p',{style:'margin:0 0 8px'},'Delete ALL your stars, records, streak and chord stats on this device? This cannot be undone. Type DELETE to confirm.'),ti,
   el('div',{class:'row'},btn('Cancel',()=>{$('rsConf').hidden=true;},'go'),yes)));}}
 if(!over&&cloudOn())B.append(el('div',{class:'row',style:'grid-template-columns:1fr'},btn('Tell us what you think',()=>{fbBack='settings';openScr('feedback');})));
 B.append(legalLinks(),el('p',{class:'note'},'Tavi '+TAVI_VERSION),el('p',{class:'note'},'Piano sound: Salamander Grand Piano by Alexander Holm (CC BY 3.0).'));};
// ---------- account (B-1074, B-1077) and admin (B-1076) ----------
// B-1105: the public pages next to index.html (made by build.py from docs/legal and docs/privacy.md)
const PRIVACY_URL='privacy.html',ABOUT_URL='about.html';
const legalLinks=()=>el('p',{class:'note legalLinks'},...[['About','about.html'],['Terms','terms.html'],['Refunds','refunds.html'],['Privacy','privacy.html']].flatMap(([n,u],i)=>[i?' \u00B7 ':'',el('a',{href:u,target:'_blank',rel:'noopener'},n)]));
const syncText=()=>cloudSt.sync=='busy'?'Saving...':cloudSt.sync=='ok'?'Saved to your account':cloudSt.sync=='offline'?'Offline: your progress will be saved when you are connected':'';
function acctRows(){const rows=[el('div',{class:'lab'},'Account')];
 if(!cloudSt.user&&!cloudSess){rows.push(el('p',{class:'note'},'Optional. Sign in to keep your stars, badges and streak on every device you play on. The game works the same without it.'),el('div',{class:'row',style:'grid-template-columns:1fr'},btn('Sign in with Google',cloudSignIn,'go')));}
 else if(!cloudSt.user)rows.push(el('p',{class:'note'},'Signing in...'));
 else{const cf=el('div',{class:'warn',id:'dlConf',hidden:''},el('p',{style:'margin:0 0 8px'},'Delete your saved progress from the cloud and the play numbers sent from this device, and sign out? Your progress on this device stays.'),
   el('div',{class:'row'},btn('Cancel',()=>{cf.hidden=true;},'go'),btn('Yes, delete',async()=>{const ok=await cloudDelete();if(!ok)cf.querySelector('p').textContent='Could not reach the cloudSt. Try again when you are online.';},'ghost danger')));
  rows.push(el('p',{class:'note'},'Signed in as '+(cloudSt.user.name||cloudSt.user.email)),el('p',{class:'note',id:'acctSync'},syncText()),
   el('div',{class:'row'},btn('Sign out',()=>cloudSignOut()),btn('Delete my cloud data',()=>{cf.hidden=false;},'ghost danger')),cf);
  if(payOn())rows.push(...premRows());}
 rows.push(el('p',{class:'note'},'Privacy: if you sign in, your progress is saved to your account. Everyone sends anonymous play numbers (a random device code, no name or email). The game never records or stores sound, and never asks for your contacts. ',el('a',{href:PRIVACY_URL,target:'_blank',rel:'noopener'},'Read more')));
 return rows;}
// ---------- Premium (B-1093) ----------
const TERMS_URL='terms.html',REFUNDS_URL='refunds.html';
const premTag=()=>premium()?null:el('span',{class:'premTag'},'PREMIUM');// a small gold tag on what needs Premium
function premPlanText(){if(!premSt.on)return 'Free';if(premSt.plan=='admin')return 'Premium (admin)';if(premSt.plan=='lifetime')return 'Premium, lifetime';
 if(trialing())return 'Premium, free'+(premSt.exp?' until '+dayText(premSt.exp):' week')+(premSt.ending?', then it ends':', then '+PAY.label.monthly);// B-1159
 const d=premSt.exp?new Date(premSt.exp).toLocaleDateString():'';return 'Premium, monthly'+(d?(premSt.status=='canceled'||premSt.ending?' · ends '+d:' · renews '+d):'');}
function premRows(){return [el('p',{class:'note'},'Plan: '+premPlanText()),el('p',{class:'note',id:'premMsg'},premSt.msg),
 el('div',{class:'row'},premSt.on?el('a',{class:'ghost btnLink',href:'https://paddle.net',target:'_blank',rel:'noopener'},'Manage subscription'):btn('Get Premium',()=>openScr('premium'),'go'),btn('Restore purchases',premRestore))];}
// B-1098 / B-1109 / B-1159: one Premium screen for every way in (a locked item, the chapter 3 high point, the menu):
// a headline for why it opened, a Free vs Premium table, the two prices (large), the launch bonus, "Continue free" (always), then the small print.
const premHead=(t,sub,id)=>el('div',{class:'premHead'},el('b',{},t),sub?el('p',{id:id||null},sub):null);
const priceOf=l=>{const m=/^(\S+)\s*(.*)$/.exec(l||'')||['',l||'',''];return [m[1],m[2]];};
// B-1154: what a Premium player sees instead of the shop: the medal, the plan with its date, what is open, play. While a payment is being confirmed (or the server has not answered yet): one line and "Check again", no prices.
const premStar=()=>el('img',{class:'premStar',src:UIK.medal_gold||'',alt:''}),premWaiting=()=>premBusy||premAsking()||premUnconfirmed;
function premStatus(B){
 if(!premSt.on){B.append(el('div',{class:'premOn'},el('p',{id:'premMsg'},premSt.msg||'Checking your Premium...'),premBusy?null:btn('Check again',premRestore,'go'),btn('Back to the menu',()=>toMenu())));return;}
 B.append(el('div',{class:'premOn'},el('img',{class:'premMedal',src:premSt.founder?badgeIcon('founder'):UIK.medal_gold||'',alt:''}),premSt.founder?el('small',{},'Founder'):null,el('b',{class:'premYou'},"You're Premium!"),
  el('p',{},premPlanText().replace(/^Premium\W*/,'').replace(/\)$/,'').replace(/^./,c=>c.toUpperCase())),
  el('ul',{class:'premList'},...['All 7 chapters and bosses','All '+PWORLDS.length+' practice worlds','Daily run and Speed Climb'].map(t=>el('li',{},t))),
  btn('Play',()=>$('contBtn').click(),'go'),premPaid()?el('a',{class:'ghost btnLink',href:'https://paddle.net',target:'_blank',rel:'noopener'},'Manage subscription'):null));}
SCR.premium=B=>{$('scrT').textContent='Tavi Premium';const ctx=premCtx||premCtxLast||{};premCtx=null;premCtxLast=scrKey=='premium'?ctx:null;
 if(!payOn()){B.append(el('p',{class:'note'},'Everything is open.'),btn('Play the story',()=>openScr('story'),'go'));return;}
 if(premSt.on||premWaiting()){premStatus(B);return;}// B-1154: never the prices for someone who has paid
 const tl=trialLeft(),teaser=ctx.k=='boss3'||ctx.ch==4;if(teaser)offerMark('b3');
 // B-1129: two columns (why + table | the buy area) that sit side by side on short landscape screens, so the whole screen fits without scrolling
 const Bo=B,cA=el('div',{class:'premCol'}),cB=el('div',{class:'premCol premBuyCol'});Bo.append(el('div',{class:'premCols'},cA,cB));B=cA;
 // why this screen opened
 const free=trialOffer();if(free&&!tl)B.append(premHead('Try Premium free for '+TRIAL_DAYS+' days'));
 if(tl>0)B.append(el('p',{class:'premClock',id:'premTrial'},'Your free Premium ends in '+fmtLeft(tl)));
 if(teaser&&CHAPTERS[4]){const C=CHAPTERS[4];B.append(el('div',{class:'premTeaser'},el('b',{},'Next: Chapter 4, '+C.title),el('small',{},'Boss: '+tc(C.bossName)),el('small',{},'You learn: '+C.learn[tdx(opt.tier)])));}
 B.append(el('p',{class:'note',id:'premPlayers',hidden:''}));playersShow();// B-1104: only above the threshold
 // Free vs Premium
 const rows=[['Story chapters 1-3',1,1],['Chapters 4-7 and bosses',0,1],['Mic, MIDI, keys, guitar',1,1],['Weak drill, Free practice, 1st world',1,1],[(PWORLDS.length-1)+' more practice worlds',0,1],['Daily run, Speed Climb',0,1]];
 B.append(el('table',{class:'premTbl'+(teaser?' tz':'')},el('thead',{},el('tr',{},el('th',{},''),el('th',{},'Free'),el('th',{},'Premium'))),el('tbody',{},...rows.map(([t,f,p])=>el('tr',{},el('td',{},t),el('td',{class:f?'y':'n','aria-label':f?'yes':'no'},f?'\u2713':'\u2013'),el('td',{class:'y','aria-label':'yes'},'\u2713'))))));
 B.append(el('p',{class:'note premShort'},el('b',{},'Premium opens: '),'chapters 4-7 and their bosses, '+(PWORLDS.length-1)+' more practice worlds, Daily run and Speed Climb.'));
 B=cB;// the plans: the price is the main line, the same height
 const plan=(k,name,extra,cls)=>{const [pr,rest]=k=='trial'?['FREE','then '+PAY.label.monthly]:priceOf(PAY.label[k]);return btn(el('span',{class:'plan'},el('i',{},name),el('b',{},pr),el('small',{},rest),el('small',{class:'eq'},extra)),()=>payBuy(k),cls);};
 if(!cloudSt.user)B.append(el('p',{class:'note'},'Premium belongs to your account, so it works on every device. Sign in first:'),btn('Sign in with Google',premSignIn,'go'));
 else B.append(el('div',{class:'premBuy'},free?plan('trial',TRIAL_DAYS+' DAYS','cancel anytime','go'):plan('monthly','MONTHLY','cancel anytime','ghost'),el('div',{class:'bestWrap'},el('em',{class:'best'},'BEST VALUE'),plan('lifetime','LIFETIME',free?'no renewals':'costs like 4 months of Monthly','go'))));
 // B-1159: what the free week costs and when, right under the button
 if(free)B.append(el('p',{class:'note premWhen'},cloudSt.user?'$0 today, '+priceOf(PAY.label.monthly)[0]+' on '+dayText(Date.now()+TRIAL_MS):TRIAL_DAYS+' days free, then '+PAY.label.monthly+'. Cancel anytime.'));
 cA.append(el('p',{class:'note premSell'},(linkIn.code?PROMOS[linkIn.code]+'% off with code '+linkIn.code+'.':free?'':'Less than one piano lesson.')+' 14-day money-back guarantee.'));
 if(launchLeft()>0)B.append(el('div',{class:'founder launch'},el('img',{src:badgeIcon('founder'),alt:''}),el('span',{},el('b',{id:'premLaunch'},'Launch bonus ends in '+fmtLeft(launchLeft())),' Buy now for the Founder badge.')));
 B.append(btn('Continue free',()=>ctx.from&&ctx.from!='premium'?openScr(ctx.from):toMenu(),'ghost premFree'));
 const lk=(u,t)=>el('a',{href:u,target:'_blank',rel:'noopener'},t),rs=cloudSt.user?el('button',{class:'premLinkBtn',type:'button'},'Restore purchases'):null;if(rs)rs.onclick=premRestore;
 B.append(el('p',{class:'note',id:'premMsg'},premSt.msg));cA.append(el('p',{class:'note premFine'},'Under 18? Ask a parent. Paid via Paddle. ',lk(TERMS_URL,'Terms'),' · ',lk(REFUNDS_URL,'Refunds'),' · ',lk(ABOUT_URL,'About'),' · ',lk(PRIVACY_URL,'Privacy'),...(rs?[' · ',rs]:[])));};
// the screens that show different things for a signed-in player or an admin are built again when that changes
function cloudChanged(){metaSync();const c=$('adminCard');if(c)c.hidden=!cloudAdmin();const fh=$('fbHome');if(fh)fh.hidden=!cloudOn()||cloudAdmin();
 const sig=(cloudSt.user?cloudSt.user.id:'')+'|'+cloudAdmin()+'|'+premium()+'|'+premSt.on+premSt.plan+premSt.status+premSt.ending+premAsking()+trialOffer();const pm=$('premMsg');if(pm)pm.textContent=premSt.msg;const was=cloudSt.sig;cloudSt.sig=sig;
 const s=$('acctSync');if(s)s.textContent=syncText();
 if(sig!=was&&was!==''&&!$('scr').hidden&&!setOver&&(scrKey=='settings'||scrKey=='story'||scrKey=='premium'||scrKey=='practice'||scrKey=='chal')){const p=$('scr').querySelector('.panel'),y=p.scrollTop;openScr(scrKey);p.scrollTop=y;}}
// B-1111: "Tell us what you think": one box, sent anonymously with a device code (nothing is sent for an empty box)
SCR.feedback=B=>{$('scrT').textContent='Tell us what you think';
 if(!cloudOn()){B.append(el('p',{class:'note'},'Feedback needs a connection to our server, and it is switched off in this copy of the game.'));return;}
 const ta=el('textarea',{id:'fbText',maxlength:String(FEEDBACK_MAX),rows:'6','aria-label':'Your feedback',placeholder:'What do you like? What is confusing? What should we fix or add?'}),cnt=el('p',{class:'note',id:'fbCount'},'0 / '+FEEDBACK_MAX),msg=el('p',{class:'note',id:'fbMsg'}),send=btn('Send',null,'go');
 send.id='fbSend';ta.oninput=()=>{cnt.textContent=ta.value.length+' / '+FEEDBACK_MAX;msg.textContent='';};
 send.onclick=async()=>{const t=ta.value.trim();if(!t){msg.textContent='Write a few words first.';return;}send.disabled=true;msg.textContent='Sending...';
  const ok=await cloudFeedback(t,fbBack||'menu');if(!send.isConnected)return;
  if(ok){ta.value='';cnt.textContent='0 / '+FEEDBACK_MAX;msg.textContent='Thank you! We read every message.';}else msg.textContent='Could not send it. Check your connection and try again.';send.disabled=false;};
 B.append(el('p',{class:'sub'},'Sent without your name or email'),ta,cnt,send,msg);};
SCR.admin=B=>{$('scrT').textContent='Admin';
 if(!cloudAdmin()){B.append(el('p',{class:'note'},'This screen is for the game admins.'));return;}
 const box=el('div',{class:'adminBox',style:'display:grid;gap:10px'},el('p',{class:'note'},'Loading the numbers...'));B.append(box,el('p',{class:'note'},'The other admin tools show where they belong: Visit anyway on the story map, Test: the whole party under it, Test: unlock Master and the listening speed in Settings.'));
 Promise.all([cloudAdminStats(14),cloudFeedbackList(20)]).then(([s,fb])=>{if(!box.isConnected)return;box.replaceChildren(...adminView(s),...adminFeedback(fb));});};
function adminView(s){if(!s)return [el('p',{class:'note'},'Could not load the numbers. Check the connection and try again.')];
 const out=[],n=v=>String(v||0),P=s.players||{},R=s.runs||{};
 out.push(el('div',{class:'pstat'},el('div',{},el('b',{},n(P.total)),el('small',{},'players')),el('div',{},el('b',{},n(P.returning)),el('small',{},'came back')),el('div',{},el('b',{},n(R.finished)+' / '+n(R.started)),el('small',{},'runs finished / started'))));
 const D=s.days||[],mx=Math.max(1,...D.map(x=>x.players||0));
 const ch=el('div',{class:'pchart',style:'grid-template-columns:repeat('+Math.max(1,D.length)+',1fr)'});for(const x of D)ch.append(el('div',{class:'pcol',title:x.players+' players · '+x.runs+' runs'},el('i',{style:'height:'+Math.round((x.players||0)/mx*100)+'%'}),el('small',{},String(x.d||'').slice(8))));
 out.push(el('div',{class:'lab'},'Players per day'),ch);
 const rows=(s.dropoff||[]).map(x=>el('div',{class:'crow'},el('b',{},'Ch '+x.ch+' · '+(x.stage==3?'boss':'stage '+(x.stage+1))),el('span',{class:'vd'},n(x.clear||x.win)+' passed'),el('span',{class:'pc'},n(x.lose)+' lost · '+n(x.quit)+' left')));
 out.push(el('div',{class:'lab'},'Where players stop'),rows.length?el('div',{class:'crows'},...rows):el('p',{class:'note'},'No story runs yet.'));
 const cr=(s.chords||[]).map(x=>el('div',{class:'crow'},el('b',{},x.chord+' · '+x.input),el('span',{class:'vd'},n(x.hit)+' / '+n(x.asked)),el('span',{class:'pc'},Math.round((x.hit||0)/Math.max(1,x.asked||0)*100)+'%')));
 out.push(el('div',{class:'lab'},'Chord hit rate by input'),cr.length?el('div',{class:'crows'},...cr):el('p',{class:'note'},'No chord numbers yet.'));
 // B-1110: who comes back, the first-run funnel, where the ones who never came back were last seen (new players of the last 4 weeks)
 const Rt=s.retention,pct=(a,b)=>b?Math.round(a/b*100)+'%':'-';
 if(Rt){out.push(el('div',{class:'lab'},'Who comes back (new players, last 4 weeks)'),el('div',{class:'pstat',id:'adminRet'},el('div',{},el('b',{},n(Rt.new)),el('small',{},'new players')),el('div',{},el('b',{},pct(Rt.d1,Rt.d1_n)),el('small',{},'back on day 1')),el('div',{},el('b',{},pct(Rt.d7,Rt.d7_n)),el('small',{},'back within 7 days'))));
  const wk=(Rt.weeks||[]).map(w=>el('div',{class:'crow wk'},el('b',{},'Week of '+String(w.week||'').slice(5)),el('span',{class:'vd'},n(w.new)+' new'),el('span',{class:'pc'},'day 1 '+pct(w.d1,w.d1_n)+' · day 7 '+pct(w.d7,w.d7_n))));
  if(wk.length)out.push(el('div',{class:'crows'},...wk));}
 const Fn=s.funnel;
 if(Fn){const steps=[['Opened the game',Fn.visited],['Started a run',Fn.started],['Finished a run',Fn.finished],['Cleared stage 1',Fn.stage1],['Beat boss 1',Fn.boss1]];
  out.push(el('div',{class:'lab'},'First-run funnel'),el('div',{class:'crows',id:'adminFunnel'},...steps.map(([t,v])=>el('div',{class:'crow'},el('b',{},t),el('span',{class:'vd'},n(v)),el('span',{class:'pc'},pct(v,Fn.visited))))));}
 const gone=(s.lastseen||[]).map(g=>el('div',{class:'crow wk'},el('b',{},lastSeenText(g)),el('span',{class:'vd'},n(g.n)+' players')));
 if(s.lastseen)out.push(el('div',{class:'lab'},'Where players who never came back were last seen'),gone.length?el('div',{class:'crows',id:'adminGone'},...gone):el('p',{class:'note'},'Nobody yet.'));
 const Pm=s.premium;
 if(Pm)out.push(el('div',{class:'lab'},'Premium'),el('div',{class:'pstat',id:'adminPrem'},el('div',{},el('b',{},n(Pm.monthly)),el('small',{},'monthly')),el('div',{},el('b',{},n(Pm.lifetime)),el('small',{},'lifetime')),el('div',{},el('b',{},n(Pm.new)),el('small',{},'new this period'))),el('p',{class:'note'},'Free weeks now: '+n(Pm.trial)+' · Cancellations: '+n(Pm.canceled)+' · Refunds: '+n(Pm.refunded)+' (last 14 days)'));
 out.push(el('p',{class:'note',id:'adminInstalls'},'Added to the home screen: '+n(s.installs)+' (this period)'));
 const M=s.mic||{};out.push(el('p',{class:'note'},'Mic checks: '+n(M.checks)+(M.checks?' · chords heard on average: '+Math.round((M.heard_avg||0)*10)/10:'')));
 return out;}
function lastSeenText(g){const st=g.stage==null?'':(+g.stage==3?'boss':'stage '+(+g.stage+1)),at=g.ch?' · ch '+g.ch+(st?' '+st:''):'';
 return g.kind=='visit'?'Menu, never started a run':g.kind=='run_start'?'Started a run'+at:g.kind=='stage_clear'?'Cleared'+at:g.kind=='run_end'?({win:'Won',lose:'Lost',quit:'Left'}[g.result]||'Ended')+(at||' a run'):g.kind=='mic_check'?'Mic check':g.kind=='menu'?'Saw the first screen':g.kind=='tap'?'Touched the screen, no run':g.kind=='leave'?'Left without a touch':g.kind=='pick'?'Picked what to play on':g.kind=='mic_fail'?'Microphone did not start':g.kind=='turn_ask'?'Asked to turn the phone':g.kind=='turn_ok'?'Turned the phone':g.kind=='first_sign'?'Saw the first chord':String(g.kind||'?');}
// B-1111: the latest feedback, newest first (admins only: the table is closed to everyone else)
function adminFeedback(fb){if(!fb)return [];
 const rows=fb.map(f=>el('div',{class:'fbRow'},el('small',{},String(f.at||'').slice(0,10)+(f.chapter?' · ch '+f.chapter:'')+(f.screen?' · '+f.screen:'')+(f.ver?' · '+f.ver:'')),el('p',{},String(f.txt||''))));
 return [el('div',{class:'lab'},'Latest feedback'),rows.length?el('div',{class:'fbList',id:'adminFeedback'},...rows):el('p',{class:'note'},'No feedback yet.')];}
// B-1114: the one question of the first run, and the only thing between opening the game and playing. The level picker is gone (Settings has the level, and the 1-minute test).
// B-1160: the on-screen keys come first and golden (most people who open a link on a phone have no piano next to them); one row sideways, one column upright, never a scroll.
SCR.onb=B=>{$('scrT').textContent='What will you play on?';
 B.append(el('img',{class:'onbLogo',src:'logo.png',alt:'TAVI'}));// B-1139: the logo lives here and on the loading screen, not on the home screen
 const L=el('div',{class:'list lvls fr'});
 for(const [v,ic,t,d] of [['keys','icon_keyboard','No piano right now','Play on the screen'],['mic','icon_mic','A piano near me','Uses the microphone'],
   ...(NO_MIDI?[]:[['midi','icon_midi','MIDI keyboard','Plug it in']])])
  L.append(el('button',{class:'card lvl'+(v=='keys'?' hot':''),type:'button','data-in':v,on:{click:()=>firstRun(v)}},el('img',{src:UIK[ic],alt:''}),el('b',{},t),el('small',{},d)));
 B.append(L);};
