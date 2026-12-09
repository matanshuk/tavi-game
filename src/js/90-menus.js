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
function hubInfo(){const r=(prog.days||{})[dayNum()],n=r?r.n:0,sk=streak(),h=$('hubInfo');
 // each setting is one nowrap pair (label + value), so a line break can only fall between pairs (B-18)
 const pairs=[...(sk?[['🔥 Streak',sk+(sk==1?' day':' days')]]:[]),['Today',Math.min(n,goal())+'/'+goal()+' chords'],['Level',TIERS[opt.tier].name],['Input',{auto:'Auto',mic:'Mic',midi:'MIDI',keys:'Keys',demo:'Demo'}[opt.input]],['Tempo',opt.bpm?opt.bpm+' BPM':'Auto ('+TIERS[opt.tier].bpm+' BPM)']];
 h.innerHTML='';for(const [k,v] of pairs)h.append(el('span',{class:'kv'},el('i',{},k+': '),el('b',{},v)));}
const SCR={},LAND_Q='(orientation:landscape) and (max-height:520px)';// a phone held sideways (or any short, wide window): B-32 layouts
const TAVI_VERSION='/*VERSION*/';$('ver').textContent=TAVI_VERSION;// written by build.py: round version + short commit (B-26)
function openScr(k){if(k!='settings')mc.leave();$('menu').hidden=true;$('scr').hidden=false;$('warn').hidden=true;const B=$('scrB');B.innerHTML='';$('bBack').hidden=k=='onb';$('bBack').textContent=k=='free'?'‹ Back':'‹ Menu';$('bBack').onclick=()=>k=='free'?openScr('practice'):toMenu();SCR[k](B);$('scr').querySelector('.panel').scrollTop=0;}
document.querySelectorAll('#menu [data-go]').forEach(b=>b.onclick=()=>{ensureAudio();openScr(b.dataset.go);});
const starTxt=n=>'★'.repeat(n||0)+'☆'.repeat(3-(n||0));
SCR.story=B=>{$('scrT').textContent='Story';
 // a long winding journey: every chapter has 3 stages and a boss; chapters 4-7 are coming
 const CHN=[[1,'Major Meadow'],[2,'Minor Forest'],[3,'Sus Peaks'],[4,'Sevenths City'],[5,'Dim Swamp'],[6,'Aug Temple'],[7,'Noise Volcano']];
 const nodes=[];for(const [n,nm] of CHN){for(let k=0;k<4;k++)nodes.push({n,k,nm});}
 // B-32: a phone held sideways gets the journey as one horizontal strip (scrolls sideways); upright it is the tall map (scrolls down). x/y are px/% or %/px accordingly.
 const mq=matchMedia(LAND_Q),LAND=mq.matches,NN=nodes.length,SX=72;
 const H_=Math.max(900,NN*64),mp=el('div',{class:'jmap long'+(LAND?' land':''),style:LAND?'height:100%;width:'+(100+(NN-1)*SX)+'px':'height:'+H_+'px'}),pts=[];
 const at=(x,y)=>LAND?'left:'+x+'px;top:'+y+'%':'left:'+x+'%;top:'+y+'px';
 nodes.forEach((d,i)=>{const y=LAND?50+Math.sin(i*.62)*27:40+i*(H_-80)/(NN-1),x=LAND?50+i*SX:50+Math.sin(i*.62)*34;pts.push([x,y]);d.x=x;d.y=y;});
 for(let i=0;i<pts.length-1;i++){const [a,b2]=[pts[i],pts[i+1]];for(let j=1;j<4;j++)mp.append(el('img',{class:'dt',src:UIK.map_path_dot||'',alt:'',style:at(a[0]+(b2[0]-a[0])*j/4,a[1]+(b2[1]-a[1])*j/4)}));}
 const info=el('div',{class:'jinfo',hidden:''});
 nodes.forEach((d,i)=>{const live=!!CHAPTERS[d.n],pc=prog.ch[d.n]||{},done=[0,1,2,3].some(t=>pc[t]&&pc[t].stars),bs=d.k==3;
  const src=!live?'map_node_locked':bs?'map_node_boss':done?'map_node_done':'map_node_open';
  const b=el('button',{class:'nd'+(bs?' bs':''),style:at(d.x,d.y),'aria-label':live?'Chapter '+d.n+(bs?' boss':' stage '+(d.k+1)):'Chapter '+d.n+' (coming soon)'},el('img',{src:UIK[src]||'',alt:''}),el('b',{},bs?'BOSS':(d.k==0?d.n+' · '+d.nm:'Stage '+(d.k+1))));
  if(d.k==0)b.classList.add('first');
  if(live)b.onclick=()=>showInfo(d,b);else b.disabled=true;mp.append(b);});
 function showInfo(d,b){const C=CHAPTERS[d.n],pc=prog.ch[d.n]||{},bb=prog.bonus||{};info.innerHTML='';info.hidden=false;
  info.append(el('h3',{},'Chapter '+d.n+': '+C.title+(d.k==3?' · Boss':' · Stage '+(d.k+1))),el('p',{},'Learn: '+C.learn[tdx(opt.tier)]+' · Boss: '+tc(C.bossName)),el('p',{},[0,1,2,3].filter(t=>t<3||prog.master).map(t=>TIERS[t].name+' '+starTxt(pc[t]&&pc[t].stars)).join('   ')));
  const acts=el('div',{class:'acts'});
  if(d.k==3)acts.append(btn('Fight the boss',()=>begin({mode:'story',ch:d.n,how:'boss'}),'go'));
  else if(d.k==0)acts.append(btn('Play with story',()=>begin({mode:'story',ch:d.n,how:'story'}),'go'),btn('Skip story',()=>begin({mode:'story',ch:d.n,how:'play'})));
  else acts.append(btn('Play stage '+(d.k+1),()=>begin({mode:'story',ch:d.n,how:'play',stage:d.k}),'go'));
  const bon=el('div',{class:'bonus'},el('span',{class:'bl'},'Bonus'));for(const k of ['clean','fast','boss']){const got=bb[d.n+k];bon.append(btn((got?'★ ':'☆ ')+BONUS[k].name,()=>k=='boss'?begin({mode:'story',ch:d.n,how:'boss',lives:1,bonus:'boss'}):begin({mode:'bonus',ch:d.n,kind:k}),'chipb'+(got?' got':'')));}
  const cl=btn('Close',()=>{info.hidden=true;wrap.style.height='';});if(LAND){acts.append(cl);info.append(acts,bon);// the strip grows while the info card is open, so the card never needs its own scroll
   wrap.style.height='';const need=info.scrollHeight+30;if(wrap.offsetHeight<need)wrap.style.height=need+'px';jbox.scrollIntoView({block:'nearest'});}else info.append(acts,bon,cl);
  if(!LAND)info.style.top=Math.min(H_-220,Math.max(0,parseFloat(b.style.top)+30))+'px';}
 if(!LAND)mp.append(info);
 const party=el('div',{class:'item'},el('div',{},el('h3',{},'Test: the whole party'),el('p',{},'Minor, diminished and augmented players, the 7 and the sus magnets, all at once.')),el('div',{class:'acts'},btn('Play',()=>begin({mode:'party',how:'play'}))));
 const hint=el('div',{class:'scrHint'},LAND?'◀ Scroll sideways ▶':'▼ Scroll for more ▼');
 const wrap=el('div',{class:'jwrap'},mp),jbox=el('div',{class:'jbox'},wrap,info,hint);
 B.append(el('p',{class:'note'},'Difficulty: '+TIERS[opt.tier].name),LAND?jbox:mp,party,...(LAND?[]:[hint]));
 // turning the phone while the map is open: draw it again in the other layout
 const rr=()=>{if(!mp.isConnected)mq.removeEventListener('change',rr);else if(!$('scr').hidden)openScr('story');};mq.addEventListener('change',rr);
 if(LAND){wrap.onscroll=()=>{if(wrap.scrollLeft>30)hint.hidden=true;};
  // start the strip at the first chapter that has no stars yet (or the last one open)
  const open=nodes.find(d=>CHAPTERS[d.n]&&!([0,1,2,3].some(t=>(prog.ch[d.n]||{})[t]&&(prog.ch[d.n]||{})[t].stars)))||nodes.find(d=>!CHAPTERS[d.n]);
  requestAnimationFrame(()=>{if(open)wrap.scrollLeft=Math.max(0,open.x-60);});}
 // B-19: each label goes to the first spot (below, beside, above the pin) that stays on the map and clear of the dotted path and the pins
 const SPOTS=[{top:'100%',left:'50%',transform:'translateX(-50%)'},{top:'100%',left:'50%',transform:'translateX(-100%)'},{top:'100%',left:'50%',transform:'none'},
  {top:'50%',left:'100%',transform:'translate(5px,-50%)'},{top:'50%',left:'0',transform:'translate(calc(-100% - 5px),-50%)'},
  {top:'0',left:'50%',transform:'translate(-50%,-100%)'},{top:'0',left:'50%',transform:'translate(-100%,-100%)'},{top:'0',left:'50%',transform:'translate(0,-100%)'}];
 function placeLabels(){if(!mp.isConnected||!mp.clientWidth)return;const M=mp.getBoundingClientRect(),dots=[...mp.querySelectorAll('.dt')].map(d=>d.getBoundingClientRect()),pins=[...mp.querySelectorAll('.nd')];
  const hit=(a,r,g)=>a.left<r.right+g&&a.right>r.left-g&&a.top<r.bottom+g&&a.bottom>r.top-g;
  for(const nd of pins){const b=nd.querySelector('b');let best=null;
   for(const sp of SPOTS){Object.assign(b.style,sp);const r=b.getBoundingClientRect();let bad=0;
    if(r.left<M.left+2||r.right>M.right-2||(LAND&&(r.top<M.top+1||r.bottom>M.bottom-1)))bad+=1000;
    for(const d of dots)if(hit(r,d,3))bad++;
    for(const o of pins)if(o!==nd&&hit(r,o.getBoundingClientRect(),2))bad+=5;
    if(!best||bad<best.bad)best={bad,sp};if(!bad)break;}
   Object.assign(b.style,best.sp);}}
 requestAnimationFrame(()=>requestAnimationFrame(placeLabels));
 addEventListener('resize',function rs(){if(!mp.isConnected)removeEventListener('resize',rs);else placeLabels();});
 // the scroll hint goes away once the player has scrolled (or when nothing scrolls)
 const pnl=$('scr').querySelector('.panel');pnl.onscroll=()=>{if(pnl.scrollTop>30&&!LAND)hint.hidden=true;};};
SCR.practice=B=>{$('scrT').textContent='Practice';
 const secs=[],my=tdx(opt.tier);for(const lv of [my,...[0,1,2].filter(x=>x!=my)]){const tiles=el('div',{class:'tiles'}),mine=lv==my;
  if(mine)secs.push(el('div',{class:'lab'},'Your level: '+TIERS[lv].name+' worlds'+(lv==2&&opt.tier>=3?' · Master chords':'')),tiles);
  else{const box=el('div',{class:'more',hidden:''},tiles),tg=btn('▸ Show '+TIERS[lv].name+' worlds',()=>{box.hidden=!box.hidden;tg.textContent=(box.hidden?'▸ Show ':'▾ Hide ')+TIERS[lv].name+' worlds';});secs.push(tg,box);}
 for(const w of PWORLDS.filter(w=>w.lvl==lv)){const locked=opt.tier<w.lvl,img=el('img',{alt:w.name});w.rec=w.lvl;const wt=w.lvl>=2&&opt.tier>=3?3:w.lvl;
  const play=()=>begin({mode:'practice',world:w.id,len:24});
  const tb=el('div',{class:'tb'},el('b',{},w.name),el('small',{},w.desc),el('span',{class:'lv'},TIERS[wt].name+' · '+TIERS[wt].bpm+' BPM · e.g. '+harden(pick(w.progs).slice(0,4),wt).join(' ')));
  const T_=el('div',{class:'tile'+(locked?' lock':''),role:'button',tabindex:'0'},img,tb);
  if(locked){T_.append(el('div',{class:'lk'},'🔒 '+TIERS[w.rec].name+' level'));
   T_.onclick=()=>{if(T_.querySelector('.any'))return;tb.append(el('small',{},w.lvl>=2?'Hard: every key, jazz chords, fast, no hints. You can still try it.':'This world uses 7th chords. You can still try it.'),btn('Play anyway',e=>{e.stopPropagation();play();},'go any'));};}
  else T_.onclick=play;
  tiles.append(T_);
  const shot=()=>{try{img.src=worldShot(w.skin,1,380,320,180).toDataURL();}catch(e){}};allLoaded?shot():ready.then(shot);}}
 const L=el('div',{class:'list'});
 const w=weakList(6);if(w.length)L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Your weak chords'),el('div',{class:'weak'},...w.map(n=>el('span',{},n)))),el('div',{class:'acts'},btn('Drill them',()=>begin({mode:'practice',world:'free',src:'weak',len:24})))));
 B.append(el('p',{class:'note'},'Your level: '+TIERS[opt.tier].name+'. Every world has its own level and chord style. Practice never ends in game over.'),el('h2',{class:'sech'},'Practice worlds'),...secs,L,el('button',{class:'go bigfree',on:{click:()=>openScr('free')}},'Free practice',el('small',{},'Pick a key or random chords, chord types, tempo and length')));};
let FREE={src:'key',key:0,minor:false,sev:false,quals:['maj','min'],roots:'white',inv:false,len:16,bpm:0};
try{Object.assign(FREE,JSON.parse(localStorage.getItem('tavi-free')||'{}'));}catch(e){}
SCR.free=B=>{$('scrT').textContent='Free practice';const save=()=>{try{localStorage.setItem('tavi-free',JSON.stringify(FREE));}catch(e){}};
 const keyBox=el('div',{style:'display:grid;gap:8px'}),rndBox=el('div',{style:'display:grid;gap:8px'});
 const showSrc=()=>{keyBox.style.display=FREE.src=='key'?'grid':'none';rndBox.style.display=FREE.src=='random'?'grid':'none';};
 B.append(el('div',{class:'lab'},'Chords from'),seg([['key','A key','scale chords'],['random','Random','pick types']],()=>FREE.src,v=>{FREE.src=v;save();showSrc();},'seg3'));
 keyBox.append(el('div',{class:'lab'},'Key'),seg([0,7,2,9,4,5,10,3].map(k=>[k,SP[k]]),()=>FREE.key,v=>{FREE.key=v;save();},'chips'),seg([[false,'Major'],[true,'Minor']],()=>FREE.minor,v=>{FREE.minor=v;save();},'chips'),
  el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.sev;c.onchange=()=>{FREE.sev=c.checked;save();};return c;})(),'Use 7th chords (Cmaj7, Dm7, G7...)'));
 const qb=el('div',{class:'chips'});for(const k of Object.keys(PQUAL)){const b=el('button',{'aria-pressed':String(FREE.quals.includes(k))},PQN[k]);b.onclick=()=>{const i=FREE.quals.indexOf(k);if(i>=0){if(FREE.quals.length>1)FREE.quals.splice(i,1);}else FREE.quals.push(k);b.setAttribute('aria-pressed',String(FREE.quals.includes(k)));save();};qb.append(b);}
 rndBox.append(el('div',{class:'lab'},'Chord types'),qb,el('div',{class:'lab'},'Roots'),seg([['white','White keys only'],['all','All 12 keys']],()=>FREE.roots,v=>{FREE.roots=v;save();},'chips'));
 B.append(keyBox,rndBox);showSrc();
 const bv=el('span',{},''),sl=el('input',{type:'range',min:'50',max:'160',step:'2'});sl.value=FREE.bpm||tierBpm();const sb=()=>bv.textContent=sl.value+' BPM';sl.oninput=()=>{FREE.bpm=+sl.value;sb();save();};sb();
 B.append(el('div',{class:'lab'},'Tempo'),el('div',{class:'sl'},el('span',{},'Slow'),sl,bv),
  el('div',{class:'lab'},'Length'),seg([[16,'16 chords'],[32,'32 chords'],[1e9,'Endless']],()=>FREE.len,v=>{FREE.len=v;save();},'chips'),
  el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.inv;c.onchange=()=>{FREE.inv=c.checked;save();};return c;})(),'Inversions (C/E means: C chord with E as the lowest note)'),
  btn('Start practice',()=>begin({mode:'practice',world:'free',...FREE,bpm:FREE.bpm||tierBpm()}),'go'));};
SCR.chal=B=>{$('scrT').textContent='Challenges';const lvl=f=>el('div',{class:'acts'},...tiersOpen().map(t=>btn(TIERS[t].name,()=>f(t),t==opt.tier?'go':'ghost')));const d=dayNum(),F=FAMOUS[Math.floor(rng(d*7919)()*FAMOUS.length)];
 const L=el('div',{class:'list'});
 L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Daily run #'+(d-20793)),el('p',{},'Today: '+F.name+' ('+F.p.slice(0,8).map(x=>simplify(x,opt.tier)).join(' ')+'). 20 chords, 3 hearts, same for everyone today.'),el('p',{},tiersOpen().map(t=>TIERS[t].name+' '+(prog.daily[d+'.'+t]!=null?prog.daily[d+'.'+t]+'/20':'–')).join(' · '))),lvl(t=>begin({mode:'daily',tier:t}))));
 L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Speed climb'),el('p',{},'Faster every 4 chords, harder chords every 12. Impossible: altered jazz chords and inversions in every key, from 112 BPM, 2 hearts.'),el('p',{},'Best: '+[...tiersOpen(),4].map(t=>(t==4?'Impossible':TIERS[t].name)+' '+(prog['speed'+(t==4?'X':t)]?prog['speed'+(t==4?'X':t)]+' BPM':'–')).join(' · '))),(()=>{const a=lvl(t=>begin({mode:'speed',tier:t}));a.append(btn('IMPOSSIBLE',()=>begin({mode:'speed',tier:4}),'ghost imp'));return a;})()));
 B.append(L);};

SCR.progress=B=>{$('scrT').textContent='Progress';const D=prog.days||{},today=dayNum(),r=D[today]||{n:0,ok:0},sk=streak();
 const bar=(v,max,lab)=>el('div',{class:'pbar'},el('span',{},lab),el('div',{class:'fr'},el('i',{style:'width:'+(Math.min(1,v/max)*83.33).toFixed(2)+'%'})));
 B.append(el('div',{class:'pstat'},el('div',{},el('b',{},sk?('🔥 '+sk):'0'),el('small',{},'day streak')),el('div',{},el('b',{},String(prog.cpmBest||0)),el('small',{},'best per min')),
  el('div',{},el('b',{},String(Object.values(stats).reduce((a,s)=>a+s[0],0))),el('small',{},'chords right'))));
 B.append(el('div',{class:'lab'},'Today'),bar(r.n,goal(),Math.min(r.n,goal())+' / '+goal()+' chords'+(r.n>=goal()?' ✓ goal reached':'')));
 const days=[];for(let d=today-13;d<=today;d++)days.push([d,D[d]]);const mx=Math.max(goal(),...days.map(x=>x[1]?x[1].n:0));
 const ch=el('div',{class:'pchart'});for(const [d,x] of days){const n=x?x.n:0,acc=x&&x.n?Math.round(x.ok/x.n*100):0;ch.append(el('div',{class:'pcol'+(n>=goal()?' met':''),title:n+' chords · '+acc+'% right'},el('i',{style:'height:'+Math.round(n/mx*100)+'%'}),el('small',{},['S','M','T','W','T','F','S'][new Date((d)*86400000).getUTCDay()])));}
 B.append(el('div',{class:'lab'},'Last 14 days'),ch);
 const all=Object.entries(stats).filter(([k,s])=>s[0]+s[1]>=3).map(([k,s])=>[k,Math.round(s[0]/(s[0]+s[1])*100),s[0]?s[2]/s[0]:0]);
 const weak=all.filter(x=>x[1]<80).sort((a,b)=>a[1]-b[1]).slice(0,6),strong=all.filter(x=>x[1]>=80).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,6);
 const chips=(L)=>el('div',{class:'weak'},...L.map(([k,p])=>el('span',{},k+' '+p+'%')));
 if(all.length){// B-25: only chords really below 80 % count as weak; no weak chords, no heading
  if(weak.length)B.append(el('div',{class:'lab'},'Needs practice'),chips(weak),btn('Drill my weak chords',()=>begin({mode:'practice',world:'free',src:'weak',len:24}),'go'));if(strong.length)B.append(el('div',{class:'lab'},'Your strongest'),chips(strong));}
 else B.append(el('p',{class:'note'},'Play a few runs and your chord stats show up here.'));
 const L=el('div',{class:'list'});for(const n of [1,2,3]){const pc=prog.ch[n]||{},bb=prog.bonus||{};L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Chapter '+n+': '+CHAPTERS[n].title),el('p',{},[0,1,2].map(t_=>TIERS[t_].name+' '+starTxt(pc[t_]&&pc[t_].stars)).join('   ')+'   · bonus '+['clean','fast','boss'].filter(k=>bb[n+k]).length+'/3'))));}
 B.append(el('div',{class:'lab'},'Stars'),L);
 const bg=prog.badges||{},BG=el('div',{class:'badges'});for(const [id,nm,ds] of BADGES)BG.append(el('div',{class:'bdg'+(bg[id]?' got':''),title:ds},el('img',{src:UIK[bg[id]?(id=='master'||id=='allstars'?'medal_gold':id.startsWith('c')||id.startsWith('combo')?'star_big_full':'medal_silver'):'star_big_empty']||'',alt:''}),el('b',{},nm),el('small',{},ds)));
 B.append(el('div',{class:'lab'},'Badges '+Object.keys(bg).length+' / '+BADGES.length),BG);};
SCR.settings=B=>{$('scrT').textContent='Settings';
 B.append(el('div',{class:'lab'},'Difficulty'),seg(tiersOpen().map(i=>[i,TIERS[i].name,TIERS[i].desc]),()=>opt.tier,v=>{opt.tier=v;saveOpt();syncT();},tiersOpen().length>3?'seg3 seg4 tiers':'seg3 tiers'));
 if(!prog.master)B.append(el('p',{class:'note'},'🔒 Master: get 3 stars on any Hard run (story, Hard world or daily) to unlock it. '),btn('Test build: unlock Master now',()=>{prog.master=true;saveProg();badge('master');openScr('settings');}));
 const tv=el('span',{}),sl=el('input',{type:'range',min:'50',max:'140',step:'2'}),auto=el('input',{type:'checkbox'});
 const syncT=()=>{auto.checked=!opt.bpm;sl.disabled=!opt.bpm;sl.value=opt.bpm||TIERS[opt.tier].bpm;tv.textContent=(opt.bpm||TIERS[opt.tier].bpm)+' BPM';};
 sl.oninput=()=>{opt.bpm=+sl.value;saveOpt();syncT();};auto.onchange=()=>{opt.bpm=auto.checked?0:TIERS[opt.tier].bpm;saveOpt();syncT();};
 B.append(el('div',{class:'lab'},'Story tempo'),el('div',{class:'sl'},el('span',{},'Slow'),sl,tv),el('label',{class:'chk'},auto,'Auto: set by the difficulty'));syncT();
 B.append(el('div',{class:'lab'},'How do you play?'),seg([['auto','Auto',NO_MIDI?'mic':'MIDI or mic'],['mic','Mic','real piano'],...(NO_MIDI?[]:[['midi','MIDI','piano']]),['keys','Keys','on screen'],['demo','Demo','just watch']],()=>NO_MIDI&&opt.input=='midi'?'auto':opt.input,v=>{opt.input=v;saveOpt();if(v=='midi')initMidi();},NO_MIDI?'seg seg4':'seg seg5'));
 const mn=el('p',{class:'note midiNote'}),mb=el('button',{class:'ghost midiBtn',type:'button',on:{click:initMidi}},'Connect MIDI piano');B.append(mn,mb);midiStatus();
 {const box=el('div',{class:'item mcbox'}),tx=el('p',{}),res=el('p',{class:'note'}),row=el('div',{class:'row'});box.append(tx,res,row);
  const sync=()=>{row.innerHTML='';const st=mc.state,S=MC_STEPS[mc.i],custom=!!opt.mic,nT=mc.tests.length,nOld=mc.tests.filter(t=>t.old).length,nNow=mc.tests.filter(t=>t.now).length,cp=btn('Copy my mic data',mc.copy);res.textContent=mc.msg;
   if(st=='idle'){tx.textContent=custom?'Mic check done: your piano is tuned in.':'Mic check: the game asks for a few chords and learns your piano and microphone (about 2 minutes).';row.append(btn(custom?'Run it again':'Start mic check',mc.start,'go'));if(custom)row.append(btn('Reset to default',mc.reset),cp);}
   else if(st=='calib')tx.textContent='Getting ready. Please stay quiet for a moment...';
   else if(st=='error'){tx.textContent=micErrText(mc.err);row.append(btn('Back',mc.cancel));}
   else if(st=='wait'){tx.textContent='Step '+(mc.i+1)+' of '+MC_STEPS.length+': '+S[1];row.append(btn('Cancel',mc.cancel));}
   else if(st=='listen')tx.textContent='Listening...';
   else if(st=='quiet')tx.textContent='Step '+(mc.i+1)+' of '+MC_STEPS.length+': '+S[1];
   else if(st=='test'||st=='hear'){tx.textContent='Your piano is tuned in. Now play any chords you like (C, F, G, Am...).';res.textContent=nT?'Recognised: before '+nOld+' of '+nT+', now '+nNow+' of '+nT+'.':mc.msg;row.append(btn('Done',mc.finishTest,'go'));}
   else if(st=='done'){tx.textContent='Done! Your piano is tuned in.';res.textContent=mc.msg||(nT?'Recognised: before '+nOld+' of '+nT+', now '+nNow+' of '+nT+'.':'');row.append(btn('OK',mc.cancel,'go'),cp,btn('Reset to default',mc.reset));}};
  const draw=()=>{sync();row.style.gridTemplateColumns=row.children.length>1?'':'1fr';};mc.render=()=>{if(box.isConnected)draw();};draw();B.append(el('div',{class:'lab'},'Mic check'),box);}
 const hc=el('input',{type:'checkbox'});hc.checked=opt.hints;hc.onchange=()=>{opt.hints=hc.checked;saveOpt();};
 B.append(el('label',{class:'chk'},hc,'Show chord hints (notes under each sign, keys light up)'));
 B.append(el('div',{class:'lab'},'Daily goal'),seg([[20,'20 chords','about 3 min'],[40,'40 chords','about 6 min'],[80,'80 chords','about 12 min']],()=>goal(),v=>{opt.goal=v;saveOpt();hubInfo();}));
 const mu=el('input',{type:'checkbox'});mu.checked=opt.music!==false;mu.onchange=()=>{opt.music=mu.checked;saveOpt();};
 B.append(el('label',{class:'chk'},mu,'Backing music: bass and light drums (always off with the microphone)'));
 for(const [k,name] of [['vol','Volume'],['musicVol','Music volume']]){const sl=el('input',{type:'range',min:'0',max:'100',step:'5','aria-label':name}),tv=el('span',{});
  const sync=()=>{tv.textContent=Math.round(sl.value)+'%';};sl.value=Math.round((opt[k]??1)*100);sync();
  sl.oninput=()=>{opt[k]=+sl.value/100;applyVol();sync();};sl.onchange=saveOpt;   // live while dragging, saved when let go
  B.append(el('div',{class:'lab'},name),el('div',{class:'sl'},el('span',{},'0'),sl,tv));}
 B.append(el('div',{class:'row'},btn('Take the level test',()=>begin({mode:'place'})),btn('Ask my level again',()=>openScr('onb'))));
 B.append(el('div',{class:'row'},btn('Reset progress',()=>{const w=$('rsConf');if(w){w.hidden=false;w.scrollIntoView({block:'nearest'});}})),
  el('div',{class:'warn',id:'rsConf',hidden:'',style:'flex-basis:100%'},el('p',{style:'margin:0 0 8px'},'Delete ALL your stars, records, streak and chord stats on this device? This cannot be undone.'),
   el('div',{class:'row'},btn('Cancel',()=>{$('rsConf').hidden=true;},'go'),btn('Yes, delete everything',()=>{for(const k of ['tavi-ch1-prog','tavi-stats'])localStorage.removeItem(k);location.reload();}))));
 B.append(el('p',{class:'note'},'Tavi '+TAVI_VERSION),el('p',{class:'note'},'Piano sound: Salamander Grand Piano by Alexander Holm (CC BY 3.0).'));};
SCR.onb=B=>{$('scrT').textContent='Welcome!';let t=opt.tier;
 B.append(el('p',{class:'sub'},'How comfortable are you with piano chords? This sets the chords and the tempo. You can change it any time in Settings.'));
 const L=el('div',{class:'list lvls'});
 [['New to chords','I want to learn my first chords, slowly.'],['I know some chords','I can play C, F, G, Am and friends.'],['I play chords well','Bring on 7ths, inversions and speed.']].forEach(([h,p],i)=>L.append(el('button',{class:'card lvl'+(i==1?' hot':''),on:{click:()=>{opt.tier=i;opt.onb=true;saveOpt();toMenu();openScr('story');}}},el('b',{},h),el('small',{},p+' → '+TIERS[i].name))));
 L.append(el('button',{class:'card lvl hot',on:{click:()=>begin({mode:'place'})}},el('b',{},'Not sure? Take the 1-minute test'),el('small',{},'Play 12 chords at your own pace. We pick the level for you.')));
 B.append(L,el('p',{class:'note'},'Tip: a MIDI piano is the most accurate. The microphone works with a real piano in Chrome.'));};
