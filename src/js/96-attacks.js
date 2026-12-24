// 96-attacks.js (gameplay): The special attack of every hero look (B-1150): what flies to the target and what happens where it lands, drawn in code as pixel art. Looks only: speed, damage and judging are the same for every hero, so nobody buys an advantage. Colours come from the look, or from the notes the player wears (LOOKS in 36-meta.js).
// little pictures: a dark, b middle, c light, o outline, . empty
const ATK_ART={
 shard:['....oo..........','..oobcoo........','oobbccccoooo....','abbbbccccccccoo.','oaabbbbccccoo...','..ooaabboo......','....oooo........'],
 spike:['....o....','...oco...','...oco...','..obcco..','..obcco..','..obbco..','.oabbcco.','.oabbcco.','oaabbbcco','oaabbbbco'],
 leaf:['....ooo..','..oobcco.','.obbbcbo.','oabbcbbo.','oabcbbo..','oaabboo..','.oooo....'],
 moon:['....oooo....','..oobbo.....','.obbbo......','.obcbo......','obbcbo......','obbcbo......','obbccbo.....','.obbcbbo...o','.oabbccboooo','..oabbbbbbo.','...ooaaaoo..','.....ooo....'],
 star:['...o...','..oco..','..oco..','occccco','..oco..','..oco..','...o...'],
 note:['...ooooooo','...obcccco','...oboooco','...obo.oco','...obo.oco','.ooobooaco','obbbobbbbo','obbbobbbbo','.ooo..ooo.'],
 bat0:['oo.........oo','obo..o.o..obo','obboobobooobo','.obbbbbbbbbo.','.obobcbcbobo.','..o.obbbo.o..','.....ooo.....'],
 bat1:['....o...o....','....obobo....','.ooobbbbbooo.','obbbbcbcbbbbo','obobobbbobobo','oo.o.ooo.o.oo','.............'],
 heart:['.ooo...ooo.','obbbo.obbbo','obcbbobbbbo','obcbbbbbbbo','oabbbbbbbao','.oabbbbbao.','..oabbbao..','...oabao...','....oao....','.....o.....']};
const ATKS={
 kit_frost:{cols:['#1c4f8a','#6bc8ff','#ffffff']},kit_ever:{cols:['#1d5a24','#5cc452','#e2ffa0']},kit_dusk:{cols:['#4a1f8c','#a868f0','#f6dcff']},
 kit_gold:{cols:['#a05c08','#ffc23d','#fffbe0']},kit_night:{cols:['#5c0a14','#e02c3c','#ffd0c0']},kit_duet:{cols:['#a01c5c','#ff6cac','#ffe4f0'],two:['#0c5a58','#2ec4b4','#d8fff6']}};
const atkCols=(id,fx)=>LOOKS[fx]?LOOKS[fx].ramp:ATKS[id].cols;
// one little picture, its middle at x, y; flip: mirrored, up: upside down
function atkArt(c,n,x,y,cols,flip,up,s=1){const A=ATK_ART[n],w=A[0].length,h=A.length,C={a:cols[0],b:cols[1],c:cols[2],o:'#1a1020'};x=Math.round(x-w*s/2);y=Math.round(y-h*s/2);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=C[A[j][i]];if(k){c.fillStyle=k;const X=flip?w-1-i:i,Y=up?h-1-j:j,x0=Math.round(X*s),y0=Math.round(Y*s);c.fillRect(x+x0,y+y0,Math.round((X+1)*s)-x0,Math.round((Y+1)*s)-y0);}}}
const atkDot=(c,x,y,s,col)=>{c.fillStyle=col;c.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s);};
// what flies: c canvas, x y where it is now, t seconds since it left, dir 1 to the right or -1, big: a heavy hit
const ATK_FLY={
 // a spear of ice with frost falling off it
 kit_frost(c,x,y,t,dir,big,C){for(let i=1;i<8;i++)atkDot(c,x-dir*(6+i*6),y+Math.sin(i*2.4+t*20)*4+i*.6,i<4?3:2,C[i%2+1]);if(big){atkArt(c,'shard',x-dir*9,y-9,C,dir<0);atkArt(c,'shard',x-dir*9,y+9,C,dir<0);}atkArt(c,'shard',x,y,C,dir<0,false,big?2:1.5);},
 // leaves circling each other
 kit_ever(c,x,y,t,dir,big,C){const n=big?7:5;for(let i=0;i<n;i++){const a=t*16*dir+i*6.28/n,r=big?15:11,k=Math.floor(t*14+i)%4;atkArt(c,'leaf',x+Math.cos(a)*r,y+Math.sin(a)*r*.8,C,k%2,k>1);}for(let i=1;i<6;i++)atkDot(c,x-dir*(12+i*6),y+Math.sin(t*18+i)*7,2,C[1+i%2]);},
 // a spinning moon that leaves stars behind
 kit_dusk(c,x,y,t,dir,big,C){for(let i=1;i<5;i++){const px=x-dir*i*13,py=y+Math.sin(i*2+t*4)*6;if(i%2)atkArt(c,'star',px,py,C);else atkDot(c,px,py,3,C[2]);}const k=Math.floor(t*18)%4;atkArt(c,'moon',x,y,C,k==1||k==2,k>1,big?2.5:2);},
 // a line of music: staff lines in a wave with three notes on it
 kit_gold(c,x,y,t,dir,big,C){for(let l=-2;l<=2;l++)for(let i=0;i<22;i++){const px=x-dir*(i*2-6),py=y+l*4+Math.sin(i*.35-t*16)*4;c.globalAlpha=Math.max(0,1-i/22);atkDot(c,px,py,2,C[l?1:2]);}c.globalAlpha=1;for(let i=0;i<(big?4:3);i++)atkArt(c,'note',x-dir*i*12,y+Math.sin(i*2.1-t*16)*5-3,C,false,false,big&&!i?1.5:1);},
 // bats
 kit_night(c,x,y,t,dir,big,C){for(let i=1;i<7;i++)atkDot(c,x-dir*(14+i*5),y+Math.sin(i*1.7+t*9)*8,2,i%2?C[1]:'#1a1020');const N=big?[[0,0,2],[-15,-12,1],[-17,11,1],[-30,-3,1]]:[[0,0,1.5],[-14,-10,1],[-16,9,1]];N.forEach(([a,b,s],i)=>atkArt(c,'bat'+(Math.floor(t*14+i)%2),x+dir*a,y+b+Math.sin(t*20+i*2)*2,[C[0],i?'#8a3a5c':'#a84468',C[2]],false,false,s));},
 // two ribbons round each other, a heart in front
 kit_duet(c,x,y,t,dir,big,C){const D=ATKS.kit_duet.two;for(let i=0;i<24;i++){const px=x-dir*i*2,a=i*.36-t*18,r=(big?11:8)*Math.min(1,i/5);c.globalAlpha=Math.max(0,1-i/26);const f=Math.cos(a)>0;atkDot(c,px,y+Math.sin(a)*r*(f?1:1),3,C[f?1:0]);atkDot(c,px,y-Math.sin(a)*r,3,D[f?0:1]);}c.globalAlpha=1;atkArt(c,'heart',x+dir*3,y,C,false,false,big?2:1.5);}};
// where it lands: k 0 to 1 (over ATK_HIT_S seconds), ground: the floor's y
const ATK_HIT_S=.5;
const ATK_LAND={
 // spikes of ice shoot out of the ground, then fall apart
 kit_frost(c,x,y,k,ground,big,C){const up=k<.25?k/.25:1,out=k>.6?(k-.6)/.4:0,N=big?[-28,-16,0,15,27]:[-17,0,16];c.save();c.beginPath();c.rect(x-60,ground-90,120,90);c.clip();N.forEach((d,i)=>{const s=d?1.5+(i%2)*.5:big?4:3,h=10*s;atkArt(c,'spike',x+d,ground-h/2+h*(1-up)+out*h,C,i%2,false,s);});c.restore();for(let i=0;i<14;i++){const a=i*.449+3.14,r=8+k*(big?46:34);if(k<.85)atkDot(c,x+Math.cos(a)*r,y+Math.sin(a)*r+k*k*22,k<.4?3:2,C[1+i%2]);}},
 // vines whip up round the target, leaves fly
 kit_ever(c,x,y,k,ground,big,C){const h=(big?58:46)*Math.min(1,k/.35),fade=k>.7?(1-k)/.3:1;c.globalAlpha=fade;for(let s=0;s<2;s++)for(let i=0;i<h;i+=2){const w=13*Math.sin(Math.PI*Math.min(1,i/54+.12)),px=x+Math.sin(i*.17+s*3.14)*w;atkDot(c,px,ground-i,4,'#1a1020');atkDot(c,px,ground-i,3,C[s?0:1]);if(i%12==6)atkArt(c,'leaf',px+(s?-6:6),ground-i,C,!!s);}for(let i=0;i<8;i++){const a=i*.785,r=6+k*34;atkArt(c,'leaf',x+Math.cos(a+k*2)*r,y+Math.sin(a+k*2)*r*.8,C,i%2,i%3==0);}c.globalAlpha=1;},
 // everything is pulled in, then a ring of stars bursts out
 kit_dusk(c,x,y,k,ground,big,C){const R=big?44:34;if(k<.35){const q=1-k/.35;for(let i=0;i<16;i++){const a=i*.393+k*9;atkDot(c,x+Math.cos(a)*R*q,y+Math.sin(a)*R*q,3,C[i%3]);}pxDisc(c,x,y,Math.round(4+(1-q)*(big?14:10)),C[0]);pxDisc(c,x,y,Math.round(2+(1-q)*6),'#1a1020');}else{const q=(k-.35)/.65;c.globalAlpha=1-q*q;for(let i=0;i<8;i++){const a=i*.785-q,r=6+q*R;atkArt(c,'star',x+Math.cos(a)*r,y+Math.sin(a)*r,C,false,false,big&&i%2?2:1);}for(let i=0;i<28;i++){const a=i*.2244;atkDot(c,x+Math.cos(a)*R*q*.7,y+Math.sin(a)*R*q*.7,3,C[1]);}if(q<.5)atkArt(c,'moon',x,y-q*20,C,false,false,2);c.globalAlpha=1;}},
 // a pillar of light comes down from above
 kit_gold(c,x,y,k,ground,big,C){const w=(big?46:34)*(k<.2?k/.2:k>.6?(1-k)/.4:1),top=ground-170;for(const [f,col,al] of [[1,C[1],.35],[.66,C[1],.6],[.34,C[2],.95]]){const W=Math.round(w*f/2)*2;c.globalAlpha=al;c.fillStyle=col;c.fillRect(Math.round(x-W/2),top,W,170);}c.globalAlpha=1;c.fillStyle=C[2];c.fillRect(Math.round(x-w*.75),ground-3,Math.round(w*1.5),3);for(let i=0;i<5;i++)atkArt(c,'note',x+(i-2)*(big?15:12),ground-10-((k*70+i*23)%72),C,false,false,1);},
 // red lightning, twice, and the bats scatter
 kit_night(c,x,y,k,ground,big,C){const on=k<.18||(k>.3&&k<.5),v=k<.25?0:1;if(on){let px=x+(v?14:-12),py=ground-150;const P=[[px,py]];for(let i=1;i<9;i++)P.push([i==8?x:x+Math.sin(i*4.7+v*2)*13,py+i*18.7]);for(const [w,col] of [[big?11:8,C[0]],[big?7:5,C[1]],[2,C[2]]])for(let i=0;i<8;i++){const [a,b]=P[i],[d,e]=P[i+1];for(let j=0;j<10;j++)atkDot(c,a+(d-a)*j/10,b+(e-b)*j/10,w,col);}pxDisc(c,x,ground-12,big?20:14,C[1]);pxDisc(c,x,ground-12,big?12:8,C[2]);}for(let i=0;i<(big?7:5);i++){const a=-2.8+i*(big?.42:.6),r=8+k*62;c.globalAlpha=1-k*k;atkArt(c,'bat'+(Math.floor(k*9+i)%2),x+Math.cos(a)*r,y+Math.sin(a)*r,[C[0],'#8a3a5c',C[2]],false,false,1);}c.globalAlpha=1;},
 // two hearts meet and burst into small ones
 kit_duet(c,x,y,k,ground,big,C){const D=ATKS.kit_duet.two,s=big?3:2;if(k<.3){const d=26*(1-k/.3);atkArt(c,'heart',x-d,y,C,false,false,s);atkArt(c,'heart',x+d,y,D,false,false,s);}else{const q=(k-.3)/.7;c.globalAlpha=1-q*q;for(let i=0;i<30;i++){const a=i*.2094,r=10+q*(big?44:32);atkDot(c,x+Math.cos(a)*r,y+Math.sin(a)*r,3,i%2?C[1]:D[1]);}for(let i=0;i<(big?10:7);i++){const a=i*6.28/(big?10:7)-1.57,r=6+q*36;atkArt(c,'heart',x+Math.cos(a)*r,y+Math.sin(a)*r-q*8,i%2?D:C);}c.globalAlpha=1;}}};
// whose attack a shot is: my look, or the other hero's in a duel; '' for the usual note (no look, a party member, a helper's shot)
const shotSkin=s=>{if(s.vis||s.pt||(s.n!='x7a'&&s.o.type!='duel'))return '';const id=s.own===false?(RACE?RACE.opp.skin:''):wearing('skin');return ATKS[id]?id:'';};
const lands=[];let atkNow='';// lands: attacks that have just arrived; atkNow: set while a shot of a look hits, so the usual orange blast is left out
function atkLand(s,fn){const id=shotSkin(s);atkNow=id;fn();atkNow='';if(id)ATK_SND[id][1]();if(id)lands.push({id,x:s.o.x,y:s.o.type=='note'||s.o.type=='core'?s.o.y:FY-30,t:0,big:s.n=='x7f'||s.mult>1,cols:atkCols(id,s.own===false?'':wearing('fx'))});}
// its sound (B-1151): [as it leaves, as it lands], short and high, so the microphone doesn't take it for a chord
const ATK_SND={kit_frost:[()=>tone(4200,0,.12,.02,'triangle',5600),()=>[5200,4400,6000].forEach((f,i)=>tone(f,i*.03,.1,.025,'triangle'))],
 kit_ever:[()=>noise(0,.16,.06,2600),()=>{noise(0,.1,.09,1800);noise(.07,.12,.05,3400);}],kit_dusk:[()=>tone(2200,0,.2,.02,'sine',4400),()=>tone(5200,0,.3,.03,'sine',2200)],
 kit_gold:[()=>[2637,3136,3951].forEach((f,i)=>tone(f,i*.04,.09,.022,'triangle')),()=>[3951,4699,6272].forEach((f,i)=>tone(f,i*.03,.3,.022,'sine'))],
 kit_night:[()=>[0,.06,.12].forEach(d=>noise(d,.04,.06,4200)),()=>{noise(0,.07,.16,900);noise(.12,.16,.1,2200);}],kit_duet:[()=>{tone(2637,0,.12,.02,'sine',3322);tone(3322,.06,.12,.02,'sine',2637);},()=>[3136,3951,4699].forEach((f,i)=>tone(f,i*.05,.16,.025,'triangle'))]};
function atkStep(dt){for(const s of shots)if(!s.snd){s.snd=1;const id=shotSkin(s);if(id)ATK_SND[id][0]();}for(const l of lands)l.t+=dt;for(let i=lands.length-1;i>=0;i--)if(lands[i].t>=ATK_HIT_S)lands.splice(i,1);}
function atkShot(s){const id=shotSkin(s);if(!id)return false;ATK_FLY[id](g,s.x,s.y,s.t,s.own===false?-1:1,s.n=='x7f'||s.mult>1,atkCols(id,s.own===false?'':wearing('fx')));return true;}
function atkDraw(){for(const l of lands)ATK_LAND[l.id](g,Math.round(l.x),l.y,l.t/ATK_HIT_S,Math.max(FY,l.y),l.big,l.cols);}
