// 93-shop.js (gameplay): The looks of the hero and his notes, made from the game's own art by recolouring, and the shop: try on, buy with coins, wear, the deal of the day, coin packs as a test (B-1142). Items in 36-meta.js (SHOP, LOOKS); prices and coins are the server's.
let tryOn='';// the look being tried in the shop (shown on the shop's stage only)
const wearing=k=>metaOn()&&WAL?WAL[k]||'':'';
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// a colour ramp by brightness: ramp([dark, middle, light]) -> l (0 to 255) -> [r,g,b]
function ramp(cols){const C=cols.map(hexRgb),n=C.length-1;return l=>{const x=Math.max(0,Math.min(.999,l/235))*n,i=x|0,f=x-i;return C[i].map((v,k)=>v+(C[i+1][k]-v)*f);};}
// the hero's hair is orange to dark red (little blue), the coat is dark blue-grey; skin, eyes, baton and outline stay
function heroTone(id){const K=LOOKS[id],hair=ramp(K.hair),coat=ramp(K.coat);return (r,g,b,l)=>r>60&&r-b>50&&(b<46||b<g*.7)?hair(l*1.35):Math.abs(r-b)<40&&l>16&&l<100?coat((l-16)*2.8):[r,g,b];}
// the sprite strip n in the look id (made once); n itself when there is nothing to change
function lookStrip(n,id){const L=LOOKS[id];if(!L||!im[n])return n;const k=n+'@'+id;if(!im[k]){im[k]=remap(im[n],L.hair?heroTone(id):(f=>(r,g,b,l)=>f(l*1.1))(ramp(L.ramp)));META[k]=META[n];}return k;}
const heroSkin=n=>lookStrip(n,wearing('skin')),fxLook=()=>LOOKS[wearing('fx')]||null;
const fxSkin=n=>n=='x7a'||n=='x7b'||n=='x7e'?lookStrip(n,wearing('fx')):n;// the hero's note, its muzzle flash and the hit
const fxCols=c=>{const L=fxLook();return L?[L.ramp[1],L.ramp[2]]:c;};
// a still picture of a look: the hero (one idle frame; head: only his head) or the note
function lookPic(id,sc=2,head){const s=SHOP.find(x=>x.id==id),fx=s&&s.kind=='fx',n=fx?'x7a':'h_idle',m=META[n],c=el('canvas',{class:'lookPic',width:40,height:head?32:64}),x=c.getContext('2d');x.imageSmoothingEnabled=false;
 const draw=()=>{const k=id?lookStrip(n,id):n;if(im[k])fx?x.drawImage(im[k],3*m.fw+42,0,40,64,0,0,40,64):x.drawImage(im[k],0,0,m.fw,m.fh,-26,-16,m.fw,m.fh);};draw();if(!im[n])coreReady.then(draw);c.style.width=c.width*sc+'px';return c;}
// the shop's stage: the hero in the look being tried, attacking now and then with the notes being tried
const SHOP_FLY=260;// px a second on the shop's stage
function shopStage(){const c=el('canvas',{class:'shopStage',width:240,height:84}),x=c.getContext('2d');x.imageSmoothingEnabled=false;const t0=performance.now();
 const fr=()=>{if(!c.isConnected&&performance.now()-t0>500)return;requestAnimationFrame(fr);const t=(performance.now()-t0)/1000,s=SHOP.find(q=>q.id==tryOn),sk=s&&s.kind=='skin'?tryOn:wearing('skin'),fx=s&&s.kind=='fx'?tryOn:wearing('fx'),p=t%2.4,at=p>1.2&&p<1.8;
  x.fillStyle='#2a1a55';x.fillRect(0,0,240,84);x.fillStyle='#3f8a45';x.fillRect(0,72,240,12);x.fillStyle='#6fbf4a';x.fillRect(0,72,240,2);
  const n=lookStrip(at?'h_attack':'h_idle',sk),m=META[n];if(im[n])x.drawImage(im[n],(at?Math.min(7,Math.floor((p-1.2)*13)):Math.floor(t*5)%m.n)*m.fw,0,m.fw,m.fh,Math.round(60-m.fw/2),Math.round(76-m.by),m.fw,m.fh);
  // the look's own attack (96-attacks.js) flies to the right and lands; without a look it is the usual note
  const X=90+(p-1.4)*SHOP_FLY,A=ATKS[sk],E=210;if(p>1.4&&X<E){if(A)ATK_FLY[sk](x,X,40,p-1.4,1,false,atkCols(sk,fx));else{const f=lookStrip('x7a',fx),q=META[f];if(im[f])x.drawImage(im[f],(Math.floor(t*16)%q.n)*q.fw,0,q.fw,q.fh,Math.round(X-q.fw/2),Math.round(40-q.fh/2),q.fw,q.fh);}}
  const k=(p-1.4-(E-90)/SHOP_FLY)/(ATK_HIT_S*1.2);if(A&&k>0&&k<1)ATK_LAND[sk](x,E-12,44,k,74,false,atkCols(sk,fx));};fr();return c;}
let shopMsg='';
async function shopDo(fn,args,said){shopMsg='...';const g=await metaCall(fn,args);shopMsg=!g?'No connection':g.error?({'not enough coins':'Not enough coins','already yours':'Already yours'}[g.error]||'Try again'):said;if(g&&!g.error&&fn!='meta_wear')sfx('stage');metaBar();if(scrKey=='shop')metaDraw();}
SCR.shop=B=>{$('scrT').textContent='Shop';if(!metaOn()){toMenu();return;}if(!WAL){B.append(signNote('Sign in to shop'));return;}
 const have=id=>(WAL.items||[]).includes(id),deal=dealOf(utcDay());
 const side=el('div',{class:'shopSide'},el('div',{class:'clubTop'},el('p',{class:'note',id:'shopMsg'},shopMsg),coinEl(WAL.coins)),shopStage());shopMsg='';
 const item=s=>{const own=have(s.id),on=WAL[s.kind]==s.id,off=s.id==deal&&!own,pr=off?dealPrice(s.price):s.price,act=own?btn(on?'\u2713 On':'Wear',()=>shopDo('meta_wear',{p_kind:s.kind,p_item:on?'':s.id},''),on?'ghost':'go'):
   s.how=='shop'?btn(coinEl(pr),()=>shopDo('meta_buy',{p_item:s.id},'\u2713 '+s.n),WAL.coins>=pr?'go':'ghost'):el('span',{class:'getIt'},s.how=='box'?chestPic():el('img',{src:UIK.icon_lock,alt:''}),s.how=='box'?'In a box':'Invite a friend');
  const c=el('div',{class:'shopItem'+(tryOn==s.id?' sel':'')+(own?' own':''),'data-item':s.id,role:'button',tabindex:'0'},lookPic(s.id),el('b',{},s.n,off?el('span',{class:'deal'},'-20% \u00b7 '+fmtLeft(toMidnight())):null),act);
 c.onclick=e=>{if(e.target.closest('button'))return;tryOn=tryOn==s.id?'':s.id;for(const q of B.querySelectorAll('.shopItem'))q.classList.toggle('sel',q.dataset.item==tryOn);};return c;};
 B.append(el('div',{class:'shopTwo'},side,el('div',{class:'shopGrid'},...SHOP.map(item))));
 if(cloudAdmin())B.append(el('div',{class:'lab'},'Test packs'),el('div',{class:'row packs'},...PACKS.map(p=>btn(el('span',{},p.coins+' coins',el('small',{},p.label)),()=>shopDo('meta_test_pack',{p_pack:p.id},'+'+p.coins+' coins')))));};
