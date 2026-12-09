// Summarises mic data pasted by testers (B-31): the JSON that "Copy my mic data" in Settings puts on the clipboard (numbers only, no audio).
// Usage: node tests/tools/mic-summary.js file1.json [file2.json ...]     (a file may hold one object or an array of them)
// Also exported: summarise(obj) -> {lines, errors}, used by tests/checks/check-micdata.js.
const fs=require('fs');
const NOTE=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
function validate(o){const e=[];if(!o||o.app!='tavi-mic'||o.v!=1)return ['not Tavi mic data (app/v)'];
 if(!Array.isArray(o.takes))e.push('takes missing');else for(const t of o.takes){if(typeof t.ask!='string')e.push('take without chord');if(t.raw&&(!Array.isArray(t.raw)||t.raw.length!=12))e.push('take raw must have 12 numbers');}
 if(o.cfg&&!(o.cfg.thr>=.68&&o.cfg.thr<=.74))e.push('thr outside .68-.74');
 if(o.cfg&&o.cfg.corr&&(o.cfg.corr.length!=12))e.push('corr must have 12 numbers');
 return e;}
function device(ua){const b=/Edg\//.test(ua)?'Edge':/CriOS|Chrome\//.test(ua)?'Chrome':/FxiOS|Firefox\//.test(ua)?'Firefox':/Safari\//.test(ua)?'Safari':'?';
 const d=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac OS/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'?';return d+' / '+b;}
function summarise(o){const errors=validate(o),lines=[];if(errors.length)return {lines,errors};
 const ok=o.takes.filter(t=>t.ok!==false),soft=ok.filter(t=>t.soft),norm=ok.filter(t=>!t.soft);
 const avg=a=>a.length?a.reduce((p,q)=>p+q,0)/a.length:0,f=(v,n=2)=>(+v).toFixed(n);
 lines.push(device(o.ua||'')+', '+(o.sr||'?')+' Hz, '+(o.when||'').slice(0,10));
 lines.push('takes: '+ok.length+' good of '+o.takes.length+' ('+soft.length+' soft); right chord heard by the default settings: '+ok.filter(t=>t.heard&&t.heard==t.ask).length+'/'+ok.length);
 lines.push('similarity to the asked chord (default settings): normal '+f(avg(norm.map(t=>t.own)))+', soft '+f(avg(soft.map(t=>t.own)))+', worst '+f(Math.min(...ok.map(t=>t.own))));
 lines.push('level (RMS): loudest take '+f(Math.max(...ok.map(t=>t.rms)),4)+', softest '+f(Math.min(...ok.map(t=>t.rms)),4)+', silent step '+f(o.quiet,4)+', room floor '+f(o.floor,4));
 if(o.cfg){lines.push('learned: match '+o.cfg.thr+', gate '+o.cfg.gate+', margin '+o.cfg.mar+(o.cfg.snr?', SNR '+o.cfg.snr:''));
  if(o.cfg.corr)lines.push('note correction (x): '+o.cfg.corr.map((v,k)=>NOTE[k]+' '+f(v)).join(', '));else lines.push('note correction: none (kept the default)');}
 else lines.push('no settings learned');
 if(o.free&&o.free.length)lines.push('free test: recognised before '+o.free.filter(t=>t.old).length+'/'+o.free.length+', now '+o.free.filter(t=>t.now).length+'/'+o.free.length);
 return {lines,errors};}
module.exports={summarise,validate};
if(require.main===module){
 const files=process.argv.slice(2);if(!files.length){console.log('Usage: node tests/tools/mic-summary.js file.json [...]');process.exit(2);}
 let bad=0;for(const fl of files){let data;try{data=JSON.parse(fs.readFileSync(fl,'utf8').trim());}catch(e){console.log(fl+': not valid JSON ('+e.message+')');bad++;continue;}
  for(const [i,o] of (Array.isArray(data)?data:[data]).entries()){const r=summarise(o);console.log('== '+fl+(Array.isArray(data)?' #'+(i+1):''));if(r.errors.length){console.log('  invalid: '+r.errors.join('; '));bad++;}else r.lines.forEach(l=>console.log('  '+l));}}
 process.exit(bad?1:0);}
