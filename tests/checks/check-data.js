// Data check: reads the chord engine and the game data straight from src/js/*.js and checks that
// every chord the game can ask for is a chord the engine knows, at every tier, and that the chapter and
// world tables have the shape the code expects. No browser, no build needed.
// Usage: node tests/checks/check-data.js      (exits 1 and lists the problems if anything is wrong)
const fs = require('fs'), path = require('path'), vm = require('vm');
const JS = path.resolve(__dirname, '..', '..', 'src', 'js');
const BUILD = fs.readFileSync(path.resolve(__dirname, '..', '..', 'build', 'build.py'), 'utf8');

// The chord engine and the game data live in two pure files (definitions only, nothing runs at load), so they
// must load on their own in an empty context: no DOM, storage, G or opt at load.
{ const pure = ['10-chords.js', '35-data.js', '36-meta.js'].map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n');
  try { vm.runInNewContext(pure, {}, { filename: 'src/js/10-chords.js + 35-data.js + 36-meta.js' }); }
  catch (e) { console.log('check-data: ' + e.message + ' (10-chords.js / 35-data.js must stay pure: definitions only, nothing that runs DOM or storage code at load)'); process.exit(1); } }

// The other tables (bosses, story scenes, chapter text) live in other files, so the check cuts each named
// top-level declaration out of the joined game source (all of src/js) and runs the game's own definitions.
const SRC = fs.readdirSync(JS).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n');
// Cut one top-level declaration out of the template: from "const NAME=" (or "function NAME(") to its end,
// counting brackets and skipping strings, so the code below runs the game's own definitions.
function grab(name) {
  const re = new RegExp('(?:^|[\\s;{}])((?:const|let) ' + name + '\\s*=|function ' + name + '\\s*\\()');
  const m = re.exec(SRC);
  if (!m) throw new Error('check-data: cannot find "' + name + '" in src/js/*.js (renamed? update tests/checks/check-data.js)');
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

const NAMES = ['GB', 'tdx', 'EASY_GB1', 'EASY_CLOSE', 'gbFor', 'maxRun', 'VERDICT_MIN', 'MASTERED_MIN', 'MASTERED_AT', 'SOLID_AT', 'SHAKY_AT', 'RECENT_MAX', 'VERDICTS', 'chordVerdict', 'chordTrend', 'SCALES', 'SCALE_TRI', 'SCALE_SEV', 'scaleChords', 'COACH_MAX', 'HINTS', 'tipSeen', 'tipMark', 'tipOnce', 'tipSlide', 'LET', 'TYPES', 'RPC', 'pcOf', 'chord', 'SP', 'trans', 'UPG', 'simplify', 'CHAPTERS', 'PWORLDS', 'KEYED_LVL', 'keyLabel', 'FAMOUS',
  'keyChords', 'PQUAL', 'PQSUS', 'pquals', 'CH', 'invert', 'PLACE', 'SPEED_LV', 'speedPool', 'TIERS', 'BOSS', 'joinTxt', 'poleRounds', 'SCENES', 'WHO', 'S1A', 'S1B', 'S1', 'S4', 'S5', 'END', 'F_INTRO', 'F_CAGE', 'F_JOIN', 'F_BOSS', 'F_END', 'P_INTRO', 'P_BRIDGE', 'P_BOSS', 'P_END', 'C_INTRO', 'C_POLE', 'C_JOIN', 'C_DARK', 'C_BOSS', 'C_END', 'D_INTRO', 'D_AFTER', 'D_BOSS', 'D_END', 'I_INTRO', 'I_MIRROR', 'I_JOIN', 'I_BOSS', 'I_END', 'V_INTRO', 'V_AFTER', 'V_BOSS', 'V_END', 'V_MISS', 'ST', 'partyFor', 'partyEnd', 'qc', 'resolves', 'BT', 'STATIC_MECH', 'EAR_TYPES', 'EAR_SETS', 'EAR_KEYS', 'EAR_DSETS', 'EAR_NS', 'earProg', 'earDegChord'];
const code = NAMES.map(grab).join(';\n') + ';\n({' + NAMES.join(',') + '})';
const D = vm.runInNewContext(code, { W: 640, H: 360, GY: 294, FY: 306, TX: 170, opt: { tips: { off: 1 } }, saveOpt() {} });

const errs = [];
const bad = (where, msg) => errs.push(where + ': ' + msg);
function parses(name, where) {
  if (typeof name !== 'string' || !name) { bad(where, 'not a chord name: ' + JSON.stringify(name)); return false; }
  try { const c = D.chord(name); if (!c.pcs.length) throw new Error('no notes'); return true; }
  catch (e) { bad(where, '"' + name + '" is not a chord the engine knows (' + e.message + ')'); return false; }
}
// a list of chords as the game will really play it at a tier: simplified for Easy/Medium, moved to every key
// for Hard and up, and coloured (every UPG option) for Master
function asPlayed(name, where, tier, ch) {
  const s = D.simplify(name, tier, ch);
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
        p.forEach(c => { all.add(c); for (let tier = t; tier < (t == 2 ? nTiers : t + 1); tier++) asPlayed(c, where, tier, +n); });
      });
    });
    // what a tier teaches (seq) must be something its stages actually ask for
    const seq = (C.seq || [])[t];
    if (isProg(seq, W + '.seq[' + t + ']', 4)) for (const c of seq) if (parses(c, W + '.seq[' + t + ']') && !all.has(c)) bad(W + '.seq[' + t + ']', '"' + c + '" is taught but never asked in pools[' + t + ']');
  });
  // B-1001: Easy keeps plain dominant 7ths from chapter 4 on, and only those; before chapter 4 Easy has no 7ths at all
  const dom = c => /^[A-G][#b]?7$/.test(c);
  let easyDom = false;
  for (const stage of (C.pools || [])[0] || []) for (const p of stage) for (const c of p) {
    const e = D.simplify(c, 0, +n);
    if (+n < 4 && /7/.test(e)) bad(W + '.pools[0]', '"' + c + '" is still a 7th on Easy before chapter 4 (' + e + ')');
    if (+n >= 4 && /7/.test(e) && !dom(e)) bad(W + '.pools[0]', '"' + c + '" becomes "' + e + '" on Easy: only plain dominant 7ths are kept');
    if (+n >= 4 && dom(e)) easyDom = true;
  }
  if (+n >= 4 && !easyDom) bad(W + '.pools[0]', 'chapter 4 and later: Easy must ask for at least one dominant 7th');
  if (!D.BOSS[C.boss]) bad(W, 'boss "' + C.boss + '" has no entry in BOSS');
  (C.last || []).forEach((p, t) => { if (isProg(p, W + '.last[' + t + ']', 4)) p.forEach(c => parses(c, W + '.last[' + t + ']')); });
  if (C.last && C.last.length !== 3) bad(W + '.last', 'expected 3 entries (one per tier)');
  if (C.join) {
    if (C.join.length !== 3) bad(W + '.join', 'expected 3 entries (one per tier)');
    C.join.forEach((chains, t) => {
      if (!Array.isArray(chains) || !chains.length) return bad(W + '.join[' + t + ']', 'no chains');
      chains.forEach((ch, i) => {
        const w = W + '.join[' + t + '][' + i + ']';
        if (!isProg(ch, w) || ch.length < 2) return bad(w, 'a chain needs a 7th and the chord it goes to');
        ch.forEach(c => { if (parses(c, w) && t < 2 && D.simplify(c, t, +n) !== c) bad(w, '"' + c + '" would be changed on tier ' + t); });
        D.poleRounds([ch]).forEach(([a, b]) => {
          if (!/7/.test(a)) bad(w, 'Seve must call a 7th, found "' + a + '"');
          if (dom(a) && parses(a, w) && parses(b, w) && (D.chord(a).root + 5) % 12 !== D.chord(b).root) bad(w, a + ' does not go home to ' + b);
        });
      });
    });
    if (typeof D.joinTxt !== 'function') bad(W, 'joinTxt missing');
  }
  // B-1004: the Auggie game (chapter 6): three chords per tier, each a chord the engine knows and no tier changes it
  if (C.mirror) {
    if (C.mirror.length !== 3) bad(W + '.mirror', 'expected 3 entries (one per tier)');
    C.mirror.forEach((names, t) => {
      if (!isProg(names, W + '.mirror[' + t + ']')) return;
      names.forEach(c => { if (parses(c, W + '.mirror[' + t + ']') && t < 2 && D.simplify(c, t, +n) !== c) bad(W + '.mirror[' + t + ']', '"' + c + '" would be changed on tier ' + t); });
    });
  }
  // an aug sign grows a crystal bridge: in a chapter with gaps, every aug chord must be followed (in its progression) by a chord that lands it:
  // up a fourth, or in place into its 6th or 7th. A progression must not end on one.
  if (C.gaps && C.pools) C.pools.forEach((tp, t) => tp.forEach((stage, s) => stage.forEach((p, i) => p.forEach((c, k) => {
    const a = parses(c, 'x') ? D.chord(c) : null;
    if (!a || a.q !== 'aug') return;
    const w = W + '.pools[' + t + '][' + s + '][' + i + ']', nx = p[k + 1] && parses(p[k + 1], w) ? D.chord(p[k + 1]) : null;
    if (!nx) return bad(w, '"' + c + '" is an aug chord at the end of a progression: nothing lands its bridge');
    if (!(nx.q !== 'aug' && ((a.root + 5) % 12 === nx.root || (a.root === nx.root && (nx.q === '6' || nx.q === '7'))))) bad(w, '"' + c + '" grows a bridge, but "' + p[k + 1] + '" does not land it');
  }))));
  (C.cage || []).forEach((p, t) => { if (isProg(p, W + '.cage[' + t + ']')) p.forEach(c => parses(c, W + '.cage[' + t + ']')); });
  (C.imp || []).forEach((v, t) => { if (!(v >= 0 && v <= 1)) bad(W + '.imp[' + t + ']', 'expected a chance between 0 and 1, found ' + v); });
  (C.flower || []).forEach((v, t) => { if (!(v >= 0 && v <= 1)) bad(W + '.flower[' + t + ']', 'expected a chance between 0 and 1, found ' + v); });
}

// ---------- story tables: every chapter has its scenes, speakers and banners ----------
for (const n of Object.keys(D.CHAPTERS)) {
  const S = D.ST[n], W = 'ST[' + n + ']';
  if (!S) { bad(W, 'chapter ' + n + ' has no story table'); continue; }
  for (const k of ['intro', 'preboss', 'end']) {
    if (!Array.isArray(S[k]) || !S[k].length) { bad(W + '.' + k, 'no story lines'); continue; }
    S[k].forEach((l, i) => {
      if (!D.SCENES[l[0]]) bad(W + '.' + k + '[' + i + ']', 'scene "' + l[0] + '" is not in SCENES');
      if (typeof l[1] !== 'string' || !(typeof l[2] === 'string' || typeof l[2] === 'function') || !l[2]) bad(W + '.' + k + '[' + i + ']', 'a line needs a speaker and text');
    });
  }
  for (const k of ['lose', 'bossLose', 'healed']) if (!S[k]) bad(W, 'missing ' + k);
  if (!Array.isArray(S.banner) || S.banner.length !== 3) bad(W + '.banner', 'expected 3 stage banners');
  if ((D.CHAPTERS[n].join || D.CHAPTERS[n].mirror || D.CHAPTERS[n].stageWorlds) && !(S.after && S.after[0])) bad(W + '.after', 'the join game (or the finale cameo) needs a story step after stage 1');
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
  // B-1007: the top-level worlds play each round in one random key of the 12, at any tier: every chord in every key must exist
  if (w.lvl >= D.KEYED_LVL) (w.progs || []).forEach((p, j) => p.forEach(c => { for (let k = 0; k < 12; k++) for (const t of [2, 3]) parses(D.trans(D.simplify(c, t), k), W + '.progs[' + j + '] in key ' + D.keyLabel(k) + ' (tier ' + t + ')'); }));
});

// ---------- B-1003: chapter worlds have art, sinking dim signs always get their step up, Dimi joins from chapter 6 ----------
for (const [n, C] of Object.entries(D.CHAPTERS)) {
  const W = 'CHAPTERS[' + n + ']';
  if (+n >= 4 && C.world && !painted.has(C.world)) bad(W, 'world "' + C.world + '" has no PixelLab art in build.py');
  if (!C.sink) continue;
  const isDim = c => /^(dim|dim7|m7b5)$/.test(D.chord(c).q), up = (a, b) => { const x = D.chord(a), y = D.chord(b); return x.q === 'm7b5' ? (x.root + 5) % 12 === y.root && y.q === '7' : (x.root + 1) % 12 === y.root && !isDim(b); };
  const progs = [];
  (C.pools || []).forEach((tp, t) => tp.forEach((st, s) => st.forEach((p, i) => progs.push([p, W + '.pools[' + t + '][' + s + '][' + i + ']']))));
  (C.seq || []).forEach((p, t) => progs.push([p, W + '.seq[' + t + ']']));
  for (const [p, w] of progs) {
    if (!Array.isArray(p) || !p.every(c => { try { D.chord(c); return true; } catch (e) { return false; } })) continue;
    p.forEach((c, k) => { if (!isDim(c)) return; if (k === p.length - 1) bad(w, '"' + c + '" ends the list: a sinking dim sign needs its step up after it'); else if (!up(c, p[k + 1])) bad(w, '"' + c + '" is followed by "' + p[k + 1] + '", which is not its step up'); });
  }
  if (!progs.some(([p]) => p.some(c => { try { return isDim(c); } catch (e) { return false; } }))) bad(W, 'sink chapter without any dim chord');
}
{
  const P = n => D.partyFor(n).join(',');
  if (P(1) !== '' || P(2) !== 'min' || P(5) !== 'min' || P(6) !== 'min,dim' || P(7) !== 'min,dim,aug' || D.partyEnd(6).join(',') !== 'min,dim,aug' || D.partyEnd(5).join(',') !== 'min') bad('partyFor', 'Mino from chapter 2, Dimi from chapter 6, Auggie from chapter 7 (after his game in 6): found ' + [1, 2, 5, 6, 7].map(P).join(' | '));
}

// ---------- B-1005: the finale (chapter 7): grey copies of earlier lands per stage, the Static boss, its phases and the ending ----------
{
  const lands = new Set(['meadow', 'forest', 'peaks']);
  for (const [n, C] of Object.entries(D.CHAPTERS)) {
    if (!C.stageWorlds) continue;
    const W = 'CHAPTERS[' + n + '].stageWorlds';
    if (!Array.isArray(C.stageWorlds) || C.stageWorlds.length !== 3) { bad(W, 'expected 3 stages, each with two lands'); continue; }
    C.stageWorlds.forEach((pair, i) => {
      if (!Array.isArray(pair) || pair.length !== 2) return bad(W + '[' + i + ']', 'expected two lands');
      pair.forEach(w => { if (!lands.has(w) && !painted.has(w)) bad(W + '[' + i + ']', 'land "' + w + '" has no art (not meadow, forest, peaks or a PixelLab world in build.py)'); });
    });
    // the boss plays one phase per pair of lands: a mechanic for each of the four phases the hardest tier plays
    if (D.STATIC_MECH.length !== 5) bad('STATIC_MECH', 'expected 5 phase mechanics (four per pair of lands plus the storm, B-1016), found ' + D.STATIC_MECH.length);
    D.BT.forEach((bt, t) => { if (bt.ph + 1 > D.STATIC_MECH.length) bad('BT[' + t + ']', 'plays ' + (bt.ph + 1) + ' phases but Static has only ' + D.STATIC_MECH.length); });
    if (C.boss !== 'static') bad('CHAPTERS[' + n + ']', 'stageWorlds is the finale: boss should be static');
    // hold and land (phase 3, Medium and Hard): the sequence needs a chord that resolves into the next one, or nothing is ever held
    (C.seq || []).forEach((p, t) => {
      if (t < 1 || !Array.isArray(p)) return;
      if (!p.some((c, k) => k < p.length - 1 && parses(c, 'seq') && parses(p[k + 1], 'seq') && D.resolves(D.chord(c), D.chord(p[k + 1])))) bad('CHAPTERS[' + n + '].seq[' + t + ']', 'no chord resolves into the next one: nothing for Static to hold and land');
    });
    // the lines of the optional first-miss exchange and the ending: scenes and speakers
    for (const [nm, L] of [['V_MISS', D.V_MISS]]) L.forEach((l, i) => { if (!D.SCENES[l[0]]) bad(nm + '[' + i + ']', 'scene "' + l[0] + '" is not in SCENES'); });
    const last = D.ST[n].end[D.ST[n].end.length - 1];
    if (!/thank you for playing/i.test(last[2])) bad('ST[' + n + '].end', 'the last line should thank the player (the end card follows it)');
  }
}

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
// B-1068: the one "sus" practice type asks both sus2 and sus4; every practice type's suffixes are chords the engine knows
for (const k of Object.keys(D.PQUAL)) for (const q of D.pquals(k)) if (!(q in D.TYPES)) bad('pquals(' + k + ')', 'quality "' + q + '" is not in TYPES');
if (!(D.pquals('sus').includes('sus2') && D.pquals('sus').includes('sus4'))) bad('pquals(sus)', 'the sus practice type must ask both sus2 and sus4');

{ // B-1017, B-1107: the background music tracks: 2 tracks (menu and story), every form section exists, every chord is in the music table, melodies fill their bars exactly, step patterns have one token per step
  const M = vm.runInNewContext(grab('MUSIC_Q') + ';\n' + grab('MUSIC_DATA') + ';\n({MUSIC_Q,MUSIC_DATA})', {});
  const ids = Object.keys(M.MUSIC_DATA);
  for (const id of ['menu', 'story']) if (!ids.includes(id)) bad('MUSIC_DATA', 'missing track "' + id + '"');
  if (ids.length !== 2) bad('MUSIC_DATA', 'B-1107: only the menu and story tracks are kept, found: ' + ids.join(', '));
  for (const [id, T] of Object.entries(M.MUSIC_DATA)) {
    for (const k of ['bp', 'ap', 'dp']) if (T[k].trim().split(/\s+/).length !== T.L) bad('MUSIC_DATA.' + id + '.' + k, 'needs ' + T.L + ' tokens (one per step)');
    if (!(T.bpm >= 60 && T.bpm <= 160) || T.du.length !== 3) bad('MUSIC_DATA.' + id, 'bpm or duty list out of range');
    let bars = 0;
    for (const k of T.form.split(' ')) {
      const S = T.S[k], W = 'MUSIC_DATA.' + id + '.' + k;
      if (!S) { bad(W, 'in the form but not defined'); continue; }
      const cs = S.c.trim().split(/\s+/); bars += cs.length;
      for (const b of cs) for (const ch of b.split('.')) { const m = /^([A-G][b#]?)([^/]*)(?:\/([A-G][b#]?))?$/.exec(ch); if (!m || !M.MUSIC_Q[m[2]]) bad(W, 'chord "' + ch + '" is not in MUSIC_Q'); }
      if (S.m == null) bad(W, 'no melody');
      for (const key of ['m', 'k']) {
        if (!S[key]) continue;
        const bs = S[key].split('|');
        if (bs.length !== cs.length) bad(W + '.' + key, bs.length + ' bars of notes for ' + cs.length + ' chords');
        bs.forEach((b, i) => { let n = 0; for (const tk of b.trim().split(/\s+/)) { const [nn, ln] = tk.split(':'); if (nn !== 'r' && !/^[A-G][b#]?\d$/.test(nn)) bad(W + '.' + key, 'bad note "' + tk + '"'); n += +ln || 1; } if (n !== T.L) bad(W + '.' + key, 'bar ' + (i + 1) + ' has ' + n + ' steps, needs ' + T.L); });
      }
    }
    if (bars < 16 || bars > 32) bad('MUSIC_DATA.' + id, bars + ' bars, expected 16 to 32');
  }
}
const uniq = [...new Set(errs)];
if (uniq.length) {
  console.log(uniq.length + ' problem(s) in the game data:\n- ' + uniq.slice(0, 60).join('\n- ') + (uniq.length > 60 ? '\n... and ' + (uniq.length - 60) + ' more' : ''));
  process.exit(1);
}
{ // B-1007: there is at least one keyed world, and the 12 key labels are distinct plain names
  if (!D.PWORLDS.some(w => w.lvl >= D.KEYED_LVL)) bad('PWORLDS', 'no world is at the keyed level (every chord known)');
  const labels = new Set(Array.from({ length: 12 }, (_, k) => D.keyLabel(k)));
  if (labels.size !== 12) bad('keyLabel', 'the 12 keys must have 12 different labels');
}
{ // B-1008: Free practice "Other bass": every chord a free-practice pool can give comes back as a slash chord the engine knows, with a bass that is one of its notes
  const pool = new Set();
  for (let r = 0; r < 12; r++) { for (const q of Object.values(D.PQUAL)) pool.add(D.SP[r] + q); for (const minor of [false, true]) for (const sev of [false, true]) D.keyChords(r, minor, sev).forEach(c => pool.add(c)); }
  for (const n of pool) for (let i = 0; i < 6; i++) {
    const s = D.invert(n, true);
    if (!/\/[A-G][#b]?$/.test(s)) { bad('invert', '"' + n + '" with Other bass came back as "' + s + '", not a slash chord'); break; }
    if (!parses(s, 'Other bass of "' + n + '"')) break;
    const c = D.chord(n), b = D.chord(s).bass;
    if (b === c.root || !c.pcs.includes(b)) { bad('invert', '"' + s + '": the bass must be another note of ' + n); break; }
  }
}
{ // B-1030: Easy's gentle start: in chapter 1 the first stage asks single signs (a rest between them), the second pairs, and a run of three comes only in the third stage; tempo stays the tier's
  const runs = [0, 1, 2].map(i => D.maxRun(D.gbFor(0, i, 1)));
  if (runs[0] !== 1) bad('Easy ramp', 'chapter 1 stage 1 must ask single signs with rests, got runs of ' + runs[0]);
  if (runs[1] !== 2) bad('Easy ramp', 'chapter 1 stage 2 must ask pairs, got runs of ' + runs[1]);
  if (runs[2] !== 3) bad('Easy ramp', 'chapter 1 stage 3 is where three in a row come, got runs of ' + runs[2]);
  for (const t of [1, 2, 3]) for (const ch of [1, 2]) for (let i = 0; i < 3; i++) if (JSON.stringify(D.gbFor(t, i, ch)) !== JSON.stringify(D.GB[D.tdx(t)][i])) bad('Easy ramp', 'only the Easy tier changes the gaps (tier ' + t + ')');
  for (const ch of [2, 3, 4, 5, 6, 7]) for (let i = 0; i < 3; i++) if (JSON.stringify(D.gbFor(0, i, ch)) !== JSON.stringify(D.GB[0][i])) bad('Easy ramp', 'chapter ' + ch + ' keeps the old Easy gaps');
}
{ // B-1035: the verdict thresholds
  const V = D.chordVerdict;
  if (V(2, 0) !== null) bad('verdict', 'fewer than ' + D.VERDICT_MIN + ' tries has no verdict');
  if (V(3, 0) !== 'Solid') bad('verdict', '3 of 3 right is Solid, not Mastered (needs ' + D.MASTERED_MIN + ' tries): ' + V(3, 0));
  if (V(10, 0) !== 'Mastered' || V(19, 1) !== 'Mastered') bad('verdict', '10 of 10 and 19 of 20 are Mastered');
  if (V(9, 1) !== 'Solid' || V(4, 1) !== 'Solid') bad('verdict', '80 to 94 % is Solid');
  if (V(3, 2) !== 'Shaky' || V(6, 4) !== 'Shaky') bad('verdict', '60 to 79 % is Shaky');
  if (V(1, 2) !== 'Weak' || V(5, 5) !== 'Weak') bad('verdict', 'under 60 % is Weak');
  if (!(D.SHAKY_AT < D.SOLID_AT && D.SOLID_AT < D.MASTERED_AT)) bad('verdict', 'thresholds must rise from Shaky to Mastered');
  if (D.chordTrend('1010').dir !== null) bad('trend', 'under 8 results has no trend');
  if (D.chordTrend('0000011111').dir !== 1 || D.chordTrend('1111100000').dir !== -1 || D.chordTrend('10101010').dir !== 0) bad('trend', 'direction wrong');
  const t = D.chordTrend('00001111100001111111'); if (t.pts.length !== 4 || t.pts.some(x => x < 0 || x > 1)) bad('trend', 'a trend has up to 4 points between 0 and 1');
}
{ // B-1037: every scale asks only chords the engine knows, in every key, with and without 7ths; the blues asks I7, IV7, V7
  for (const sc of D.SCALES) for (let r = 0; r < 12; r++) for (const sev of [false, true]) {
    const cs = D.scaleChords(r, sc.id, sev);
    if (cs.length < 3) bad('scale ' + sc.id, 'needs at least 3 chords, got ' + cs.length);
    for (const c of cs) parses(c, 'scale ' + sc.id + ' in ' + D.SP[r]);
  }
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (!eq(D.scaleChords(0, 'major', false), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'])) bad('scale major', 'C major triads wrong: ' + D.scaleChords(0, 'major', false));
  if (!eq(D.scaleChords(0, 'major', true), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5'])) bad('scale major', 'C major 7ths wrong: ' + D.scaleChords(0, 'major', true));
  if (!eq(D.scaleChords(9, 'minor', false), ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G'])) bad('scale minor', 'A minor triads wrong');
  if (!eq(D.scaleChords(9, 'harm', false), ['Am', 'Bdim', 'Caug', 'Dm', 'E', 'F', 'Abdim'])) bad('scale harmonic minor', 'A harmonic minor triads wrong: ' + D.scaleChords(9, 'harm', false));
  if (!eq(D.scaleChords(2, 'dorian', false), ['Dm', 'Em', 'F', 'G', 'Am', 'Bdim', 'C'])) bad('scale dorian', 'D dorian triads wrong');
  if (!eq(D.scaleChords(7, 'mixo', true), ['G7', 'Am7', 'Bm7b5', 'Cmaj7', 'Dm7', 'Em7', 'Fmaj7'])) bad('scale mixolydian', 'G mixolydian 7ths wrong: ' + D.scaleChords(7, 'mixo', true));
  if (!eq(D.scaleChords(0, 'blues', true), ['C7', 'F7', 'G7']) || !eq(D.scaleChords(0, 'blues', false), ['C7', 'F7', 'G7'])) bad('scale blues', 'blues must ask I7, IV7, V7');
}
{ // B-1114: a new player reads 2 to 3 story lines before the first chord (S1A); the rest of the opening (S1B) comes after stage 1; everyone else gets the whole S1
  if (!D.S1A || D.S1A.length < 2 || D.S1A.length > 3) bad('S1A', 'a new player gets 2 to 3 story lines before the first chord, found ' + (D.S1A && D.S1A.length));
  if (JSON.stringify(D.S1.map(x => typeof x[2] == 'function' ? 'tip' : x.join('|'))) !== JSON.stringify([...D.S1A, ...D.S1B].map(x => typeof x[2] == 'function' ? 'tip' : x.join('|')))) bad('S1', 'S1 must be S1A followed by S1B');
  for (const sl of D.S1A) if (!D.SCENES[sl[0]]) bad('S1A', 'a slide uses a picture that is not in SCENES: ' + sl[0]);
}
{ // B-1116: three short hints (story map, Practice, Progress), each short enough for a 320 px phone; the tour of B-1091 is gone
  if (D.TOUR !== undefined) bad('TOUR', 'B-1116: the home-screen tour was removed');
  if (!D.HINTS || Object.keys(D.HINTS).sort().join() !== 'practice,progress,story') bad('HINTS', 'needs exactly the hints story, practice and progress');
  for (const [k, t] of Object.entries(D.HINTS || {})) if (!t || t.length > D.COACH_MAX) bad('HINTS.' + k, 'missing or too long (max ' + D.COACH_MAX + '): ' + t);
}
{ // B-1074: the cloud merge (src/js/17-cloud.js) is pure: it loads on its own and keeps the better of each value, the same when merged twice
  const C = vm.runInNewContext(fs.readFileSync(path.join(JS, '17-cloud.js'), 'utf8') + '\n({mergeProgress,mergeBest,cloudOn,CLOUD})', { window: {} });
  const a = { prog: { ch: { 1: { 0: { stars: 2, best: 900 } } }, badges: { first: 5, c100: 9 }, days: { 10: { n: 40, ok: 30, cpm: 20 } }, roots: { 0: 1 }, master: false, tot: 120, speed1: 90 }, stats: { C: [5, 1, 3, '11011'], G: [1, 0, 1, '1'] } };
  const b = { prog: { ch: { 1: { 0: { stars: 3, best: 500 }, 1: { stars: 1, best: 10 } }, 2: { 0: { stars: 1, best: 5 } } }, badges: { first: 2, jazz: 7 }, days: { 10: { n: 50, ok: 20, cpm: 10 }, 11: { n: 40, ok: 40, cpm: 30 } }, roots: { 7: 1 }, master: true, tot: 80, speed1: 100 }, stats: { C: [2, 2, 1, '0101'], D: [4, 4, 2, '1'] } };
  const m = C.mergeProgress(a, b), p = m.prog;
  if (p.ch[1][0].stars !== 3 || p.ch[1][0].best !== 900 || !p.ch[1][1] || !p.ch[2]) bad('mergeProgress', 'stars and best scores must be the max per stage, with every stage of both');
  if (Object.keys(p.badges).sort().join() !== 'c100,first,jazz' || p.badges.first !== 2) bad('mergeProgress', 'badges: union, earlier date');
  if (!p.days[10] || p.days[10].n !== 50 || !p.days[11] || Object.keys(p.roots).length !== 2) bad('mergeProgress', 'days and roots: union, the larger count');
  if (p.master !== true || p.tot !== 120 || p.speed1 !== 100) bad('mergeProgress', 'flags or, numbers max');
  if (m.stats.C[0] !== 5 || !m.stats.D || !m.stats.G) bad('mergeProgress', 'stats: the record with more tries wins, chords of both kept');
  const m2 = C.mergeProgress(m, b); if (JSON.stringify(m2) !== JSON.stringify(C.mergeProgress(m, m)) || JSON.stringify(C.mergeProgress(m, m)) !== JSON.stringify(m)) bad('mergeProgress', 'merging again must change nothing');
  if (JSON.stringify(C.mergeProgress({ prog: {}, stats: {} }, a).prog) !== JSON.stringify(a.prog)) bad('mergeProgress', 'merging into an empty save gives the other save');
}
// B-1100: the launch bonus ends at one moment; the page (LAUNCH_END in 17-cloud.js) and the server (launch_end() in db/schema.sql) must name the same one,
// and the free week must merge to the earliest first visit
{ const cloud = fs.readFileSync(path.join(JS, '17-cloud.js'), 'utf8'), C = vm.runInNewContext(cloud + '\n({mergeProgress})', { window: {} }), sql = fs.readFileSync(path.resolve(__dirname, '..', '..', 'db', 'schema.sql'), 'utf8');
  const js = /LAUNCH_END=Date\.parse\('([^']+)'\)/.exec(cloud), pg = /launch_end\(\)[^$]*\$\$ select timestamptz '([^']+)'/.exec(sql);
  if (!js || !pg) bad('LAUNCH_END', 'cannot find LAUNCH_END in 17-cloud.js or launch_end() in schema.sql');
  else if (Date.parse(js[1]) !== Date.parse(pg[1].replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00'))) bad('LAUNCH_END', 'the page says ' + js[1] + ', the server says ' + pg[1]);
  else if (Date.parse(js[1]) !== Date.parse('2026-12-31T21:59:00Z')) bad('LAUNCH_END', 'must be 2026-12-31 23:59 Israel time (21:59 UTC)');
  const mt = C.mergeProgress({ prog: { trial0: 2000 }, stats: {} }, { prog: { trial0: 1000 }, stats: {} });
  if (mt.prog.trial0 !== 1000) bad('mergeProgress', 'trial0 takes the earlier date');
  if (C.mergeProgress({ prog: { trial0: 2000 }, stats: {} }, { prog: {}, stats: {} }).prog.trial0 !== 2000) bad('mergeProgress', 'trial0 survives a merge with a save that has none'); }
{ // B-1138: ear training asks only chord types the engine knows; quick picks use real types; each degree of both keys is a known chord, the right one; a question never repeats a chord back to back
  const ids = new Set(D.EAR_TYPES.map(t => t.id));
  for (const t of D.EAR_TYPES) if (!(t.q in D.TYPES)) bad('EAR_TYPES.' + t.id, 'quality "' + t.q + '" is not in TYPES');
  for (const [n, set] of D.EAR_SETS) { if (set.length < 2) bad('EAR_SETS ' + n, 'a quick pick needs at least 2 types'); for (const id of set) if (!ids.has(id)) bad('EAR_SETS ' + n, 'unknown type ' + id); }
  for (const [n, set] of D.EAR_DSETS) for (const d of set) if (!(d >= 1 && d <= 7)) bad('EAR_DSETS ' + n, 'degree out of 1..7: ' + d);
  for (const key of Object.keys(D.EAR_KEYS)) { const K = D.EAR_KEYS[key]; if (K.iv.length !== 7 || K.q.length !== 7 || K.rn.length !== 7) bad('EAR_KEYS.' + key, 'needs 7 degrees');
    for (let r = 0; r < 12; r++) for (let d = 1; d <= 7; d++) parses(D.earDegChord(r, key, d), 'ear ' + key + ' key in ' + D.SP[r]); }
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), deg = (r, k) => [1, 2, 3, 4, 5, 6, 7].map(d => D.earDegChord(r, k, d));
  if (!eq(deg(0, 'major'), D.scaleChords(0, 'major', false))) bad('EAR_KEYS.major', 'must match the major scale chords: ' + deg(0, 'major'));
  if (!eq(deg(9, 'minor'), D.scaleChords(9, 'minor', false))) bad('EAR_KEYS.minor', 'must match the natural minor scale chords: ' + deg(9, 'minor'));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [, pool] of D.EAR_DSETS) for (const len of [3, 4, 5]) for (let i = 0; i < 50; i++) { const p = D.earProg(rnd, pool, len);
    if (p.length !== len || p.some(d => !pool.includes(d)) || p.some((d, j) => j && d === p[j - 1]) || new Set(p).size < 2) { bad('earProg', 'bad question ' + p + ' from ' + pool); break; } }
}
// ---- the new layer (B-1140 to B-1146, 36-meta.js): the tables have the shape the code expects and equal the server's (db/schema.sql) ----
{ const code = ['10-chords.js', '35-data.js', '36-meta.js'].map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n');
  const M = vm.runInNewContext(code + '\n;({META_LIVE,xpFor,xpLevel,QUESTS,QKINDS,questPick,SHOP,LOOKS,PACKS,NICK_A,NICK_B,duelState,duelWin,duelNext,raceSrc,raceAuto,raceCode,raceRead,RACE_S})', { btoa, atob });
  const SQL = fs.readFileSync(path.resolve(__dirname, '..', '..', 'db', 'schema.sql'), 'utf8');
  const live = /function public\.meta_live\(\)[^$]*\$\$ select (true|false) \$\$/.exec(SQL);
  if (!live || (live[1] === 'true') !== M.META_LIVE) bad('META_LIVE', 'the page (' + M.META_LIVE + ') and meta_live() in db/schema.sql must be the same');
  const rows = [...SQL.slice(SQL.indexOf('function public.meta_shop()')).split('$$')[1].matchAll(/\((\d+), '(\w+)', '(\w+)', (\d+), '(\w+)'\)/g)].map(m => [m[2], m[3], +m[4], m[5]].join());
  if (rows.join('|') !== M.SHOP.map(s => [s.id, s.kind, s.price, s.how].join()).join('|')) bad('SHOP', 'items, order or prices differ from meta_shop() in db/schema.sql');
  for (const s of M.SHOP) if (!M.LOOKS[s.id] || !(s.kind === 'skin' ? M.LOOKS[s.id].hair && M.LOOKS[s.id].coat : M.LOOKS[s.id].ramp)) bad('LOOKS', s.id + ' has no colours');
  for (const p of M.PACKS) if (!SQL.includes("when '" + p.id + "' then " + p.coins)) bad('PACKS', p.id + ' differs from meta_test_pack()');
  if (M.NICK_A.length !== 24 || M.NICK_B.length !== 24 || new Set([...M.NICK_A, ...M.NICK_B]).size !== 48) bad('NICK_A/B', 'the server picks 0 to 23: 24 different words each');
  for (let l = 1; l < 60; l++) if (M.xpLevel(M.xpFor(l)) !== l || M.xpLevel(M.xpFor(l + 1) - 1) !== l) bad('xpFor', 'level ' + l + ' does not start where it should');
  if (new Set(M.QUESTS.map(q => q.id)).size !== M.QUESTS.length) bad('QUESTS', 'an id is used twice');
  const meta = fs.readFileSync(path.join(JS, '92-meta.js'), 'utf8');
  for (const q of M.QUESTS) { if (!M.QKINDS.includes(q.k) || !(q.n > 0)) bad('QUESTS', q.id + ' is incomplete'); if (!meta.includes("metaEv('" + q.ev + "'")) bad('QUESTS', q.id + ' waits for "' + q.ev + '", which nothing sends'); }
  for (let d = 20000; d < 20060; d++) for (const k of M.QKINDS) for (const w of [true, false]) { const id = M.questPick(d, k, 0, w), q = M.QUESTS.find(x => x.id === id); if (!q || q.k !== k || (q.need && !w)) bad('questPick', 'day ' + d + ' ' + k + ' gives ' + id); }
  const rng = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
  for (let t = 0; t < 4; t++) { const a = M.raceSrc(77, t, rng), b = M.raceSrc(77, t, rng); let last = ''; for (let i = 0; i < 40; i++) { const x = a(), y = b(); if (x.join() !== y.join()) bad('raceSrc', 'the same seed gives other chords'); for (const c of x) { parses(c, 'raceSrc tier ' + t); if (c === last) bad('raceSrc', 'the same chord twice in a row'); last = c; } } }
  const auto = M.raceAuto(18, M.RACE_S, Math.random); if (!(auto.length >= 8 && auto.length <= 30) || auto.some((v, i) => i && v <= auto[i - 1])) bad('raceAuto', 'unlikely run: ' + auto.join());
  // B-1149: a duel is worth playing: both sides always work out the same result, it ends in a sensible time, and a player of any pace wins a bit more than half against the automatic opponent
  { const side = (r, tier = 1, mic = false) => ({ r, tier, mic }), rr = rng(5);
    for (let i = 0; i < 200; i++) { const a = side(M.raceAuto(10 + rr() * 20, 60, rr), i % 4), b = side(M.raceAuto(10 + rr() * 20, 60, rr), (i >> 2) % 4, i % 3 == 0), x = M.duelState(a, b, 600), y = M.duelState(b, a, 600); if (x.hp[0] !== y.hp[1] || x.hp[1] !== y.hp[0] || x.over !== y.over) { bad('duelState', 'the two sides see different results'); break; } }
    if (M.duelState(side([]), side([]), 600).hp.join() !== '100,100') bad('duelState', 'nobody played, somebody is hurt');
    for (const [name, tier, pace] of [['a beginner', 0, 7], ['a usual player', 1, 15], ['a strong player', 2, 26], ['a master', 3, 20]]) { let adj, win = 0, sec = 0, close = 0; const N = 600; for (let i = 0; i < N; i++) { const me = side(M.raceAuto(pace * (.88 + rr() * .24), 60, rr), tier), op = side(M.raceAuto(pace * (adj || .9) * (.88 + rr() * .24), 60, rr), tier), s = M.duelState(me, op, 600), w = M.duelWin(s); adj = M.duelNext(adj, w); if (w > 0) { win++; if (s.hp[0] < 50) close++; } sec += (s.over == null ? 600 : s.over) / 10; }
      if (process.env.DUEL) console.log('duel, ' + name + ': wins ' + (win / N * 100).toFixed(0) + '%, close ones ' + (close / win * 100).toFixed(0) + '%, ' + (sec / N).toFixed(0) + ' s');
      if (win / N < .5 || win / N > .72 || sec / N < 18) bad('duelNext', name + ' wins ' + (win / N * 100).toFixed(0) + '% in ' + (sec / N).toFixed(0) + ' s (wanted 50 to 72%, at least 18 s)'); }
  }
  const run = { seed: 4294967295, tier: 2, inp: 'mic', a: 23, b: 5, skin: 'kit_gold', r: auto }, back = M.raceRead(M.raceCode(run));
  if (JSON.stringify(back) !== JSON.stringify(run)) bad('raceCode', 'a race link does not come back as it went: ' + JSON.stringify(back));
  for (const x of ['', 'zzz', btoa('[1,2]'), btoa(JSON.stringify([1, 5, 9, 0, 0, 0, '', []])), btoa(JSON.stringify([1, 5, 0, 0, 0, 0, '<b>', [9999]]))]) if (M.raceRead(x) !== null) bad('raceRead', 'accepts a broken link: ' + x);
}
const uniq2 = [...new Set(errs)];
if (uniq2.length) { console.log(uniq2.length + ' problem(s) in the game data:\n- ' + uniq2.slice(0, 60).join('\n- ')); process.exit(1); }
console.log('data ok: ' + Object.keys(D.CHAPTERS).length + ' chapters, ' + D.PWORLDS.length + ' practice worlds, ' + D.FAMOUS.length + ' famous progressions, speed levels, level test and practice keys');
