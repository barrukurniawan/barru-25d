// ink.js - comic-ink drawing kit on Canvas 2D. Everything is seeded, so a drawing never "boils" between frames.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => (u = clamp(u), u * u * (3 - 2 * u)), easeIO = u => (u = clamp(u), u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = u => 1 - Math.pow(1 - clamp(u), 3), backOut = u => { u = clamp(u) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
function rng(seed = 1) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }

// Catmull-Rom through the points. A point written [x, y, 1] is a hard corner.
function spline(P, closed = false, n = 14) {
  const L = P.length, out = [], at = i => closed ? P[(i + L) % L] : P[clamp(i, 0, L - 1)];
  for (let i = 0; i < (closed ? L : L - 1); i++) {
    const p1 = at(i), p2 = at(i + 1), p0 = p1[2] ? p1 : at(i - 1), p3 = p2[2] ? p2 : at(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, a = t * t, b = a * t, f = j => .5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * a + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * b); out.push([f(0), f(1)]); }
  }
  if (!closed) out.push(P[L - 1].slice(0, 2));
  return out;
}
const pathOf = (pts, closed = true) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (closed) p.closePath(); return p; };

// Brush line: a filled ribbon whose width swells and thins like a real brush pen.
// o = { w, col, closed, taper (0..1 how thin the ends get), seed, raw (points are already a polyline) }
function brush(g, P, o = {}) {
  const w = o.w ?? 5, taper = o.closed ? 0 : (o.taper ?? .85), pts = o.raw ? P : spline(P, o.closed, o.n || 14); if (pts.length < 2) return;
  const r = rng(o.seed ?? Math.abs(Math.round(P[0][0] * 13 + P[0][1] * 7 + P.length * 101)) + 1), ph = r() * 9, ph2 = r() * 9, L = [], R = [], N = pts.length; let s = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[o.closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = pts[o.closed ? (i + 1) % N : Math.min(N - 1, i + 1)];
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (N - 1), e = 1 - taper * Math.pow(Math.abs(2 * u - 1), 2.6);
    const h = w / 2 * e * (1 + .2 * Math.sin(s / (w * 9) + ph) + .12 * Math.sin(s / (w * 3.1) + ph2));
    L.push([pts[i][0] - dy / d * h, pts[i][1] + dx / d * h]); R.push([pts[i][0] + dy / d * h, pts[i][1] - dx / d * h]);
  }
  g.fillStyle = o.col || INK; g.beginPath();
  if (o.closed) { for (const A of [L, R.slice().reverse()]) { A.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } g.fill('nonzero'); }
  else { L.concat(R.reverse()).forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); }
}
function clipIn(g, path, fn) { g.save(); g.clip(path); fn(g); g.restore(); }

// The core shape: flat fill + ONE hard-edged shadow tone + thin sun rim + ink outline.
// o = { fill, shade, sh:[dx,dy] shadow width (light comes from the opposite side), rim, rimW:[dx,dy], w, closed, detail(g) }
function shape(g, P, o = {}) {
  const pts = o.raw ? P : spline(P, true, o.n || 14), path = pathOf(pts);
  g.fillStyle = o.fill; g.fill(path);
  clipIn(g, path, () => {
    const inv = (dx, dy, col) => { const q = new Path2D(); q.rect(-1e4, -1e4, 3e4, 3e4); q.addPath(path, new DOMMatrix([1, 0, 0, 1, -dx, -dy])); g.fillStyle = col; g.fill(q, 'evenodd'); };
    if (o.shade) inv(o.sh?.[0] ?? 10, o.sh?.[1] ?? 0, o.shade);
    if (o.rim) inv(-(o.rimW?.[0] ?? 3), -(o.rimW?.[1] ?? 0), o.rim);
    if (o.detail) o.detail(g);
  });
  if (o.w !== 0) brush(g, pts, { raw: true, closed: true, w: o.w ?? 5, col: o.line, seed: o.seed });
  return path;
}
// scattered ink ticks (stubble, cloth wear). box = [x0,y0,x1,y1]
function stipple(g, box, n, o = {}) { const r = rng(o.seed || 5); for (let i = 0; i < n; i++) { const x = lerp(box[0], box[2], r()), y = lerp(box[1], box[3], r()); if (o.test && !o.test(x, y)) continue; const l = (o.len ?? 6) * (.6 + r() * .8), a = (o.ang ?? 1.4) + (r() - .5) * (o.spread ?? .5); brush(g, [[x, y], [x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { w: o.w ?? 3, col: o.col, n: 2, seed: i + 1 }); } }
// parallel hand-drawn hatching inside box
function hatch(g, box, o = {}) { const r = rng(o.seed || 9), a = o.ang ?? .9, gap = o.gap ?? 14, [x0, y0, x1, y1] = box, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, D = Math.hypot(x1 - x0, y1 - y0) / 2; g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); for (let d = -D; d < D; d += gap * (.75 + r() * .5)) { const l = D * (.35 + r() * .6), o2 = (r() - .5) * D * .7, X = cx - Math.sin(a) * d + Math.cos(a) * o2, Y = cy + Math.cos(a) * d + Math.sin(a) * o2; brush(g, [[X - Math.cos(a) * l, Y - Math.sin(a) * l], [X + (r() - .5) * 3, Y + (r() - .5) * 3], [X + Math.cos(a) * l, Y + Math.sin(a) * l]], { w: o.w ?? 2.5, col: o.col, n: 6, seed: Math.round(d) + 999 }); } g.restore(); }
// dry-brush patch (cheek blush, worn paint)
function dry(g, x, y, rx, ry, col, o = {}) { const r = rng(o.seed || 3), c = makeCanvas(rx * 2.6, ry * 2.6), q = c.getContext('2d'); q.translate(rx * 1.3, ry * 1.3); q.fillStyle = col; q.beginPath(); q.ellipse(0, 0, rx * .84, ry * .84, 0, 0, TAU); q.fill(); for (let i = 0; i < (o.n ?? 260); i++) { const a = r() * TAU, d = .78 + .34 * r() * r(), s = (o.s ?? 3) * (.5 + r()); q.fillRect(Math.cos(a) * rx * d - s, Math.sin(a) * ry * d - s / 2, s * 2, s); } g.save(); g.globalAlpha *= o.a ?? 1; g.drawImage(c, x - rx * 1.3, y - ry * 1.3); g.restore(); }
// flecks of light/dark over a surface so flat areas look printed
function flecks(g, box, n, col, o = {}) { const r = rng(o.seed || 17); g.save(); g.fillStyle = col; g.globalAlpha *= o.a ?? .35; for (let i = 0; i < n; i++) { const s = (o.s ?? 3) * (.4 + r() * 1.2); g.fillRect(lerp(box[0], box[2], r()), lerp(box[1], box[3], r()), s * (1 + r() * 2), s * .7); } g.restore(); }
