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
 const pairs=[...(sk?[['🔥 Streak',sk+(sk==1?' day':' days')]]:[]),['Difficulty',TIERS[opt.tier].name]];// B-1023: only the streak and the difficulty
 h.innerHTML='';for(const [k,v] of pairs)h.append(el('span',{class:'kv'},el('i',{},k+': '),el('b',{},v)));}
const SCR={},LAND_Q='(orientation:landscape) and (max-height:520px)';// a phone held sideways (or any short, wide window): B-32 layouts
const TAVI_VERSION='/*VERSION*/';$('ver').textContent=TAVI_VERSION;// written by build.py: round version + short commit (B-26)
function openScr(k){if(k!='settings')mc.leave();$('menu').hidden=true;$('scr').hidden=false;$('warn').hidden=true;const B=$('scrB');B.innerHTML='';$('bBack').hidden=k=='onb'&&!opt.onb;const backTo={free:'practice',onb:'settings'}[k];$('bBack').textContent=backTo?'‹ Back':'‹ Menu';$('bBack').onclick=()=>backTo?openScr(backTo):toMenu();if(setOver&&k=='settings'){$('bBack').textContent='‹ Back';$('bBack').onclick=closeSettingsOver;}$('scr').querySelector('.panel').scrollTop=0;SCR[k](B);coachScreen(k);}// reset the scroll first, so a screen can scroll itself (the story map scrolls to the player)
document.querySelectorAll('#menu [data-go]').forEach(b=>b.onclick=()=>{ensureAudio();openScr(b.dataset.go);});
const starTxt=n=>'★'.repeat(n||0)+'☆'.repeat(3-(n||0));
// ---------- story map (B-1011): a winding road through the 7 worlds, painted in code ----------
// Layout in CSS px: world i spans MAP.TOP+i*SEC .. +SEC; its banner sits just under the gate, then 4 pins (3 stages + boss); the gate to the next world is on the boundary.
const MAP={PS:3,SEC:380,TOP:24,PIN0:140,PIN:56,BAN:44,AMP:.25,PER:260,PATHR:13,GATE:[128,80]};
const mulb=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// g ground [base,dark,light] · p road [fill,edge,speck] · st stone [light,dark,carving] · rl record label · tr tree colours · bf butterfly [wing,note] · gl gate flag
const MAPW=[
 {id:'meadow',g:['#6fbf4a','#5aa63c','#92d65f'],p:['#ead59c','#b8975a','#fff0c0'],st:['#b9b4aa','#8d877c','#4a4640'],rl:'#e0563a',tr:['#2f7d32','#3f9e3f','#69c85a'],bf:['#ffd56b','#ff7aa8'],drum:'#e0563a'},
 {id:'forest',g:['#2c6b57','#225649','#3a8a6c'],p:['#8a7560','#5e4c3c','#b09a80'],st:['#8fa59c','#62786f','#2c3d37'],rl:'#35b5a0',tr:['#17503f','#216a52','#2f8a6a'],bf:['#9ff0ff','#7be08a'],drum:'#2f8a9a'},
 {id:'peaks',g:['#b9b4c8','#9a94ae','#dcd8e8'],p:['#8b84a0','#615a78','#b0a9c4'],st:['#d6d2e2','#a29cb8','#555069'],rl:'#8d7fd6',tr:['#4d6b6a','#5f8a84','#eef4f8'],bf:['#ffd6f0','#b98aff'],drum:'#8d7fd6'},
 {id:'city',g:['#3b4468','#2f3757','#4e5a85'],p:['#9096ac','#5b6178','#b9bdd0'],st:['#8f95ad','#5f6580','#ffd56b'],rl:'#ffc23d',tr:['#2a2f48','#3b4468','#ffd56b'],bf:['#ffe58a','#ff9fd0'],drum:'#ffc23d'},
 {id:'swamp',g:['#4b6a3a','#3a552d','#5f8248'],p:['#7b6446','#4f3f2a','#9d8560'],st:['#8c9a86','#617060','#2c3a2c'],rl:'#9be05a',tr:['#3a3326','#52452f','#7a9a52'],bf:['#c8ff7a','#7be08a'],drum:'#7a9a52'},
 {id:'isles',g:['#2f78b8','#2866a0','#58a0dc'],p:['#d8b878','#9c7e46','#f2dca0'],st:['#b8d4e4','#82a4c0','#35587a'],rl:'#ff9fd0',tr:['#58d0e0','#8ae8f0','#e8ffff'],bf:['#bff3ff','#ff9fd0'],drum:'#ff9fd0'},
 {id:'volcano',g:['#3b2020','#2b1616','#5a2e28'],p:['#6b4a40','#3c2620','#94675a'],st:['#7a6a68','#4a3e3c','#ff8a2a'],rl:'#ff7a1a',tr:['#1c1210','#6a3a2a','#ff8a2a'],bf:['#ffb04a','#ff5a2a'],drum:'#ff7a1a'}];
const OUTL='#2b1a12';
function mapDisc(c,cx,cy,r,col){c.fillStyle=col;for(let j=-Math.floor(r);j<=Math.floor(r);j++){const w=Math.floor(Math.sqrt(r*r-j*j)+.5);c.fillRect(Math.round(cx-w),Math.round(cy+j),w*2+1,1);}}
function mapBlit(c,rows,pal,x,y,out=OUTL){if(out){c.fillStyle=out;rows.forEach((r,j)=>{for(let i=0;i<r.length;i++)if(r[i]!='.')for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])c.fillRect(x+i+dx,y+j+dy,1,1);});}
 rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const ch=r[i];if(ch!='.'&&pal[ch]){c.fillStyle=pal[ch];c.fillRect(x+i,y+j,1,1);}}});}
const mapPx=(c,col,pts)=>{c.fillStyle=col;for(const [x,y,w=1,h=1] of pts)c.fillRect(x,y,w,h);};
// small pixel sprites: each draws with its top-left at (x,y) in art pixels; w,h are its size; bell = where a hanging bell attaches
const MAPI={
 nstone:{w:9,h:8,f(c,x,y,P){mapBlit(c,['..LLLLL..','.LLLLLLL.','LLLLCCLLD','LLLLCLCLD','LLLLCLLLD','LLCCCLLDD','LLCCLLDDD','DDDDDDDDD'],{L:P.st[0],D:P.st[1],C:P.st[2]},x,y);}},
 nstone2:{w:10,h:8,f(c,x,y,P){mapBlit(c,['..LLLLLL..','.LLLLLLLL.','LLCCCCCLLD','LLCLLLCLLD','LLCLLLCLDD','LCCLLCCLDD','LCCLLCCDDD','DDDDDDDDDD'],{L:P.st[0],D:P.st[1],C:P.st[2]},x,y);}},
 drum:{w:9,h:9,f(c,x,y,P){mapBlit(c,['..WWWWW..','.WWWWWWW.','WWWWWWWWW','RWRWRWRWR','RRWRWRWRR','RWRWRWRWR','RRRRRRRRR','.WWWWWWW.','..WWWWW..'],{W:'#fff4dc',R:P.drum},x,y);mapPx(c,'#b5651d',[[x+7,y-2,1,3],[x+8,y-3,1,1]]);}},
 trumpet:{w:14,h:5,f(c,x,y){mapBlit(c,['....k.k.k...GG','....G.G.G..GGG','mmGGGGGGGGGGGG','..gggggggg.GGG','...........GG.'],{G:'#ffc23d',g:'#c98a1a',k:'#7a4a10',m:'#fff4dc'},x,y);mapPx(c,'#fff4dc',[[x+3,y+2,3,1]]);}},
 guitar:{w:8,h:15,f(c,x,y){mapBlit(c,['...HH...','...NN...','...NN...','...NN...','...NN...','...NN...','..BBBB..','.BBBBBB.','.BBddBB.','..BBBB..','.BBBBBB.','BBBBBBBB','BBBBBBBB','.BBBBBB.','..BBBB..'],{H:'#2b1a12',N:'#5a3a1a',B:'#c47a35',d:'#2b1a12'},x,y);mapPx(c,'#e8a860',[[x+1,y+11,2,1]]);}},
 cello:{w:9,h:21,f(c,x,y){mapBlit(c,['...SS....','..SSS....','...N.....','...N.....','...N.....','...N.....','...N.....','..BBBB...','.BBBBBB..','..BBBB...','.BBBBBBB.','BBBBBBBBB','BBBfBfBBB','BBBfBfBBB','BBBBBBBBB','.BBBBBBB.','..BBTBB..','...gTg...','...ggg...','.g.ggg.g.','.gggggggg'],{S:'#7a3f12',N:'#2b1a12',B:'#b0602a',f:'#2b1a12',T:'#e8d49a',g:'#4f8a2c'},x,y);mapPx(c,'#e08c4a',[[x+2,y+11,2,1],[x+2,y+12,1,2]]);}},
 rec3:{w:28,h:13,f(c,x,y,P){for(const [dx,dy] of [[0,4],[10,0],[19,5]]){const X=x+dx+4.5,Y=y+dy+4.5;mapDisc(c,X,Y,4.6,OUTL);mapDisc(c,X,Y,4,'#1a1a22');mapDisc(c,X,Y,3,'#2e2e3a');mapDisc(c,X,Y,2,P.rl);mapPx(c,'#6a6a82',[[x+dx+1,y+dy+3],[x+dx+2,y+dy+2]]);mapPx(c,'#fff4dc',[[x+dx+4,y+dy+4]]);}}},
 round:{w:14,h:18,bell:[10,13],f(c,x,y,P){c.fillStyle=OUTL;c.fillRect(x+5,y+12,4,6);c.fillStyle='#6b3f20';c.fillRect(x+6,y+12,2,6);mapDisc(c,x+7,y+7,7,OUTL);mapDisc(c,x+7,y+7,6,P.tr[0]);mapDisc(c,x+6,y+6,4.6,P.tr[1]);mapDisc(c,x+5,y+4.5,2.4,P.tr[2]);mapPx(c,'#ff6b4a',[[x+10,y+8],[x+3,y+9],[x+8,y+3]]);}},
 pine:{w:11,h:20,bell:[8,11],f(c,x,y,P){c.fillStyle=OUTL;c.fillRect(x+4,y+16,3,4);c.fillStyle='#5a3418';c.fillRect(x+5,y+16,1,4);
  [[0,2,3],[4,3,5],[8,4,6]].forEach(([ty,hw,k],i)=>{for(let r=0;r<=k;r++){const w=Math.round(1+r*(hw/k));c.fillStyle=OUTL;c.fillRect(x+5-w-0,y+ty+r,w*2+1,1);}for(let r=0;r<=k;r++){const w=Math.round(1+r*(hw/k))-1;if(w>=0){c.fillStyle=P.tr[i==0?2:i==1?1:0];c.fillRect(x+5-w,y+ty+r,w*2+1,1);}}});
  mapPx(c,P.tr[2],[[x+3,y+8],[x+2,y+12]]);}},
 dead:{w:14,h:19,bell:[11,8],f(c,x,y,P){mapBlit(c,['.........N....','..N.....NN....','..NN...NN.....','...NN.NN...NN.','....NNNN..NN..','.....NNN.NN...','.....NNNNN....','......NNN.....','......NNN.....','......NNN.....','......NNN.....','.....NNNN.....','.....NNNN.....','....NNNNNN....','..ggNNNNNgg...','.gggg....ggg..'],{N:P.tr[1],g:P.tr[2]},x,y+3);}},
 crystal:{w:12,h:18,bell:[9,11],f(c,x,y,P){mapBlit(c,['.....CC.....','....CcCC....','...CcCCCC...','..CcCCCCCC..','.CcCCCCCCCC.','.CcCCCCCCCC.','..CCCCCCCC..','...CCCCCC...','....CCCC....','.....CC.....'],{C:P.tr[0],c:P.tr[2]},x+0,y+0);mapBlit(c,['..N..','..N..','..N..','..N..','.NNN.'],{N:'#8a6a4a'},x+4,y+10);mapPx(c,'#ffffff',[[x+4,y+2],[x+3,y+5]]);}},
 burnt:{w:13,h:19,bell:[10,9],f(c,x,y,P){mapBlit(c,['...N.....N...','...NN...NN...','....NN.NN....','.....NNN.....','..N..NNN..N..','..NN.NNN.NN..','...NNNNNNN...','.....NNN.....','.....NNN.....','.....NNN.....','.....NNN.....','....NNNNN....','...NNNNNNN...'],{N:P.tr[1]},x,y+4);mapPx(c,P.tr[2],[[x+6,y+10],[x+6,y+13],[x+4,y+7],[x+9,y+6]]);}},
 lamp:{w:10,h:22,bell:[8,6],f(c,x,y,P){c.fillStyle=OUTL;c.fillRect(x+3,y+4,3,18);c.fillRect(x+3,y+3,7,3);c.fillStyle='#5b6178';c.fillRect(x+4,y+5,1,17);c.fillRect(x+4,y+4,5,1);mapDisc(c,x+8,y+3,1.5,'#ffe58a');mapPx(c,'#ffe58a',[[x+7,y+1,3,1]]);}},
 bld:{w:16,h:24,f(c,x,y,P){c.fillStyle=OUTL;c.fillRect(x-1,y-1,18,26);c.fillStyle='#262c48';c.fillRect(x,y,16,24);c.fillStyle='#323a5c';c.fillRect(x,y,3,24);for(let r=0;r<5;r++)for(let q=0;q<3;q++){const lit=((r*3+q)*7)%5<2;c.fillStyle=lit?'#ffd56b':'#3c4670';c.fillRect(x+3+q*4,y+3+r*4,3,2);}}},
 rock:{w:12,h:9,f(c,x,y,P){mapBlit(c,['....LLL.....','..LLLLLLL...','.LLLLLLLLD..','LLLLLLLLLDD.','LLLLLLLLLDDD','DDDDDDDDDDDD'],{L:P.st[0],D:P.st[1]},x,y+3);mapPx(c,P.st[2],[[x+3,y+5,2,1]]);}},
};
const MAPPLAN=[// per world: what gets scattered beside the road (variety, so no two worlds look alike)
 [['round',4],['nstone',2],['drum',1],['trumpet',1],['guitar',1],['rec3',1],['cello',1]],
 [['pine',6],['nstone2',2],['guitar',1],['rec3',1],['cello',1],['drum',1]],
 [['rock',4],['pine',3],['nstone',2],['nstone2',1],['trumpet',1],['drum',1],['rec3',1]],
 [['bld',3],['lamp',3],['nstone2',2],['trumpet',2],['rec3',1],['cello',1],['guitar',1]],
 [['dead',4],['nstone',2],['guitar',1],['rec3',2],['drum',1],['cello',1]],
 [['crystal',4],['nstone',2],['nstone2',1],['rec3',2],['drum',1],['trumpet',1],['cello',1]],
 [['burnt',3],['rock',3],['nstone',2],['nstone2',1],['trumpet',1],['drum',1],['rec3',1],['cello',1]]];
const MC={},mapSheet=(key,f)=>MC[key]||(MC[key]=f());
function mapSprite(w,h,f,sc=1){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x);return c.toDataURL();}
const mapBellURL=()=>mapSheet('bell',()=>mapSprite(7,9,x=>mapBlit(x,['...K...','...S...','..GGG..','.GGGGG.','.GGGGG.','GGGGGGG','GgGgGgG','...d...'].map(r=>r.padEnd(7,'.')),{K:'#2b1a12',S:'#5a3a1a',G:'#ffc23d',g:'#c98a1a',d:'#7a4a10'},0,0,null)));
const mapCloudURL=()=>UIK.map_cloud_A;// B-1042: PixelLab clouds, gates and ground/road tiles (assets/pl/map)
const mapButterURL=i=>mapSheet('bf'+i,()=>mapSprite(18,9,x=>{const P=MAPW[i];const A=['W.......W','WW..NN.WW','WWW.N.NWW','.WW.N.WW.','..W.N.W..','....N....','..NNN....','..NN.....'],B=['.........','....NN...','....N.N..','.WW.N.WW.','WWW.N.WWW','WW..N..WW','W.NNN...W','..NN.....'];
 mapBlit(x,A,{W:P.bf[0],N:P.bf[1]},0,0,null);mapBlit(x,B,{W:P.bf[0],N:P.bf[1]},9,0,null);}));
let mapHero=null;const mapHeroURL=()=>{if(mapHero)return mapHero;const m=META.h_idle,i=im.h_idle;if(!m||!i)return '';try{mapHero=mapSprite(40,40,x=>{x.drawImage(i,0,0,m.fw,m.fh,-26,-14,m.fw,m.fh);});}catch(e){mapHero='';}return mapHero;};
const mapGate=open=>UIK[open?'map_gate_A_open':'map_gate_A_closed'];
const mapFinURL=done=>mapSheet('fin'+done,()=>mapSprite(28,20,c=>{c.fillStyle=OUTL;c.fillRect(2,12,24,8);c.fillStyle='#8f95ad';c.fillRect(3,13,22,6);c.fillStyle='#b9bdd0';c.fillRect(3,13,22,1);c.fillStyle='#5f6580';c.fillRect(3,18,22,1);
 const g=done?'#ffc23d':'#9a94ae',h=done?'#fff0a0':'#b9b4c8';c.fillStyle=OUTL;c.fillRect(9,2,10,9);c.fillRect(11,10,6,3);c.fillStyle=g;c.fillRect(10,3,8,6);c.fillRect(12,9,4,3);c.fillStyle=h;c.fillRect(11,4,2,4);if(done){mapPx(c,'#fff',[[6,4],[22,6],[8,9],[21,2]]);}}));
function mapEll(c,cx,cy,rx,ry,col){c.fillStyle=col;ry=Math.max(1,Math.round(ry));for(let j=-ry;j<=ry;j++){const w=Math.floor(rx*Math.sqrt(1-j*j/(ry*ry+.01))+.5);c.fillRect(Math.round(cx-w),Math.round(cy+j),w*2+1,1);}}
const MAPF={// ground details per world (painted before the road, so the road simply covers them)
 meadow:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/60;k++){const x=2+r()*(aw-4)|0,y=y0+3+(r()*(y1-y0-6)|0);if(r()<.4){mapPx(c,P.g[1],[[x,y,1,2],[x-1,y+1],[x+1,y+1]]);}else{mapPx(c,'#fff4dc',[[x-1,y],[x+1,y],[x,y-1],[x,y+1]]);mapPx(c,['#e0563a','#ffd56b','#ff9fd0','#ffc23d'][r()*4|0],[[x,y]]);}}},
 forest:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/110;k++){const x=2+r()*(aw-4)|0,y=y0+3+(r()*(y1-y0-6)|0);mapPx(c,r()<.2?P.g[2]:P.g[1],[[x,y,3,1],[x+1,y+1]]);}},// B-1045: only dark and light grass tufts, no red mushrooms (they read as confetti)
 peaks:(c,r,aw,y0,y1,P)=>{for(let k=0;k<aw*(y1-y0)/380;k++){const x=r()*aw,y=y0+4+r()*(y1-y0-8),rx=3+r()*5,ry=1+r()*2;mapEll(c,x,y,rx+1,ry+1,'#c9c4d8');mapEll(c,x,y,rx,ry,'#f4f4fa');}for(let k=0;k<aw*(y1-y0)/90;k++)mapPx(c,P.g[1],[[r()*aw|0,y0+(r()*(y1-y0)|0),2,1]]);},
 city:(c,r,aw,y0,y1,P)=>{c.fillStyle=P.g[1];for(let y=y0;y<y1;y+=6){c.fillRect(0,y,aw,1);for(let x=(((y-y0)/6|0)%2)*6;x<aw;x+=12)c.fillRect(x,y,1,6);}for(let k=0;k<aw*(y1-y0)/500;k++)mapEll(c,r()*aw,y0+4+r()*(y1-y0-8),3+r()*3,1,'#5a6aa0');},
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
 mp.querySelectorAll('.mg,.mcl,.pf,.bell,.bf').forEach(e=>e.remove());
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
 const occ=[],add=(x,y,w,h)=>occ.push({x,y,w,h}),inRoad=(x,y,w,h)=>{for(let yy=y;yy<=y+h+5;yy+=6)if(x<cx(yy)+PATHR+6&&x+w>cx(yy)-PATHR-6)return true;return false;};
 for(let i=0;i<7;i++){add((W-196)/2,B(i)+BAN-2,196,78);if(i)add(cx(B(i))-66,B(i)-42,132,84);for(let k=0;k<4;k++){const ny=B(i)+PIN0+k*PIN;add(cx(ny)-30,ny-32,60,78);}}
 add(cx(B(7))-50,B(7)-36,100,90);
 const ok=(x,y,w,h)=>x>=4&&x+w<=W-4&&!inRoad(x,y,w,h)&&!occ.some(o=>x<o.x+o.w+3&&x+w>o.x-3&&y<o.y+o.h+3&&y+h>o.y-3);
 const placed=[],bells=[];
 for(let i=0;i<7;i++){const P=MAPW[i],ya=B(i)+36,yb=B(i+1)-30;let bl=2;
  for(const [nm,cnt] of MAPPLAN[i])for(let n=0;n<cnt;n++){const it=MAPI[nm],w=it.w*PS,h=it.h*PS;
   for(let t=0;t<24;t++){const y=ya+h+rnd()*(yb-ya-h),x=cx(y)+(rnd()<.5?-1:1)*(PATHR+8+rnd()*Math.max(10,W*.3))-w/2;
    if(ok(x,y-h,w,h)){add(x,y-h,w,h);placed.push({it,x,y,w,h,P});if(it.bell&&bl>0&&rnd()<.75){bl--;bells.push([x+it.bell[0]*PS,y-h+it.bell[1]*PS]);}break;}}}}
 mp._deco=placed.map(p=>({x:p.x,y:p.y-p.h,w:p.w,h:p.h}));// B-1046: where the scenery stands, so the stage labels stay off it
 placed.sort((p,q)=>p.y-q.y).forEach(p=>p.it.f(c,Math.round(p.x/PS),Math.round((p.y-p.h)/PS),p.P));
 mp.prepend(cv);
 // the little animated things: swinging bells and notes that flutter like butterflies
 const bellU='url('+mapBellURL()+')';
 for(const [x,y] of bells)mp.append(el('i',{class:'bell',style:'left:'+Math.round(x-10)+'px;top:'+Math.round(y)+'px;background-image:'+bellU+';animation-delay:-'+(rnd()*2).toFixed(2)+'s;animation-duration:'+(1.8+rnd()*1.2).toFixed(1)+'s'}));
 for(let i=0;i<7;i++)for(let n=0;n<(W<300?2:3);n++){const y=B(i)+44+rnd()*(SEC-100),x=6+rnd()*(W-60);
  mp.append(el('i',{class:'bf',style:'left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;background-image:url('+mapButterURL(i)+');animation-duration:.5s,'+(7+rnd()*6).toFixed(1)+'s;animation-delay:-'+(rnd()*5).toFixed(1)+'s,-'+(rnd()*8).toFixed(1)+'s'}));}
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
  for(let j=S.r0+1;j<=6;j++){const gx=(W*(.5+MAP.AMP*Math.sin(B(j)*6.2832/MAP.PER)))/PS,gy=(B(j)-top)/PS;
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
 CHN.forEach(([n,nm],i)=>mp.append(el('div',{class:'wb','data-world':n,style:'top:'+(Bk(i)+MAP.BAN)+'px'},n+' · '+nm,...(CHAPTERS[n]?[el('small',{},'Learn: '+CHAPTERS[n].learn[tdx(opt.tier)]),el('small',{},'Boss: '+tc(CHAPTERS[n].bossName))]:[]))));// B-1031: what the world teaches and its boss
 for(let i=0;i<6;i++){const open=gopen(i),n=i+1;mp.append(el('button',{class:'gate '+(open?'open':'closed'),'data-after':n,style:'left:'+px(Bk(i+1))+';top:'+Bk(i+1)+'px','aria-label':'Gate after chapter '+n+(open?' (open)':' (closed)'),
  on:{click:()=>say(gopen(i)?'The gate is open':'The gate is closed',gopen(i)?'The boss of chapter '+n+' is beaten. On to '+CHN[i+1][1]+'!':'Beat the boss of chapter '+n+' to open it.',Bk(i+1)+34)}},el('img',{src:mapGate(open),alt:''})));}
 mp.append(el('div',{class:'fin'+(bt[6]?' done':''),role:'img','aria-label':bt[6]?'The journey is done':'The end of the journey','style':'left:'+px(Bk(7))+';top:'+Bk(7)+'px'},el('img',{src:mapFinURL(!!bt[6]),alt:''})));
 const nodes=[];for(const [n,nm] of CHN){for(let k=0;k<4;k++)nodes.push({n,k,nm,y:Bk(n-1)+PIN0+k*PIN});}
 nodes.forEach(d=>{const live=!!CHAPTERS[d.n],pc=prog.ch[d.n]||{},done=[0,1,2,3].some(t=>pc[t]&&pc[t].stars),bs=d.k==3;
  const src=!live?'map_node_locked':bs?'map_node_boss':done?'map_node_done':'map_node_open';
  const b=el('button',{class:'nd'+(bs?' bs':'')+(d.n-1==r0&&d.k==0?' cur':''),style:'left:'+px(d.y)+';top:'+d.y+'px','aria-label':live?'Chapter '+d.n+(bs?' boss':' stage '+(d.k+1)):'Chapter '+d.n+' (coming soon)'},el('img',{src:UIK[src]||'',alt:''}),el('b',{},bs?'BOSS':'Stage '+(d.k+1)));
  if(live)b.onclick=()=>showInfo(d,b);else b.disabled=true;mp.append(b);});
 const nodeY=r0<7?nodes[r0*4].y:Bk(7),curY=nodeY-(r0<7?24:34);
 // B-1043: the hero stands beside the stage-1 pin (on the side with more room), not above it, so it never covers the world banner; at the finish it stands above the flag
 const hx=50+MAP.AMP*100*Math.sin(nodeY*6.2832/MAP.PER),hs=r0<7?'left:calc('+hx.toFixed(2)+'% '+(hx>50?'-':'+')+' 40px);top:'+(nodeY+10)+'px':'left:'+px(nodeY)+';top:'+curY+'px';
 mp.append(el('i',{class:'here','aria-hidden':'true',style:hs+';background-image:url('+mapHeroURL()+')'}));
 function showInfo(d,b){const C=CHAPTERS[d.n],pc=prog.ch[d.n]||{},bb=prog.bonus||{},told=!!(prog.told||{})[d.n]||[0,1,2,3].some(t=>pc[t]&&pc[t].stars);info.innerHTML='';info.hidden=false;
  // B-1031: Play first and big; the stars compact (one nowrap pair per level, clear gaps); the bonuses as icons with short labels; the Learn and Boss line lives on the world banner
  info.append(el('h3',{},'Chapter '+d.n+': '+C.title+(d.k==3?' · Boss':' · Stage '+(d.k+1))));
  const acts=el('div',{class:'acts big'});
  if(d.k==3)acts.append(btn('Fight the boss',()=>begin({mode:'story',ch:d.n,how:'boss'}),'go'));
  else if(d.k==0){acts.append(btn(told?'Play with story':'Play',()=>begin({mode:'story',ch:d.n,how:'story'}),'go'));if(told)acts.append(btn('Skip story',()=>begin({mode:'story',ch:d.n,how:'play'})));}// B-1031: "Skip story" only after the story was played once
  else acts.append(btn('Play stage '+(d.k+1),()=>begin({mode:'story',ch:d.n,how:'play',stage:d.k}),'go'));
  const tl=[0,1,2,3].filter(t=>t<3||prog.master),stars=el('div',{class:'jstars',style:'--n:'+tl.length});for(const t of tl)stars.append(el('span',{class:'lv'},el('i',{},TIERS[t].name),el('b',{},starTxt(pc[t]&&pc[t].stars))));
  const BI={clean:'icon_star_full',fast:'icon_bolt',boss:'icon_heart_full'},BL={clean:'Clean',fast:'Fast',boss:'Boss'};
  const bon=el('div',{class:'bonus'},el('span',{class:'bl'},'Bonus'));for(const k of ['clean','fast','boss']){const got=bb[d.n+k];bon.append(el('button',{class:'chipb'+(got?' got':''),type:'button','aria-label':BONUS[k].name+(got?' (done)':''),title:BONUS[k].name+': '+BONUS[k].desc,on:{click:()=>k=='boss'?begin({mode:'story',ch:d.n,how:'boss',lives:1,bonus:'boss'}):begin({mode:'bonus',ch:d.n,kind:k})}},el('img',{src:UIK[BI[k]]||'',alt:''}),BL[k]));}
  info.append(acts,stars,bon,btn('Close',()=>{info.hidden=true;}));
  info.style.top=Math.min(H-220,Math.max(0,parseFloat(b.style.top)+30))+'px';}
 // a tap on the clouds says what hides there (the stages stay playable: every land is open from the start)
 mp._cloud=e=>{const y=e.clientY-mp.getBoundingClientRect().top,w=Math.min(6,Math.max(r0+1,Math.floor((y-TOP)/SEC)));
  say('Chapter '+(w+1)+' is hidden in the clouds','The clouds clear when you beat the boss of chapter '+(r0+1)+'. You can still visit early.',y-20,el('div',{class:'acts'},btn('Visit anyway',()=>begin({mode:'story',ch:w+1,how:'story'}),'go')));};
 mp.append(info);
 const party=el('div',{class:'item'},el('div',{},el('h3',{},'Test: the whole party'),el('p',{},'Minor, diminished and augmented players, the 7 and the sus magnets, all at once.')),el('div',{class:'acts'},btn('Play',()=>begin({mode:'party',how:'play'}))));
 const hint=el('div',{class:'scrHint'},'▼ Scroll for more ▼');
 B.append(el('p',{class:'note'},'Difficulty: '+TIERS[opt.tier].name),mp,party,hint);
 let bw=mp.clientWidth;mapBuild(mp,bw,{H,r0});
 if(gateAnim){// the clouds of the world that just opened, in their own layer on top, clipped to that world; they fly away after the gate opens
  const tmp=el('div'),old=el('div',{class:'cloudsOld','aria-hidden':'true'}),ot=Bk(r0)-14,nt=Bk(r0+1)-14;mapBuild(tmp,bw,{H,r0:r0-1});tmp.querySelectorAll('.mcl,.pf').forEach(e=>old.append(e));
  old.style.cssText='height:'+H+'px;clip-path:inset('+ot+'px 0 '+Math.max(0,H-nt)+'px 0)';mp.append(old);
  setTimeout(()=>{if(!mp.isConnected)return;gateDone=true;const g=mp.querySelector('.gate[data-after="'+r0+'"]');
   if(g){g.className='gate open opening';g.setAttribute('aria-label','Gate after chapter '+r0+' (open)');g.querySelector('img').src=mapGate(true);}
   old.classList.add('away');setTimeout(()=>old.remove(),3200);},900);}
 // B-19: each label goes to the first spot (below, beside, above the pin) that stays on the map and clear of the road and the other pins
 const SPOTS=[{top:'100%',left:'50%',transform:'translateX(-50%)'},{top:'100%',left:'50%',transform:'translateX(-100%)'},{top:'100%',left:'50%',transform:'none'},
  {top:'50%',left:'100%',transform:'translate(5px,-50%)'},{top:'50%',left:'0',transform:'translate(calc(-100% - 5px),-50%)'},
  {top:'0',left:'50%',transform:'translate(-50%,-100%)'},{top:'0',left:'50%',transform:'translate(-100%,-100%)'},{top:'0',left:'50%',transform:'translate(0,-100%)'},
  {top:'100%',left:'100%',transform:'translate(2px,-30%)'},{top:'100%',left:'0',transform:'translate(calc(-100% - 2px),-30%)'},{top:'0',left:'100%',transform:'translate(2px,-70%)'},{top:'0',left:'0',transform:'translate(calc(-100% - 2px),-70%)'}];
 function placeLabels(){if(!mp.isConnected||!mp.clientWidth)return;const M=mp.getBoundingClientRect(),pins=[...mp.querySelectorAll('.nd,.here')],pts=mp._pts;
  const hit=(a,r,g)=>a.left<r.right+g&&a.right>r.left-g&&a.top<r.bottom+g&&a.bottom>r.top-g;
  const road=r=>{let n=0;for(const [x,y] of pts){const px_=x+M.left,py=y+M.top,dx=Math.max(r.left-px_,0,px_-r.right),dy=Math.max(r.top-py,0,py-r.bottom),d=Math.hypot(dx,dy);if(d<MAP.PATHR+2)n+=MAP.PATHR+2-d;}return n;};// how far the label dips into the road (0 = clear)
  for(const nd of mp.querySelectorAll('.nd')){const b=nd.querySelector('b');let best=null;
   for(const sp of SPOTS){Object.assign(b.style,sp);const r=b.getBoundingClientRect();let bad=road(r);
    if(r.left<M.left+2||r.right>M.right-2)bad+=1000;
    for(const o of pins)if(o!==nd&&hit(r,o.getBoundingClientRect(),2))bad+=60;
    bad*=1000;for(const d of mp._deco||[])if(hit(r,{left:M.left+d.x,right:M.left+d.x+d.w,top:M.top+d.y,bottom:M.top+d.y+d.h},1))bad+=1;// the road, the pins and the map edge come first; the scenery only breaks a tie
    if(!best||bad<best.bad)best={bad,sp};if(!bad)break;}
   Object.assign(b.style,best.sp);}}
 // place now (Safari can hold back animation frames for a while), again after two frames and once the fonts are in, since label widths depend on them
 placeLabels();requestAnimationFrame(()=>requestAnimationFrame(placeLabels));if(document.fonts&&document.fonts.ready)document.fonts.ready.then(placeLabels);
 let rq=0;addEventListener('resize',function rs(){if(!mp.isConnected){removeEventListener('resize',rs);return;}cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{if(mp.clientWidth&&mp.clientWidth!=bw){bw=mp.clientWidth;mapBuild(mp,bw,{H,r0});}placeLabels();});});
 // the scroll hint goes away once the player has scrolled (or when nothing scrolls); on open the map scrolls to where the player is
 const pnl=$('scr').querySelector('.panel');let auto=true;pnl.onscroll=()=>{if(!auto&&pnl.scrollTop>30)hint.hidden=true;};
 // scroll now and again after two frames (Safari can hold back animation frames for a while)
 const toHere=()=>{const top=mp.getBoundingClientRect().top-pnl.getBoundingClientRect().top+pnl.scrollTop+curY;if(top>pnl.clientHeight-90)pnl.scrollTop=Math.round(top-pnl.clientHeight*.45);};
 toHere();requestAnimationFrame(()=>requestAnimationFrame(toHere));setTimeout(()=>{auto=false;},300);};
// B-1036: "Stop on each chord" for practice runs (worlds and Free practice): the world waits at every sign until it is played right; a Skip button lets one go
const stopRow=()=>{const c=el('input',{type:'checkbox',id:'stopEach'});c.checked=!!opt.stopEach;c.onchange=()=>{opt.stopEach=c.checked;saveOpt();};return el('label',{class:'chk'},c,'Stop on each chord (wait until it is played, with a Skip button)');};
SCR.practice=B=>{$('scrT').textContent='Practice';
 const secs=[],my=tdx(opt.tier);// B-1006: easier levels above the player's own worlds, harder ones below, each behind a normal-size button
 for(const lv of [0,1,2]){const tiles=el('div',{class:'tiles'}),mine=lv==my;
  if(mine)secs.push(el('div',{class:'lab'},'Your level: '+TIERS[lv].name+' worlds'+(lv==2&&opt.tier>=3?' · Master chords':'')),tiles);
  else{const box=el('div',{class:'more',hidden:''},tiles),tg=btn('▸ Show '+TIERS[lv].name+' worlds',()=>{box.hidden=!box.hidden;tg.textContent=(box.hidden?'▸ Show ':'▾ Hide ')+TIERS[lv].name+' worlds';},'ghost lvTog');secs.push(tg,box);}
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
 B.append(el('p',{class:'note'},'Your level: '+TIERS[opt.tier].name+'. Every world has its own level and chord style. Practice never ends in game over.'),stopRow(),el('h2',{class:'sech'},'Practice worlds'),...secs,L,el('button',{class:'go bigfree',on:{click:()=>openScr('free')}},'Free practice',el('small',{},'Pick a key or random chords, chord types, tempo and length')));};
let FREE={src:'key',skey:0,scale:'major',key:0,minor:false,sev:false,quals:['maj','min'],bass:'root',len:16,bpm:0};
try{Object.assign(FREE,JSON.parse(localStorage.getItem('tavi-free')||'{}'));}catch(e){}
if(FREE.inv)FREE.bass='other';delete FREE.inv;delete FREE.roots;// B-1008: the old Inversions box became the bass choice, the old Roots choice is gone
SCR.free=B=>{$('scrT').textContent='Free practice';const save=()=>{try{localStorage.setItem('tavi-free',JSON.stringify(FREE));}catch(e){}};
 const keyBox=el('div',{style:'display:grid;gap:8px'}),rndBox=el('div',{style:'display:grid;gap:8px'}),scBox=el('div',{style:'display:grid;gap:8px'});
 const showSrc=()=>{keyBox.style.display=FREE.src=='key'?'grid':'none';rndBox.style.display=FREE.src=='random'?'grid':'none';scBox.style.display=FREE.src=='scale'?'grid':'none';};
 B.append(el('div',{class:'lab'},'Chords from'),seg([['key','A key','chords'],['random','Random','pick types'],['scale','A scale','key + scale']],()=>FREE.src,v=>{FREE.src=v;save();showSrc();},'seg3'));
 keyBox.append(el('div',{class:'lab'},'Key'),seg([0,7,2,9,4,5,10,3].map(k=>[k,SP[k]]),()=>FREE.key,v=>{FREE.key=v;save();},'chips'),seg([[false,'Major'],[true,'Minor']],()=>FREE.minor,v=>{FREE.minor=v;save();},'chips'),
  el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.sev;c.onchange=()=>{FREE.sev=c.checked;save();};return c;})(),'Use 7th chords (Cmaj7, Dm7, G7...)'));
 const qb=el('div',{class:'chips'});for(const k of Object.keys(PQUAL)){const b=el('button',{'aria-pressed':String(FREE.quals.includes(k))},PQN[k]);b.onclick=()=>{const i=FREE.quals.indexOf(k);if(i>=0){if(FREE.quals.length>1)FREE.quals.splice(i,1);}else FREE.quals.push(k);b.setAttribute('aria-pressed',String(FREE.quals.includes(k)));save();};qb.append(b);}
 rndBox.append(el('div',{class:'lab'},'Chord types'),qb,el('p',{class:'note'},'Easy and Medium use white-key roots, Hard and Master use all 12.'));
 // B-1037: one row, two small pickers (key, scale); off unless "A scale" is chosen
 {const pk=(id,lab,opts,get,set)=>{const s=el('select',{id,'aria-label':lab,class:'pk'});for(const [v,t] of opts){const o=el('option',{value:String(v)},t);if(String(v)==String(get()))o.selected=true;s.append(o);}s.onchange=()=>{set(s.value);save();};return s;};
  scBox.append(el('div',{class:'lab'},'Key and scale'),el('div',{class:'pkRow'},pk('scKey','Key',[...Array(12).keys()].map(k=>[k,keyLabel(k)]),()=>FREE.skey,v=>FREE.skey=+v),pk('scScale','Scale',SCALES.map(x=>[x.id,x.name]),()=>FREE.scale,v=>FREE.scale=v)),
   el('label',{class:'chk'},(()=>{const c=el('input',{type:'checkbox'});c.checked=FREE.sev;c.onchange=()=>{FREE.sev=c.checked;save();};return c;})(),'Use 7th chords (not for Blues: it asks I7, IV7, V7)'));}
 B.append(keyBox,scBox,rndBox);showSrc();
 const bv=el('span',{},''),sl=tempoSlider(50,160);sl.value=FREE.bpm||tierBpm();const sb=()=>bv.textContent=sl.value+' BPM';sl.oninput=()=>{FREE.bpm=+sl.value;sb();save();};sb();
 B.append(el('div',{class:'lab'},'Tempo'),el('div',{class:'sl'},el('span',{},'Slow'),sl,bv),
  el('div',{class:'lab'},'Length'),seg([[16,'16 chords'],[32,'32 chords'],[1e9,'Endless']],()=>FREE.len,v=>{FREE.len=v;save();},'chips'),
  el('div',{class:'lab'},'Bass note'),seg([['root','Root bass','C'],['other','Other bass','C/E']],()=>FREE.bass,v=>{FREE.bass=v;save();},'seg3'),el('p',{class:'note'},'Root bass: the root is the lowest note (C). Other bass: another note is lowest, like C/E (a C chord with E at the bottom).'),
  stopRow(),btn('Start practice',()=>begin({mode:'practice',world:'free',...FREE,bpm:FREE.bpm||tierBpm()}),'go'));};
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
 const L=el('div',{class:'list'});for(const n of Object.keys(CHAPTERS).map(Number)){const pc=prog.ch[n]||{},bb=prog.bonus||{};L.append(el('div',{class:'item'},el('div',{},el('h3',{},'Chapter '+n+': '+CHAPTERS[n].title),el('p',{},[0,1,2].map(t_=>TIERS[t_].name+' '+starTxt(pc[t_]&&pc[t_].stars)).join('   ')+'   · bonus '+['clean','fast','boss'].filter(k=>bb[n+k]).length+'/3'))));}
 B.append(el('div',{class:'lab'},'Stars'),L);
 const bg=prog.badges||{},BG=el('div',{class:'badges'});for(const [id,nm,ds] of BADGES)BG.append(el('div',{class:'bdg'+(bg[id]?' got':''),title:ds},el('img',{src:badgeIcon(id,!!bg[id]),alt:''}),el('b',{},nm),el('small',{},ds)));
 B.append(el('div',{class:'lab'},'Badges '+BADGES.filter(b_=>bg[b_[0]]).length+' / '+BADGES.length),BG);};
SCR.settings=B=>{$('scrT').textContent='Settings';const over=!!setOver;// B-1010: over = opened on top of a run
 if(over){B.append(el('div',{class:'warn',id:'runWarn',hidden:''},el('p',{style:'margin:0 0 8px'},'You changed the level, tempo or input. This run was built with the old ones, so it has to restart to use the new ones. Restart the run now?'),
  el('div',{class:'row'},btn('Restart the run',restartRun,'go'),btn('Keep playing (undo)',()=>{[opt.tier,opt.bpm,opt.input]=setOver.snap;saveOpt();endSettingsOver();}))));}
 const tn=el('p',{class:'note tierNote'},tierText(opt.tier));
 B.append(el('div',{class:'lab'},'Difficulty'),seg(tiersOpen().map(i=>[i,TIERS[i].name]),()=>opt.tier,v=>{opt.tier=v;saveOpt();syncT();tn.textContent=tierText(v);},tiersOpen().length>3?'seg3 seg4':'seg3'),tn);
 if(!prog.master)B.append(el('p',{class:'note'},'🔒 Master: get 3 stars on any Hard run (story, Hard world or daily) to unlock it. '),btn('Test: unlock Master',()=>{prog.master=true;saveProg();badge('master');openScr('settings');}));
 const hc=el('input',{type:'checkbox'});hc.checked=opt.hints;hc.onchange=()=>{opt.hints=hc.checked;saveOpt();};// B-1025: the hints sit next to the difficulty
 B.append(el('label',{class:'chk hintChk'},hc,'Show chord hints (notes under each sign, keys light up)'));
 const tv=el('span',{}),sl=tempoSlider(50,140),auto=el('input',{type:'checkbox'});
 const syncT=()=>{auto.checked=!opt.bpm;sl.disabled=!opt.bpm;sl.value=opt.bpm||TIERS[opt.tier].bpm;tv.textContent=(opt.bpm||TIERS[opt.tier].bpm)+' BPM';};
 sl.oninput=()=>{opt.bpm=+sl.value;saveOpt();syncT();};auto.onchange=()=>{opt.bpm=auto.checked?0:TIERS[opt.tier].bpm;saveOpt();syncT();};
 B.append(el('div',{class:'lab'},'Story tempo'),el('div',{class:'sl'},el('span',{},'Slow'),sl,tv),el('label',{class:'chk'},auto,'Auto: set by the difficulty'));syncT();
 B.append(el('div',{class:'lab'},'How do you play?'),seg([['auto','Auto',NO_MIDI?'mic':'MIDI or mic'],['mic','Mic','real piano'],...(NO_MIDI?[]:[['midi','MIDI','piano']]),['keys','Keys','on screen'],['demo','Demo','just watch']],()=>NO_MIDI&&opt.input=='midi'?'auto':opt.input,v=>{opt.input=v;saveOpt();if(v=='midi')initMidi();const pr=$('playRow');if(pr)pr.hidden=!(v=='mic'||v=='auto');},NO_MIDI?'seg seg4':'seg seg5'));
 // B-1021: with the mic, what is in front of it: a piano (default) or a guitar
 {const pw=el('div',{id:'playRow'},el('div',{class:'lab'},'Playing'),seg([['piano','Piano'],['guitar','Guitar']],()=>isGtr()?'guitar':'piano',v=>{if(mc.state!='idle')mc.cancel();opt.play=v;saveOpt();mc.render&&mc.render();},'seg seg4'));pw.hidden=!(opt.input=='mic'||opt.input=='auto');B.append(pw);}
 const mn=el('p',{class:'note midiNote'}),mb=el('button',{class:'ghost midiBtn',type:'button',on:{click:initMidi}},'Connect MIDI piano');B.append(mn,mb);midiStatus();
 if(!over) {const box=el('div',{class:'item mcbox'}),tx=el('p',{}),res=el('p',{class:'note'}),row=el('div',{class:'row'});box.append(tx,res,row);
  const sync=()=>{row.innerHTML='';const st=mc.state,S=mcSteps()[mc.i],custom=!!opt[micKey()],ins=isGtr()?'guitar':'piano',nT=mc.tests.length,nOld=mc.tests.filter(t=>t.old).length,nNow=mc.tests.filter(t=>t.now).length,cp=btn('Copy my mic data',mc.copy);res.textContent=mc.msg;
   if(st=='idle'){tx.textContent=custom?'Mic check done: your '+ins+' is tuned in.':'Mic check: the game asks for a few chords and learns your '+ins+' and microphone (about 2 minutes).';row.append(btn(custom?'Run it again':'Start mic check',mc.start,'go'));if(custom)row.append(btn('Reset to default',mc.reset),cp);}
   else if(st=='calib')tx.textContent='Getting ready. Please stay quiet for a moment...';
   else if(st=='error'){tx.textContent=micErrText(mc.err);row.append(btn('Back',mc.cancel));}
   else if(st=='wait'){tx.textContent='Step '+(mc.i+1)+' of '+mcSteps().length+': '+S[1];row.append(btn('Cancel',mc.cancel));}
   else if(st=='listen')tx.textContent='Listening...';
   else if(st=='quiet')tx.textContent='Step '+(mc.i+1)+' of '+mcSteps().length+': '+S[1];
   else if(st=='test'||st=='hear'){tx.textContent='Your '+ins+' is tuned in. Now play any chords you like (C, F, G, Am...).';res.textContent=nT?'Recognised: before '+nOld+' of '+nT+', now '+nNow+' of '+nT+'.':mc.msg;row.append(btn('Done',mc.finishTest,'go'));}
   else if(st=='done'){tx.textContent='Done! Your '+ins+' is tuned in.';res.textContent=mc.msg||(nT?'Recognised: before '+nOld+' of '+nT+', now '+nNow+' of '+nT+'.':'');row.append(btn('OK',mc.cancel,'go'),cp,btn('Reset to default',mc.reset));}};
  const draw=()=>{sync();row.style.gridTemplateColumns=row.children.length>1?'':'1fr';};mc.render=()=>{if(box.isConnected)draw();};draw();B.append(el('div',{class:'lab'},'Mic check'),box);}
 B.append(el('div',{class:'lab'},'Daily goal'),seg([[20,'20 chords','about 3 min'],[40,'40 chords','about 6 min'],[80,'80 chords','about 12 min']],()=>goal(),v=>{opt.goal=v;saveOpt();hubInfo();}));
 const mu=el('input',{type:'checkbox'});mu.checked=opt.music!==false;mu.onchange=()=>{opt.music=mu.checked;saveOpt();};
 B.append(el('label',{class:'chk'},mu,'Backing music: bass and light drums (always off with the microphone)'));
 for(const [k,name] of [['vol','Master volume'],['musicVol','Music']]){const sl=el('input',{type:'range',min:'0',max:'100',step:'5','aria-label':name}),tv=el('span',{});
  const sync=()=>{tv.textContent=Math.round(sl.value)+'%';};sl.value=Math.round((opt[k]??1)*100);sync();
  sl.oninput=()=>{opt[k]=+sl.value/100;applyVol();sync();};sl.onchange=saveOpt;   // live while dragging, saved when let go
  B.append(el('div',{class:'lab'},name),el('div',{class:'sl'},el('span',{},'0'),sl,tv));}
 if(over)B.append(el('p',{class:'note'},'The mic check, level test and reset are in Settings from the main menu.'));else{
 B.append(el('div',{class:'row',style:'grid-template-columns:1fr'},btn('Find my level',()=>openScr('onb'))));
 // B-1038: the tutorial tips and the coach marks on each main screen show again
 {const tb=btn('Show the tips again',()=>{tipsAgain();tb.textContent='Tips will show again ✓';},'ghost');tb.id='tipsAgain';B.append(el('div',{class:'row',style:'grid-template-columns:1fr'},tb));}// B-1026: one button: the welcome screen offers a quick pick or the level test
 {const ti=el('input',{type:'text',id:'rsWord',autocomplete:'off',autocapitalize:'characters',spellcheck:'false','aria-label':'Type DELETE to confirm',placeholder:'DELETE'}),yes=btn('Yes, delete everything',()=>{if(ti.value.trim().toUpperCase()!='DELETE')return;for(const k of ['tavi-ch1-prog','tavi-stats'])localStorage.removeItem(k);location.reload();},'ghost danger');yes.id='rsYes';yes.disabled=true;
  ti.oninput=()=>{yes.disabled=ti.value.trim().toUpperCase()!='DELETE';};// B-1025: the delete button works only after the word DELETE is typed
  B.append(el('div',{class:'row',style:'grid-template-columns:1fr'},btn('Reset progress',()=>{const w=$('rsConf');if(w){w.hidden=false;ti.value='';yes.disabled=true;w.scrollIntoView({block:'nearest'});}},'ghost danger')),
  el('div',{class:'warn',id:'rsConf',hidden:''},el('p',{style:'margin:0 0 8px'},'Delete ALL your stars, records, streak and chord stats on this device? This cannot be undone. Type DELETE to confirm.'),ti,
   el('div',{class:'row'},btn('Cancel',()=>{$('rsConf').hidden=true;},'go'),yes)));}}
 B.append(el('p',{class:'note'},'Tavi '+TAVI_VERSION),el('p',{class:'note'},'Piano sound: Salamander Grand Piano by Alexander Holm (CC BY 3.0).'));};
SCR.onb=B=>{$('scrT').textContent='Welcome!';let pick_=-1;
 B.append(el('p',{class:'sub'},'How comfortable are you with piano chords? This sets the chords and the tempo. You can change it any time in Settings.'));
 const L=el('div',{class:'list lvls'}),note=el('p',{class:'note tierNote',hidden:''}),go=el('button',{class:'go',hidden:'',on:{click:()=>{opt.tier=pick_;opt.onb=true;saveOpt();toMenu();openScr('story');}}},'Start the story'),cards=[];
 // B-1012: the cards carry only the name; choosing one shows what the level includes and a Start button
 ['New to chords','I know some chords','I play chords well'].forEach((h,i)=>{const c=el('button',{class:'card lvl','aria-pressed':'false',on:{click:()=>{pick_=i;cards.forEach((x,k)=>{x.classList.toggle('hot',k==i);x.setAttribute('aria-pressed',String(k==i));});note.textContent=tierText(i);note.hidden=false;go.hidden=false;go.scrollIntoView({block:'nearest'});}}},el('b',{},h));cards.push(c);L.append(c);});
 L.append(el('button',{class:'card lvl',on:{click:()=>begin({mode:'place'})}},el('b',{},'Not sure? Take the 1-minute test')));
 B.append(L,note,go,el('p',{class:'note'},'The test: play 12 chords at your own pace and we pick the level for you.'),el('p',{class:'note'},'Tip: a MIDI piano is the most accurate. The microphone works with a real piano in Chrome.'));};
