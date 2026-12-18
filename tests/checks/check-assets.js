// Image check (B-1): every sprite / UI image the game code asks for is one build.py really produces, and every
// image file under assets/ is read by build.py. build.py is parsed as text (never run: it rewrites index.html).
// Usage: node tests/checks/check-assets.js      (exits 1 and lists the problems if anything is wrong)
//
// build.py names are found from: strip/single/fxsheet calls (also inside "for k,f,n in [...]:" loops), the
// pop/blues/jazz world loops, the REMIX dict (w_/wp_ names, fg_/amb_ UI names) and the ui_kit / ui_kit2 file names.
// The template's asks are found from: im.x / im['x'] / META.x / META['x'] / UIIMG.x / UIK.x (and the ['x'] forms),
// first-argument string literals of the sprite helpers, data-ui="x", and any word in the template that starts like
// a sprite family (h_ imp_ b_ wt_ sb.. bf_ bell_ min_ dim_ aug_ sev_ mag_ x7? fl_), which catches the name tables
// (POR, the boss animation maps, ...). UI names are checked the same way against the ui_kit files.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
// The game source: page.html, style.css and every src/js/*.js (build.py joins them), as {file, text}.
function sourceFiles() {
  const names = ['page.html', 'style.css', ...fs.readdirSync(path.join(ROOT, 'src', 'js')).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f)];
  return names.map(n => ({ file: 'src/' + n, text: read('src', n) }));
}

// Take the check's own parser through a function so the scratch test can feed it modified text.
function buildNames(py, files) {
  const errs = [];
  const sprites = new Set(), used = new Set(), ui = new Set();
  const vars = { AS: 'assets' };
  // 1. simple top-level path variables:  A=AS+'/aa';  h=A+'/hero/'
  const ev = (expr, env) => {           // evaluate  a+'/x/'+k[:2]  (identifiers, string literals, k[:n]); null if unknown
    let out = '';
    for (const t of expr.split(/\+(?=(?:[^']*'[^']*')*[^']*$)/)) {
      const s = t.trim(); let m;
      if ((m = /^'([^']*)'$/.exec(s))) out += m[1];
      else if ((m = /^(\w+)\[:(\d+)\]$/.exec(s)) && env[m[1]] != null) out += String(env[m[1]]).slice(0, +m[2]);
      else if (/^\w+$/.test(s) && env[s] != null) out += env[s];
      else return null;
    }
    return out;
  };
  for (const line of py.split('\n')) {
    if (/^\s/.test(line)) continue;
    for (const st of line.split(';')) {
      const m = /^(\w+)=(.+)$/.exec(st.trim());
      if (!m || m[1] === 'AS') continue;
      const v = ev(m[2], vars); if (v != null) vars[m[1]] = v;
    }
  }
  // split call arguments at top-level commas
  const args = s => { const a = []; let d = 0, q = null, cur = ''; for (let i = 0; i < s.length; i++) { const c = s[i];
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === "'" || c === '"') { q = c; cur += c; continue; }
    if ('([{'.includes(c)) d++; if (')]}'.includes(c)) d--;
    if (c === ',' && d === 0) { a.push(cur); cur = ''; } else cur += c; } a.push(cur); return a; };
  const callBody = (s, from) => { let d = 0, q = null; for (let i = from; i < s.length; i++) { const c = s[i];
    if (q) { if (c === q) q = null; continue; } if (c === "'" || c === '"') { q = c; continue; }
    if (c === '(') d++; else if (c === ')' && --d === 0) return s.slice(from + 1, i); } return null; };
  const useFile = (p, kind) => { if (p == null) return; used.add(p); if (kind === 'fx') { used.add(p + '.png'); used.add(p + '.json'); } };
  const handle = (kind, argv, env, where) => {
    const name = ev(argv[0], env), p = argv[1] != null ? ev(argv[1], env) : null;
    if (name == null) { errs.push('build.py: cannot work out the name in ' + where + ' (update tests/checks/check-assets.js)'); return; }
    sprites.add(name);
    if (kind === 'fxsheet') { if (p == null) errs.push('build.py: cannot resolve the path in ' + where); else useFile(p, 'fx'); }
    else if (p != null) useFile(p);
    // path not a plain expression (single('ground',_gb)): the file is read through Image.open below
  };
  // 2. for-loops over a list literal: for k,f,n in [('a','b',6),...]: strip(k,T2+f+'.png',n)
  const loopRe = /for\s+([\w,]+)\s+in\s+(\[[^\[\]]*\])\s*:\s*(?:\n\s*)?(strip|single|fxsheet)\(/g;
  const loopSpans = [];
  let lm;
  while ((lm = loopRe.exec(py))) {
    const open = lm.index + lm[0].length - 1, body = callBody(py, open);
    let list; try { list = new Function('return ' + lm[2].replace(/\(/g, '[').replace(/\)/g, ']'))(); } catch (e) { errs.push('build.py: cannot read a loop list (' + e.message + ')'); continue; }
    const vs = lm[1].split(',');
    loopSpans.push([lm.index, open + body.length + 1]);
    if (args(body)[0].includes('%')) continue;   // the world loop: handled by hand below
    for (const it of list) {
      const env = Object.assign({}, vars); const row = vs.length === 1 ? [it] : it; vs.forEach((v, i) => env[v] = row[i]);
      handle(lm[3], args(body), env, lm[3] + '(' + body.slice(0, 30) + '...) loop');
    }
  }
  // 3. plain calls (not the def lines, not the loop calls already done, not inside the "for ... in 'abcd'" loop)
  const callRe = /(?<![\w.])(strip|single|fxsheet)\(/g; let cm;
  while ((cm = callRe.exec(py))) {
    const ls = py.lastIndexOf('\n', cm.index) + 1;
    if (/^\s*def\s/.test(py.slice(ls, cm.index))) continue;
    if (loopSpans.some(([a, b]) => cm.index >= a && cm.index <= b)) continue;
    const body = callBody(py, cm.index + cm[0].length - 1), argv = args(body);
    if (/^(['"])/.test(argv[0].trim()) && !/%/.test(argv[0]) && !/^'\w+'\s*\+/.test(argv[0].trim())) { handle(cm[1], argv, vars, cm[1] + '(' + argv[0] + ')'); continue; }
    // the few calls whose names are built at runtime are handled by hand below; anything else is a parse problem
    if (/^'fl_'\+k$/.test(argv[0].trim()) || /^'w_%s_%s'%\(wn,L\)$/.test(argv[0].trim()) || /^'wp_%s_%s'%\(wn,/.test(argv[0].trim())) continue;
    errs.push('build.py: cannot read the call ' + cm[1] + '(' + argv[0].trim() + ', ...) (update tests/checks/check-assets.js)');
  }
  // sprites made by put()/putg() with a literal name (the two magnet halves are made in a loop over a tuple)
  for (const m2 of py.matchAll(/(?<![\w.])putg?\('(\w+)'/g)) sprites.add(m2[1]);
  for (const m2 of py.matchAll(/for name,left in \(([^\n]*)\):/g)) for (const n of m2[1].matchAll(/\('(\w+)'/g)) sprites.add(n[1]);
  // other files read directly
  const ioRe = /Image\.open\(([^()]*(?:\([^()]*\))?[^()]*)\)/g; let om;
  while ((om = ioRe.exec(py))) { const p = ev(om[1].trim(), vars); if (p != null) useFile(p); }
  // flowers: for k in 'abcd': single('fl_'+k, glob.glob(F+'/2_flower_stages/flower_%s_*.png'%k)[0])
  const fl = /for k in '(\w+)':\s*single\('fl_'\+k,\s*glob\.glob\(([^)]*?)\+'([^']*)'%k\)/.exec(py);
  if (!fl) errs.push('build.py: cannot find the flower loop (update tests/checks/check-assets.js)');
  else for (const k of fl[1]) { sprites.add('fl_' + k); const dir = ev(fl[2], vars) + fl[3].replace(/_%s_.*$/, ''); fileGlob(dir.replace(/\/[^/]*$/, ''), new RegExp('^' + dir.split('/').pop() + '_' + k + '_.*\\.png$')).forEach(f => used.add(f)); }
  // pop / blues / jazz worlds
  const wl = /for wn in (\[[^\]]*\]):\s*\n\s*for L in (\[[^\]]*\]):\s*single\('w_%s_%s'%\(wn,L\),'%s\/worlds\/%s\/%s\.png'/.exec(py);
  const worlds = wl ? JSON.parse(wl[1].replace(/'/g, '"')) : [];
  if (!wl) errs.push('build.py: cannot find the world loop (update tests/checks/check-assets.js)');
  const PLd = 'assets/pl/worlds';
  const propsOf = w => fileGlob(PLd + '/' + w, /^prop_.*\.png$/);
  if (wl) for (const wn of worlds) {
    for (const L of JSON.parse(wl[2].replace(/'/g, '"'))) { sprites.add('w_' + wn + '_' + L); used.add(PLd + '/' + wn + '/' + L + '.png'); }
    for (const f of propsOf(wn)) { sprites.add('wp_' + wn + '_' + path.basename(f).slice(5, -4)); used.add(f); }
  }
  // REMIX worlds
  const remix = {};
  const rm = /\nREMIX=\{([\s\S]*?)\n\}/.exec(py);
  if (!rm) errs.push('build.py: cannot find the REMIX dict (update tests/checks/check-assets.js)');
  else for (const e of rm[1].split('\n')) {
    const m = /^\s*'(\w+)':dict\((.*)\),?\s*$/.exec(e); if (!m) continue;
    const g = k => { const x = new RegExp('\\b' + k + "='(\\w+)'").exec(m[2]); return x && x[1]; };
    const props = [...(/props=\[(.*?)\],\s*fg=/.exec(m[2]) || [, ''])[1].matchAll(/\('(\w+)','([\w*]+)'\)/g)].map(x => [x[1], x[2]]);
    const d = { sky: g('sky'), far: g('far'), mid: g('mid'), fg: g('fg'), props }; remix[m[1]] = d;
    sprites.add('w_' + m[1] + '_sky'); sprites.add('w_' + m[1] + '_far'); sprites.add('w_' + m[1] + '_mid');
    used.add(PLd + '/' + d.sky + '/sky.png'); used.add(PLd + '/' + d.far + '/far.png'); used.add(PLd + '/' + d.mid + '/mid.png');
    for (const [src, pn] of props) for (const f of fileGlob(PLd + '/' + src, new RegExp('^prop_' + pn.replace('*', '.*') + '\\.png$'))) { sprites.add('wp_' + m[1] + '_' + path.basename(f).slice(5, -4)); used.add(f); }
    for (const pre of ['fg_', 'amb_']) { const f = 'assets/pl/ui_kit2/' + pre + d.fg + '.png'; if (fs.existsSync(path.join(ROOT, f))) { ui.add(pre + m[1]); used.add(f); } }
  }
  if (!Object.keys(remix).length) errs.push('build.py: no REMIX worlds found (update tests/checks/check-assets.js)');
  // UI kit: every png in ui_kit and ui_kit2 except "preview"
  if (!/glob\.glob\(PL\+'\/ui_kit\/\*\.png'\)\)\+sorted\(glob\.glob\(PL\+'\/ui_kit2\/\*\.png'\)\)/.test(py)) errs.push('build.py: the UI kit glob changed (update tests/checks/check-assets.js)');
  for (const dir of ['ui_kit', 'ui_kit2']) for (const f of fileGlob('assets/pl/' + dir, /\.png$/)) {
    used.add(f); if (!f.includes('preview')) ui.add(path.basename(f, '.png'));
  }
  // B-1042: the story map art, every png in assets/pl/map becomes UI image map_<name>
  if (!py.includes("glob.glob(PL+'/map/*.png')")) errs.push('build.py: the story map glob changed (update tests/checks/check-assets.js)');
  for (const f of fileGlob('assets/pl/map', /\.png$/)) { used.add(f); ui.add('map_' + path.basename(f, '.png')); }
  // piano samples are globbed whole
  used.add('assets/sal/');
  return { sprites, ui, used, remix, errs };
}
function fileGlob(dir, re) {
  const d = path.join(ROOT, dir);
  return fs.existsSync(d) ? fs.readdirSync(d).filter(f => re.test(f)).sort().map(f => dir + '/' + f) : [];
}
function allAssets(dir = 'assets') {
  let out = [];
  for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const p = dir + '/' + e.name;
    if (e.isDirectory()) out = out.concat(allAssets(p)); else out.push(p);
  }
  return out;
}

// Names the template asks for.
const FAMILY = '(?:h|imp|b|wt|sb\\d*|bf|bell|min|dim|aug|sev|mag|x7[a-k]|fl)_\\w+|x7[a-k]|mag_[rb]';
function templateAsks(files) {
  const spr = new Map(), ui = new Map();           // name -> first "file:line" asking
  for (const f of files) asksIn(f.text, f.file, spr, ui);
  return { spr, ui };
}
function asksIn(tpl, file, spr, ui) {
  const lineOf = i => tpl.slice(0, i).split('\n').length;
  const add = (m, n, i) => { if (!m.has(n)) m.set(n, file + ':' + lineOf(i)); };
  let m;
  // im.x, im['x'], META.x, META['x'], IMG.x
  for (const re of [/(?<![\w$.])(?:im|META|IMG)\.([A-Za-z_]\w*)/g, /(?<![\w$.])(?:im|META|IMG)\[\s*'([^']+)'\s*\]/g])
    while ((m = re.exec(tpl))) add(spr, m[1], m.index);
  // UIIMG.x, UIK.x, UIIMG['x'], UIK['x'], UIK[cond?'a':'b']
  for (const re of [/\b(?:UIIMG|UIK)\.([A-Za-z_]\w*)/g]) while ((m = re.exec(tpl))) add(ui, m[1], m.index);
  const re2 = /\b(?:UIIMG|UIK)\[([^\]]*)\]/g;
  while ((m = re2.exec(tpl))) for (const s of m[1].matchAll(/'([a-z]\w*)'(?!\s*\+)/g)) if (!/^\s*\+/.test(m[1].slice(s.index + s[0].length))) add(ui, s[1], m.index);
  // string literals passed as the sprite name to the drawing helpers
  const helpers = [[/(?<![\w.])(?:spr|sprRot|fxDraw|tn|pjKid)\(\s*'([^']+)'/g], [/(?<![\w.])(?:wimg|tileW|L|D)\(\s*\w+\s*,\s*'([^']+)'/g]];
  for (const [re] of helpers) while ((m = re.exec(tpl))) add(spr, m[1], m.index);
  const du = /data-ui="(\w+)"/g; while ((m = du.exec(tpl))) add(ui, m[1], m.index);
  // '--ui-x':'name' CSS variable table
  const vt = /\{('--ui-[^}]*)\}/.exec(tpl); if (vt) for (const s of vt[1].matchAll(/'--ui-\w+':'(\w+)'/g)) add(ui, s[1], vt.index);
  // sprite-family words anywhere (name tables, anim maps, POR, ...)
  const fam = new RegExp("(?<![\\w$.@])(" + FAMILY + ")(?![\\w@])", 'g');
  while ((m = fam.exec(tpl))) add(spr, m[1], m.index);
  // AMB table: n:'amb_pop'
  const am = /n:'((?:amb|fg)_\w+)'/g; while ((m = am.exec(tpl))) add(ui, m[1], m.index);
}
// Words that look like a sprite name or matched an accessor but are not one: JS members, locals, and CSS/DOM words.
const NOT_SPRITES = new Set([
  // none needed yet; add 'word', // why
]);

function check(py, files) {
  const errs = [];
  const B = buildNames(py, null); errs.push(...B.errs);
  const T = templateAsks(files);
  const tpl = files.map(f => f.text).join('\n');
  // runtime-built names, grouped by what builds them (kept here with a reason each)
  const RUNTIME_OK = [
    // '@world' / '@pj' variants are made in the browser from a base sprite, never in build.py
  ];
  const cut = n => n.replace(/@.*$/, '');
  for (const [n, line] of T.spr) {
    if (NOT_SPRITES.has(n) || RUNTIME_OK.includes(n)) continue;
    if (/^sb_publishable_/.test(n)) continue; // the Supabase publishable key in 17-cloud.js looks like an sb_ sprite name
    if (!B.sprites.has(cut(n))) errs.push(line + ': sprite "' + n + '" is asked for but build.py never makes it (it would draw nothing)');
  }
  for (const [n, line] of T.ui) {
    if (!B.ui.has(n)) errs.push(line + ': UI image "' + n + '" is asked for but build.py never makes it (assets/pl/ui_kit*)');
  }
  // worlds the template draws must have all three layers
  const tr = /const REMIX=\{([^}]*)\}/.exec(tpl);
  const tplWorlds = new Set(['pop', 'blues', 'jazz']);
  if (!tr) errs.push('src/js: cannot find "const REMIX={" (update tests/checks/check-assets.js)');
  else for (const w of tr[1].matchAll(/(\w+):\[/g)) tplWorlds.add(w[1]);
  for (const w of tplWorlds) for (const L of ['sky', 'far', 'mid'])
    if (!B.sprites.has('w_' + w + '_' + L)) errs.push('world "' + w + '" is drawn by the template but build.py makes no "w_' + w + '_' + L + '"');
  for (const [n, a] of Object.entries(B.remix)) if (!tplWorlds.has(n)) errs.push('build.py REMIX world "' + n + '" is not in the template REMIX table');
  return { errs, B, T };
}

module.exports = { check, buildNames, templateAsks, allAssets };

if (require.main === module) {
  const py = read('build', 'build.py'), files = sourceFiles();
  const { errs, B } = check(py, files);
  // asset files nobody reads. Allow-list: 'path' -> reason (keep short)
  const UNUSED_OK = {
    // none today
  };
  for (const f of allAssets()) {
    if (f.startsWith('assets/sal/')) continue;                      // piano samples: globbed whole
    if (f.startsWith('assets/ai/')) { if (!py.includes(path.basename(f))) errs.push(f + ': in assets/ai/ but build.py never reads it'); continue; } // B-1048: the AI detector's library, wasm and model, read by name
    if (f.startsWith('assets/logo/')) { if (!py.includes("/logo/" + path.basename(f))) errs.push(f + ': in assets/logo/ but build.py never reads it'); continue; } // B-1139: the logo PNG, copied to logo.png for the loading screen
    if (f.startsWith('assets/fonts/')) { if (!py.includes(path.basename(f, '.woff2'))) errs.push(f + ': in assets/fonts/ but build.py never copies it'); continue; }
    if (!/\.(png|json|webp|jpg)$/.test(f)) continue;
    if (B.used.has(f) || UNUSED_OK[f]) continue;
    errs.push(f + ': in assets/ but build.py never reads it (use it, delete it, or allow-list it with a reason)');
  }
  // published files: every file the page links to next to index.html must exist (Pages serves the repo root) and be written by build.py
  const html = fs.existsSync(path.join(ROOT, 'index.html')) ? read('index.html') : '';
  for (const m of html.matchAll(/url\(fonts\/([\w.-]+\.woff2)/g)) if (!fs.existsSync(path.join(ROOT, 'fonts', m[1]))) errs.push('index.html uses fonts/' + m[1] + ' but it is not in fonts/ (run build.py and commit it)');
  if (/fonts\.(googleapis|gstatic)\.com/.test(html)) errs.push('index.html still loads fonts from Google (B-23)');
  const linked = [...html.matchAll(/(?:src|href)="([\w.-]+\.(?:js|png|webmanifest))(?:\?v=\w+)?"/g)].map(m => m[1]);
  const lateNames = [...html.matchAll(/"(?:late|piano)":"([\w.-]+\.js)/g)].map(m => m[1]);
  for (const f of new Set([...linked, ...lateNames, 'icon-192.png', 'icon-512.png'])) {
    if (!fs.existsSync(path.join(ROOT, f))) errs.push('index.html links to ' + f + ' but it is not in the repo root (run build.py and commit it)');
    else if (!py.includes(f.replace(/\.\w+$/, ''))) errs.push(f + ': linked by index.html but build.py never writes it');
  }
  for (const f of Object.keys(UNUSED_OK)) if (!fs.existsSync(path.join(ROOT, f))) errs.push('UNUSED_OK lists "' + f + '" which no longer exists');
  if (errs.length) { console.error('check-assets: ' + errs.length + ' problem(s)\n  ' + errs.join('\n  ')); process.exit(1); }
  console.log('check-assets OK: ' + B.sprites.size + ' sprites + ' + B.ui.size + ' UI images made by build.py; every name the game source asks for exists; every asset file is used');
}
