// Layout check (B-5): visits every HTML screen at phone and desktop sizes and fails when text or elements
// are out of bounds, text touches the border of its button/panel, or the page scrolls sideways.
// Usage: node tests/browser/layout.js        (prints screen, width, selector, problem; exit 1 on any problem)
process.env.TAVI_TEST_TIMEOUT=process.env.TAVI_TEST_TIMEOUT||'600';// 26 screens x 11 sizes plus 6 at Large text (B-1128) take about 4 minutes
require('./guard'); // hard timeout: a hang fails fast and says which step
const path=require('path');
const ios=require('./ios');
// B-32: every menu must fit both ways round on a phone: portrait 320-430 wide, landscape 568x320 to 932x430
const ONLY=(process.env.LAYOUT_ONLY||'').split(',').filter(Boolean);// LAYOUT_ONLY=375x667,320x568 runs just those sizes (quick iteration)
const SIZES0=[[320,568],[375,667],[430,932],[844,390],[667,375],[568,320],[932,430],[1280,720],[768,1024],[1024,768],[1180,820],[960,640]];// B-1028: the iPad sizes too; B-1155: a small browser window
// Playwright's WebKit on Windows has no Web Audio (AudioContext is undefined), so a run can't start there: the screens that need a run are skipped
const SIZES=ONLY.length?SIZES0.filter(([w,h])=>ONLY.includes(w+'x'+h)):SIZES0;
const BIGSIZES0=[[320,568],[375,667],[430,932],[667,375],[844,390],[1280,720]];// B-1128: every screen again with Settings > Text size: Large
const BIGSIZES=ONLY.length?BIGSIZES0.filter(([w,h])=>ONLY.includes(w+'x'+h)):BIGSIZES0;
const NOAUDIO=ios.engine()=='webkit';
const PAD=6,ART=16;// minimum distance between text and the inner (padding-box) edge of its button/panel
const SCREENS=[
  ['welcome (the one question)',()=>__m.openScr('onb')],
  ['menu',()=>__m.toMenu()],
  ['menu (fresh: Start your adventure)',()=>{__m.prog.sc={};__m.prog.told=null;__m.prog.played=false;__m.toMenu();}],
  ['menu (Continue: a long label, today\'s goal)',()=>{__m.prog.played=true;__m.prog.told={1:1};__m.prog.ch={1:{1:{stars:2}},2:{1:{stars:2}},3:{1:{stars:2}},4:{1:{stars:2}},5:{1:{stars:2}},6:{1:{stars:2}}};__m.prog.sc={7:3};const d=Math.floor(Date.now()/86400000);__m.prog.days={[d]:{n:12,ok:10,cpm:5},[d-1]:{n:99,ok:99,cpm:5}};__m.toMenu();}],
  ['menu (Add to home screen card)',()=>{__m.prog.days={1:{n:5,ok:5,cpm:1},2:{n:5,ok:5,cpm:1}};__m.a2hEvt=null;__m.toMenu();const c=document.getElementById('a2h');if(c.hidden){c.hidden=false;document.getElementById('a2hS').textContent='Tap the Share button, then "Add to Home Screen".';c.dataset.k='ios';document.getElementById('a2hGo').hidden=true;}}],
  ['menu (Add to home screen card, Android)',()=>{__m.prog.days={1:{n:5,ok:5,cpm:1},2:{n:5,ok:5,cpm:1}};__m.toMenu();const c=document.getElementById('a2h');c.hidden=false;document.getElementById('a2hS').textContent='It opens like an app, full screen, one tap from your home screen.';c.dataset.k='android';document.getElementById('a2hGo').hidden=false;}],
  ['menu (free-week line and the feedback button)',()=>{__m.toMenu();document.getElementById('fbHome').hidden=false;const t=document.getElementById('trialLine');t.hidden=false;t.textContent='Free Premium ends in 6 d 23 h';}],// B-1155: both show only with the cloud on
  ['story map',()=>__m.openScr('story')],
  ['story map info',()=>{__m.openScr('story');document.querySelector('.jmap .nd:not([disabled])').click();}],
  ['practice',()=>{__m.openScr('practice');document.querySelectorAll('.more').forEach(m=>m.hidden=false);}],
  ['free practice',()=>__m.openScr('free')],
  ['ear training (chord types)',()=>{__m.EAR.ear='guess';__m.EAR.what='types';__m.EAR.types=['maj','min'];__m.openScr('ear');}],// B-1138
  ['ear training (chords in a key, all 7)',()=>{__m.EAR.ear='play';__m.EAR.what='prog';__m.EAR.degs=[1,2,3,4,5,6,7];__m.openScr('ear');}],
  ['challenges (daily, speed)',()=>__m.openScr('chal')],
  ['progress, badges',()=>__m.openScr('progress')],
  ['settings',()=>__m.openScr('settings')],
  ['settings (mic check done)',()=>{__m.opt.mic={thr:.7,gate:.0123};__m.openScr('settings');}],
  ['mic check stage (piano)',async()=>{{const c=new (window.__RawAudioContext||AudioContext)();navigator.mediaDevices.getUserMedia=async()=>c.createMediaStreamDestination().stream;}__m.opt.play='piano';await __m.begin({mode:'micstage',tier:1});__m.mc.i=2;__m.mc.state='wait';__m.mc.msg='That did not sound like F major. Try again.';__m.micHud();}],
  ['mic check stage (guitar, long shape)',async()=>{{const c=new (window.__RawAudioContext||AudioContext)();navigator.mediaDevices.getUserMedia=async()=>c.createMediaStreamDestination().stream;}__m.opt.play='guitar';await __m.begin({mode:'micstage',tier:1});__m.mc.i=0;__m.mc.state='wait';__m.micHud();}],
  ['settings (master)',()=>{__m.prog.master=true;__m.openScr('settings');}],
  ['streak',()=>{__m.toMenu();__m.streakScreen();}],
  ['results',async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});__m.G.score=12345;__m.G.stats={ok:30,miss:1};__m.endPanel('12,345');}],
  ['results (run end)',async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],roots:'all',len:30,bpm:100});__m.G.stats={ok:30,miss:1};__m.G.runMiss={C:3,G:2};__m.runEnd(true);}],// the extra buttons inside the results (Back to practice, Drill my weak chords)
  ['story dialog',()=>{__m.toMenu();__m.story([['s2','Kid','Where am I? Everything is grey and quiet here, and I cannot hear a single note anywhere at all.'],['s5','Metronome','Tick. Tock. Nobody plays out of time in my meadow!']],()=>{});}],
  ['settings over a run',async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],len:30,bpm:100});document.getElementById('bSet').click();}],
  ['settings over a run (restart asked)',async()=>{await __m.begin({mode:'practice',world:'pop',src:'random',quals:['maj'],len:30,bpm:100});document.getElementById('bSet').click();document.querySelector('#scrB .seg3 button[data-v="2"]').click();document.getElementById('bBack').click();}],
  ['pause',()=>{__m.toMenu();document.getElementById('pz').hidden=false;}],
  ['ask: too easy (after stage 1)',async()=>{__m.opt.goal=40;await __m.begin({mode:'story',ch:1,how:'play',stage:0,first:true});__m.levelAsk(()=>{});}],
  ['ask: how much a day',()=>{__m.opt.goal=null;__m.prog.ch={1:{1:{stars:3}}};__m.toMenu();__m.goalAsk();}],
  ['ear training run (every type in the bar)',async()=>{__m.EAR.ear='guess';__m.EAR.what='types';__m.EAR.types=['maj','min','sus4','sus2','dim','aug','7','maj7','m7','m7b5','dim7'];__m.prog.skSeen=__m.dayNum();__m.earStart();await new Promise(r=>{const t=setInterval(()=>{if(!document.getElementById('earBar').hidden){clearInterval(t);r();}},50);});}],
  ['ear training run (degrees)',async()=>{__m.EAR.ear='guess';__m.EAR.what='prog';__m.EAR.degs=[1,2,3,4,5,6,7];__m.prog.skSeen=__m.dayNum();__m.earStart();await new Promise(r=>{const t=setInterval(()=>{if(!document.getElementById('earBar').hidden){clearInterval(t);r();}},50);});}],// last: they leave a run going
];
// B-18: menu details a plain bounds check can't see. Runs in the page on the menu screen: returns [selector, problem] pairs.
function menuExtras(){
  const out=[],r=e=>e.getBoundingClientRect();
  const info=document.getElementById('hubInfo'),sub=document.querySelector('#menu .sub'),logo=document.getElementById('logo'),hot=document.querySelector('#menu .hub .hot');
  for(const kv of info.querySelectorAll('.kv')){const q=r(kv),lh=parseFloat(getComputedStyle(kv).lineHeight)||12;
    if(kv.scrollWidth>kv.clientWidth+1||q.right>r(info).right+1||q.left<r(info).left-1)out.push(['#hubInfo .kv','setting "'+kv.textContent+'" is wider than the line']);
    const rg=document.createRange();rg.selectNodeContents(kv);if(new Set([...rg.getClientRects()].map(x=>Math.round(x.top/4))).size>1)out.push(['#hubInfo .kv','setting "'+kv.textContent+'" wraps']);}
  const above=r(sub).top-r(logo).bottom,below=r(hot).top-r(sub).bottom;
  // B-1119: a short portrait phone (and, B-1126, a sideways phone under 340 px tall) drops the tagline so Continue and the five cards stay on one screen
  if(sub.hidden){if(!/Today/.test(info.textContent))out.push(['#menu .sub','B-1151: tagline hidden from a player who has not started']);}
  else if(getComputedStyle(sub).display=='none'){if(!(innerHeight>innerWidth&&innerHeight<=740||innerWidth>innerHeight&&(innerHeight<=340||innerHeight>520&&innerHeight<=740)))out.push(['#menu .sub','tagline hidden on a screen that has room for it']);}
  else if(getComputedStyle(logo).display!='none'&&!(innerWidth>innerHeight&&innerHeight<=820&&innerWidth>=760||innerWidth>innerHeight&&innerHeight<=520)&&Math.abs(above-below)>6)out.push(['#menu .sub','tagline not centred between logo and Story button (above '+Math.round(above)+'px, below '+Math.round(below)+'px)']);
  const b=hot.querySelector('b'),s0=hot.querySelector('small'),s=s0&&!s0.hidden?s0:null,im=hot.querySelector('img');// B-1119: the wide gold card is Continue (a subtitle: where), or "Start your adventure" / "Story complete"
  const mid=e=>r(e).top+r(e).height/2,bs=r(b).top,ss=s?r(s).bottom:r(b).bottom,cy=(bs+ss)/2;
  if(!/^(Continue|Start your adventure|Story complete)/.test(b.textContent))out.push(['.card.hot','the wide card says "'+b.textContent+'", expected Continue, Start your adventure or Story complete']);
  if(s&&Math.abs(cy-mid(im))>4)out.push(['.card.hot','Continue texts are not centred next to the icon ('+Math.round(cy)+' vs '+Math.round(mid(im))+')']);
  if(s&&Math.abs(r(s).top-r(b).bottom)>8)out.push(['.card.hot','gap between the title and its subtitle is '+Math.round(r(s).top-r(b).bottom)+'px']);
  { const q=r(hot); for(const e of [b,s].filter(Boolean)){const t=r(e); if(t.left<q.left+6||t.right>q.right-6||t.bottom>q.bottom-6)out.push(['.card.hot','"'+e.textContent+'" touches the edge of the Continue button']);} }
  // the home screen has to show every card without scrolling (B-1119: six cards)
  { const pn=document.querySelector('#menu .panel'); if(innerHeight>innerWidth&&pn.scrollHeight>pn.clientHeight+4&&!document.getElementById('a2h').offsetParent)out.push(['#menu .panel','the home screen scrolls ('+pn.scrollHeight+' > '+pn.clientHeight+') in portrait']); }
  // B-1046: in portrait the label of a small card keeps a visible gap above the bottom bevel of the plank art (measured from the outer edge: at least 14 px; 18 until B-1148 evened out the button art)
  if(innerHeight>innerWidth)for(const cd of document.querySelectorAll('#menu .card:not(.hot):not([hidden])')){const bb=cd.querySelector('b');if(bb&&r(cd).bottom-r(bb).bottom<14)out.push(['#menu .card','label "'+bb.textContent+'" is only '+Math.round(r(cd).bottom-r(bb).bottom)+' px above the card bottom (need 14)']);}
  // B-1046: the Test build button in Settings is checked by the general text-fit rules (one line at 320)
  if(/browser will ask/i.test(document.getElementById('menu').textContent))out.push(['#menu','"Your browser will ask" line is still there']);
  if(document.querySelector('#menu .midiBtn,#menu .midiNote,#midiBtn'))out.push(['#menu','B-1013: the MIDI button must be only in Settings']);
  return out;}
// B-19: story map details. Runs in the page on the story map: returns [selector, problem] pairs.
function mapExtras(){
  const out=[],r=e=>e.getBoundingClientRect(),panel=document.querySelector('#scr .panel'),T=document.getElementById('scrT'),bk=document.getElementById('bBack');
  // B-45: the hidden info card takes no space and the scroll hint is one line high
  const inf=document.querySelector('.jinfo[hidden]');if(inf&&r(inf).height>0)out.push(['.jinfo[hidden]','hidden info card is drawn ('+Math.round(r(inf).height)+'px high)']);
  const sh=document.querySelector('.scrHint');if(sh&&!sh.hidden&&r(sh).height>40)out.push(['.scrHint','scroll hint is '+Math.round(r(sh).height)+'px high']);
  // the road is a list of points the page keeps (.jmap._pts, 13 px half width): a label must not sit on it, cover a pin or leave the map
  const M=r(document.querySelector('.jmap')),pts=document.querySelector('.jmap')._pts||[],pins=[...document.querySelectorAll('.jmap .nd,.jmap .here')];
  for(const nd of document.querySelectorAll('.jmap .nd')){const b=nd.querySelector('b'),q=r(b),nm=b.textContent;
    if(pts.some(([x,y])=>{const px=x+M.left,py=y+M.top,dx=Math.max(q.left-px,0,px-q.right),dy=Math.max(q.top-py,0,py-q.bottom);return dx*dx+dy*dy<11*11;}))out.push(['.jmap .nd b','label "'+nm+'" sits on the road']);
    for(const o of pins)if(o!==nd&&(()=>{const p=r(o);return q.left<p.right&&q.right>p.left&&q.top<p.bottom&&q.bottom>p.top;})()){out.push(['.jmap .nd b','label "'+nm+'" covers another pin']);break;}
    if(q.left<M.left||q.right>M.right)out.push(['.jmap .nd b','label "'+nm+'" leaves the map']);}
  for(const w of document.querySelectorAll('.jmap .wb')){const q=r(w);if(q.left<M.left+4||q.right>M.right-4)out.push(['.jmap .wb','world banner "'+w.textContent+'" leaves the map']);if(w.scrollWidth>w.clientWidth+1)out.push(['.jmap .wb','world banner "'+w.textContent+'" is cut off']);}
  if(panel.scrollWidth>panel.clientWidth+1)out.push(['#scr .panel','scrolls sideways ('+panel.scrollWidth+' > '+panel.clientWidth+')']);
  if(!/^Difficulty: \w+$/.test(document.querySelector('#scrB>.note').textContent))out.push(['#scrB .note','info line should show only the difficulty: "'+document.querySelector('#scrB>.note').textContent+'"']);
  const h=document.querySelector('.scrHint');if(panel.scrollHeight-panel.scrollTop>panel.clientHeight+60&&(!h||h.hidden))out.push(['.scrHint','there is more map below but no scroll hint']);
  return out;}
// B-35: on every screen with a Menu/Back button the title sits in the middle of the card, level with the button, and never touches it.
function titleExtras(){
  const out=[],r=e=>e.getBoundingClientRect(),scr=document.getElementById('scr');
  if(scr.hidden||document.getElementById('bBack').hidden)return out;
  const panel=scr.querySelector('.panel'),T=document.getElementById('scrT'),bk=document.getElementById('bBack'),pc=r(panel);
  const rg=document.createRange();rg.selectNodeContents(T);const tr=rg.getBoundingClientRect(),cx=(pc.left+pc.right)/2;
  if(Math.abs((tr.left+tr.right)/2-cx)>4)out.push(['#scrT','title is not centred on the card ('+Math.round((tr.left+tr.right)/2)+' vs '+Math.round(cx)+')']);
  // on a narrow card the title sits on its own line under the button; otherwise it is level with the button and clear of it
  if(tr.top<r(bk).bottom-2){if(Math.abs((tr.top+tr.bottom)/2-(r(bk).top+r(bk).bottom)/2)>5)out.push(['#scrT','title is not level with the Menu button']);
    if(tr.left<r(bk).right+4)out.push(['#scrT','title touches the Menu button']);}
  return out;}
// B-1011: the map's structure for a fresh player, a player who beat chapters 1 to 3, and one who beat everything. Runs in the page.
function mapStructure(state){
  const out=[],r=e=>e.getBoundingClientRect(),n=state=='fresh'?0:state=='mid'?3:7;
  __m.prog.ch={};for(let i=1;i<=n;i++)__m.prog.ch[i]={1:{stars:3,best:1}};__m.prog.gateSeen=n;// B-1034: these gates were seen open already, so no gate animation
  __m.openScr('story');
  const mp=document.querySelector('.jmap'),M=r(mp),wb=[...mp.querySelectorAll('.wb')],gates=[...mp.querySelectorAll('.gate')],cl=mp.querySelector('.mcl'),pins=[...mp.querySelectorAll('.nd')],here=mp.querySelector('.here');
  const bad=m=>out.push(['.jmap',state+': '+m]);
  if(wb.length!=7)bad('shows '+wb.length+' worlds, expected 7');
  if(gates.length!=6)bad('has '+gates.length+' gates, expected 6 (one per world boundary)');
  gates.forEach((g,i)=>{const open=g.classList.contains('open');if(open!=(i<n))bad('gate '+(i+1)+' is '+(open?'open':'closed')+', expected '+(i<n?'open':'closed'));
    const a=r(wb[i]).bottom,b=r(wb[i+1]).top,y=(r(g).top+r(g).bottom)/2;if(!(y>a&&y<b))bad('gate '+(i+1)+' is not between world '+(i+1)+' and world '+(i+2));});
  if(n>=7){if(cl)bad('clouds are still there after everything is beaten');if(!mp.querySelector('.fin.done'))bad('the finish is not marked done');}
  else{if(!cl)bad('no clouds over the worlds not reached');else{const c=r(cl);
    // the first covered world is the one after the first closed gate; everything from there down is under the clouds, the world the player is in is not
    pins.forEach((p,i)=>{const w=(i/4|0),y=(r(p).top+r(p).bottom)/2,under=y>c.top+6;if(under!=(w>n))bad('pin '+(i+1)+' (world '+(w+1)+') is '+(under?'under':'free of')+' the clouds, expected '+(w>n?'under':'free of')+' them');});
    if(c.bottom<M.bottom-8)bad('clouds stop before the end of the map');
    if(mp.querySelectorAll('.pf').length<2)bad('no drifting cloud puffs');}}
  if(!here)bad('no marker for the current position');
  else if(n<7){const h=r(here),p=r(pins[n*4]),hy=(h.top+h.bottom)/2,py=(p.top+p.bottom)/2,dx=Math.abs((h.left+h.right)/2-(p.left+p.right)/2);
    // B-1043: the marker stands right beside the stage-1 pin (level with it, touching distance), never over the pin and never over a banner
    if(dx<20||dx>70||Math.abs(hy-py)>30||h.left<M.left||h.right>M.right)bad('position marker is not beside stage 1 of world '+(n+1)+' (dx '+Math.round(dx)+', dy '+Math.round(hy-py)+')');}
  // B-1043: a banner is clear of the marker and of every gate and finish flag; gates sit on the map and not on the stage pins
  const hit=(a,b,g=0)=>a.left<b.right+g&&a.right>b.left-g&&a.top<b.bottom+g&&a.bottom>b.top-g;
  wb.forEach((w,i)=>{const q=r(w);if(here&&hit(q,r(here)))bad('position marker covers the banner of world '+(i+1));
    gates.forEach((g,j)=>{const gr=r(g.querySelector('img'));if(hit(q,gr))bad('banner of world '+(i+1)+' crosses gate '+(j+1));});
    const f=mp.querySelector('.fin');if(f&&hit(q,r(f)))bad('banner of world '+(i+1)+' crosses the finish');
    pins.forEach((p,k)=>{if(hit(q,r(p)))bad('banner of world '+(i+1)+' covers pin '+(k+1));});});
  // B-1136: a pin and its label stay clear of every gate and the finish (the BOSS label sat under a gate, a 48 px boss pin touched it)
  const ends=[...gates,...mp.querySelectorAll('.fin')];pins.forEach((p,k)=>{const lb=p.querySelector('b');ends.forEach((g,j)=>{const gr=r(g.querySelector('img')||g);if(hit(r(p),gr))bad('pin '+(k+1)+' touches gate/finish '+(j+1));if(lb&&hit(r(lb),gr))bad('label of pin '+(k+1)+' ('+lb.textContent+') is under gate/finish '+(j+1));});});
  // B-1058: a gate's opening sits on the road where it crosses into the next world: its centre is level with the boundary (a bit above it) and the road runs through the opening
  const roadX=y=>mp.clientWidth*(.5+.25*Math.sin(y*6.2832/260));// MAP.AMP and MAP.PER of 90-menus.js
  gates.forEach((g,j)=>{const q=r(g),ox=M.left+mp.clientLeft,oy=M.top+mp.clientTop,cy=q.top+q.height/2-oy,cxp=q.left+q.width/2-ox,bound=24+424*(j+1),open=cy+27;
    if(!(cy<bound&&cy>bound-40))bad('gate '+(j+1)+' centre is '+Math.round(bound-cy)+' px above the world boundary (wanted 1 to 40)');
    if(Math.abs(open-bound)>20)bad('gate '+(j+1)+' opening is '+Math.round(open-bound)+' px from the boundary');
    if(Math.abs(cxp-roadX(open))>8)bad('gate '+(j+1)+' is '+Math.round(cxp-roadX(open))+' px off the road (gate x '+Math.round(cxp)+', road x '+Math.round(roadX(open))+')');});
  // B-1069: every planned instrument got a spot (none dropped on a narrow map)
  if((mp._miss||[]).length)bad('instruments without a spot: '+mp._miss.join(', '));
  if(mp.querySelectorAll('.mtap').length<20)bad('only '+mp.querySelectorAll('.mtap').length+' tappable instruments on the map');
  gates.forEach((g,j)=>{const gi=r(g.querySelector('img')),gr={left:gi.left,right:gi.right,top:gi.top+4,bottom:gi.bottom};pins.forEach((p,k)=>{const pi=p.querySelector('img');if(pi&&hit(gr,r(pi)))bad('gate '+(j+1)+' covers pin '+(k+1));});});
  return out;}
// runs in the page: returns a list of [selector, problem]
function inspect(PAD,ART){
  const out=[];
  const vis=e=>{if(!e.getClientRects().length)return false;for(let x=e;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(x.hidden||s.display=='none'||s.visibility=='hidden')return false;}return true;};
  const name=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else if(e.classList.length)s+='.'+[...e.classList].join('.');const t=(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,24);return s+(t?' "'+t+'"':'');};
  const BOX='button,.panel,.item,.tile,.warn,.res,.pstat>div,.bdg,.jinfo,.cap,.who,.weak span,.crow,.crow .vd,.chipb';
  const SCROLLERS=new Set(['panel','ov']);
  const inner=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),bw=p=>parseFloat(s['border'+p+'Width'])||0;return {l:r.left+bw('Left'),r:r.right-bw('Right'),t:r.top+bw('Top'),b:r.bottom-bw('Bottom')};};
  const seen=new Set(),add=(e,m)=>{const k=name(e)+m;if(!seen.has(k)){seen.add(k);out.push([name(e),m]);}};
  const ov=[...document.querySelectorAll('.ov')].filter(vis).slice(-1);// only the topmost overlay is what the player sees
  if(document.documentElement.scrollWidth>innerWidth+1||document.body.scrollWidth>innerWidth+1)out.push(['page','scrolls sideways ('+document.documentElement.scrollWidth+' > '+innerWidth+')']);
  // B-1062: kit buttons (9-slice art) keep a natural size: never wider than 460 px or more than 7.5 times their height (seg rows and map pins are other things)
  for(const e of document.querySelectorAll('button')){if(!vis(e)||e.closest('.seg,.seg3,.chips,.jmap,#btns,.mc,#kb'))continue;if(getComputedStyle(e).borderImageSource=='none')continue;
    const q=e.getBoundingClientRect();if(q.width>460||q.width/q.height>7.5)out.push([name(e),'kit button is stretched ('+Math.round(q.width)+'x'+Math.round(q.height)+' px, max 460 wide and 7.5:1)']);}
  for(const o of ov){
    const all=[o,...o.querySelectorAll('*')].filter(e=>vis(e)&&!['CANVAS','IMG','INPUT','svg'].includes(e.tagName)||(e.tagName=='IMG'&&vis(e)));
    for(const e of all){
      const r=e.getBoundingClientRect(),cs=getComputedStyle(e);
      if(e!==o&&!e.closest('.jwrap')&&(r.left<-1||r.right>innerWidth+1))add(e,'sticks out of the screen sideways');
      if(cs.display=='inline'||e.tagName=='IMG'||e.closest('.jmap'))continue;
      const ownText=[...e.childNodes].some(c=>c.nodeType==3&&c.textContent.trim());if(!ownText&&!e.matches(BOX))continue;// containers are explained by their children
      const sw=e.scrollWidth>e.clientWidth+1,sh=e.scrollHeight>e.clientHeight+1;
      if(e.clientWidth&&sw)add(e,'text overflows its box horizontally (scrollWidth '+e.scrollWidth+' > '+e.clientWidth+')');
      if(e.clientHeight&&sh&&![...e.classList].some(c=>SCROLLERS.has(c))&&e.id!='scrB'&&e.id!='sCap'&&!e.matches('.jmap.long'))add(e,'text overflows its box vertically (scrollHeight '+e.scrollHeight+' > '+e.clientHeight+')');
            // children must stay inside the padding box of their button/panel
      if(e!==o&&!e.matches('.panel')){const box=e.parentElement&&e.parentElement.closest(BOX);
        if(box&&box!==e&&cs.position!='absolute'&&ov.some(x=>x.contains(box))){const b=inner(box),horizOnly=box.matches('.panel,.ov');
          if(r.left<b.l-1||r.right>b.r+1||(!horizOnly&&(r.top<b.t-1||r.bottom>b.b+1)))add(e,'sticks out of '+name(box));}}
    }
    // squeezed columns: a text block of 3+ lines with under 2 words per line, or whose lines use under 40% of the box width
    for(const e of all){
      if(e.closest('.jmap')||!e.parentElement||e.children.length)continue;// leaf text blocks only
      const tn=[...e.childNodes].filter(c=>c.nodeType==3&&c.textContent.trim());if(!tn.length)continue;
      const rg=document.createRange();rg.selectNodeContents(e);const rows=new Set([...rg.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top/3)));
      const words=e.textContent.trim().split(/\s+/).length,box=e.closest(BOX)||e.parentElement,bw=inner(box),avail=box.matches('.panel')?Math.min(bw.r-bw.l,e.getBoundingClientRect().width):bw.r-bw.l,widest=Math.max(...[...rg.getClientRects()].map(q=>q.width));
      if(rows.size>=3&&(words/rows.size<2||widest<avail*.4))add(e,'text squeezed into a narrow column ('+rows.size+' lines, '+words+' words, widest line '+Math.round(widest)+' of '+Math.round(avail)+' px)');
    }
    // text must keep PAD px from the inner edge of its button/panel
    const w=document.createTreeWalker(o,NodeFilter.SHOW_TEXT);
    for(let n;n=w.nextNode();){
      if(!n.textContent.trim()||!n.parentElement||!vis(n.parentElement))continue;
      const box=n.parentElement.closest(BOX);if(!box||box.closest('.jmap'))continue;
      const rg=document.createRange();rg.selectNodeContents(n);const rs=[...rg.getClientRects()].filter(q=>q.width>0);if(!rs.length)continue;
      const b=inner(box),panel=box.matches('.panel');
      const l=Math.min(...rs.map(q=>q.left)),r=Math.max(...rs.map(q=>q.right)),t=Math.min(...rs.map(q=>q.top)),bt=Math.max(...rs.map(q=>q.bottom));
      const bt_=bt,dl=l-b.l,dr=b.r-r,dt=t-b.t,db=b.b-bt;
      // 9-slice buttons: the corner ornaments reach well inside the border, so wide buttons need ART px more on the left and right
      const art=box.matches('button')&&getComputedStyle(box).borderImageSource!='none'&&box.getBoundingClientRect().width>=160?ART:0,PX=PAD+art;
      const bad=[];if(dl<PX-.5)bad.push('left '+dl.toFixed(1)+(art?', art needs '+PX:''));if(dr<PX-.5)bad.push('right '+dr.toFixed(1)+(art?', art needs '+PX:''));
      if(!panel&&dt<PAD-.5)bad.push('top '+dt.toFixed(1));if(!panel&&db<PAD-.5)bad.push('bottom '+db.toFixed(1));
      // plank art (btn_*_normal.png, 96x30 px after build.py evens it out, slice 5 stretched into the border width): measured insets of the corner ornaments and the bottom bevel
      if(box.matches('.lvl')){const R=box.getBoundingClientRect(),bw=parseFloat(getComputedStyle(box).borderLeftWidth),cw=R.width-2*bw,chh=R.height-2*bw,CLR=8;
        const bb=bt_,lx=bw+7/86*cw+CLR,tp=bw+3/20*chh+CLR,bt=tp;
        if(l-R.left<lx-.5)bad.push('left '+(l-R.left).toFixed(1)+' < ornament '+lx.toFixed(0));
        if(R.right-r<lx-.5)bad.push('right '+(R.right-r).toFixed(1)+' < ornament '+lx.toFixed(0));
        if(t-R.top<tp-.5)bad.push('top '+(t-R.top).toFixed(1)+' < '+tp.toFixed(0));
        if(R.bottom-bb<bt-.5)bad.push('bottom '+(R.bottom-bb).toFixed(1)+' < bevel '+bt.toFixed(0));}
      if(box.matches('#fbHome,#trialLine'))bad.length=0;// B-1155: small side buttons by design: onArt.js keeps their text off the frame
      if(bad.length)add(n.parentElement,'text too close to the edge of '+name(box)+' ('+bad.join(', ')+' px)');
    }
  }
  return out;
}
// B-1124, B-1125, B-1126: every visible text of the topmost screen. Runs in the page: returns [selector, problem] pairs.
//  - size: nothing the player reads under 12 px
//  - grid: a pixel font only at a size where its font pixel is a whole or half CSS px (Press Start 2P and Silkscreen: 1/8 em per font pixel, so sizes in steps of 4; Pixelify Sans: ~11.3 px per em, so 12, 17, 22.6, 28.3, 34...)
//  - only the three game fonts are used (no browser fallback font on a visible text)
//  - no all-caps text longer than 20 characters (Silkscreen has capitals only; text-transform too)
//  - contrast: text colour against the colour under it (kit art: parchment, wood, gold or the dialog board) at least 4.5:1 (3:1 for text of 24 px and more)
function typeExtras(){
  const out=[],PARCH=[213,172,109],WOOD=[169,95,45],GOLD=[225,157,47],BOARD=[236,214,160],DARK=[26,16,32];
  const vis=e=>{if(!e.getClientRects().length)return false;for(let x=e;x&&x!==document.body;x=x.parentElement){const s=getComputedStyle(x);if(x.hidden||s.display=='none'||s.visibility=='hidden')return false;}return true;};
  const name=e=>{let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;else if(e.classList.length)s+='.'+[...e.classList].join('.');return s+' "'+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,22)+'"';};
  const rgb=c=>{const m=c.match(/[\d.]+/g).map(Number);return {c:m.slice(0,3),a:m.length>3?m[3]:1};};
  const mix=(f,b,a)=>f.map((v,i)=>v*a+b[i]*(1-a));
  const lum=c=>{const l=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*l[0]+.7152*l[1]+.0722*l[2];};
  const under=e=>{// the colour behind e: translucent backgrounds stack on what is below; kit art (border-image) counts as its main colour
    const chain=[];let base=null;
    for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x),bg=rgb(s.backgroundColor);
      if(bg.a>0)chain.push(bg);if(bg.a>=1){base=bg.c;break;}
      if(s.borderImageSource!='none'&&x.tagName!='HTML'){const pressed=x.getAttribute('aria-pressed')=='true'||x.matches('.go,.hot,.who,.trialLink,.bestWrap>button');
        base=x.matches('.cap')?BOARD:x.matches('.panel')?PARCH:pressed?GOLD:WOOD;break;}
      if(x.matches('#story .cap')){base=BOARD;break;}
      if(x.matches('.ov:not(#scr):not(#menu)>.panel')){base=PARCH;break;}}
    if(!base){const ov=e.closest('.ov');base=ov&&ov.matches('#scr,#menu,#pz,#over,#ask,.askp')||e.closest('.panel')?PARCH:DARK;}
    for(let i=chain.length-1;i>=0;i--)base=mix(chain[i].c,base,chain[i].a);return base;};
  const ov=[...document.querySelectorAll('.ov,#toast,#coach,#snd,#mcHud')].filter(vis).slice(-3);
  const roots=ov.length?ov:[document.body];const seen=new Set();
  for(const o of roots){const w=document.createTreeWalker(o,NodeFilter.SHOW_TEXT);
    for(let n;n=w.nextNode();){const t=n.textContent.trim();if(!t||!n.parentElement||!vis(n.parentElement))continue;
      const e=n.parentElement;if(e.closest('canvas,.jmap .nd img,.legalHide')||e.disabled||e.closest('[disabled]'))continue;
      const rg=document.createRange();rg.selectNodeContents(n);if(![...rg.getClientRects()].some(q=>q.width>1&&q.height>1))continue;
      const cs=getComputedStyle(e),size=parseFloat(cs.fontSize),fam=cs.fontFamily.split(',')[0].replace(/["']/g,'').trim(),key=name(e)+size+fam;if(seen.has(key))continue;seen.add(key);
      const px=/Press Start/.test(fam)||/Silkscreen/.test(fam),pf=/Pixelify/.test(fam);
      if(size<11.95&&!/^[\u2713\u25B2\u25BC=\-]$/.test(t))out.push([name(e),'text is '+size+' px, under 12']);
      if(!px&&!pf)out.push([name(e),'font "'+fam+'" is not one of the three game fonts']);
      else if(px&&Math.abs(size/4-Math.round(size/4))*4>.05)out.push([name(e),fam+' at '+size+' px is off its 8 px grid (use steps of 4)']);
      else if(pf){const u=size*.0885,k=u/.5;if(Math.abs(k-Math.round(k))*.5>.07)out.push([name(e),'Pixelify Sans at '+size+' px is off its grid (11.3 px per em: 12, 17, 22.6, 28.3, 34)']);}
      if(t.length>20&&(/Silkscreen/.test(fam)||cs.textTransform=='uppercase')&&!e.matches('input'))out.push([name(e),'all-caps text of '+t.length+' characters (caps only for short labels)']);
      const bg=under(e),fg=rgb(cs.color);let op=1;for(let x=e;x;x=x.parentElement)op*=parseFloat(getComputedStyle(x).opacity);
      const col=mix(fg.c,bg,fg.a*op),ratio=(lum(col)+.05>lum(bg)+.05?lum(col)+.05:lum(bg)+.05)/(lum(col)+.05>lum(bg)+.05?lum(bg)+.05:lum(col)+.05),need=size>=24?3:4.5;
      if(ratio<need)out.push([name(e),'contrast '+ratio.toFixed(1)+':1 on the panel (need '+need+')']);}}
  return out;}
(async()=>{
  const PAGEURL=await ios.url();
  const b=await ios.launch(); // ENGINE=webkit: the Safari engine (text fit differs from Chromium)
  const bad=[],errs=[];
  for(const big of [false,true])for(const [w,h] of (big?BIGSIZES:SIZES)){
    const ctx=await b.newContext(w<=844?ios.device({width:w,height:h}):{viewport:{width:w,height:h}});
    const SZ=w+'x'+h+(big?' large':'');
    await ctx.addInitScript(big=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'demo',tier:1,onb:true,tips:{off:1},big}));localStorage.setItem('tavi-sk','1');},big);
    const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.goto(PAGEURL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(500);
    for(const [nm,fn] of SCREENS){if(NOAUDIO&&(nm.startsWith('results')||nm.startsWith('settings over a run')||nm.startsWith('mic check stage')))continue;
      try{await p.evaluate(fn);await p.waitForTimeout(250);
        for(const [sel,msg] of await p.evaluate('('+inspect.toString()+')('+PAD+','+ART+')'))bad.push([nm,SZ,sel,msg]);
        for(const [sel,msg] of await p.evaluate('('+titleExtras.toString()+')()'))bad.push([nm,SZ,sel,msg]);
        for(const [sel,msg] of await p.evaluate('('+typeExtras.toString()+')()'))bad.push([nm,SZ,sel,msg]);// B-1124/B-1125/B-1126: type scale, size, contrast
        for(const [sel,msg] of await p.evaluate('('+require('./centre').toString()+')()'))bad.push([nm,SZ,sel,msg]);// B-1148: text in the middle of its button
        for(const [sel,msg] of await p.evaluate('('+require('./onArt').toString()+')()'))bad.push([nm,SZ,sel,msg]);// B-1155: text clear of the button art
        if(nm=='story map')for(const [sel,msg] of await p.evaluate('('+mapExtras.toString()+')()'))bad.push([nm,SZ,sel,msg]);
        if(nm.startsWith('results'))for(const m of await p.evaluate(()=>{const B=document.getElementById('oBd').getBoundingClientRect();return [...document.querySelectorAll('#oBd *')].filter(e=>e.getClientRects().length).filter(e=>{const r=e.getBoundingClientRect();return r.top<B.top-1||r.bottom>B.bottom+1;}).map(e=>e.tagName+' "'+e.textContent.slice(0,24)+'"');}))bad.push([nm,SZ,'#oBd',m+' sticks out of the results board']);// B-1155
        if(nm.startsWith('results')){const rb=await p.evaluate(()=>['bRetry','bMenu'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return Math.round(r.width);}));// B-1028: the results buttons keep their normal size
          if(rb.some(x=>x>300))bad.push([nm,SZ,'#bRetry,#bMenu','results buttons stretch ('+rb.join(' / ')+' px wide, max 300)']);
          const xb=await p.evaluate(()=>[...document.querySelectorAll('#oX>button')].map(b=>Math.round(b.getBoundingClientRect().width)));// the extra buttons inside the results panel
          if(xb.some(x=>x>300))bad.push([nm,SZ,'#oX>button','results extra buttons stretch ('+xb.join(' / ')+' px wide, max 300)']);}
        if(nm=='menu'&&!big)for(const [sel,msg] of await p.evaluate('('+menuExtras.toString()+')()'))bad.push([nm,SZ,sel,msg]);}
      catch(e){bad.push([nm,SZ,'-','test error: '+String(e).split('\n')[0]]);}
    }
    if(!big)for(const st of ['fresh','mid','all']){
      try{await p.evaluate('('+mapStructure.toString()+')("'+st+'")').then(a=>a.forEach(([s,m])=>bad.push(['story map structure',SZ,s,m])));
        if(st=='mid'){await p.waitForTimeout(400);const v=await p.evaluate(()=>{const pn=document.querySelector('#scr .panel').getBoundingClientRect(),m=document.querySelector('.jmap .here').getBoundingClientRect();return m.top>=pn.top&&m.bottom<=pn.bottom;});if(!v)bad.push(['story map structure',SZ,'.jmap .here','position marker is not scrolled into view on open']);}
        if(st=='all'){const dx=await p.evaluate(()=>{const pn=document.querySelector('#scr .panel');return pn.scrollWidth-pn.clientWidth;});if(dx>1)bad.push(['story map structure',SZ,'#scr .panel','scrolls sideways with everything beaten']);}}
      catch(e){bad.push(['story map structure',SZ,'-','test error: '+String(e).split('\n')[0]]);}}
    await p.evaluate(()=>{__m.prog.ch={};__m.toMenu();});
    await ctx.close();
  }
  // B-15/B-32: on phones menus work both ways round with no prompt; a run needs landscape: held upright it shows the rotate screen (and pauses). Desktop and tablets never see it.
  const PH=[[320,568],[375,667],[430,932]],TAB=[[1024,768],[768,1024],[1280,720]],fs=require('fs');
  fs.mkdirSync(path.resolve(__dirname,'..','..','screens'),{recursive:true});
  const rotState=p=>p.evaluate(()=>{const r=document.getElementById('rot'),c=getComputedStyle(r),b=r.getBoundingClientRect();return {show:c.display!='none',want:r.dataset.want,paused:!!__m.G.paused,full:b.width>=innerWidth-1&&b.height>=innerHeight-1,fit:r.scrollWidth<=r.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1};});
  if(!NOAUDIO)for(const [w,h,phone] of [...PH.map(x=>[...x,true]),...TAB.map(x=>[...x,false])]){
    const ctx=await b.newContext(phone||w<1200?ios.device({width:w,height:h}):{viewport:{width:w,height:h}});
    await ctx.addInitScript(()=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'demo',tier:1,onb:true,tips:{off:1}}));localStorage.setItem('tavi-sk','1');});
    const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.goto(PAGEURL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});await p.waitForTimeout(400);
    const chk=async(label,exp)=>{await p.waitForTimeout(300);const st=await rotState(p);
      for(const k in exp)if(st[k]!==exp[k])bad.push(['rotate: '+label,w+'x'+h,k,'expected '+exp[k]+', got '+st[k]]);
      if(st.show&&(!st.full||!st.fit))bad.push(['rotate: '+label,w+'x'+h,'-','rotate screen does not fill the screen or overflows']);return st;};
    const shot=n=>p.screenshot({path:path.resolve(__dirname,'..','..','screens','rot-'+n+'-'+w+'x'+h+'.png')});
    const L=[Math.max(w,h),Math.min(w,h)],P=[Math.min(w,h),Math.max(w,h)];
    await p.evaluate(()=>__m.toMenu());
    await p.setViewportSize({width:P[0],height:P[1]});await chk('menu in portrait',{show:false});
    await p.setViewportSize({width:L[0],height:L[1]});await chk('menu in landscape',{show:false});if(phone)await shot('menu-landscape');
    await p.setViewportSize({width:P[0],height:P[1]});
    await p.evaluate(()=>{__m.begin({mode:'place'});});await p.waitForTimeout(1200);
    await chk('run in portrait',phone?{show:true,want:'landscape',paused:true}:{show:false});if(phone)await shot('run-portrait');
    await p.setViewportSize({width:L[0],height:L[1]});await chk('run turned to landscape',{show:false,paused:false});
    await p.setViewportSize({width:P[0],height:P[1]});await chk('run back in portrait',phone?{show:true,paused:true}:{show:false});
    await p.evaluate(()=>__m.toMenu());await chk('menu after leaving the run',{show:false,paused:false});
    await ctx.close();
  }
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(bad.length){console.log('LAYOUT PROBLEMS ('+bad.length+'):');for(const r of bad)console.log('  ['+r[0]+'] '+r[1]+'  '+r[2]+'  -> '+r[3]);process.exit(1);}
  console.log('layout ok: '+SCREENS.length+' screens x '+SIZES.length+' sizes (and '+BIGSIZES.length+' with Text size: Large), '+(NOAUDIO?'rotate screen skipped (no Web Audio in this WebKit)':'rotate screen on '+(PH.length+TAB.length)+' sizes'));if(errs.length)process.exit(1);
})();
