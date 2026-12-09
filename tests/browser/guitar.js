// A fake guitar for the tests (B-1021): Karplus-Strong plucked strings, strummed into the game's microphone path.
// The game itself has no guitar sound (it only LISTENS to a real guitar); this synthesis lives here only to play into the mic.
// Usage in a page script:  await page.addInitScript(guitar.INIT)  (after the test's own init that defines window.__tc and window.__dest)
//   then   page.evaluate(([m,o])=>__strum(m,o),[midis,{kind:'steel',gap:20,dir:'down',vel:.5,cents:0,seed:1}])
// Shapes are MIDI notes, low string to high (standard tuning E2 A2 D3 G3 B3 E4 = 40 45 50 55 59 64).
const OPEN=[40,45,50,55,59,64];
const shape=frets=>frets.map((f,i)=>f==null?null:OPEN[i]+f).filter(x=>x!=null);
// fret strings, low E first; x = muted string
const F=s=>s.split('').map(c=>c=='x'?null:parseInt(c,16));
const SHAPES={
 C:shape(F('x32010')), G:shape(F('320003')), Am:shape(F('x02210')), Em:shape(F('022000')), D:shape(F('xx0232')), E:shape(F('022100')), A:shape(F('x02220')), Dm:shape(F('xx0231')),
 F:shape(F('133211')), Bm:shape(F('x24432')), G7:shape(F('320001')), D7:shape(F('xx0212')), E7:shape(F('020100')), A7:shape(F('x02020')),
 Cmaj7:shape(F('x32000')), Am7:shape(F('x02010')), Dsus2:shape(F('xx0230')), Dsus4:shape(F('xx0233')), Asus2:shape(F('x02200')), Asus4:shape(F('x02230')),
 'C/E':shape(F('032010')), 'D/F#':shape(F('200232')),
 'C6':shape(F('x32210')), 'Cadd9':shape(F('x32030')) /* kept for ad-hoc experiments */
};
const INIT=`(()=>{
 if(!window.__tc)return;   // the page's own init script has not made a fake mic (a browser without Web Audio)
 const tc=window.__tc,dest=window.__dest;let live=window.__glive=[];
 const KIND={steel:{a:.66,pos:.14,exc:.8,t60:2.4},nylon:{a:.55,pos:.2,exc:.5,t60:2},bright:{a:.78,pos:.12,exc:1,t60:1.8}};
 const cache=new Map();
 function ks(kind,m,cents,seed){const key=kind+m+'|'+cents+'|'+seed;if(cache.has(key))return cache.get(key);
  const sr=tc.sampleRate,P=KIND[kind],f=440*2**((m-69+cents/100)/12),N=sr/f,a=P.a,L=Math.max(3,Math.floor(N-(1-a)-.5)),F=N-(1-a)-L,c=(1-F)/(1+F),n=Math.floor(sr*2.6);
  const t60=P.t60*Math.min(1.4,Math.max(.5,1.5-(m-40)/50)),g=Math.min(.9995,10**(-3/(t60*f)));
  let sd=(m*7919+seed*104729)>>>0;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/2147483648-1;};
  const buf=new Float32Array(L);let y=0,mean=0;for(let i=0;i<L;i++){y+=P.exc*(rnd()-y);buf[i]=y;mean+=y;}mean/=L;for(let i=0;i<L;i++)buf[i]-=mean;
  const pp=Math.max(1,Math.round(P.pos*L));for(let i=L-1;i>=pp;i--)buf[i]-=buf[i-pp]*.9;
  const out=new Float32Array(n);let i=0,prev=0,apx=0,apy=0;
  for(let k=0;k<n;k++){const s=buf[i];out[k]=s;const lp=a*s+(1-a)*prev;prev=s;const ap=c*lp+apx-c*apy;apx=lp;apy=ap;buf[i]=ap*g;if(++i>=L)i=0;}
  let e=0;const w=Math.floor(sr*.25);for(let k=0;k<w;k++)e+=out[k]*out[k];const sc=.1/Math.max(1e-4,Math.sqrt(e/w)),fade=Math.floor(sr*.3);
  for(let k=0;k<n;k++){let v=out[k]*sc;if(k>n-fade)v*=(n-k)/fade;out[k]=v;}
  const b=tc.createBuffer(1,n,sr);b.copyToChannel(out,0);cache.set(key,b);return b;}
 // the guitar's body: a few resonances in front of the mic
 const bus={};function body(kind){if(bus[kind])return bus[kind];const fl=(t,f,q,g)=>{const x=tc.createBiquadFilter();x.type=t;x.frequency.value=f;x.Q.value=q;if(g!=null)x.gain.value=g;return x;};
  const ch=kind=='nylon'?[fl('highpass',70,.7),fl('peaking',120,3,6),fl('peaking',280,2,3),fl('lowpass',4200,.7)]:[fl('highpass',70,.7),fl('peaking',105,4,7),fl('peaking',230,3,4),fl('peaking',2600,1,2.5),fl('highshelf',6000,.7,-4)];
  for(let i=1;i<ch.length;i++)ch[i-1].connect(ch[i]);ch[ch.length-1].connect(dest);return bus[kind]=ch[0];}
 let r32=1;const rnd=()=>{r32=(r32*1664525+1013904223)>>>0;return r32/4294967296;};
 window.__strum=(midis,o={})=>{tc.resume();const kind=o.kind||'steel',gap=(o.gap==null?20:o.gap)/1000,dir=o.dir||'down',vel=o.vel==null?.5:o.vel,cents=o.cents||0,seed=o.seed||1;r32=seed*7+1;
  const ms=dir=='up'?[...midis].reverse():midis,n=ms.length,t0=tc.currentTime+.02;
  ms.forEach((m,i)=>{const jit=(rnd()-.5)*.006,s=tc.createBufferSource();s.buffer=ks(kind,m,Array.isArray(cents)?cents[i%cents.length]:cents,seed+i);const g=tc.createGain();g.gain.value=vel*(.85+.3*rnd())/Math.sqrt(n/3);s.connect(g).connect(body(kind));s.start(Math.max(tc.currentTime,t0+i*gap+jit));live.push({s,g});});};
 window.__gstop=()=>{for(const s of live){try{s.g.gain.cancelScheduledValues(tc.currentTime);s.g.gain.setTargetAtTime(0,tc.currentTime,.02);s.s.stop(tc.currentTime+.2);}catch(e){}}live.length=0;};
})();`;
module.exports={SHAPES,OPEN,INIT,shape};
