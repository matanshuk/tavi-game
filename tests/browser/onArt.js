// B-1155: the text of a kit button stays on the plain face of the button art, clear of the frame lines and of the corner ornaments.
// Runs in the page; returns [selector, message] for each button where a letter lies on the art. The numbers are pixels of btn_*_normal.png after build.py (96x30).
module.exports = function onArt(clear = 2) {
  const out = [], cx = document.createElement('canvas').getContext('2d'), root = getComputedStyle(document.documentElement);
  const gold = ['--ui-gn', '--ui-gh', '--ui-gp'].map(v => root.getPropertyValue(v).trim().replace(/["']/g, '').slice(-60)).filter(Boolean);
  const ART = { wood: { top: 7, bottom: 22, side: 9, x0: 8, y0: 5, corner: 6 }, gold: { top: 5, bottom: 25, side: 7, x0: 6, y0: 5, corner: 4 } };
  for (const e of document.querySelectorAll('button')) {
    const st = getComputedStyle(e), q = e.getBoundingClientRect(); if (!q.width || st.visibility == 'hidden' || st.borderImageSource == 'none' || e.closest('#kb')) continue;
    const bi = st.borderImageSource.replace(/["']/g, ''), a = ART[gold.some(g => bi.endsWith(g)) ? 'gold' : 'wood'], k = parseFloat(st.borderImageSlice), bw = parseFloat(st.borderImageWidth), sx = (q.width - 2 * bw) / (96 - 2 * k), sy = (q.height - 2 * bw) / (30 - 2 * k);// the slice keeps its size, the middle stretches
    const X = c => c < k ? c * bw / k : bw + (c - k) * sx, Y = r => r < k ? r * bw / k : r > 30 - k ? q.height - (30 - r) * bw / k : bw + (r - k) * sy;
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), bad = new Set();
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim()) continue; const s = getComputedStyle(n.parentElement); if (s.position == 'absolute') continue;
      cx.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; const m = cx.measureText(n.textContent.trim()), g = document.createRange(); g.selectNodeContents(n);
      for (const z of g.getClientRects()) {
        if (z.width < 2) continue; const base = (z.top + z.bottom) / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
        const t = base - m.actualBoundingBoxAscent - q.top, b = base + m.actualBoundingBoxDescent - q.top, l = z.left - q.left, r = q.right - z.right, side = Math.min(l, r);
        const T = t - Y(a.top), B = Y(a.bottom) - b, S = side - X(a.side);
        if (T < clear) bad.add('top line ' + T.toFixed(1)); if (B < clear) bad.add('bottom line ' + B.toFixed(1)); if (S < clear) bad.add('side ' + S.toFixed(1));
        // the corner ornaments are triangles: how far the corner of the text is along each leg
        const cxw = X(a.x0 + a.corner) - X(a.x0), top = (t - Y(a.y0)) / (Y(a.y0 + a.corner) - Y(a.y0)), bot = (Y(30 - a.y0) - b) / (Y(30 - a.y0) - Y(30 - a.y0 - a.corner)), sd = (side - X(a.x0)) / cxw;
        if (sd + top < 1) bad.add('top corner'); if (sd + bot < 1) bad.add('bottom corner');
      }
    }
    if (bad.size) out.push([(e.id ? '#' + e.id : '.' + e.className.toString().replace(/ /g, '.')) + ' "' + e.textContent.trim().replace(/\s+/g, ' ').slice(0, 24) + '"', 'text lies on the button art (' + [...bad].join(', ') + ')']);
  }
  return out;
};
