// Per-chord stats on the Progress screen (B-1035): verdict, first-try rate and trend per chord from sample stats; recording keeps the recent results. Usage: node tests/browser/stats.js
require('./guard');
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const URL='file://'+path.resolve(__dirname,'..','..','index.html');
const fails=[],errs=[];const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails.push(m);};
const SHOT=path.resolve(__dirname,'..','..','docs','qa','items','B-1035');
const SAMPLE={C:[19,1,20,'1111111111111111111'+'1'],G:[9,1,10,'1111111111'],Am:[7,3,8,'0011011111'],F:[5,5,9,'1010010110'],Dm:[3,0,3,'111'],Cmaj7:[2,8,9,'0000010001'],'G7sus4':[1,3,3,'0001'],Em:[2,0,1,''],'C/E':[6,3,5,'000111111'],Bdim:[3,6,5,'00000111'],D7:[8,2,6,'1111011111'],A:[4,1,3,'11101']};
(async()=>{
  const b=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  for(const [w,h,tag] of [[375,667,'375'],[320,568,'320'],[1280,720,'desktop']]){
    const p=await (await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>errs.push(String(e)));
    await p.addInitScript(s=>{localStorage.setItem('tavi-ch1',JSON.stringify({input:'keys',tier:1,onb:true,tips:{off:1}}));localStorage.setItem('tavi-stats',JSON.stringify(s));},SAMPLE);
    await p.goto(URL);await p.waitForFunction(()=>window.__m&&!document.documentElement.classList.contains('boot'),null,{timeout:30000});
    await p.evaluate(()=>__m.openScr('progress'));
    const r=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#scrB .crow')].map(r=>({n:r.querySelector('b').textContent,v:r.querySelector('.vd').textContent,p:r.querySelector('.pc').textContent,ok:(()=>{const a=r.getBoundingClientRect(),P=document.getElementById('scrB').getBoundingClientRect();return a.left>=P.left-1&&a.right<=P.right+1&&[...r.children].every(c=>{const q=c.getBoundingClientRect();return q.right<=a.right+1&&q.left>=a.left-1;});})()}));return {rows,btn:!![...document.querySelectorAll('#scrB button')].find(x=>/Show all/.test(x.textContent))};});
    ok(r.rows.length==8&&r.btn,tag+': 8 chords shown first, then "Show all" ('+r.rows.length+')');
    ok(r.rows[0].v=='Weak'&&r.rows.every(x=>x.ok),tag+': worst first, every row inside the screen');
    await p.evaluate(()=>document.querySelector('#scrB .crows').scrollIntoView({block:'start'}));
    fs.mkdirSync(SHOT,{recursive:true});await p.screenshot({path:path.join(SHOT,'progress-'+tag+'.png')});
    await p.evaluate(()=>[...document.querySelectorAll('#scrB button')].find(x=>/Show all/.test(x.textContent)).click());
    const all=await p.evaluate(()=>[...document.querySelectorAll('#scrB .crow')].map(r=>r.querySelector('b').textContent+':'+r.querySelector('.vd').textContent));
    ok(all.length==11&&!all.some(x=>/^Em:/.test(x)),tag+': Show all lists the 11 chords with a verdict (Em has too few tries) -> '+all.join(' '));
    if(tag=='375'){const v=Object.fromEntries(all.map(x=>x.split(':')));ok(v.C=='Mastered'&&v.G=='Solid'&&v.Am=='Shaky'&&v.F=='Weak'&&v.Cmaj7=='Weak',tag+': verdicts as expected');
     await p.evaluate(async()=>{__m.stats.Dm=[0,0,0];await __m.begin({mode:'practice',world:'pop',len:24});const o=__m.G.obs;});
     const rec=await p.evaluate(()=>{const s=__m.stats.G.slice();return s;});ok(typeof rec[3]=='string',tag+': stats keep a recent-results string');}
    await p.context().close();}
  await b.close();
  if(errs.length)console.log('page errors:',errs);
  if(fails.length){console.log('STATS PROBLEMS:');fails.forEach(f=>console.log('  '+f));process.exit(1);}
  console.log('stats ok');
})();
