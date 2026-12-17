// 88-share.js (gameplay): B-1112: the share card, a 1080x1350 picture drawn in the game's pixel style (the boss or the hero, the medal and stars, the chords of the fight, the difficulty, "Play free at" and the game address, the TAVI logo). No name, no account, nothing personal. Shared with the system share sheet (navigator.share with the file) where the browser can, else saved as a PNG with the link copied.
const GAME_URL='https://matanshuk.github.io/tavi-game/',CARD_W=1080,CARD_H=1350,CARD_PX=5;// the picture is drawn 216x270 and scaled up 5x, so it stays pixel art
// the strip of each boss that shows it standing (frame 0), and whether the art faces right (the game mirrors it in the fight so it faces the hero)
const CARD_BOSS={metro:['b_idle',0],willow:['wt_idle',0],bell:['bell_base',0],jukebox:['jk_idle',1],shadow:['sd_idle',0],prism:['pm_idle',0],static:['st_idle',1]};
let CARD={w:0,h:0,texts:[],how:''};// what the last card said and how it left (the tests read it)
const cardImg=src=>new Promise(r=>{if(!src)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;});
// one frame of a strip, feet on fy (like spr), mirrored when flip
function cardSpr(x,n,fr,cx,fy,sc,flip){const m=META[n],i=im[n];if(!m||!i)return;const w=Math.round(m.fw*sc),h=Math.round(m.fh*sc);x.save();x.translate(Math.round(cx),Math.round(fy-m.by*sc));if(flip)x.scale(-1,1);x.drawImage(i,(fr%m.n)*m.fw,0,m.fw,m.fh,Math.round(-w/2),0,w,h);x.restore();}
// the world behind it: dusk sky in bands, a few stars, hills and a ground strip
function cardWorld(x){const cols=['#1d1240','#2a1a55','#3b2268','#53307a','#74407f','#a1527a','#d46b6b','#ff9a5c'];
 for(let y=0;y<168;y++){x.fillStyle=cols[Math.min(cols.length-1,Math.floor(y/168*cols.length))];x.fillRect(0,y,216,1);}
 let s=7;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 for(let i=0;i<46;i++){const px=Math.floor(rnd()*216),py=Math.floor(rnd()*120);x.fillStyle=i%5==0?'#ffe066':'#fff4dc';x.fillRect(px,py,1,1);if(i%9==0)x.fillRect(px-1,py,3,1);}
 x.fillStyle='#3a2a5c';for(let px=0;px<216;px+=2){const h=14+Math.round(Math.sin(px/17)*6+Math.sin(px/7)*2);x.fillRect(px,168-h,2,h);}
 x.fillStyle='#2f6b3a';x.fillRect(0,168,216,102);x.fillStyle='#4f9a4c';x.fillRect(0,168,216,3);x.fillStyle='#255a33';for(let px=0;px<216;px+=6)x.fillRect(px,176+(px/6%3)*5,3,1);
 x.fillStyle='#1d1240';x.fillRect(0,0,216,1);}
// text at full size; every text drawn is logged, so a test can see what the card says
function cardText(c,t,px,cx,y,col,shadow=true){c.font=px+'px "Press Start 2P",monospace';c.textAlign='center';c.textBaseline='alphabetic';CARD.texts.push(t);
 if(shadow){c.fillStyle='#2b1a12';c.fillText(t,cx+Math.max(2,Math.round(px/10)),y+Math.max(2,Math.round(px/10)));}c.fillStyle=col;c.fillText(t,cx,y);}
// the biggest size (down to 14 px) at which the text still fits the width
function cardFit(c,t,px,maxW){while(px>14){c.font=px+'px "Press Start 2P",monospace';if(c.measureText(t).width<=maxW)break;px-=2;}return px;}
// spec: {head, title, art:[{n,fr,x,fy,sc,flip}], medal:0-3, stars:0-3|null, lines:[], chords:[], share:'the text beside the picture', file}
async function drawCard(spec){
 try{await document.fonts.load('20px "Press Start 2P"');}catch(e){}
 CARD={w:CARD_W,h:CARD_H,texts:[],how:'',spec};
 const lo=document.createElement('canvas');lo.width=CARD_W/CARD_PX;lo.height=CARD_H/CARD_PX;const lx=lo.getContext('2d');lx.imageSmoothingEnabled=false;
 cardWorld(lx);for(const a of spec.art||[])cardSpr(lx,a.n,a.fr||0,a.x,a.fy,a.sc,a.flip);
 const cv=document.createElement('canvas');cv.width=CARD_W;cv.height=CARD_H;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(lo,0,0,CARD_W,CARD_H);
 // the TAVI logo from the home screen, three times its size
 const lg=$('logo');if(lg&&lg.width)c.drawImage(lg,(CARD_W-512)/2,16,512,192);
 cardText(c,spec.head,Math.min(52,cardFit(c,spec.head,52,980)),CARD_W/2,272,'#ffe066');
 if(spec.title)cardText(c,spec.title,cardFit(c,spec.title,36,980),CARD_W/2,334,'#fff4dc');
 // the medal and the stars
 const row=[];if(spec.medal)row.push(UIK[['','medal_bronze','medal_silver','medal_gold'][spec.medal]]);if(spec.stars!=null)for(let i=0;i<3;i++)row.push(UIK[i<spec.stars?'star_big_full':'star_big_empty']);
 const ims=await Promise.all(row.map(cardImg)),sz=ims.length>3?110:130,gap=14,tw=ims.length*sz+(ims.length-1)*gap;let X=(CARD_W-tw)/2;
 for(const i of ims){if(i)c.drawImage(i,Math.round(X),850,sz,sz);X+=sz+gap;}
 let y=1020;for(const t of spec.lines||[]){cardText(c,t,cardFit(c,t,30,980),CARD_W/2,y,'#fff4dc');y+=48;}
 // the chords of the fight as little plaques, up to 8, centred row by row
 const ch=(spec.chords||[]).slice(0,8);if(ch.length){c.font='28px "Press Start 2P",monospace';const ws=ch.map(n=>Math.ceil(c.measureText(n).width)+36),rows=[[]];let rw=0;
  ch.forEach((n,i)=>{if(rw+ws[i]>940&&rows[rows.length-1].length){rows.push([]);rw=0;}rows[rows.length-1].push(i);rw+=ws[i]+14;});
  let ry=y-10;for(const r of rows){const tot=r.reduce((a,i)=>a+ws[i]+14,-14);let rx=(CARD_W-tot)/2;for(const i of r){c.fillStyle='#2b1a12';c.fillRect(rx,ry,ws[i],56);c.fillStyle='#fff4dc';c.fillRect(rx+4,ry+4,ws[i]-8,48);cardText(c,ch[i],28,rx+ws[i]/2,ry+39,'#2b1a12',false);rx+=ws[i]+14;}ry+=68;}y=ry;}
 // the invitation
 cardText(c,'Play free at',26,CARD_W/2,CARD_H-86,'#ffc23d');cardText(c,GAME_URL,cardFit(c,GAME_URL,26,980),CARD_W/2,CARD_H-40,'#fff4dc');
 c.strokeStyle='#ffc23d';c.lineWidth=10;c.strokeRect(5,5,CARD_W-10,CARD_H-10);
 return cv;}
// the boss win card: the boss next to the hero, three stars, the chords right in the fight, the level
function bossCardSpec(C,st,tier,chords,ok){const k=CARD_BOSS[C.boss]||CARD_BOSS.metro;
 return {head:'BOSS DEFEATED!',title:String(C.bossName||'THE BOSS'),medal:st,stars:st,lines:[ok+' chords right \u00b7 '+TIERS[tier].name],chords,
  art:[{n:k[0],fr:0,x:150,fy:166,sc:C.boss=='bell'?.5:.6,flip:!!k[1]},{n:'h_victory',fr:3,x:52,fy:166,sc:1.1}],
  share:'I beat '+celeTitleCase(C.bossName||'a boss')+' in TAVI, the piano chord adventure!',file:'tavi-boss'};}
// a milestone card (B-1123): the hero or the buddy, a medal, the line
function celeCardSpec(i){const art=i.buddy?[{n:i.buddy,fr:2,x:108,fy:166,sc:1.6}]:[{n:'h_victory',fr:3,x:108,fy:166,sc:1.2}];// TODO(art): the trophy / chest opening goes here when it exists
 return {head:i.title.toUpperCase(),title:i.line,medal:i.medal||0,stars:null,lines:[],chords:[],art,share:i.title+' '+i.line+' in TAVI, the piano chord adventure!',file:'tavi-milestone'};}
// B-1112: the system share sheet with the picture; where it cannot take a file, the picture is saved and the link copied
async function shareCard(spec,btn){
 const set=t=>{if(btn)btn.textContent=t;},was=btn?btn.textContent:'';if(btn)btn.disabled=true;
 try{const cv=await drawCard(spec),blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob){set('Could not make the card');return;}
  const f=new File([blob],spec.file+'.png',{type:'image/png'}),text=spec.share+' Play free: '+GAME_URL;CARD.size=blob.size;
  try{if(navigator.share&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'TAVI',text});CARD.how='share';set('Shared \u2713');return;}}
  catch(e){if(e&&e.name=='AbortError'){set(was);return;}}// the player closed the sheet: nothing else to do
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=f.name;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);CARD.how='download';
  try{await navigator.clipboard.writeText(GAME_URL);set('Saved \u00b7 link copied \u2713');}catch(e){set('Saved \u2713');}
 }finally{if(btn)btn.disabled=false;}}
