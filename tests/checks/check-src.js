// Source-layout check: the game is src/page.html + src/style.css + src/js/*.js, joined by build/build.py into one
// script block. This checks the rules that keep the join safe (see CLAUDE.md, "Shared-name rules"). No browser, no build.
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = path.resolve(__dirname, '..', '..', 'src', 'js');
const errs = [];
const files = fs.readdirSync(JS).sort();
const text = {};
for (const f of files) {
  if (!/^\d\d-[a-z0-9-]+\.js$/.test(f)) { errs.push(f + ': name must look like 35-data.js (two digits for the join order, lower case)'); continue; }
  const s = text[f] = fs.readFileSync(path.join(JS, f), 'utf8').replace(/\r\n/g, '\n');
  if (!s.startsWith('// ')) errs.push(f + ': must start with a // header line saying what the file holds');
  if (!s.endsWith('\n')) errs.push(f + ': must end with a newline');
  const code = s.split('\n').filter(l => l.trim() && !l.trim().startsWith('//'));
  const last = (code[code.length - 1] || '').replace(/\/\/[^'"`]*$/, '').trim();
  if (!/[;}]$/.test(last)) errs.push(f + ': the last line of code must end a statement with ; or } (found "' + last.slice(-40) + '")');
}
// the one script block, as build.py makes it
const joined = files.filter(f => text[f] !== undefined).map(f => text[f]).join('');
try { new vm.Script('{\n' + joined.replace('/*BUNDLES*/', '{}') + '}'); }
catch (e) { errs.push('the joined src/js files do not compile: ' + e.message); }
// a function declared at column 0 in two files is a name defined twice
const seen = {};
for (const f of Object.keys(text)) for (const m of text[f].matchAll(/^(?:async )?function\s+([\w$]+)/gm)) (seen[m[1]] = seen[m[1]] || []).push(f);
for (const [n, fs_] of Object.entries(seen)) if (fs_.length > 1) errs.push('function ' + n + ' is defined in ' + fs_.join(' and '));
// B-1151: the phone's own emoji look different on every device and never like pixel art: pictures come from the kit or pxIcon() (90-menus.js). The daily run's share text (80-flow.js) goes to other apps and may keep its squares
for (const f of Object.keys(text)) if (f !== '80-flow.js') text[f].split('\n').forEach((l, i) => { if (/[\u{1F300}-\u{1FAFF}\u2744]|\\u\{1F|\\u2744/u.test(l)) errs.push(f + ':' + (i + 1) + ': an emoji; use pxIcon() or a kit image'); });
if (files[files.length - 1] !== '99-start.js') errs.push('99-start.js must be the last file (window.__m and the startup calls)');
if (errs.length) { console.error('check-src: ' + errs.length + ' problem(s)\n  ' + errs.join('\n  ')); process.exit(1); }
console.log('check-src OK: ' + files.length + ' files in src/js, they join and compile');
