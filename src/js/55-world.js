// 55-world.js (drawing): Drawing the world: sprites, effects, skins and palettes, the painted backgrounds, rain, and the willow and bell art.
// ---------- drawing ----------
function spr(n,fr,x,fy,sc=1,flip=false,a=1,flash=0){const m=META[n];if(!m||!im[n])return;fr=((fr%m.n)+m.n)%m.n;const w=m.fw*sc,hh=m.fh*sc;g.save();g.globalAlpha=a;g.translate(Math.round(x),Math.round(fy-m.by*sc));if(flip)g.scale(-1,1);g.drawImage(im[n],fr*m.fw,0,m.fw,m.fh,Math.round(-w/2),0,Math.round(w),Math.round(hh));if(flash>0){g.globalAlpha=a*.7;g.drawImage(wht(n),fr*m.fw,0,m.fw,m.fh,Math.round(-w/2),0,Math.round(w),Math.round(hh));}g.restore();}
function sprRot(n,x,fy,sc=1,rot=0,a=1,fr=0){const m=META[n];if(!m||!im[n])return;const w=Math.round(m.fw*sc),hh=Math.round(m.fh*sc);g.save();g.globalAlpha=a;g.translate(Math.round(x),Math.round(fy));g.rotate(rot);g.drawImage(im[n],(fr%m.n)*m.fw,0,m.fw,m.fh,Math.round(-w/2),-hh,w,hh);g.restore();}
function popHeart(x,y){parts.push({x,y,vx:(Math.random()-.5)*30,vy:-40-Math.random()*30,life:1,dl:1.6,col:Math.random()<.5?'#ff6b8a':'#ffd56b',sz:3});}
function fxDraw(n,fr,x,y,sc=1,a=1){const m=META[n];if(!m||!im[n])return;fr=Math.min(m.n-1,Math.max(0,fr|0));g.globalAlpha=a;g.drawImage(im[n],fr*m.fw,0,m.fw,m.fh,Math.round(x-m.fw*sc/2),Math.round(y-m.fh*sc/2),Math.round(m.fw*sc),Math.round(m.fh*sc));g.globalAlpha=1;}
function shadow(x,y,w,ht=0){const k=Math.max(.35,1-ht/120),ww=Math.round(w*k);g.fillStyle='rgba(0,0,0,'+(.28*k).toFixed(3)+')';g.fillRect(Math.round(x-ww/2),y-1,ww,3);}
// ---------- worlds: colour skins painted from the meadow art ----------
const clamp=v=>v<0?0:v>255?255:v;
function remap(img,fn){const c=mk(img.width,img.height),x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const r=a[i],gg=a[i+1],b=a[i+2],l=r*.3+gg*.59+b*.11;const o=fn(r,gg,b,l);a[i]=clamp(o[0]);a[i+1]=clamp(o[1]);a[i+2]=clamp(o[2]);}x.putImageData(d,0,0);return c;}
// lit = the world when the music is back; dark = before (forest: night fog, peaks: white fog)
const SKINS={
 meadow:null,
 forest:{lit:(r,g,b,l)=>[r*.3+l*.12,g*.6+l*.18+8,b*.7+l*.42+38],dark:(r,g,b,l)=>{const v=l*.38;return [v*.62+10,v*.72+15,v*.95+30];},
  sky:{lit:(r,g,b,l)=>[l*.22+12,l*.3+22,l*.55+62],dark:(r,g,b,l)=>{const v=l*.18;return [v+12,v+15,v*1.3+28];}},
  spr:(r,g,b,l)=>[r*.45+l*.1,g*.55+l*.18,b*.75+l*.38+24],tree:'g'},
 peaks:{lit:(r,g,b,l)=>[r*.78+l*.22+24,g*.74+l*.2+12,b*.7+l*.3+36],dark:(r,g,b,l)=>{const v=l*.42+122;return [v,v*.99,v*1.07];},
  sky:{lit:(r,g,b,l)=>[l*.55+118,l*.42+92,l*.48+124],dark:(r,g,b,l)=>{const v=l*.25+160;return [v,v,v*1.04];}},
  spr:(r,g,b,l)=>[r*.75+l*.25+18,g*.72+l*.25+18,b*.72+l*.3+30]},
 sunset:{lit:(r,g,b,l)=>[r*1.02+36,g*.8+14,b*.62+28],sky:{lit:(r,g,b,l)=>[l*.75+105,l*.45+62,l*.42+80]}},
 indigo:{lit:(r,g,b,l)=>[r*.3+l*.14+8,g*.34+l*.2+12,b*.55+l*.5+42],sky:{lit:(r,g,b,l)=>[l*.16+10,l*.2+16,l*.45+46]},spr:(r,g,b,l)=>[r*.6+l*.1,g*.6+l*.15,b*.7+l*.3+30],rain:1},
 velvet:{lit:(r,g,b,l)=>[r*.55+l*.28+28,g*.3+l*.16+6,b*.5+l*.36+36],sky:{lit:(r,g,b,l)=>[l*.3+36,l*.12+10,l*.4+48]}},
};
const GF={meadow:['#3e3a3e','#4a2e1a'],forest:['#15161f','#16233c'],peaks:['#b3b0ba','#6f5f84'],sunset:['#3a3034','#5a2e2a'],indigo:['#16161e','#1a1a38'],velvet:['#221a24','#2c1432']};
const autoDark=f=>(r,g,b,l)=>{const q=f(r,g,b,l),v=(q[0]*.3+q[1]*.59+q[2]*.11)*.62+10;return [v*.88+q[0]*.08,v*.88+q[1]*.08,v*.88+q[2]*.08+5];};
const SKN={};
function skin(w){if(SKN[w])return SKN[w];const S=SKINS[w],o={lit:{},dark:{},tree:{}};if(!allLoaded)return o;SKN[w]=o;if(!S)return o;
 const dk=S.dark||autoDark(S.lit),sl=S.sky.lit,sd=S.sky.dark||autoDark(sl);
 for(const n of ['sky','hills','ground','bush1','bush2']){if(!im[n])continue;o.lit[n]=remap(im[n],n=='sky'?sl:S.lit);o.dark[n]=remap(im[n],n=='sky'?sd:dk);}
 for(const n of ['tree1','tree2']){const gn='g'+n;o.tree[n]={lit:remap(im[S.tree=='g'?gn:n],S.lit),dark:remap(im[gn]||im[n],dk)};}
 return o;}
function L(n){return skin(G.world).lit[n]||im[n];}
function D(n){const s=skin(G.world).dark[n];return s||grey[n];}
// enemies and props take the world's tint too
function tn(n){const S=SKINS[G.world];if(!S||!S.spr||!im[n])return n;const k=n+'@'+G.world;if(!im[k]){im[k]=remap(im[n],S.spr);META[k]=META[n];}return k;}
function wimg(c,n,x,y,w,hh,full){if(!im[n])return;const li=L(n),dk=D(n);if(full||!dk){c.drawImage(li,x,y,w,hh);return;}if(G.color<1)c.drawImage(dk,x,y,w,hh);if(G.color>0){c.globalAlpha=G.color;c.drawImage(li,x,y,w,hh);c.globalAlpha=1;}}
function tileW(c,n,speed,y,hh,full){const m=META[n];const w=Math.round(m.fw*(hh/m.fh));const off=Math.floor((G.dist*speed)%w);for(let x=tileX0(off,w);x<VX1;x+=w)wimg(c,n,x,y,w,hh,full);}
function pxDisc(c,x,y,r,col){c.fillStyle=col;for(let dy=-r;dy<=r;dy+=2){const hw=Math.round(Math.sqrt(r*r-dy*dy)/2)*2;c.fillRect(Math.round(x-hw),Math.round(y+dy),hw*2,2);}}
// ---------- painted worlds: every chapter and practice world has its own pixel art, drawn in code ----------
const TWD=960;// tile width of every painted layer
function prng(s){return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
function R(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
// draw something that may cross the tile edge on both sides, so layers tile without seams
function wrap(x,w,f){f(x);if(x+w>TWD)f(x-TWD);if(x<0)f(x+TWD);}
// 3x5 pixel font for neon signs
const PF={A:'010101111101101',B:'110101110101110',C:'011100100100011',E:'111100110100111',F:'111100110100100',J:'001001001101010',L:'100100100100111',N:'101111111111101',O:'010101101101010',P:'110101110100100',S:'011100010001110',U:'101101101101111',Z:'111001010100111',I:'111010010010111',T:'111010010010010',R:'110101110101101',K:'101101110101101',M:'101111111101101',G:'011100101101011',H:'101101111101101',' ':'000000000000000','♪':'011010010110110',V:'101101101101010',D:'110101101101110',W:'101101111111101',Y:'101101010010010',X:'101101010101101',Q:'010101101110011'};
function pfText(c,s,x,y,sc,col){for(const ch of s){const m=PF[ch]||PF[' '];for(let i=0;i<15;i++)if(m[i]=='1')R(c,x+(i%3)*sc,y+((i/3)|0)*sc,sc,sc,col);x+=4*sc;}}
const pfW=(s,sc)=>s.length*4*sc-sc;
function skyGrad(c,h,stops){const gr=c.createLinearGradient(0,0,0,h);stops.forEach((s,i)=>gr.addColorStop(i/(stops.length-1),s));c.fillStyle=gr;c.fillRect(0,0,TWD,h);
 // pixel banding: posterise the gradient into 2px rows so it reads as pixel art
 const d=c.getImageData(0,0,TWD,h),a=d.data;for(let y=0;y<h;y++)for(let x=0;x<TWD;x++){const i=(y*TWD+x)*4,q=((x+y)&1)?3:-3;for(let k=0;k<3;k++)a[i+k]=Math.round((a[i+k]+q)/10)*10;}c.putImageData(d,0,0);}
function pine(c,x,base,h,col,edge){const w=Math.round(h*.42);for(let y=0;y<h;y+=2){const k=y/h,tier=(y%Math.round(h/4+2))/(h/4+2),hw=Math.round((w*(k*.85+.15))*(.75+tier*.35)/2);R(c,x-hw,base-h+y,hw*2,2,col);if(edge)R(c,x-hw,base-h+y,2,2,edge);}R(c,x-2,base-4,4,6,col);}
function mountain(c,x,base,w,h,col,cap,rnd){let y=base-h;for(let i=0;i<w;i+=2){const k=Math.abs(i-w/2)/(w/2),hh=Math.round(h*(1-k)+(rnd()-.5)*6*(1-k));R(c,x+i,base-hh,2,hh,col);if(cap&&hh>h*.62)R(c,x+i,base-hh,2,Math.round((hh-h*.62)*.9)+2,cap);}}
function cloud(c,x,y,w,col,sh){for(let i=0;i<w;i+=2){const k=Math.abs(i-w/2)/(w/2),hh=Math.round((1-k*k)*w*.22)+4;R(c,x+i,y-hh,2,hh,col);if(sh)R(c,x+i,y-2,2,2,sh);}}
function windowGrid(c,x,y,w,h,col,on,rnd,p=.4){for(let yy=y+4;yy<y+h-4;yy+=8)for(let xx=x+4;xx<x+w-4;xx+=8){const q=((Math.round(xx)%TWD+TWD)%TWD)*73856093^Math.round(yy)*19349663;R(c,xx,yy,4,4,((q>>>4)%1000)/1000<p?on:col);}}
function glowDot(c,x,y,r,col){c.globalAlpha=.18;for(let k=r;k>0;k-=r/3){c.beginPath();c.arc(x,y,k,0,7);c.fillStyle=col;c.fill();}c.globalAlpha=1;}
function blob(c,x,y,r,col){for(let dy=-r;dy<=r;dy+=2){const hw=Math.round(Math.sqrt(r*r-dy*dy)/2)*2;R(c,x-hw,y+dy,hw*2,2,col);}}
function mkL(h){const cv=mk(TWD,h);const x=cv.getContext('2d');x.imageSmoothingEnabled=false;return [cv,x];}

// palettes: forest and peaks have a dark (before) and a lit (after) version, the practice worlds are always lit
const PAL={
 forest:{lit:{sky:['#060b1e','#0e1d3e','#1e3b62'],far:'#18304e',farE:'#22406a',mid:'#0f2038',midE:'#1b3554',trunk:'#1a1428',bark:'#2a2240',moss:'#3f7a6a',mush:'#62f0d4',mushS:'#c4fff2',fern:'#1f5a52',mist:'rgba(140,190,255,.10)',gf:'#111a30'},
  dark:{sky:['#101014','#1d1d24','#33333c'],far:'#2b2b33',farE:'#33333c',mid:'#202027',midE:'#2a2a31',trunk:'#18171c',bark:'#25242b',moss:'#3a3a40',mush:'#58585e',mushS:'#77777d',fern:'#2a2a30',mist:'rgba(200,200,210,.14)',gf:'#15151a'}},
 peaks:{lit:{sky:['#7fa8e4','#b9c4f0','#f4c6d8'],cloud:'#fff6fb',cloudS:'#e2c8e6',far:'#8d86b8',farC:'#fbf6ff',mid:'#6f638e',midT:'#9ed49a',midC:'#a7f0ff',rock:'#5b5076',rockL:'#857aa6',rope:'#6b4a2e',fl:['#ff7a8a','#ffd56b','#7be0c0','#9fb4ff'],gf:'#5d4f7c'},
  dark:{sky:['#c4c4cc','#d6d6dd','#e6e6ec'],cloud:'#f2f2f6',cloudS:'#cfcfd6',far:'#b2b1bb',farC:'#e9e9ef',mid:'#a3a2ac',midT:'#b9b8c0',midC:'#c9c9d0',rock:'#8d8c96',rockL:'#a8a7b0',rope:'#7b7a82',fl:['#b8b8be','#c4c4ca','#acacb2','#bcbcc2'],gf:'#9a99a3'}},
 pop:{lit:{sky:['#12062e','#3a0f5e','#a8326e','#ff8a6a'],city:'#26104a',win:'#ffd56b',win2:'#ff7ad9',truss:'#c9c3d8',trussD:'#6b6380',screen:'#1a0c30',tent:['#ff5c9a','#5ce0e6','#ffd56b'],spk:'#1b1424',spkC:'#4a3d5c',gf:'#1e0b33'}},
 blues:{lit:{sky:['#0e0b2a','#2c1d50','#6a2f5e','#e07a4a'],far:'#241838',river:'#3b2f6a',riverL:'#e9a35e',moss:'#33284a',wood:'#5a3a2a',woodD:'#3a2418',woodL:'#7a5238',roof:'#6b6e7a',win:'#ffb547',neon:'#4fd2ff',gf:'#1d1222'}},
 jazz:{lit:{sky:['#05081a','#0f1838','#26386a'],far:'#121a36',farW:'#ffd98a',mid:'#1c2342',midE:'#2a335a',brick:'#5a2e2e',brickD:'#3e1f22',tank:'#4a3a30',neon:'#ff6fae',neon2:'#ffd56b',rail:'#0d1224',gf:'#0c1022'}},
};
const PAINT={
 forest:{rain:1,flies:1,moon:1,layers:[
  {sp:.08,y:GY-170,h:180,f(c,P,r){for(let i=0;i<46;i++){const x=r()*TWD,h=60+r()*70;wrap(x-30,60,X=>pine(c,X+30,180,h,P.far,P.farE));}R(c,0,170,TWD,10,P.far);}},
  {sp:.22,y:GY-196,h:204,f(c,P,r){for(let i=0;i<22;i++){const x=r()*TWD,h=110+r()*80;wrap(x-50,100,X=>pine(c,X+50,204,h,P.mid,P.midE));}R(c,0,190,TWD,14,P.mid);}},
  {sp:.55,y:GY-230,h:236,f(c,P,r){
   for(let i=0;i<5;i++){const x=40+i*192+r()*60;wrap(x-70,150,X=>{X+=70;// a gnarled old tree with hanging moss
     R(c,X-9,40,18,196,P.trunk);R(c,X-9,40,4,196,P.bark);R(c,X-16,214,32,22,P.trunk);R(c,X-24,228,12,8,P.trunk);R(c,X+12,228,12,8,P.trunk);
     for(let b=0;b<3;b++){const by=50+b*34,dir=b%2?1:-1;for(let k=0;k<52;k+=2)R(c,X+dir*k,by-Math.round(k*.35),2,6,P.trunk);}
     for(let k=-60;k<60;k+=4){const L=8+((k*7+i*13)&15)*2;R(c,X+k,26+Math.abs(k)*.3,2,L,P.moss);}
     for(const [dx,dy,rr] of [[-48,30,20],[-22,14,26],[8,8,28],[38,18,24],[60,34,16],[-62,40,12]]){blob(c,X+dx,dy+10,rr,P.mid);blob(c,X+dx-4,dy+6,rr-8,P.midE);}
     for(let k=-60;k<60;k+=4){const L=8+((k*7+i*13)&15)*2;R(c,X+k,40+Math.abs(k)*.2,2,L,P.moss);}});}
   for(let i=0;i<16;i++){const x=r()*TWD,s=r()<.5?1:2;wrap(x-8,16,X=>{R(c,X+3,236-6*s,2*s,6*s,'#cfc6b8');R(c,X,236-9*s,8*s,4*s,P.mush);R(c,X+2*s,236-9*s,2*s,2*s,P.mushS);});}
   for(let i=0;i<18;i++){const x=r()*TWD;wrap(x-12,24,X=>{for(let k=0;k<12;k+=2){R(c,X+k,236-k-4,2,4,P.fern);R(c,X+24-k,236-k-4,2,4,P.fern);}});}}}]},
 peaks:{wind:1,layers:[
  {sp:.03,y:20,h:120,f(c,P,r){for(let i=0;i<9;i++){const x=r()*TWD,w=60+r()*80,cy=40+r()*70;wrap(x,w,X=>cloud(c,X,cy,w,P.cloud,P.cloudS));}}},
  {sp:.09,y:GY-210,h:214,f(c,P,r){let x=-40;while(x<TWD){const w=140+r()*160,h=120+r()*80;wrap(x,w,X=>mountain(c,X,214,w,h,P.far,P.farC,prng(7+(x|0))));x+=w*.55;}}},
  {sp:.25,y:40,h:220,f(c,P,r){// floating islands with waterfalls and wind chimes
   for(let i=0;i<4;i++){const x=i*240+r()*80,y=40+r()*90,w=70+r()*50;wrap(x,w,X=>{for(let k=0;k<w;k+=2){const d=Math.abs(k-w/2)/(w/2),hh=Math.round((1-d*d)*w*.55)+4;R(c,X+k,y,2,hh,P.rock);if(k<w*.4)R(c,X+k,y,2,Math.min(hh,6),P.rockL);}
     R(c,X,y-4,w,6,P.midT);R(c,X+w*.62,y+2,4,60,'rgba(200,240,255,.7)');
     for(let k=0;k<3;k++){const cx=X+12+k*10;R(c,cx,y+6,2,18+k*6,P.rope);R(c,cx-2,y+24+k*6,6,4,P.midC);}});}}},
  {sp:.55,y:GY-150,h:156,f(c,P,r){// stone posts, ropes and pennants flapping toward the next peak
   for(let i=0;i<5;i++){const x=i*192+r()*40;wrap(x,200,X=>{R(c,X,40,10,116,P.rock);R(c,X,40,10,4,P.rockL);R(c,X-2,36,14,6,P.rockL);
     for(let k=0;k<180;k+=2){const y=46+Math.round(Math.sin(k/180*Math.PI)*28);R(c,X+10+k,y,2,2,P.rope);if(k%14==0){const col=P.fl[(k/14|0)%4];for(let t=0;t<8;t+=2)R(c,X+10+k+t/2,y+2+t,8-t,2,col);}}});}
   for(let i=0;i<12;i++){const x=r()*TWD,h=10+r()*16;wrap(x,12,X=>{for(let k=0;k<h;k+=2){const hw=Math.round((1-k/h)*5);R(c,X+6-hw,156-k-2,hw*2+2,2,P.midC);}R(c,X+4,156-h,2,h,'rgba(255,255,255,.6)');});}}}]},
 pop:{always:1,stars:1,spots:1,notes:1,layers:[
  {sp:.07,y:GY-170,h:176,f(c,P,r){let x=0;while(x<TWD){const w=30+r()*50,h=50+r()*110,wc=r()<.5?P.win:P.win2,ant=r()<.3;wrap(x,w,X=>{R(c,X,176-h,w,h,P.city);windowGrid(c,X,176-h,w,h,P.city,wc,r,.25);if(ant)R(c,X+w/2,176-h-14,2,14,P.city);});x+=w+2;}}},
  {sp:.25,y:GY-190,h:196,f(c,P,r){
   const sx=120;// the main stage: truss arch, LED screen, speakers
   R(c,sx,60,8,136,P.truss);R(c,sx+292,60,8,136,P.truss);for(let k=0;k<300;k+=8){R(c,sx+k,52,8,8,P.truss);R(c,sx+k+2,54,4,4,P.trussD);}
   for(let y=64;y<196;y+=10){R(c,sx+2,y,4,4,P.trussD);R(c,sx+294,y,4,4,P.trussD);}
   R(c,sx+50,76,200,90,'#0c0618');R(c,sx+54,80,192,82,P.screen);pfText(c,'POP',sx+150-pfW('POP',8)/2,100,8,'#ff7ad9');
   R(c,sx+20,166,260,30,'#2a1a3a');R(c,sx+20,166,260,4,'#ffd56b');
   for(let i=0;i<5;i++){const x=480+i*92,col=P.tent[i%3];wrap(x,70,X=>{for(let k=0;k<70;k+=2){const hh=Math.round(36-Math.abs(k-35));R(c,X+k,150-hh,2,hh,((k/10|0)%2)?col:'#fff4ea');}R(c,X+4,150,62,46,'#2a1440');R(c,X+28,160,14,36,'#120824');});}}},
  {sp:.55,y:GY-180,h:186,f(c,P,r){
   for(let i=0;i<4;i++){const x=i*240+40;wrap(x,240,X=>{// light pole with a string of bulbs to the next pole
     R(c,X,40,6,146,'#3a2e4a');R(c,X-6,36,18,6,'#5a4a6e');
     for(let k=0;k<234;k+=2){const y=44+Math.round(Math.sin(k/234*Math.PI)*36);R(c,X+6+k,y,2,2,'#2a2236');if(k%12==0){const col=P.tent[(k/12|0)%3];R(c,X+5+k,y+2,4,4,col);}}
     R(c,X+150,126,40,60,P.spk);R(c,X+150,126,40,4,P.spkC);for(const [cy,rr] of [[142,10],[170,8]]){R(c,X+170-rr,cy-rr,rr*2,rr*2,P.spkC);R(c,X+170-rr/2,cy-rr/2,rr,rr,'#120c18');}});}}}]},
 blues:{always:1,moon:2,stars:1,flies:2,layers:[
  {sp:.07,y:GY-160,h:166,f(c,P,r){R(c,0,140,TWD,26,P.river);for(let i=0;i<60;i++){const x=r()*TWD;R(c,x,146+r()*16,6+r()*14,2,P.riverL);}
   for(let i=0;i<12;i++){const x=r()*TWD,h=60+r()*60;wrap(x-30,60,X=>{X+=30;for(let y=0;y<h;y+=2){const hw=3+Math.round((y/h)**3*10);R(c,X-hw,140-h+y,hw*2,2,P.far);}for(const [dx,dy,rr] of [[-14,4,10],[4,-4,12],[18,6,8],[-2,12,9]]){blob(c,X+dx,140-h+dy,rr,P.far);}for(let k=-20;k<26;k+=4)R(c,X+k,140-h+8,2,12+((k*5)&7)*3,P.moss);});}}},
  {sp:.25,y:GY-170,h:176,f(c,P,r){
   for(let i=0;i<3;i++){const x=i*320+40+r()*60,w=150+r()*40;wrap(x,w+40,X=>{// a juke joint on stilts
     R(c,X,70,w,86,P.wood);for(let y=74;y<156;y+=6)R(c,X,y,w,2,P.woodD);
     for(let k=0;k<w+20;k+=2){const hh=Math.round(Math.min(k,w+20-k)*.35);R(c,X-10+k,70-hh,2,hh,P.roof);}
     for(const wx of [X+16,X+w-46]){R(c,wx,92,30,24,P.woodD);R(c,wx+2,94,26,20,P.win);R(c,wx+14,94,2,20,P.woodD);}
     R(c,X+w/2-12,110,24,46,P.woodD);R(c,X+w/2-10,112,20,44,'#2a170f');
     R(c,X-10,156,w+20,6,P.woodL);for(let k=0;k<w;k+=24)R(c,X+k,162,4,14,P.woodD);
     if(i==1){const s='BLUES',sc=4,tw=pfW(s,sc);R(c,X+w/2-tw/2-6,40,tw+12,30,'#140c1a');pfText(c,s,X+w/2-tw/2,46,sc,P.neon);}});}
   for(let i=0;i<5;i++){const x=i*192+150;wrap(x,200,X=>{R(c,X,20,4,156,'#2a1a1a');R(c,X-10,24,24,3,'#2a1a1a');for(let k=0;k<190;k+=2)R(c,X+k,26+Math.round(Math.sin(k/190*Math.PI)*16),2,1,'#140c10');});}}},
  {sp:.55,y:GY-110,h:116,f(c,P,r){
   for(let x=0;x<TWD;x+=20){R(c,x,56,4,60,P.woodD);R(c,x,52,4,4,P.woodL);}R(c,0,66,TWD,4,P.wood);R(c,0,90,TWD,4,P.wood);
   for(let i=0;i<4;i++){const x=i*240+60+r()*80;wrap(x,90,X=>{R(c,X,86,30,30,P.woodL);R(c,X+2,88,26,2,P.wood);R(c,X+34,96,26,20,P.wood);
     // a guitar leaning on the crates
     R(c,X+66,60,4,40,'#2a170f');R(c,X+60,96,16,16,'#c8792e');R(c,X+62,88,12,10,'#c8792e');R(c,X+66,100,4,4,'#2a170f');});}
   for(let i=0;i<3;i++){const x=i*320+200;wrap(x,20,X=>{R(c,X,30,4,86,'#2a1a1a');R(c,X-6,22,16,12,'#3a2a2a');R(c,X-4,24,12,8,P.win);glowDot(c,X+2,28,26,'#ffb547');});}}}]},
 jazz:{always:1,moon:1,stars:1,notes:1,layers:[
  {sp:.07,y:GY-200,h:206,f(c,P,r){let x=0;while(x<TWD){const w=36+r()*46,h=80+r()*120,deco=r()<.4;wrap(x,w,X=>{R(c,X,206-h,w,h,P.far);windowGrid(c,X,206-h,w,h,P.far,P.farW,r,.18);
    if(deco){for(let k=0;k<3;k++)R(c,X+k*4,206-h-6-k*6,w-k*8,6,P.far);R(c,X+w/2-1,206-h-40,2,22,P.far);}});x+=w+4;}}},
  {sp:.25,y:GY-170,h:176,f(c,P,r){
   for(let i=0;i<4;i++){const x=i*240+r()*60,w=120+r()*60,h=70+r()*40;wrap(x,w,X=>{R(c,X,176-h,w,h,P.brick);for(let y=176-h;y<176;y+=6)for(let k=((y/6)&1)*6;k<w;k+=12)R(c,X+k,y,2,6,P.brickD);
     R(c,X,176-h,w,4,P.mid);windowGrid(c,X,176-h+8,w,h-8,P.brickD,'#ffcf7a',r,.35);
     if(i%2==0){R(c,X+w-30,176-h-40,20,34,P.tank);R(c,X+w-32,176-h-46,24,8,P.tank);R(c,X+w-28,176-h-6,2,8,P.tank);R(c,X+w-14,176-h-6,2,8,P.tank);}
     if(i==1){const s='JAZZ',sc=5,tw=pfW(s,sc);R(c,X+w/2-tw/2-8,176-h-44,tw+16,36,'#0a0614');pfText(c,s,X+w/2-tw/2,176-h-36,sc,P.neon);R(c,X+w/2-2,176-h-8,4,8,'#0a0614');}});}}},
  {sp:.55,y:GY-120,h:126,f(c,P,r){
   for(let x=0;x<TWD;x+=16)R(c,x,80,2,46,P.rail);R(c,0,78,TWD,4,P.rail);R(c,0,100,TWD,2,P.rail);
   for(let i=0;i<4;i++){const x=i*240+30;wrap(x,240,X=>{R(c,X,10,4,116,'#141a30');R(c,X-6,6,16,8,'#2a3150');R(c,X-4,14,12,4,P.neon2);glowDot(c,X+2,14,30,'#ffd56b');
     for(let k=0;k<236;k+=2){const y=16+Math.round(Math.sin(k/236*Math.PI)*24);R(c,X+4+k,y,2,1,'#0a0f1e');if(k%16==0)R(c,X+3+k,y+1,3,3,k%32?P.neon2:P.neon);}
     R(c,X+120,96,22,30,'#3a2a22');R(c,X+122,82,18,16,'#2f6b4a');R(c,X+126,76,10,8,'#3f8a5e');});}}}]},
};
// paint every layer once per world (lit and, where needed, dark)
const GTINT={pop:(r,g,b,l)=>[l*.5+r*.15+30,l*.3+g*.1+14,l*.55+b*.25+44],blues:(r,g,b,l)=>[l*.62+r*.25+20,l*.42+g*.1+8,l*.3+6],jazz:(r,g,b,l)=>[l*.3+12,l*.36+18,l*.55+b*.2+40]};
const PCACHE={};
function painted(w){if(PCACHE[w])return PCACHE[w];const D_=PAINT[w],o={lit:[],dark:[]};PCACHE[w]=o;
 for(const v of D_.always?['lit']:['lit','dark']){const P=PAL[w][v];
  const [sc,sx]=mkL(H);skyGrad(sx,H,P.sky);o[v].sky=sc;
  D_.layers.forEach((L_,i)=>{const [cv,x]=mkL(L_.h);L_.f(x,P,prng(101+i*7));o[v].push(cv);});o[v].gf=P.gf;}
 return o;}

// PixelLab practice worlds: sky, far and mid layers plus props on the ground line
const PLW={pop:{far:.08,mid:.25,fy:16,my:6},blues:{far:.08,mid:.25,fy:10,my:4},jazz:{far:.08,mid:.25,fy:12,my:4}};
// remix worlds (graded mixes of pop / blues / jazz): [far source, mid source, ground tint source]
const REMIX={bayou_dawn:['blues','blues','blues'],rooftop_sunset:['jazz','jazz','jazz'],festival_midnight:['pop','pop','pop'],city_bayou:['jazz','blues','blues'],ember_rooftops:['pop','jazz','jazz'],storm_bayou:['blues','blues','blues']};
function plProps(w){const k='wp_'+w+'_';return Object.keys(META).filter(n=>n.startsWith(k));}
// sky bitmap repeated (mirrored, so edges match) over the whole visible area
function skyFill(c,img){for(let j=Math.floor(VY0/H);j<=Math.floor((VY1-1)/H);j++)for(let i=Math.floor(VX0/W);i<=Math.floor((VX1-1)/W);i++){c.save();c.translate(i*W+(i&1?W:0),j*H+(j&1?H:0));c.scale(i&1?-1:1,j&1?-1:1);c.drawImage(img,0,0,W,H);c.restore();}}
function drawPL(c,w,D_){const P_=PLW[w];skyFill(c,im['w_'+w+'_sky']);
 if(D_.stars){for(const s of STARS){if(s.y>110)continue;const tw=.5+.5*Math.sin(T*2+s.p);c.globalAlpha=(.15+.5*tw)*.8;c.fillStyle='#fff6d0';c.fillRect(Math.round(s.x),Math.round(s.y),1,1);}c.globalAlpha=1;}
 if(P_.rain){c.strokeStyle='rgba(190,210,220,.22)';c.lineWidth=1;c.beginPath();for(let i=0;i<Math.round(70*LW/W);i++){const x=VX0+((i*97+T*260)%(LW+60))-30,y=((i*53+T*520)%(H+40))-20;c.moveTo(x,y);c.lineTo(x-5,y+12);}c.stroke();if(Math.sin(T*.9)>.995){c.fillStyle='rgba(220,230,255,.18)';c.fillRect(VX0,VY0,LW,LH);}}
 for(const [L,sp,yo] of [['far',P_.far,P_.fy],['mid',P_.mid,P_.my]]){const n='w_'+w+'_'+L,m=META[n];const off=Math.floor((G.dist*sp)%m.fw);for(let x=tileX0(off,m.fw);x<VX1;x+=m.fw)c.drawImage(im[n],x,GY+4-m.fh+yo);}
 if(w=='pop'){for(let i=0;i<3;i++){const a=Math.sin(T*.7+i*2.1)*.5,x0=150+i*170;c.globalAlpha=.07+G.pulse*.06;c.fillStyle=['#ff7ad9','#5ce0e6','#ffd56b'][i];c.beginPath();c.moveTo(x0,GY-60);c.lineTo(x0+Math.sin(a)*420-30,-10);c.lineTo(x0+Math.sin(a)*420+30,-10);c.closePath();c.fill();}c.globalAlpha=1;}
 const pr=plProps(w);if(pr.length){const sp=250,off=G.dist*.55;for(let i=Math.floor(VX0/sp)-1;i<Math.ceil(VX1/sp)+1;i++){const kk=Math.floor(off/sp)+i,n=pr[((kk*5)%pr.length+pr.length)%pr.length],m=META[n],s=Math.min(.85,150/m.fh),x=i*sp-(off%sp)+((kk*61)%70);c.drawImage(im[n],Math.round(x),Math.round(GY+6-m.by*s),Math.round(m.fw*s),Math.round(m.fh*s));}}}
// PixelLab foreground layer + ambient loops for the pop / blues / jazz worlds
const AMB={pop:{n:'amb_pop',f:8,fw:32,sc:1,cnt:7,ymin:40,ymax:200,fps:8,sp:.35},blues:{n:'amb_blues',f:6,fw:16,sc:1,cnt:10,ymin:150,ymax:280,fps:6,sp:.5},jazz:{n:'amb_jazz',f:8,fw:48,sc:1,cnt:3,ymin:236,ymax:250,fps:7,sp:.55}};
for(const [k,[f,m,gt]] of Object.entries(REMIX)){PLW[k]={far:.08,mid:.25,fy:PLW[f].fy,my:PLW[m].my};PAINT[k]=PAINT[m];PAL[k]=PAL[m];GTINT[k]=GTINT[gt];AMB[k]=AMB[gt];}
PLW.storm_bayou.rain=1;
function drawAmb(c,w){const A=AMB[w],I=A&&UIIMG[A.n];if(!A||!I||!I.complete)return;const span=LW+120;
 for(let i=0;i<A.cnt;i++){const hs=Math.abs(Math.sin(i*12.9898+w.length*7.1)*43758.5)%1,hs2=Math.abs(Math.sin(i*78.233)*12543.1)%1;
  let x=((i/A.cnt)*span+hs*80-G.dist*A.sp)%span;if(x<0)x+=span;x+=VX0-60;let y=A.ymin+hs2*(A.ymax-A.ymin);
  if(A.n=='amb_blues'){x+=Math.sin(T*.7+i)*10;y+=Math.sin(T*1.1+i*2)*6;}
  const fr=Math.floor(T*A.fps+i*3)%A.f,d=A.fw*A.sc;c.globalAlpha=w=='blues'?.6+.4*Math.sin(T*3+i):1;c.drawImage(I,fr*A.fw,0,A.fw,I.height,Math.round(x),Math.round(y),d,Math.round(I.height*A.sc));}c.globalAlpha=1;}
function drawFG(c){const w=G.world,I=UIIMG['fg_'+w];if(!PLW[w]||!I||!I.complete)return;const sc=.75,fw=Math.round(I.width*sc),fh=Math.round(I.height*sc),off=Math.floor((G.dist*1.35)%fw);
 c.globalAlpha=.92;for(let x=tileX0(off,fw);x<VX1;x+=fw)c.drawImage(I,x,VY1-fh+4,fw,fh);c.globalAlpha=1;}
function drawPainted(c,full){
 const w=G.world,D_=PAINT[w],usePL=PLW[w]&&im['w_'+w+'_sky'],pc=usePL?{lit:[],dark:[]}:painted(w),k=D_.always||full?1:G.color;
 if(usePL){drawPL(c,w,D_);drawAmb(c,w);pc.lit.gf=PAL[w].lit.gf;}else{
 const layer=(fn)=>{if(k<1&&pc.dark.length){fn(pc.dark);}if(k>0){c.globalAlpha=(k<1&&pc.dark.length)?k:1;fn(pc.lit);c.globalAlpha=1;}};
 layer(v=>skyFill(c,v.sky));
 // sky details
 if(D_.moon){const mx=W-128,my=D_.moon==2?GY-150:58,big=D_.moon==2?24:16,lit=k>.5;if(k>0){c.globalAlpha=k*.18;pxDisc(c,mx,my,big*2.1,D_.moon==2?'#ffd9a0':'#cfe6ff');c.globalAlpha=1;}pxDisc(c,mx,my,big,lit?(D_.moon==2?'#ffe2b0':'#fbf6dc'):'#7d8496');pxDisc(c,mx-5,my-4,4,lit?'#e2dcbc':'#6d7486');pxDisc(c,mx+6,my+5,3,lit?'#e2dcbc':'#6d7486');}
 if(D_.stars||(D_.moon&&k>.3)){for(const s of STARS){if(s.y>150)continue;const tw=.5+.5*Math.sin(T*2+s.p);c.globalAlpha=(.25+.6*tw)*(D_.always?1:k);c.fillStyle='#fff6d0';c.fillRect(Math.round(s.x),Math.round(s.y),2,2);}c.globalAlpha=1;}
 if(D_.spots){for(let i=0;i<3;i++){const a=Math.sin(T*.7+i*2.1)*.5,x0=150+i*170;c.globalAlpha=.10+G.pulse*.08;c.fillStyle=['#ff7ad9','#5ce0e6','#ffd56b'][i];c.beginPath();c.moveTo(x0,GY);c.lineTo(x0+Math.sin(a)*420-40,-10);c.lineTo(x0+Math.sin(a)*420+40,-10);c.closePath();c.fill();}c.globalAlpha=1;}
 D_.layers.forEach((L_,i)=>{const off=Math.floor((G.dist*L_.sp)%TWD);layer(v=>{for(let x=tileX0(off,TWD);x<VX1;x+=TWD)c.drawImage(v[i],x,L_.y);});
  if(w=='forest'&&i==1){c.fillStyle=(k>.5?PAL.forest.lit:PAL.forest.dark).mist;for(let j=0;j<6;j++){c.globalAlpha=(6-j)/6;c.fillRect(VX0,GY-16-j*8,LW,8);}c.globalAlpha=1;}});
 if(w=='peaks'&&k<1){c.fillStyle='rgba(238,236,246,'+(.45*(1-k)).toFixed(3)+')';c.fillRect(VX0,GY-120,LW,90);c.fillStyle='rgba(238,236,246,'+(.28*(1-k)).toFixed(3)+')';c.fillRect(VX0,GY-60,LW,64);}
 }
 c.fillStyle=(k>.5?pc.lit.gf:(pc.dark.gf||pc.lit.gf));c.fillRect(VX0-10,GY+30,LW+20,VY1-GY-30+10);
 {const m=META.ground,ww=m.fw,off=Math.floor(G.dist%ww);if(GTINT[w]){const gk='ground@'+w;if(!im[gk])im[gk]=remap(im.ground,GTINT[w]);for(let x=tileX0(off,ww);x<VX1+ww;x+=ww)c.drawImage(im[gk],x,GY-m.ty);}else for(let x=tileX0(off,ww);x<VX1+ww;x+=ww)wimg(c,'ground',x,GY-m.ty,ww,m.fh,full||D_.always);}
 if(w=='pop'){// LED floor glow on the beat
  for(let x=Math.floor(VX0/32)*32;x<VX1;x+=32){const col=['#ff7ad9','#5ce0e6','#ffd56b'][(((x/32|0)+Math.floor(T*2))%3+3)%3];c.globalAlpha=.12+G.pulse*.25;c.fillStyle=col;c.fillRect(x+2,GY+4,28,4);}c.globalAlpha=1;}
 if(D_.rain){for(const d of RAIN){const x=Math.round(d.x),y=Math.round(d.y);if(!full&&k<1){c.globalAlpha=(1-k)*.45;c.fillStyle='#a8b2c8';c.fillRect(x,y,1,6);}if(full||k>0){c.globalAlpha=full?1:k;c.fillStyle=d.i%5?'#ffe7a0':'#bfe6ff';c.fillRect(x,y+3,2,2);c.globalAlpha=(full?1:k)*.4;c.fillRect(x,y,1,3);}}c.globalAlpha=1;}
 if(D_.flies){const n=Math.round(26*k),col=D_.flies==2?'#ffc870':'#fff3a0';for(let i=0;i<n;i++){const x=VX0+((i*91.7+T*(8+i%5*3))%(LW+40))-20,y=GY-30-((i*53)%150)+Math.sin(T*1.7+i)*10,fl=.5+.5*Math.sin(T*3+i*2.1);c.globalAlpha=fl*.35;c.fillStyle=col;c.fillRect(Math.round(x)-2,Math.round(y)-2,6,6);c.globalAlpha=.6+fl*.4;c.fillStyle='#fffbd0';c.fillRect(Math.round(x),Math.round(y),2,2);}c.globalAlpha=1;}
 if(D_.notes){for(let i=0;i<8;i++){const x=VX0+((i*83+T*12)%(LW+20))-10,y=GY-20-((T*18+i*47)%220),a=Math.min(1,(GY-20-y)/40)*(1-(GY-20-y)/220);c.globalAlpha=Math.max(0,a)*.7;c.fillStyle=i%2?'#ffd56b':'#ff9fd0';const X=Math.round(x),Y=Math.round(y);c.fillRect(X,Y,4,4);c.fillRect(X+3,Y-8,1,9);c.fillRect(X+4,Y-8,3,2);}c.globalAlpha=1;}
 if(D_.wind){c.fillStyle='rgba(255,255,255,'+(.35+.25*(full?1:1-k)).toFixed(3)+')';for(let i=0;i<10;i++){const x=VX1-((T*240+i*97)%(LW+120)),y=40+((i*61)%220);c.fillRect(Math.round(x),Math.round(y),18+(i%3)*8,1);}}
}

function buildStars(){const n=Math.round(46*LW*(150-VY0)/(W*150));STARS=Array.from({length:n},(_,i)=>({x:VX0+(i*137.5)%LW,y:VY0+8+((i*71.3)%(150-VY0)),p:i*1.7}));}buildStars();
function drawWorld(c,full){
 if(PAINT[G.world]){drawPainted(c,full);return;}
 const w=G.world,k=full?1:G.color;
 tileW(c,'sky',.04,VY0-10,VY1-VY0+10,full);
 // sky details: moon, stars, sun
 if(w=='forest'||w=='indigo'){const mx=W-128,my=58;if(k>0){c.globalAlpha=k*.18;pxDisc(c,mx,my,34,'#cfe6ff');c.globalAlpha=k*.3;pxDisc(c,mx,my,24,'#e8f4ff');c.globalAlpha=1;}pxDisc(c,mx,my,16,k>.5?'#fbf6dc':'#7d8496');pxDisc(c,mx-5,my-4,4,k>.5?'#e2dcbc':'#6d7486');pxDisc(c,mx+6,my+5,3,k>.5?'#e2dcbc':'#6d7486');}
 if(w=='velvet'||w=='indigo'||(w=='forest'&&k>.3)){for(const s of STARS){const tw=.5+.5*Math.sin(T*2+s.p);c.globalAlpha=(.25+.6*tw)*(w=='forest'?k:1);c.fillStyle='#fff6d0';c.fillRect(Math.round(s.x),Math.round(s.y),2,2);}c.globalAlpha=1;}
 if(w=='sunset'){pxDisc(c,W-170,GY-120,30,'#ffcf6b');c.fillStyle='rgba(255,120,90,.5)';for(let i=0;i<4;i++)c.fillRect(W-200,GY-120+6+i*7,60,2);}
 if(w=='peaks'){for(let i=0;i<5;i++){const sp=260,off=G.dist*.1,kk=Math.floor(off/sp)+i,x=i*sp-(off%sp)+((kk*37)%60),y=70+((kk*53)%70)+Math.sin(T*.8+kk)*4;const n=kk%2?'rock1':'rock2';const m=META[n],s=.55;if(!im[n])continue;const rn=tn(n);c.globalAlpha=.85;c.drawImage(im[rn],Math.round(x),Math.round(y),Math.round(m.fw*s),Math.round(m.fh*s));c.globalAlpha=1;}}
 tileW(c,'hills',.2,GY+4-210,210,full);
 if(w=='peaks'&&k<1){c.fillStyle='rgba(238,236,246,'+(.5*(1-k)).toFixed(3)+')';c.fillRect(VX0,GY-120,LW,90);c.fillStyle='rgba(238,236,246,'+(.3*(1-k)).toFixed(3)+')';c.fillRect(VX0,GY-60,LW,64);}
 const sk=skin(w);
 for(let i=Math.floor(VX0/230)-1;i<Math.ceil(VX1/230)+1;i++){const sp=230,off=G.dist*.55,kk=Math.floor(off/sp)+i,x=i*sp-(off%sp)+((kk*53)%40);const kind=['tree1','bush1','tree2','bush2','tree1','bush2'][((kk%6)+6)%6];const m=META[kind];const s=kind.startsWith('tree')?.8:.7;const X=Math.round(x),Y=Math.round(GY+4-m.by*s),Wd=Math.round(m.fw*s),Hd=Math.round(m.fh*s);
  if(kind.startsWith('tree')){const tr=sk.tree[kind];const dk=tr?tr.dark:im['g'+kind],li=tr?tr.lit:im[kind],gm=META['g'+kind]||m;
   if(full){c.drawImage(li,X,tr&&SKINS[w].tree=='g'?Math.round(GY+4-gm.by*s):Y,tr&&SKINS[w].tree=='g'?Math.round(gm.fw*s):Wd,tr&&SKINS[w].tree=='g'?Math.round(gm.fh*s):Hd);}
   else if(dk){c.globalAlpha=1-G.color;c.drawImage(dk,X,Math.round(GY+4-gm.by*s),Math.round(gm.fw*s),Math.round(gm.fh*s));c.globalAlpha=G.color;if(tr&&SKINS[w].tree=='g')c.drawImage(li,X,Math.round(GY+4-gm.by*s),Math.round(gm.fw*s),Math.round(gm.fh*s));else c.drawImage(li,X,Y,Wd,Hd);c.globalAlpha=1;}
   else wimg(c,kind,X,Y,Wd,Hd,full);}
  else wimg(c,kind,X,Y,Wd,Hd,full);}
 const gf=GF[w]||GF.meadow;c.fillStyle=full||G.color>.5?gf[1]:gf[0];c.fillRect(VX0-10,GY+30,LW+20,VY1-GY-30+10);
 {const m=META.ground,ww=m.fw,off=Math.floor(G.dist%ww);for(let x=tileX0(off,ww);x<VX1+ww;x+=ww)wimg(c,'ground',x,GY-m.ty,ww,m.fh,full);}
 // rain: grey streaks in the dark, glowing note-drops where the music is back
 if(w=='forest'||w=='indigo'){for(const d of RAIN){const x=Math.round(d.x),y=Math.round(d.y);if(!full&&k<1){c.globalAlpha=(1-k)*.45;c.fillStyle='#a8b2c8';c.fillRect(x,y,1,6);}if(full||k>0){c.globalAlpha=full?1:k;c.fillStyle=d.i%5?'#ffe7a0':'#bfe6ff';c.fillRect(x,y+3,2,2);c.globalAlpha=(full?1:k)*.4;c.fillRect(x,y,1,3);}}c.globalAlpha=1;}
 // fireflies wake up with the light
 if(w=='forest'||w=='minor'){const n=full?26:Math.round(26*k);for(let i=0;i<n;i++){const x=VX0+((i*91.7+T*(8+i%5*3))%(LW+40))-20,y=GY-30-((i*53)%150)+Math.sin(T*1.7+i)*10,fl=.5+.5*Math.sin(T*3+i*2.1);c.globalAlpha=fl*.35;c.fillStyle='#fff3a0';c.fillRect(Math.round(x)-2,Math.round(y)-2,6,6);c.globalAlpha=.6+fl*.4;c.fillStyle='#fffbd0';c.fillRect(Math.round(x),Math.round(y),2,2);}c.globalAlpha=1;}
 // wind streaks on the peaks
 if(w=='peaks'){c.fillStyle='rgba(255,255,255,'+(.35+.25*(full?1:1-k)).toFixed(3)+')';for(let i=0;i<10;i++){const x=VX1-((T*240+i*97)%(LW+120)),y=40+((i*61)%220);c.fillRect(Math.round(x),Math.round(y),18+(i%3)*8,1);}}
}
const RAIN=Array.from({length:70},(_,i)=>({x:Math.random()*W,y:Math.random()*H,s:160+Math.random()*90,i}));
function stepRain(dt){for(const d of RAIN){d.y+=d.s*dt;d.x-=d.s*.18*dt;if(d.y>GY+20){d.y=-10-Math.random()*40;d.x=VX0+Math.random()*(LW+60);}}}

// ---------- the sus peaks: gaps bridged by stones ----------
function stone(x,y,col,joint){x=Math.round(x);y=Math.round(y);g.fillStyle='#3e3550';g.fillRect(x-1,y-1,18,12);g.fillStyle=col||'#9a91a8';g.fillRect(x,y,16,10);g.fillStyle='#cfc8db';g.fillRect(x,y,16,2);g.fillStyle='#665d76';g.fillRect(x,y+8,16,2);if(joint){g.fillStyle='rgba(255,213,107,'+joint+')';g.fillRect(x+15,y,2,10);g.fillRect(x-1,y,2,10);}}
function drawGapAt(x0,w,st,t,grey){
 x0=Math.round(x0);const lit=G.color>.5;
 const gr=g.createLinearGradient(0,GY-4,0,H);gr.addColorStop(0,lit?'#f3d9ec':'#d4d1de');gr.addColorStop(.5,lit?'#a98fc4':'#9d98ae');gr.addColorStop(1,lit?'#4a3a6a':'#5e5972');g.fillStyle=gr;g.fillRect(x0,GY-4,w,H-GY+4);
 g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<3;i++){const cy=GY+18+i*16,cx=x0+((T*20+i*23)%(w+20))-10;g.fillRect(Math.round(Math.max(x0,cx)),cy,Math.round(Math.min(18,x0+w-Math.max(x0,cx))),3);}
 g.fillStyle='#3e3550';g.fillRect(x0-4,GY-4,4,H-GY+4);g.fillRect(x0+w,GY-4,4,H-GY+4);g.fillStyle='#7a6f8c';for(let y=GY;y<H;y+=10){g.fillRect(x0-4,y,2,5);g.fillRect(x0+w+2,y+5,2,5);}
 const n=Math.floor(w/16);
 for(let i=0;i<n;i++){const sx=x0+i*16;let y=null,j=0;
  if(st=='float')y=GY-34+Math.sin(T*4+i*1.3)*3;
  else if(st=='built'){const k=Math.min(1,(T-t)/.15);y=GY-34+(30)*k;j=Math.max(0,1-(T-t)/.6);}
  else if(st=='fell'){const d=T-t;y=GY-34+d*d*700;}
  if(y!=null&&y<H)stone(sx,y,grey?'#8a8890':null,j);
  if(st=='float'&&HELP.mag.mode=='apart'&&G.help.mag){g.fillStyle='rgba(255,213,107,.5)';g.fillRect(sx+7,Math.round(y-14),2,12);}}
}
function drawGap(o){const gp=o.gap;if(!gp||!gp.b)return;drawGapAt(o.x+12,64,gp.st,gp.t,gp.grey);}

// ---------- chapter 2: Mino's cage, call and response ----------
function startCage(done){
 Object.assign(G,{state:'cage',obs:[],armed:null,next:0});
 G.ev={x:VX1+90,round:0,ph:'walk',t:T,seq:G.chap.cage[tdx(G.tier)],done,played:0};
 G.banner={t:T,a:'Mino\'s song',b:'Listen to Mino, then answer with the same chord'};$('btns').hidden=false;
}
function cageUpdate(dt,v){const e=G.ev;if(!e)return;e.x-=v*dt;
 if(e.x>TX+210)return;
 if(e.ph=='walk'){e.ph='call';e.t=T+.4;e.played=0;}
 const c=CH[e.seq[Math.min(e.round,e.seq.length-1)]];
 if(e.ph=='call'){if(T<e.t)return;hint=new Set(c.pcs);if(!e.played){e.played=1;playCall(c);for(let i=0;i<5;i++)after(i*.12,()=>parts.push({x:e.x+10,y:FY-40,vx:-20+Math.random()*30,vy:-50-Math.random()*30,life:1.4,dl:.8,ng:1,note:1,ph:Math.random()*6,col:'#9fd3ff'}));}if(T-e.t>1.1){e.ph='ans';e.armT=T;}}
 else if(e.ph=='ans'){hint=new Set(c.pcs);
  if(matchNow(c,e.armT)){stat(c.name,true,T-e.armT);demoPlay(c);sfx('ok');hero.atk=.45;G.score+=150;G.stats.ok++;G.colorT=Math.min(.32,G.colorT+.04);
   const k=e.round;after(.12,()=>{muzzle(TX+26,FY-46,'x7a');shots.push({n:'x7a',x:TX+26,y:FY-46,o:{type:'thorn',x:e.x-24+k*24,y:FY-50+(k%2)*14},c,t:0,mult:1});});
   e.round++;popText(e.round<e.seq.length?'A thorn breaks!':'The cage opens!',e.x,FY-120,'#bfe6ff');
   if(e.round>=e.seq.length){e.ph='open';e.t=T+.4;after(.45,()=>{burst(e.x,FY-40,36,['#9fd3ff','#fff','#ffd56b']);addSplat(e.x,160);sfx('fanfare');});}
   else{e.ph='call';e.t=T+.9;e.played=0;}}
  else if(T-e.armT>7){e.ph='call';e.t=T;e.played=0;}}
 else if(e.ph=='open'&&T-e.t>1.8){e.ph='done';G.ev=null;e.done();}
}
function drawCage(e){const x=Math.round(e.x),open=e.ph=='open'&&T>e.t,ok=!open||T-e.t<.25;
 spr('min_idle',Math.floor(T*6),x,FY-2,.82);
 if(!ok)return;
 g.fillStyle='#2a2e3e';for(let i=0;i<7;i++)g.fillRect(x-32+i*10,FY-78,4,78);
 g.fillStyle='#9aa3b8';for(let i=0;i<7;i++)g.fillRect(x-31+i*10,FY-77,2,76);
 g.fillStyle='#2a2e3e';g.fillRect(x-36,FY-82,72,6);g.fillRect(x-36,FY-4,72,6);g.fillStyle='#9aa3b8';g.fillRect(x-35,FY-81,70,2);
 for(let j=e.round;j<3;j++){const cx=x-24+j*24,cy=FY-50+(j%2)*14,f=Math.floor(T*12+j)%2;g.fillStyle=f?'#e8eeff':'#9fb2ff';for(const [dx,dy] of [[0,-8],[0,8],[-8,0],[8,0],[-5,-5],[5,5],[5,-5],[-5,5]])g.fillRect(cx+dx-1,cy+dy-1,2+(f&&!dx?1:0),2);g.fillStyle='#ffffff';g.fillRect(cx-1,cy-1,3,3);}
}

// ---------- code-drawn bosses ----------
let WIL=null,BEL=null;
function willowImgs(){if(!WIL&&im.gtree1){const dk=(r,g2,b,l)=>{const v=l*.55;return [v*.5+14,v*.62+18,v*.9+40];},hl=(r,g2,b,l)=>[l*.25+20,l*.62+40,l*.55+70];WIL={dark:remap(im.gtree1,dk),heal:remap(im.gtree1,hl)};WIL.white=toWhite(WIL.dark);}return WIL;}
function drawWillow(b){const healed=b.anim=='b_healed',sing=b.open&&b.cnt&&T>=b.cnt&&T<b.st,A=sing?'wt_sing':{b_idle:'wt_idle',b_core:'wt_idle',b_warn:'wt_warn',b_swing:'wt_slam',b_spit:'wt_throw',b_hit:'wt_hit',b_defeat:'wt_defeat',b_healed:'wt_defeat'}[b.anim]||'wt_idle';const m=META[A];if(!m)return;
 const sc=1.7,el=T-(b.at||0);let fr;
 if(sing)fr=Math.min(m.n-1,Math.floor((T-b.cnt)/(b.st-b.cnt)*m.n));
 else if(healed)fr=b.at<0?m.n-1:Math.min(m.n-1,Math.floor(el*8));
 else if(A=='wt_idle')fr=Math.floor(T/.15);
 else if(A=='wt_warn')fr=Math.floor(el*14)%m.n;
 else fr=Math.min(m.n-1,Math.floor(el*12));
 const hx=b.anim=='b_hit'&&el<.3?Math.round(Math.sin(T*60)*3):0;
 shadow(b.x,FY+2,130);spr(A,fr,b.x+hx,FY+3,sc,false,1,b.flash||0);
 const cx=Math.round(b.x)+hx,cy=FY-70;
 if(!healed&&Math.random()<.04)parts.push({x:cx+(Math.random()-.5)*90,y:FY-150-Math.random()*40,vx:-10,vy:24,life:1.2,dl:1.4,col:'#8a3a24',sz:2});
 if(b.anim=='b_core'||(b.fin&&b.fin.st=='prompt')){const r=8+Math.sin(T*8)*2;g.fillStyle='rgba(159,211,255,.35)';g.beginPath();g.arc(cx,cy,r+8,0,7);g.fill();pxDisc(g,cx,cy,Math.round(r/2)*2,'#e8f6ff');}
}
function makeBell(heal){const c=mk(120,130),x=c.getContext('2d');
 const hw=y=>y<10?8:y<30?18+(y-10)*.6:y<92?30+(y-30)*.16:y<112?40+(y-92)*.8:57;
 const P=heal?['#fff0b0','#f3c95a','#d39a34','#9a6a22']:['#f3d27a','#d9a441','#b07d2a','#7a5418'];
 for(let y=0;y<120;y+=2){const w=Math.round(hw(y)/2)*2;for(let xx=-w;xx<w;xx+=2){const u=(xx+w)/(2*w);let col=u<.18?P[0]:u<.42?P[1]:u<.76?P[2]:P[3];if(y>=112||y==36||y==38||y==96)col=u<.3?P[1]:P[3];x.fillStyle=col;x.fillRect(60+xx,y,2,2);}x.fillStyle='#3a2508';x.fillRect(60-w-2,y,2,2);x.fillRect(60+w,y,2,2);}
 x.fillStyle='#3a2508';x.fillRect(60-58,120,116,2);
 if(!heal){x.fillStyle='#2a1a08';for(let i=0;i<14;i++)x.fillRect(46+i*2,80+((i%2)?2:-2),2,3);x.fillStyle='#ffb347';x.fillRect(44,56,8,6);x.fillRect(68,56,8,6);x.fillStyle='#2a1a08';x.fillRect(47,58,3,3);x.fillRect(71,58,3,3);x.fillRect(42,50,4,2);x.fillRect(46,52,4,2);x.fillRect(74,50,4,2);x.fillRect(70,52,4,2);}
 else{x.fillStyle='#5a3a10';x.fillRect(44,58,8,2);x.fillRect(68,58,8,2);x.fillRect(50,80,20,2);x.fillRect(48,78,2,2);x.fillRect(70,78,2,2);}
 return c;}
function bellImgs(){if(!BEL){BEL={dark:makeBell(0),heal:makeBell(1)};BEL.white=toWhite(BEL.dark);}return BEL;}
function chain(x0,y0,x1,y1){const n=Math.max(2,Math.round(Math.hypot(x1-x0,y1-y0)/6));for(let i=0;i<n;i++){const k=i/n;g.fillStyle=i%2?'#9a9aa8':'#5c5c6a';g.fillRect(Math.round(x0+(x1-x0)*k)-2,Math.round(y0+(y1-y0)*k)-3,4,6);}}
function drawBell(b){const I=bellImgs(),healed=b.anim=='b_healed',img=healed?I.heal:I.dark;
 const px=Math.round(b.x),py=Math.round(40-(b.lift||0)*30);
 const a=healed?Math.sin(T*1)*.03:b.anim=='b_swing'?Math.sin(T*9)*.22:b.anim=='b_warn'?Math.sin(T*30)*.05:Math.sin(T*1.3)*.07;
 chain(px-60,-4,px,py);chain(px+60,-4,px,py);chain(px,-4,px,py);
 g.fillStyle='rgba(0,0,0,.22)';g.fillRect(px-46,FY-1,92,3);
 const rt0=T-(b.ring||-9),bn=b.anim=='b_swing'?'bell_ring':rt0<.75?'bell_ring':'bell_base',bm=META[bn],bs=1.3;let bf=0;if(bn=='bell_ring')bf=b.anim=='b_swing'?Math.floor(T*12)%bm.n:Math.min(bm.n-1,Math.floor(rt0*12));
 const ra=bn=='bell_ring'?0:a;g.save();g.translate(px,py);g.rotate(ra);if(bm&&im[bn]){const dx=-64*bs,dy=4-bm.ty*bs;g.imageSmoothingEnabled=false;g.drawImage(im[bn],bf*bm.fw,0,bm.fw,bm.fh,dx,dy,bm.fw*bs,bm.fh*bs);
  if(healed){g.globalCompositeOperation='lighter';g.globalAlpha=.25;g.drawImage(im[bn],bf*bm.fw,0,bm.fw,bm.fh,dx,dy,bm.fw*bs,bm.fh*bs);g.globalCompositeOperation='source-over';g.globalAlpha=1;}
  if(b.flash>0){g.globalAlpha=Math.min(.8,b.flash*6);g.drawImage(wht(bn),bf*bm.fw,0,bm.fw,bm.fh,dx,dy,bm.fw*bs,bm.fh*bs);g.globalAlpha=1;}}
 if(b.anim=='b_core'||(b.fin&&b.fin.st=='prompt')){const r=8+Math.sin(T*8)*2;g.fillStyle='rgba(255,200,90,.4)';g.beginPath();g.arc(0,112,r+8,0,7);g.fill();pxDisc(g,0,112,Math.round(r/2)*2,'#fff4c8');}
 g.restore();
 const rt=T-(b.ring||-9);if(rt<1.2||healed){const k=healed?(T%1.6)/1.6:rt/1.2;g.strokeStyle='rgba(255,213,107,'+(1-k).toFixed(3)+')';g.lineWidth=2;for(let i=0;i<2;i++){g.beginPath();g.arc(px,py+70,40+(k+i*.3)*90,0,7);g.stroke();}}
}
function drawRoot(o){const x=Math.round(o.x);g.fillStyle='#2b2236';g.fillRect(x,FY-4,Math.max(0,Math.round((G.boss?G.boss.x-60:W)-x)),4);
 for(let i=0;i<3;i++){const bx=x+i*10,hgt=18+((i*7)%3)*8+Math.round(Math.sin(T*10+i)*3);g.fillStyle='#2b2236';g.fillRect(bx,FY-hgt,4,hgt);g.fillStyle='#4b3a5c';g.fillRect(bx+1,FY-hgt+1,2,hgt-2);g.fillStyle='#bfe6ff';g.fillRect(bx-2,FY-hgt+6,2,2);g.fillRect(bx+4,FY-hgt+11,2,2);}}
function drawGust(o){const x=Math.round(o.x);g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<4;i++){const y=FY-20-i*12,len=26-i*3,wv=Math.round(Math.sin(T*14+i)*3);g.fillRect(x+wv+i*4,y,len,2);g.fillRect(x+wv+i*4+len,y-2,4,2);}}

