// multiplane.js - cinematic 2.5D camera for the vector templates: flat planes at real distances, sharp at every zoom.
// World = asset units (700 = 1 m), ground y = 0, up is negative. d = distance behind the subject plane (d < 0 = nearer to the lens).
// cam(t) -> { x, y, zoom, roll, yaw, sx, sy }: x,y = point looked at on the subject plane, zoom = pixels per unit there, yaw = turn (moves far planes sideways), sx,sy = shake / lens shift in px
// Multi.frame(t, cam, [{ d, blur, comp, draw(g, t, P) }], { samples, shutter })   d: 'sky' = screen space
const Multi = { F: 1500, tmp: null,
  k(c, d) { const D = this.F / c.zoom; return this.F / Math.max(30, D + d); },
  // put g into world coordinates of plane d
  at(g, c, d, fn) { const k = this.k(c, d), D = this.F / c.zoom; g.save(); g.translate(W / 2 + (c.sx || 0), H / 2 + (c.sy || 0)); g.rotate(c.roll || 0); g.translate((c.yaw || 0) * this.F * d / (D + d), 0); g.scale(k, k); g.translate(-c.x, -c.y); fn(g, k); g.restore(); },
  frame(t, cam, layers, o = {}) { const n = o.samples || 1; this.tmp ??= makeCanvas(W + 160, H + 160); const q = this.tmp.getContext('2d');
    for (let i = 0; i < n; i++) { const tt = t + (n > 1 ? (i / n - .5) * (o.shutter ?? .55) / FPS : 0), c = cam(tt), g = Stage.o; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.fillStyle = o.bg || '#1b2a55'; g.fillRect(0, 0, W, H);
      const one = (G, L) => { if (L.d === 'sky') L.draw(G, tt, c); else this.at(G, c, L.d, (h, k) => L.draw(h, tt, c, k)); };
      for (const L of layers) { if (!L) continue; const b = typeof L.blur === 'function' ? L.blur(tt) : L.blur || 0; if (b < .5 && !L.comp) { one(g, L); continue; } q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W + 160, H + 160); q.translate(80, 80); one(q, L); g.save(); g.filter = b >= .5 ? `blur(${b.toFixed(1)}px)` : 'none'; g.globalCompositeOperation = L.comp || 'source-over'; g.drawImage(this.tmp, -80, -80); g.restore(); }
      Stage.a.globalAlpha = 1 / (i + 1); Stage.a.drawImage(Stage.one, 0, 0); Stage.a.globalAlpha = 1; }
    Stage.finish(t); } };
// eased numeric keys: K = [[t, { x, y, zoom, ... }, ease?], ...]. zoom is eased in log space, so a push feels even
function multiKeys(K) { return t => { let i = 0; while (i < K.length - 1 && t > K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)]; const u = a === b || t <= a[0] ? 0 : (b[2] || smooth)((t - a[0]) / (b[0] - a[0])), r = {}; for (const k in a[1]) { const p = a[1][k], q = b[1][k] ?? p; r[k] = k === 'zoom' ? Math.exp(lerp(Math.log(p), Math.log(q), u)) : lerp(p, q, u); } return r; }; }
// shake that starts at t0 and dies out
const shake = (t, t0, amp, len = .5) => { const u = (t - t0) / len; if (u < 0 || u > 1) return [0, 0]; const e = (1 - u) ** 2 * amp; return [Math.sin(t * 71) * e, Math.cos(t * 83 + 1) * e]; };
// grass: one row of tufts at depth plane, seeded, sways with t
function grassRow(g, seed, x0, x1, n, h, cols, t = 0) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), hh = h * (.5 + r() * .8), sw = Math.sin(t * 2.2 + x * .004) * h * .08; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.beginPath(); for (let b = 0; b < 4; b++) { const bx = x + (b - 1.5) * h * .16 + r() * 6, l = hh * (.6 + r() * .5), a = (r() - .5) * h * .5 + sw; g.moveTo(bx - h * .045, 4); g.quadraticCurveTo(bx + a * .2, -l * .6, bx + a, -l); g.quadraticCurveTo(bx + a * .3 + h * .05, -l * .5, bx + h * .05, 4); } g.fill(); } }
// flat silhouette of any drawing (cast shadow). fn(g) paints; box in the same units
function flatShadow(g, col, box, k, fn) { const c = makeCanvas((box[2] - box[0]) * k, (box[3] - box[1]) * k), q = c.getContext('2d'); q.scale(k, k); q.translate(-box[0], -box[1]); fn(q); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, c.width, c.height); g.drawImage(c, box[0], box[1], box[2] - box[0], box[3] - box[1]); }
