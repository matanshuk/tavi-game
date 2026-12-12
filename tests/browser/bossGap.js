// B-1087: a boss volley must leave time to play each chord. At low health the bosses fire 3-4 notes at once; they used to fly ~.55 s apart, too fast to play
// in time (with the mic above all). For every boss and difficulty, at 10% health in the last phase, the notes of one volley must reach the hero at least
// the tier's gap (BT[].gap) apart.
// Usage: node tests/browser/bossGap.js
require('./guard');
const ios=require('./ios');
(async()=>{
  const b=await ios.launch();const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(String(e).split('\n')[0]));
  await p.addInitScript(()=>localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}})));
  await p.goto(await ios.url());await p.waitForTimeout(2500);
  let fail=0;const rows=[];
  for(const tier of [0,1,2])for(const ch of [1,2,3,4,5,6,7]){
    await p.evaluate(async([ch,tier])=>{__m.toMenu();__m.opt.tier=tier;__m.opt.input='keys';__m.inputNow='keys';__m.prog.played=true;await __m.begin({mode:'story',ch,how:'boss'});__m.G.lives=99;},[ch,tier]);
    await p.waitForTimeout(1500);
    const r=await p.evaluate(async()=>{const G=__m.G,bb=G.boss;if(!bb)return {err:'no boss'};bb.hp=bb.max*.1;if(bb.bt)__m.bossPhase(bb,bb.bt.ph-1);G.lives=99;
      await new Promise(r=>setTimeout(r,900));bb.open=false;G.obs=[];bb.pend=null;bb.act={k:'warn',kind:'spit'};bb.at=__m.T;bb.anim='b_warn';bb.next=99;
      const seen=new Map(),t0=performance.now();
      while(performance.now()-t0<9000){for(const o of G.obs)if(o.type=='note'&&!seen.has(o))seen.set(o,{t:__m.T,x:o.x,vx:o.vx});if(seen.size>=2&&!(bb.pend&&bb.pend.length)&&performance.now()-t0>1500)break;G.lives=99;await new Promise(r=>setTimeout(r,16));}
      // time each note reaches the same point: spawn time + distance / speed
      const arr=[...seen.values()].map(s=>s.t+(s.x-200)/-s.vx).sort((a,c)=>a-c),gaps=arr.slice(1).map((a,i)=>a-arr[i]);
      return {kind:bb.kind,n:arr.length,gaps,need:bb.bt?bb.bt.gap:0};});
    if(r.err){fail++;rows.push(ch+' '+tier+' '+r.err);continue;}
    const min=r.gaps.length?Math.min(...r.gaps):99,ok=r.n>=2&&min>=r.need*.95;if(!ok)fail++;
    rows.push((ok?'ok   ':'FAIL ')+'tier '+tier+' '+r.kind.padEnd(8)+' notes '+r.n+'  gaps '+r.gaps.map(g=>g.toFixed(2)).join(' ')+'  (need >= '+r.need+')');
  }
  console.log(rows.join('\n'));
  if(errs.length){console.log('page errors:\n'+errs.join('\n'));fail++;}else console.log('no page errors');
  await b.close();if(fail){console.log('FAILED: '+fail);process.exit(1);}console.log('bossGap: all checks passed');
})().catch(e=>{console.error(e);process.exit(1);});
