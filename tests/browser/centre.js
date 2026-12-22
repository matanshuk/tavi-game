// B-1148: what a kit button holds (text, icon) sits in the middle of the button. Runs in the page; returns [selector, message] for each button that is off.
// Text is measured by its capitals, not by its line box, so a font with uneven metrics is caught too.
module.exports = function centre(tol = 2) {
  const out = [], cx = document.createElement('canvas').getContext('2d');
  for (const e of document.querySelectorAll('button')) {
    const st = getComputedStyle(e), q = e.getBoundingClientRect(); if (!q.width || st.visibility == 'hidden' || st.borderImageSource == 'none' || e.closest('#kb')) continue;
    let t = 1e9, b = -1e9, l = 1e9, r = -1e9; const add = (x, y, X, Y) => { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, X); b = Math.max(b, Y); };
    for (const i of e.querySelectorAll('img,canvas,svg')) { const z = i.getBoundingClientRect(); if (z.width && getComputedStyle(i).position != 'absolute') add(z.left, z.top, z.right, z.bottom); }
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { if (!n.textContent.trim()) continue; const s = getComputedStyle(n.parentElement); if (s.position == 'absolute') continue; cx.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; const m = cx.measureText('H'), g = document.createRange(); g.selectNodeContents(n);
      for (const z of g.getClientRects()) { if (!z.width) continue; const base = (z.top + z.bottom) / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2; add(z.left, base - m.actualBoundingBoxAscent, z.right, base); } }
    if (b < t) continue;
    const dy = (t + b) / 2 - (q.top + q.bottom) / 2, dx = (l + r) / 2 - (q.left + q.right) / 2, id = (e.id ? '#' + e.id : '.' + e.className.toString().replace(/ /g, '.')) + ' "' + e.textContent.trim().slice(0, 24) + '"';
    if (Math.abs(dy) > tol) out.push([id, 'not in the middle: ' + dy.toFixed(1) + ' px ' + (dy > 0 ? 'low' : 'high')]);
    if (st.textAlign == 'center' && Math.abs(dx) > tol + 1) out.push([id, 'not in the middle: ' + dx.toFixed(1) + ' px to the ' + (dx > 0 ? 'right' : 'left')]);
  }
  return out;
};
