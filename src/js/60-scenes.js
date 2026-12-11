// 60-scenes.js (story/data): Story frames drawn in the engine (rooms, kid sprites) and the scene renderer.
// ---------- story frames drawn in the engine until the Gemini art arrives ----------

// the kid's bedroom in the real world (chapter 1 opening), drawn in code
function pjKid(n='h_idle'){const k=n+'@pj';if(!im[k]&&im[n]){im[k]=remap(im[n],(r,gg,b,l)=>l<34?[r,gg,b]:(l<90&&Math.abs(r-b)<40)?[l*.5+40,l*.7+60,l*.9+110]:[r,gg,b]);META[k]=META[n];}return k;}
function drawRoom(glow){const c=g;
 c.fillStyle='#2a2140';c.fillRect(VX0,VY0,LW,LH);for(let x=Math.floor(VX0/24)*24;x<VX1;x+=24){c.fillStyle='#30264a';c.fillRect(x,0,12,GY-40);}
 c.fillStyle='#1c1530';c.fillRect(VX0,GY-44,LW,8);
 c.fillStyle='#5a3a2a';c.fillRect(VX0,GY-36,LW,VY1-GY+36);for(let y=GY-36;y<VY1;y+=10){c.fillStyle='#4a2e20';c.fillRect(VX0,y,LW,2);for(let x=Math.floor(VX0/80)*80+((y/10)&1)*40;x<VX1;x+=80)c.fillRect(x,y,2,10);}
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
// chapter 4 scene props: a traffic light stuck on yellow, a lift stopped between floors
function drawLight(x){R(g,x-3,FY-150,6,150,'#14121e');R(g,x-12,FY-190,24,60,'#14121e');R(g,x-10,FY-188,20,56,'#2a2638');
 for(const [dy,c,on] of [[-184,'#e8323c',0],[-166,'#ffd23a',1],[-148,'#4acb7a',0]]){pxDisc(g,x,FY+dy+6,7,on?c:'#2a1820');if(on){g.globalAlpha=.3;pxDisc(g,x,FY+dy+6,16,c);g.globalAlpha=1;}}}
function drawLift(x){R(g,x-32,FY-210,64,210,'#1c1830');for(let y=FY-200;y<FY-16;y+=18)for(const dx of [-24,-4+14,10+14])if(dx!=-24||y%36)R(g,x+dx-4,y,8,8,(y*7+dx)%5?'#2a2848':'#5a4a30');
 R(g,x-9,FY-190,18,170,'#0a0810');R(g,x-8,FY-132,16,24,'#ffd23a');R(g,x-8,FY-132,16,3,'#fff0a0');R(g,x-1,FY-130,2,20,'#8a6a1a');pfText(g,'STUCK',x-19,FY-206,2,'#ff6b6b');}
// chapter 5 scene props: Dimi's crooked house (windows full of shadows), a glow of solid mud, the far volcano
function drawHouse(x,open){g.save();g.translate(x,FY+2);g.rotate(-.07);
 R(g,-60,-110,120,110,'#2a1c3a');R(g,-60,-110,6,110,'#3d2a54');R(g,54,-110,6,110,'#1a1026');
 g.fillStyle='#1a1026';g.beginPath();g.moveTo(-76,-108);g.lineTo(0,-176);g.lineTo(76,-108);g.closePath();g.fill();R(g,-76,-110,152,6,'#3d2a54');
 for(const wx of [-42,22]){R(g,wx,-86,28,30,'#0a0414');R(g,wx+2,-84,24,26,open?'#ffd56b':'#3a5a2a');for(let i=0;i<3;i++)R(g,wx+4+i*8,-84,3,26,'#0a0414');R(g,wx+8,-76,4,6,'#0a0414');R(g,wx+16,-76,4,6,'#0a0414');R(g,wx+11,-66,6,8,'#0a0414');}
 R(g,-12,-52,24,52,'#0a0414');R(g,-10,-50,20,50,open?'#ffd56b':'#14081e');R(g,6,-26,3,3,'#e8d27a');g.restore();}
function drawVolcano(x,w,h){g.fillStyle='#120a1e';g.beginPath();g.moveTo(x-w/2,GY+8);g.lineTo(x-w*.1,GY+8-h);g.lineTo(x+w*.1,GY+8-h);g.lineTo(x+w/2,GY+8);g.closePath();g.fill();
 const gr=g.createRadialGradient(x,GY-h,4,x,GY-h,70);gr.addColorStop(0,'rgba(255,120,60,.75)');gr.addColorStop(1,'rgba(255,60,40,0)');g.fillStyle=gr;g.fillRect(x-90,GY-h-80,180,160);R(g,x-w*.1,GY+8-h,w*.2,4,'#ff7a3a');}
const SPECIAL=new Set();// Gemini art only for special moments
// B-1039: the cache is per frame shape (the picture area's size, rounded), so a turned phone gets a fresh frame
function storyAspect(){const r=$('sImg').getBoundingClientRect();return r.width>40&&r.height>40?r.width/r.height:W/H;}
function storySrc(k){if(SPECIAL.has(k)&&IMG[k])return IMG[k];if(!SCENES[k])return SCN[k]||(SCN[k]=IMG[k]||'');const ar=storyAspect(),key=k+'@'+sceneSize(ar).join('x');return SCN[key]||(SCN[key]=renderScene(k,ar));}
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
 s7:{w:'meadow',lit:1,draw(){const c2=mk(LW,LH),x2=c2.getContext('2d');x2.translate(OX,OY);const sv=[G.world,G.color];G.world='forest';G.color=0;const g0=g;g=x2;drawWorld(x2,false);g=g0;[G.world,G.color]=sv;
  const gr=g.createLinearGradient(330,0,520,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,1)');x2.globalCompositeOperation='destination-in';x2.fillStyle=gr;x2.fillRect(VX0,VY0,LW,LH);g.drawImage(c2,VX0,VY0);
  shadow(170,FY+2,80);spr('b_healed',0,170,FY+2,1.05);spr('h_idle',1,290,FY,1.15);}},
 f1:{w:'forest',lit:0,draw(){spr('h_idle',0,190,FY,1.25);}},
 f2:{w:'forest',lit:0,draw(){g.fillStyle='#14121c';g.fillRect(360,138,VX1-360,10);g.fillRect(380,148,40,4);spr('dim_idle',0,470,142,1.15,true);drawKey(430,98);spr('h_idle',1,160,FY,1.2);}},
 f3:{w:'forest',lit:0,splat:[420,FY-30,180],draw(){spr('h_attack',5,230,FY,1.25);}},
 f4:{w:'forest',lit:.08,draw(){spr('h_idle',2,170,FY,1.2);drawCage({x:430,round:0,rounds:[0,0,0],ph:'call',t:0});}},
 f5:{w:'forest',lit:.6,draw(){spr('h_victory',3,230,FY,1.2);spr('min_idle',1,340,FY,1.05);}},
 f6:{w:'forest',lit:0,draw(){drawWillow({x:480,anim:'b_warn',at:-9,flash:0});spr('h_idle',0,160,FY,1.1);spr('min_idle',0,100,FY,.9);}},
 f7:{w:'forest',lit:1,draw(){drawWillow({x:480,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.15);spr('min_idle',2,120,FY,.95);}},
 p1:{w:'peaks',lit:0,draw(){drawGapAt(250,190,'open',0);spr('h_idle',0,150,FY,1.2);spr('min_idle',0,90,FY,.95);}},
 p2:{w:'peaks',lit:0,draw(){drawGapAt(230,190,'open',0);sprRot('mag_r',190,FY-4,1.6,.1);sprRot('mag_b',470,FY-4,1.6,-.1);g.fillStyle='rgba(255,255,255,.7)';for(let x=230;x<430;x+=12)g.fillRect(x,FY-60+Math.round(Math.sin(x*.05)*4),6,2);}},
 p3:{w:'peaks',lit:.55,draw(){drawGapAt(230,190,'built',-9);spr('mag_hug',0,330,FY-30,1.15);spr('h_victory',3,150,FY,1.1);}},
 p4:{w:'peaks',lit:0,draw(){drawBell({x:470,anim:'b_warn',lift:0,ring:-9,flash:0});spr('h_idle',0,160,FY,1.1);spr('min_idle',0,100,FY,.9);}},
 p5:{w:'peaks',lit:1,draw(){drawBell({x:470,anim:'b_healed',lift:0,ring:-9,flash:0});spr('h_victory',4,200,FY,1.1);spr('min_idle',2,120,FY,.95);spr('mag_hug',0,280,FY-80,1);}},
 p6:{w:'peaks',lit:0,draw(){g.fillStyle='rgba(12,8,24,.72)';g.fillRect(VX0,VY0,LW,LH);g.fillStyle='rgba(255,213,107,.5)';pxDisc(g,W/2,30,10,'rgba(255,213,107,.6)');g.fillStyle='#1c1828';g.fillRect(280,FY-26,110,30);spr('dim_idle',0,335,FY-24,1.3);}},
 c1:{w:'city',lit:.3,draw(){spr('h_idle',0,190,FY,1.25);spr('min_idle',0,120,FY,.95);}},
 c2:{w:'city',lit:.2,draw(){drawLight(430);drawLift(560);sprRot('mag_r',280,FY-46,1.3,.12);sprRot('mag_b',350,FY-48,1.3,-.12);spr('h_idle',1,170,FY,1.15);spr('min_idle',1,110,FY,.9);}},
 c3:{w:'city',lit:0,splat:[430,FY-30,210],draw(){spr('h_attack',5,230,FY,1.25);spr('min_idle',2,130,FY,.9);for(let i=0;i<8;i++){const x=280+i*20,y=FY-60-Math.sin(i*.8)*14;g.fillStyle='#ffd56b';g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 c4:{w:'city',lit:.12,draw(){spr('h_idle',2,170,FY,1.2);spr('min_idle',1,110,FY,.95);drawPole({x:430,round:0,rounds:[0,0,0],ph:'call',t:0});}},
 c5:{w:'city',lit:.6,draw(){drawPole({x:450,round:3,rounds:[0,0,0],ph:'open',t:-9});spr('h_victory',3,200,FY,1.2);spr('min_idle',2,130,FY,.95);spr('sev_fly',2,330,FY-120,1.5);fxDraw('x7i',3,330,FY-140,1.3,.8);}},
 c6:{w:'city',lit:0,draw(){g.fillStyle='rgba(4,3,12,.55)';g.fillRect(VX0,VY0,LW,LH);spr('h_idle',1,160,FY,1.15);spr('sev_fly',3,250,FY-100,1.2);spr('dim_run',2,470,FY-2,1.4);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(430,FY-120,2,6);g.fillRect(500,FY-130,2,6);}},
 c7:{w:'city',lit:0,draw(){drawJukebox({x:480,anim:'b_warn',at:-9,flash:0,open:0});spr('h_idle',0,160,FY,1.15);spr('min_idle',0,100,FY,.9);spr('sev_fly',1,240,FY-100,1.1);}},
 c8:{w:'city',lit:1,draw(){drawJukebox({x:480,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.2);spr('min_idle',2,130,FY,.95);spr('sev_fly',4,300,FY-110,1.2);for(let i=0;i<14;i++){const x=(i*47)%W,y=40+(i*61)%160;g.fillStyle=['#ff4fa8','#4fe6ff','#ffd56b'][i%3];g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 d1:{w:'swamp',lit:.3,draw(){spr('h_idle',0,190,FY,1.25);spr('min_idle',0,120,FY,.95);spr('sev_fly',0,270,FY-110,1.2);}},
 d2:{w:'swamp',lit:.1,draw(){drawHouse(470,0);spr('h_idle',1,170,FY,1.2);spr('min_idle',1,105,FY,.95);spr('sev_fly',1,250,FY-110,1.1);}},
 d3:{w:'swamp',lit:0,splat:[400,FY-30,220],draw(){spr('h_attack',5,230,FY,1.25);spr('min_idle',2,130,FY,.9);for(let i=0;i<8;i++){const x=280+i*20,y=FY-60-Math.sin(i*.8)*14;g.fillStyle='#b8ff6a';g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 d4:{w:'swamp',lit:.05,draw(){for(let i=0;i<12;i++){const x=300+(i*53)%300,y=70+(i*37)%190;g.fillStyle='rgba(184,255,106,.8)';g.fillRect(x,y,3,3);g.fillStyle='rgba(184,255,106,.25)';g.fillRect(x-2,y-2,7,7);}spr('h_idle',2,170,FY,1.2);spr('min_idle',1,110,FY,.95);}},
 d5:{w:'swamp',lit:.1,draw(){drawHouse(540,1);spr('dim_idle',2,400,FY,1.25,true);spr('h_idle',0,170,FY,1.2);spr('min_idle',2,110,FY,.95);}},
 d6:{w:'swamp',lit:0,draw(){drawShadow({x:480,anim:'b_warn',at:-9,flash:0,open:0});spr('h_idle',0,150,FY,1.1);spr('min_idle',0,95,FY,.9);spr('sev_fly',1,210,FY-100,1.1);}},
 d7:{w:'swamp',lit:1,draw(){drawShadow({x:420,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.2);spr('min_idle',2,130,FY,.95);spr('sev_fly',4,290,FY-110,1.2);}},
 d8:{w:'swamp',lit:.6,draw(){spr('dim_idle',1,330,FY,1.3);spr('h_idle',2,190,FY,1.2);spr('min_idle',1,120,FY,.95);spr('sev_fly',2,420,FY-110,1.1);}},
 d9:{w:'swamp',lit:.8,draw(){drawVolcano(560,220,90);for(let i=0;i<3;i++)pfText(g,'Z',506+i*16,GY-150-i*16,2+i,'rgba(255,255,255,.7)');spr('dim_idle',2,330,FY,1.25);spr('h_idle',0,190,FY,1.2);spr('min_idle',2,120,FY,.95);spr('sev_fly',3,260,FY-110,1.1);}},
 i1:{w:'isles',lit:.3,draw(){spr('h_idle',0,200,FY,1.25);spr('min_idle',0,140,FY,.95);spr('dim_idle',1,90,FY,.9);spr('sev_fly',0,285,FY-110,1.2);}},
 i2:{w:'isles',lit:.2,draw(){drawGapAt(330,150,'open',0,0);sprRot('mag_r',365,FY-120,1.2,.12);sprRot('mag_b',445,FY-124,1.2,-.12);spr('h_idle',1,200,FY,1.2);spr('min_idle',1,140,FY,.9);spr('dim_idle',2,90,FY,.85);spr('sev_fly',1,270,FY-100,1.1);}},
 i3:{w:'isles',lit:0,splat:[400,FY-30,220],draw(){drawGapAt(330,150,'built',-9,0);spr('wp_isles_crystal_on',0,318,FY,.9);spr('h_attack',5,230,FY,1.25);spr('min_idle',2,160,FY,.9);for(let i=0;i<9;i++){const x=300+i*18,y=FY-70-Math.sin(i*.8)*14;g.fillStyle=['#bff6ff','#ffd6f6','#fff3b0'][i%3];g.fillRect(x,y,4,4);g.fillRect(x+3,y-8,1,9);}}},
 i4:{w:'isles',lit:.15,draw(){drawMirror({x:470,round:0,rounds:[0,0,0],sets:[{names:['Caug','C','Gaug'],at:1}],ph:'ans',t:-9,mk:2,scene:1});spr('h_idle',2,190,FY,1.2);spr('min_idle',1,130,FY,.95);spr('dim_idle',0,80,FY,.9);}},
 i5:{w:'isles',lit:.6,draw(){drawMirror({x:470,round:3,rounds:[0,0,0],sets:[{names:['Caug','C','Gaug'],at:1}],leaving:{S:{names:['Caug','C','Gaug'],at:1},t:-9},ph:'open',t:-9,scene:1});spr('h_victory',3,200,FY,1.2);spr('min_idle',2,140,FY,.95);spr('dim_idle',1,90,FY,.9);for(let i=0;i<10;i++){const x=300+(i*37)%260,y=60+(i*53)%200;g.fillStyle=['#ffe9a0','#bff6ff','#ffd6f6'][i%3];g.fillRect(x,y,3,3);g.fillRect(x-2,y+1,7,1);}}},
 i6:{w:'isles',lit:0,draw(){drawPrism({x:480,anim:'b_warn',at:-9,flash:0,open:0});spr('h_idle',0,180,FY,1.1);spr('min_idle',0,125,FY,.9);spr('dim_idle',2,80,FY,.85);spr('aug_run',0,40,FY,.8);spr('sev_fly',1,235,FY-100,1.1);}},
 i7:{w:'isles',lit:1,draw(){drawRainbowArc(260,GY-10,230);drawRainbowArc(480,GY-30,170);drawPrism({x:440,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.2);spr('min_idle',2,140,FY,.95);spr('dim_idle',1,90,FY,.9);spr('aug_run',0,45,FY,.85);spr('sev_fly',4,300,FY-110,1.2);}},
 i8:{w:'isles',lit:.6,draw(){g.fillStyle='rgba(96,98,108,.6)';g.fillRect(VX0,VY0,LW,GY-40-VY0);drawVolcano(540,260,120);g.fillStyle='rgba(235,240,255,.85)';for(let i=0;i<46;i++){const x=(i*97)%W,y=(i*53)%(GY-60),l=6+(i*7)%18;if(x>300)g.fillRect(x,y,l,2);}g.fillStyle='#e8f0ff';for(const [x,y] of [[470,40],[500,110],[560,70]]){g.fillRect(x,y,3,20);g.fillRect(x+3,y+18,3,18);g.fillRect(x-3,y+34,3,16);}spr('h_idle',2,200,FY,1.2);spr('min_idle',1,140,FY,.95);spr('dim_idle',2,90,FY,.9);spr('aug_run',0,45,FY,.85);spr('sev_fly',3,280,FY-110,1.1);}},
 v1:{w:'volcano',lit:.15,grey:.55,draw(){spr('h_idle',0,190,FY,1.25);spr('min_idle',0,130,FY,.95);spr('dim_idle',1,85,FY,.9);spr('aug_run',0,45,FY,.85);spr('sev_fly',0,270,FY-110,1.2);}},
 v2:{w:'volcano',lit:.1,draw(){G.grey=1;for(const [w,x0,x1] of [['meadow',230,370],['forest',370,500],['city',500,VX1]]){const c2=worldShot(w,.05);g.save();g.beginPath();g.rect(x0,0,x1-x0,GY+70);g.clip();g.drawImage(c2,VX0,VY0);g.restore();}G.grey=0;
  for(const x of [230,370,500])for(let y=0;y<GY+70;y+=6)R(g,x-3+((y*7)%5),y,6,3,(y/6|0)%2?'#e8eef4':'#6d727c');
  spr('h_idle',1,175,FY,1.25);spr('min_idle',1,120,FY,.95);spr('dim_idle',2,75,FY,.9);spr('aug_run',0,38,FY,.85);spr('sev_fly',1,215,FY-110,1.15);}},
 v3:{w:'meadow',lit:0,grey:1,draw(){staticNoise(g,.7,4);for(let i=0;i<5;i++){const y=60+((i*83)%200);R(g,VX0,y,LW,3,i%2?'rgba(232,238,244,.5)':'rgba(20,20,26,.5)');}
  spr('h_idle',2,190,FY,1.25);spr('min_idle',1,130,FY,.95);spr('dim_idle',0,85,FY,.9);spr('aug_run',0,45,FY,.85);spr('sev_fly',2,280,FY-110,1.15);}},
 v4:{w:'meadow',lit:.55,draw(){// B-1020: all six healed bosses come to help; the ground ones stand on the ground line (FY), the Bell and the Prism float
  drawFriends(FRIENDS_SCENE);
  spr('h_victory',3,175,FY,1.2);spr('min_idle',2,120,FY,.95);spr('dim_idle',1,75,FY,.9);spr('aug_run',0,38,FY,.85);spr('sev_fly',3,225,FY-110,1.1);}},
 v5:{w:'volcano',lit:0,grey:.4,draw(){drawStatic({x:470,anim:'b_idle',at:-9,flash:0,lift:0});spr('h_idle',0,180,FY,1.15);spr('min_idle',0,125,FY,.9);spr('dim_idle',2,80,FY,.85);spr('aug_run',0,40,FY,.8);spr('sev_fly',1,235,FY-100,1.1);}},
 v6:{w:'volcano',lit:.25,draw(){drawStatic({x:480,anim:'b_core',at:-9,flash:0,lift:1,open:1});pfText(g,'G7',520,GY-262,5,'#9fd3ff');spr('h_attack',4,210,FY,1.2);spr('min_atk',4,150,FY,.9);spr('dim_atk',4,100,FY,.85);spr('aug_atk',4,55,FY,.85);spr('sev_fly',3,265,FY-110,1.1);
  for(let i=0;i<12;i++){const x=250+i*18,y=FY-80-Math.sin(i*.7)*22;g.fillStyle=['#ff6b8a','#ffd56b','#7be08a','#6bc8ff','#b98aff'][i%5];g.fillRect(x,y,5,5);g.fillRect(x+4,y-9,2,10);}}},
 v7:{w:'volcano',lit:1,draw(){for(const [w,x0,x1] of [['meadow',VX0,200],['forest',200,420],['peaks',420,VX1]]){const c2=worldShot(w,1);g.save();g.beginPath();g.rect(x0,0,x1-x0,GY+70);g.clip();g.globalAlpha=.85;g.drawImage(c2,VX0,VY0);g.restore();}
  drawStatic({x:470,anim:'b_healed',at:-9,flash:0});spr('h_victory',4,200,FY,1.2);spr('min_idle',2,140,FY,.95);spr('dim_idle',1,95,FY,.9);spr('aug_run',0,50,FY,.85);spr('sev_fly',4,300,FY-110,1.2);}},
 v8:{bg:()=>drawRoom(1),draw(){spr(pjKid(),0,325,FY-4,1.6);g.globalAlpha=.35;pxDisc(g,472,GY-82,16,'#ffd56b');g.globalAlpha=1;R(g,468,GY-90,5,12,'#ffd56b');R(g,472,GY-92,8,3,'#ffd56b');pxDisc(g,468,GY-78,4,'#ffd56b');}},
 c9:{w:'city',lit:1,draw(){const gr=g.createLinearGradient(330,0,540,0);gr.addColorStop(0,'rgba(40,20,70,0)');gr.addColorStop(1,'rgba(28,14,50,.94)');g.fillStyle=gr;g.fillRect(330,VY0,VX1-330,LH);
  R(g,430,GY+8,VX1-430,VY1-GY-8,'#2a1a3e');for(let i=0;i<7;i++){R(g,440+i*28,GY+16+(i%3)*10,18,2,'#5a3a7a');R(g,452+i*26,GY+30+(i%2)*8,10,2,'#6aa07a');}
  g.fillStyle='rgba(150,110,200,.25)';for(let j=0;j<4;j++)g.fillRect(380,GY-26+j*10,VX1-380,8);
  spr('dim_run',1,575,FY-4,.95);spr('h_idle',2,170,FY,1.2);spr('min_idle',1,110,FY,.95);spr('sev_fly',0,260,FY-100,1.1);}},
};
function worldShot(w,lit,dist=320,sw=W,sh=H){const ext=sceneView&&sw==W,c=ext?mk(LW,LH):mk(W,H),x=c.getContext('2d');x.imageSmoothingEnabled=false;if(ext)x.translate(OX,OY);const sv={world:G.world,color:G.color,dist:G.dist,grey:G.grey};G.world=w;G.color=lit;G.dist=dist;try{drawWorld(x,lit>=1);}catch(e){console.error(e);}finally{Object.assign(G,sv);}if(sw==W)return c;const o=mk(sw,sh),ox=o.getContext('2d');ox.imageSmoothingEnabled=false;ox.drawImage(c,0,0,sw,sh);return o;}
// B-1039: a scene is drawn for the shape of the picture area on this screen (ar = width / height). The engine's view (LW, LH, OX, OY, VX0..VX1, VY0..VY1) is widened (or heightened) for the render, so the world fills the whole frame and nothing needs the blurred side bands; the hero, party and props keep their play-area places (the middle 640x360), so the composition holds.
let sceneView=false;
function sceneSize(ar){ar=Math.max(.9,Math.min(3.4,ar||W/H));return ar>=W/H?[Math.ceil(H*ar),H]:[W,Math.ceil(W/ar)];}
function renderScene(k,ar){const D_=SCENES[k];if(!D_)return '';const [lw,lh]=sceneSize(ar),c=mk(lw,lh),x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const sv={world:G.world,color:G.color,dist:G.dist,grey:G.grey},g0=g,pl=parts.length,vw=[LW,LH,OX,OY,VX0,VX1,VY0,VY1,STARS];
 LW=lw;LH=lh;OX=Math.floor((lw-W)/2);OY=Math.floor((lh-H)/2);VX0=-OX;VX1=LW-OX;VY0=-OY;VY1=LH-OY;buildStars();
 for(const d of RAIN)d.x=VX0+Math.random()*(LW+60);
 G.world=D_.w||'meadow';G.color=D_.lit;G.dist=320;G.grey=D_.grey||0;g=x;sceneView=true;x.translate(OX,OY);
 try{if(D_.bg)D_.bg();else drawWorld(x,false);if(D_.splat){const c2=mk(LW,LH),x2=c2.getContext('2d');x2.translate(OX,OY);drawWorld(x2,true);x2.globalCompositeOperation='destination-in';x2.beginPath();x2.ellipse(D_.splat[0],D_.splat[1],D_.splat[2],D_.splat[2]*.66,0,0,7);x2.fill();x.drawImage(c2,VX0,VY0);}D_.draw();}
 catch(e){console.error(e);}finally{Object.assign(G,sv);g=g0;parts.length=pl;sceneView=false;[LW,LH,OX,OY,VX0,VX1,VY0,VY1,STARS]=vw;}
 return c.toDataURL('image/png');}
