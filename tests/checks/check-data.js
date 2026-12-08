// Data check: reads the chord engine and the game data straight from src/js/*.js and checks that
// every chord the game can ask for is a chord the engine knows, at every tier, and that the chapter and
// world tables have the shape the code expects. No browser, no build needed.
// Usage: node tests/checks/check-data.js      (exits 1 and lists the problems if anything is wrong)
const fs = require('fs'), path = require('path'), vm = require('vm');
const JSDIR = path.resolve(__dirname, '..', '..', 'src', 'js');
const SRC = fs.readdirSync(JSDIR).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(JSDIR, f), 'utf8')).join('\n');
const BUILD = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build', 'build.py'), 'utf8');

// Cut one top-level declaration out of the template: from "const NAME=" (or "function NAME(") to its end,
// counting brackets and skipping strings, so the code below runs the game's own definitions.
function grab(name) {
  const re = new RegExp('(?:^|[\\s;{}])((?:const|let) ' + name + '\\s*=|function ' + name + '\\s*\\()');
  const m = re.exec(SRC);
  if (!m) throw new Error('check-data: cannot find "' + name + '" in src/js (renamed? update tests/checks/check-data.js)');
  let i = m.index + m[0].indexOf(m[1]), depth = 0, q = null, seen = false;
  const start = i;
  for (; i < SRC.length; i++) {
    const c = SRC[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if ('([{'.includes(c)) { depth++; seen = true; }
    else if (')]}'.includes(c)) { depth--; if (depth === 0 && m[1].startsWith('function') && c === '}') return SRC.slice(start, i + 1); }
    else if ((c === ';' || c === '\n') && depth === 0 && seen && !m[1].startsWith('function')) return SRC.slice(start, i);
    else if (c === ';' && depth === 0 && !m[1].startsWith('function')) return SRC.slice(start, i);
  }
  throw new Error('check-data: could not find the end of "' + name + '"');
}

const NAMES = ['LET', 'TYPES', 'RPC', 'pcOf', 'chord', 'SP', 'trans', 'UPG', 'simplify', 'CHAPTERS', 'PWORLDS', 'FAMOUS',
  'keyChords', 'PQUAL', 'PLACE', 'SPEED_LV', 'speedPool', 'TIERS'];
const code = NAMES.map(grab).join(';\n') + ';\n({' + NAMES.join(',') + '})';
const D = vm.runInNewContext(code, {});

const errs = [];
const bad = (where, msg) => errs.push(where + ': ' + msg);
function parses(name, where) {
  if (typeof name !== 'string' || !name) { bad(where, 'not a chord name: ' + JSON.stringify(name)); return false; }
  try { const c = D.chord(name); if (!c.pcs.length) throw new Error('no notes'); return true; }
  catch (e) { bad(where, '"' + name + '" is not a chord the engine knows (' + e.message + ')'); return false; }
}
// a list of chords as the game will really play it at a tier: simplified for Easy/Medium, moved to every key
// for Hard and up, and coloured (every UPG option) for Master
function asPlayed(name, where, tier) {
  const s = D.simplify(name, tier);
  if (!parses(s, where + ' (tier ' + tier + ', simplified from "' + name + '")')) return;
  if (tier < 1) return;
  for (let k = 0; k < 12; k++) {
    const t = D.trans(s, k);
    if (!parses(t, where + ' (moved ' + k + ' semitones)')) continue;
    if (tier >= 3) {
      const [mn] = t.split('/'), m = /^([A-G][#b]?)(.*)$/.exec(mn), up = D.UPG[m[2]] || [];
      for (const u of up) parses(m[1] + u, where + ' (Master colour of "' + t + '")');
    }
  }
}
const isProg = (p, where, len) => {
  if (!Array.isArray(p) || !p.length) { bad(where, 'expected a list of chords'); return false; }
  if (len && p.length !== len) bad(where, 'expected ' + len + ' chords, found ' + p.length);
  return true;
};

// ---------- chapters ----------
const nTiers = D.TIERS.length;
for (const [n, C] of Object.entries(D.CHAPTERS)) {
  const W = 'CHAPTERS[' + n + ']';
  if (C.n !== +n) bad(W, 'n is ' + C.n + ', key is ' + n);
  for (const k of ['title', 'world', 'boss', 'bossName', 'fin']) if (!C[k]) bad(W, 'missing ' + k);
  if (C.fin) parses(C.fin, W + '.fin');
  for (const k of ['learn', 'seq', 'imp', 'flower', 'pools']) if (!Array.isArray(C[k]) || C[k].length !== 3) bad(W + '.' + k, 'expected 3 entries (one per tier: Easy, Medium, Hard)');
  (C.pools || []).forEach((tierPools, t) => {
    if (!Array.isArray(tierPools) || !tierPools.length) return bad(W + '.pools[' + t + ']', 'no stages');
    const all = new Set();
    tierPools.forEach((stage, s) => {
      if (!Array.isArray(stage) || !stage.length) return bad(W + '.pools[' + t + '][' + s + ']', 'no progressions');
      stage.forEach((p, i) => {
        const where = W + '.pools[' + t + '][' + s + '][' + i + ']';
        if (!isProg(p, where, 4)) return;
        p.forEach(c => { all.add(c); for (let tier = t; tier < (t == 2 ? nTiers : t + 1); tier++) asPlayed(c, where, tier); });
      });
    });
    // what a tier teaches (seq) must be something its stages actually ask for
    const seq = (C.seq || [])[t];
    if (isProg(seq, W + '.seq[' + t + ']', 4)) for (const c of seq) if (parses(c, W + '.seq[' + t + ']') && !all.has(c)) bad(W + '.seq[' + t + ']', '"' + c + '" is taught but never asked in pools[' + t + ']');
  });
  (C.cage || []).forEach((p, t) => { if (isProg(p, W + '.cage[' + t + ']')) p.forEach(c => parses(c, W + '.cage[' + t + ']')); });
  (C.imp || []).forEach((v, t) => { if (!(v >= 0 && v <= 1)) bad(W + '.imp[' + t + ']', 'expected a chance between 0 and 1, found ' + v); });
  (C.flower || []).forEach((v, t) => { if (!(v >= 0 && v <= 1)) bad(W + '.flower[' + t + ']', 'expected a chance between 0 and 1, found ' + v); });
}

// ---------- practice worlds ----------
const ids = new Set();
const remix = new Set([...BUILD.matchAll(/^\s*'([a-z_]+)':dict\(/gm)].map(m => m[1]));
const painted = new Set(((/for wn in \[([^\]]*)\]/.exec(BUILD) || [])[1] || '').match(/[a-z_]+/g) || []);
D.PWORLDS.forEach((w, i) => {
  const W = 'PWORLDS[' + i + '] (' + w.id + ')';
  if (!w.id || ids.has(w.id)) bad(W, 'missing or repeated id'); ids.add(w.id);
  for (const k of ['name', 'desc', 'skin', 'music']) if (!w[k]) bad(W, 'missing ' + k);
  if (!(w.lvl >= 0 && w.lvl <= 2)) bad(W, 'lvl must be 0, 1 or 2 (the tier that opens it), found ' + w.lvl);
  if (w.skin && !painted.has(w.skin) && !remix.has(w.skin)) bad(W, 'skin "' + w.skin + '" has no art in build.py (not in the painted worlds or REMIX)');
  (w.progs || []).forEach((p, j) => { if (isProg(p, W + '.progs[' + j + ']')) p.forEach(c => { for (let t = Math.min(w.lvl, 2); t < nTiers; t++) asPlayed(c, W + '.progs[' + j + ']', t); }); });
  if (!w.progs || !w.progs.length) bad(W, 'no progressions');
});

// ---------- famous progressions, level test, speed climb, practice keys ----------
const fids = new Set();
D.FAMOUS.forEach((f, i) => {
  const W = 'FAMOUS[' + i + '] (' + f.id + ')';
  if (!f.id || fids.has(f.id)) bad(W, 'missing or repeated id'); fids.add(f.id);
  if (isProg(f.p, W)) f.p.forEach(c => { for (let t = 0; t < nTiers; t++) asPlayed(c, W, t); });
});
D.PLACE.forEach((c, i) => parses(c, 'PLACE[' + i + '] (level test)'));
D.SPEED_LV.forEach((_, lv) => { const p = D.speedPool(lv); if (!p.length) bad('speedPool(' + lv + ')', 'empty'); p.forEach(c => parses(c, 'speedPool(' + lv + ')')); });
for (let r = 0; r < 12; r++) for (const minor of [false, true]) for (const sev of [false, true]) D.keyChords(r, minor, sev).forEach(c => parses(c, 'keyChords(' + r + ',' + minor + ',' + sev + ')'));
for (const [k, q] of Object.entries(D.PQUAL)) if (!(q in D.TYPES)) bad('PQUAL.' + k, 'quality "' + q + '" is not in TYPES');

const uniq = [...new Set(errs)];
if (uniq.length) {
  console.log(uniq.length + ' problem(s) in the game data:\n- ' + uniq.slice(0, 60).join('\n- ') + (uniq.length > 60 ? '\n... and ' + (uniq.length - 60) + ' more' : ''));
  process.exit(1);
}
console.log('data ok: ' + Object.keys(D.CHAPTERS).length + ' chapters, ' + D.PWORLDS.length + ' practice worlds, ' + D.FAMOUS.length + ' famous progressions, speed levels, level test and practice keys');
