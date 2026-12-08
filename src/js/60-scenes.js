// 60-scenes.js (story/data): Story frames drawn in the engine (rooms, kid sprites) and the scene renderer.
// ---------- story frames drawn in the engine until the Gemini art arrives ----------

// the kid's bedroom in the real world (chapter 1 opening), drawn in code
function pjKid(n='h_idle'){const k=n+'@pj';if(!im[k]&&im[n]){im[k]=remap(im[n],(r,gg,b,l)=>l<34?[r,gg,b]:(l<90&&Math.abs(r-b)<40)?[l*.5+40,l*.7+60,l*.9+110]:[r,gg,b]);META[k]=META[n];}return k;}
function drawRoom(glow){const c=g;
 c.fillStyle='#2a2140';c.fillRect(0,0,W,H);for(let x=0;x<W;x+=24){c.fillStyle='#30264a';c.fillRect(x,0,12,GY-40);}
 c.fillStyle='#1c1530';c.fillRect(0,GY-44,W,8);
 c.fillStyle='#5a3a2a';c.fillRect(0,GY-36,W,H);for(let y=GY-36;y<H;y+=10){c.fillStyle='#4a2e20';c.fillRect(0,y,W,2);for(let x=((y/10)&1)*40;x<W;x+=80)c.fillRect(x,y,2,10);}
 // window with the moon
 c.fillStyle='#1a1424';c.fillRect(60,60,140,120);c.fillStyle='#0e1a3a';c.fillRect(66,66,128,108);for(const s of STARS.slice(0,12)){c.fillStyle='#fff6d0';c.fillRect(66+(s.x%124),66+(s.y%100),2,2);}
 pxDisc(c,150,100,14,'#fbf6dc');c.fillStyle='#1a1424';c.fillRect(128,66,4,108);c.fillRect(66,118,128,4);c.fillStyle='#7a4a6a';c.fillRect(48,54,20,140);c.fillRect(192,54,20,140);
 // moonlight on the floor
 c.globalAlpha=.12;c.fillStyle='#cfe6ff';c.beginPath();c.moveTo(66,180);c.lineTo(194,180);c.lineTo(300,H);c.lineTo(120,H);c.closePath();c.fill();c.globalAlpha=1;
 // upright piano
 const px=370;c.fillStyle='#1a0e0a';c.fillRect(px-4,GY-150,212,160);c.fillStyle='#4a261a';c.fillRect(px,GY-146,204,152);c.fillStyle='#6a3a26';c.fillRect(px,GY-146,204,6);
 c.fillStyle='#2a1610';c.fillRect(px+20,GY-130,164,50);c.fillStyle='#f4ecd8';c.fillRect(px+70,GY-124,64,40);c.fillStyle='#8a7a6a';for(let i=0;i<5;i++)c.fillRect(px+76,GY-116+i*6,52,1);
 c.fillStyle='#120a08';c.fillRect(px-8,GY-72,220,20);c.fillStyle='#fff';for(let k=0;k<26;k++)c.fillRect(px-6+k*8.4,GY-68,7,14);c.fillStyle='#120a08';for(let k=0;k<26;k++)if([1,2,4,5,6].includes(k%7))c.fillRect(px-1+k*8.4,GY-68,5,8);
 c.fillStyle='#3a1e14';c.fillRect(px+6,GY-52,12,62);c.fillRect(px+186,GY-52,12,62);
 // lamp
 c.fillStyle='#d9a441';c.fillRect(px+170,GY-176,26,16);c.fillStyle='#3a2a20';c.fillRect(px+181,GY-160,4,12);c.globalAlpha=.15;pxDisc(c,px+183,GY-160,46,'#ffd56b');c.globalAlpha=1;
 if(glow){for(const [r,a] of [[150,.08],[110,.1],[70,.14],[40,.2]]){c.globalAlpha=a;pxDisc(c,px+100,GY-70,r,'#ffd56b');}c.globalAlpha=1;}}
function vortex(cx,cy){for(let i=0;i<60;i++){const a=i*.45+T*2,r=10+i*2.4,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.6;g.globalAlpha=1-i/60;g.fillStyle=i%3?'#ffd56b':'#fff4dc';g.fillRect(Math.round(x),Math.round(y),3,3);if(i%6==0){g.fillRect(Math.round(x)+2,Math.round(y)-7,1,8);}}g.globalAlpha=1;}
const SCN={};
const SPECIAL=new Set();// Gemini art only for special moments
function storySrc(k){if(SPECIAL.has(k)&&IMG[k])return IMG[k];return SCN[k]||(SCN[k]=SCENES[k]?renderScene(k):IMG[k]||'');}
function drawKey(x,y){g.fillStyle='#ffd56b';g.fillRect(x,y,14,4);g.fillRect(x+10,y+4,2,4);g.fillRect(x+6,y+4,2,3);g.fillStyle='#ffd56b';g.fillRect(x-8,y-4,8,12);g.fillStyle='#1a1424';g.fillRect(x-6,y-1,4,6);}
const SCENES={
 s1:{bg:()=>drawRoom(0),draw(){spr(pjKid(),0,325,FY-4,1.6);}},
 s1b:{bg:()=>drawRoom(1),draw(){vortex(440,190);sprRot(pjKid('h_jump'),400,215,1.4,.7,1,3);}},
 s2:{w:'meadow',lit:0,draw(){spr('h_idle',0,200,FY,1.25);pfText(g,'?',214,FY-112,4,'#fff4dc');pfText(g,'?',236,FY-126,3,'#cfc6b8');}},
 s3:{w:'meadow',lit:0,splat:[430,FY-30,150],draw(){spr('fl_d',0,440,FY,1.4);spr('h_attack',5,240,FY,1.25);for(let i=0;i<8;i++){const x=280+i*20,y=FY-60-Math.sin(i*.8)*14;g.fillStyle='#ffd56b';g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 s4:{w:'meadow',lit:.05,draw(){g.fillStyle='#1a1418';for(const [x,w] of [[330,70],[450,50],[540,60]]){for(let k=0;k<w;k+=2)g.fillRect(x+k,GY+2+Math.round(Math.sin(k*.4)*2),2,3);g.fillRect(x+w/2-6,GY,12,6);}
  spr('imp_walk',1,365,FY,1.1);spr('imp_walk',4,475,FY,1);spr('imp_walk',6,570,FY,1.15);spr('h_idle',2,170,FY,1.2);}},
 s5:{w:'meadow',lit:.1,draw(){shadow(470,FY+2,100);spr('b_warn',6,470,FY+2,1.45);spr('h_idle',0,170,FY,1.15);g.fillStyle='rgba(255,60,30,.25)';g.beginPath();g.arc(462,FY-80,34,0,7);g.fill();}},
 s6:{w:'meadow',lit:1,draw(){shadow(460,FY+2,100);spr('b_healed',3,460,FY+2,1.35);spr('h_victory',4,210,FY,1.2);for(let i=0;i<14;i++){const x=(i*47)%W,y=40+(i*61)%160;g.fillStyle=i%2?'#ffd56b':'#ff9fd0';g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 s7:{w:'meadow',lit:1,draw(){const c2=mk(W,H),x2=c2.getContext('2d');const sv=[G.world,G.color];G.world='forest';G.color=0;const g0=g;g=x2;drawWorld(x2,false);g=g0;[G.world,G.color]=sv;
  const gr=g.createLinearGradient(330,0,520,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,1)');x2.globalCompositeOperation='destination-in';x2.fillStyle=gr;x2.fillRect(0,0,W,H);g.drawImage(c2,0,0);
  shadow(170,FY+2,80);spr('b_healed',0,170,FY+2,1.05);spr('h_idle',1,290,FY,1.15);}},
 f1:{w:'forest',lit:0,draw(){spr('h_idle',0,190,FY,1.25);}},
 f2:{w:'forest',lit:0,draw(){g.fillStyle='#14121c';g.fillRect(360,138,W-360,10);g.fillRect(380,148,40,4);spr('dim_idle',0,470,142,1.15,true);drawKey(430,98);spr('h_idle',1,160,FY,1.2);}},
 f3:{w:'forest',lit:0,splat:[420,FY-30,180],draw(){spr('h_attack',5,230,FY,1.25);}},
 f4:{w:'forest',lit:.08,draw(){spr('h_idle',2,170,FY,1.2);drawCage({x:430,round:0,ph:'call',t:0});}},
 f5:{w:'forest',lit:.6,draw(){spr('h_victory',3,230,FY,1.2);spr('min_idle',1,340,FY,1.05);}},
 f6:{w:'forest',lit:0,draw(){drawWillow({x:480,anim:'b_warn',at:-9,flash:0});spr('h_idle',0,160,FY,1.1);spr('min_idle',0,100,FY,.9);}},
 f7:{w:'forest',lit:1,draw(){drawWillow({x:480,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.15);spr('min_idle',2,120,FY,.95);}},
 p1:{w:'peaks',lit:0,draw(){drawGapAt(250,190,'open',0);spr('h_idle',0,150,FY,1.2);spr('min_idle',0,90,FY,.95);}},
 p2:{w:'peaks',lit:0,draw(){drawGapAt(230,190,'open',0);sprRot('mag_r',190,FY-4,1.6,.1);sprRot('mag_b',470,FY-4,1.6,-.1);g.fillStyle='rgba(255,255,255,.7)';for(let x=230;x<430;x+=12)g.fillRect(x,FY-60+Math.round(Math.sin(x*.05)*4),6,2);}},
 p3:{w:'peaks',lit:.55,draw(){drawGapAt(230,190,'built',-9);spr('mag_hug',0,330,FY-30,1.15);spr('h_victory',3,150,FY,1.1);}},
 p4:{w:'peaks',lit:0,draw(){drawBell({x:470,anim:'b_warn',lift:0,ring:-9,flash:0});spr('h_idle',0,160,FY,1.1);spr('min_idle',0,100,FY,.9);}},
 p5:{w:'peaks',lit:1,draw(){drawBell({x:470,anim:'b_healed',lift:0,ring:-9,flash:0});spr('h_victory',4,200,FY,1.1);spr('min_idle',2,120,FY,.95);spr('mag_hug',0,280,FY-80,1);}},
 p6:{w:'peaks',lit:0,draw(){g.fillStyle='rgba(12,8,24,.72)';g.fillRect(0,0,W,H);g.fillStyle='rgba(255,213,107,.5)';pxDisc(g,W/2,30,10,'rgba(255,213,107,.6)');g.fillStyle='#1c1828';g.fillRect(280,FY-26,110,30);spr('dim_idle',0,335,FY-24,1.3);}},
};
function worldShot(w,lit,dist=320,sw=W,sh=H){const c=mk(W,H),x=c.getContext('2d');x.imageSmoothingEnabled=false;const sv={world:G.world,color:G.color,dist:G.dist};G.world=w;G.color=lit;G.dist=dist;try{drawWorld(x,lit>=1);}catch(e){console.error(e);}finally{Object.assign(G,sv);}if(sw==W)return c;const o=mk(sw,sh),ox=o.getContext('2d');ox.imageSmoothingEnabled=false;ox.drawImage(c,0,0,sw,sh);return o;}
function renderScene(k){const D_=SCENES[k];if(!D_)return '';const c=mk(W,H),x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const sv={world:G.world,color:G.color,dist:G.dist},g0=g,pl=parts.length;G.world=D_.w||'meadow';G.color=D_.lit;G.dist=320;g=x;
 try{if(D_.bg)D_.bg();else drawWorld(x,false);if(D_.splat){const c2=mk(W,H),x2=c2.getContext('2d');drawWorld(x2,true);x2.globalCompositeOperation='destination-in';x2.beginPath();x2.ellipse(D_.splat[0],D_.splat[1],D_.splat[2],D_.splat[2]*.66,0,0,7);x2.fill();x.drawImage(c2,0,0);}D_.draw();}
 catch(e){console.error(e);}finally{Object.assign(G,sv);g=g0;parts.length=pl;}
 return c.toDataURL('image/png');}

