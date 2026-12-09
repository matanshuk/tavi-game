// Check for B-31: the mic-data summary script reads the sample files in tests/tools/samples and finds them valid.
// (The real data comes from "Copy my mic data" in Settings; tests/browser/micCheck.js checks that the page produces valid data.)
const fs=require('fs'),path=require('path');
const {summarise}=require('../tools/mic-summary.js');
const dir=path.join(__dirname,'..','tools','samples'),files=fs.readdirSync(dir).filter(f=>f.endsWith('.json'));
let bad=0;
if(files.length<2){console.log('FAIL: expected at least 2 sample files in tests/tools/samples');bad++;}
for(const f of files){let o;try{o=JSON.parse(fs.readFileSync(path.join(dir,f),'utf8'));}catch(e){console.log('FAIL '+f+': not JSON');bad++;continue;}
 const r=summarise(o);if(r.errors.length||r.lines.length<4){console.log('FAIL '+f+': '+r.errors.join('; '));bad++;}}
// a broken file must be refused
const r=summarise({app:'tavi-mic',v:1,takes:[{ask:'C',raw:[1,2]}]});if(!r.errors.length){console.log('FAIL: a take with a short raw list was accepted');bad++;}
console.log(bad?'micdata check FAILED':'micdata check ok ('+files.length+' sample files)');process.exit(bad?1:0);
