// ink-svg.mjs - geometry and a tiny SVG writer for the asset library. Only <g>, <path> and <clipPath> are written:
// no gradients, no filters, no strokes. Ink lines are filled ribbons, so their width can swell a little like a real pen.
export const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, u) => a + (b - a) * u;
export const RULES = { ink: '#1A1A1A', outline: 7, inner: 4.5, detail: 3, vary: .18 };
export function rng(seed = 1) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f1 = v => String(Math.round(v * 10) / 10);
// Catmull-Rom control points of segment i. A point [x, y, 1] is a hard corner.
function seg(P, i, closed) { const L = P.length, at = k => closed ? P[(k + L) % L] : P[clamp(k, 0, L - 1)], b = at(i), c = at(i + 1), a = b[2] ? b : at(i - 1), d = c[2] ? c : at(i + 2); return [b, [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6], [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6], c]; }
export function bez(P, closed = true) { let d = `M${f1(P[0][0])} ${f1(P[0][1])}`; for (let i = 0; i < (closed ? P.length : P.length - 1); i++) { const [, c1, c2, e] = seg(P, i, closed); d += `C${[...c1, ...c2, e[0], e[1]].map(f1).join(' ')}`; } return d + (closed ? 'Z' : ''); }
export function sample(P, closed = false, step = 13) { const out = []; for (let i = 0; i < (closed ? P.length : P.length - 1); i++) { const [a, b, c, d] = seg(P, i, closed), n = clamp(Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / step), 2, 16); for (let k = 0; k < n; k++) { const t = k / n, m = 1 - t; out.push([0, 1].map(j => m * m * m * a[j] + 3 * m * m * t * b[j] + 3 * m * t * t * c[j] + t * t * t * d[j])); } } if (!closed) out.push(P[P.length - 1].slice(0, 2)); return out; }
const poly = (Q, close = true) => { let x = Math.round(Q[0][0] * 10) / 10, y = Math.round(Q[0][1] * 10) / 10, d = `M${f1(x)} ${f1(y)}l`; const r = []; for (const q of Q.slice(1)) { const X = Math.round(q[0] * 10) / 10, Y = Math.round(q[1] * 10) / 10; r.push(`${f1(X - x)} ${f1(Y - y)}`); x = X; y = Y; } return d + r.join(' ') + (close ? 'z' : ''); };
export function ribbon(P, w, o = {}) {
  const closed = !!o.closed, pts = sample(P, closed, o.step || 13), N = pts.length, r = rng(o.seed ?? Math.abs(Math.round(P[0][0] * 13 + P[0][1] * 7 + P.length * 101)) + 1), p1 = r() * 9, p2 = r() * 9, L = [], R = []; let s = 0; const tp = closed ? 0 : o.taper ?? .85;
  for (let i = 0; i < N; i++) { const a = pts[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)]; if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (N - 1), e = (1 - tp * Math.pow(Math.abs(2 * u - 1), 2.4)) * (o.tip ? clamp(.08 + 2.6 * (o.tip === 's' ? u : 1 - u)) : 1), h = w / 2 * e * (1 + RULES.vary * (.65 * Math.sin(s / 62 + p1) + .35 * Math.sin(s / 23 + p2))); L.push([pts[i][0] - dy / d * h, pts[i][1] + dx / d * h]); R.push([pts[i][0] + dy / d * h, pts[i][1] - dx / d * h]); }
  return closed ? poly(L) + poly(R.reverse()) : poly([...L, ...R.reverse()]);
}
export const ink = (d, eo = false) => d ? `<path class="ink"${eo ? ' fill-rule="evenodd"' : ''} d="${d}"/>` : '';
export const line = (P, w = RULES.inner, o = {}) => ink(ribbon(P, w, o));
// short hair / wear ticks inside a box, one path. test(x, y) may reject a tick
export function ticks(box, n, o = {}) { const r = rng(o.seed || 5); let d = ''; for (let i = 0; i < n; i++) { const x = lerp(box[0], box[2], r()), y = lerp(box[1], box[3], r()), l = Math.min(26, (o.len ?? 13) * (.6 + r() * .8)), a = (typeof o.ang === 'function' ? o.ang(x, y) : o.ang ?? 1.4) + (r() - .5) * (o.spread ?? .5), w = (o.w ?? RULES.detail) / 2; if (o.test && !o.test(x, y)) continue; const c = Math.cos(a), q = Math.sin(a); d += poly([[x, y], [x + c * l * .5 - q * w, y + q * l * .5 + c * w], [x + c * l, y + q * l], [x + c * l * .5 + q * w, y + q * l * .5 - c * w]]); } return ink(d); }
// limb: joints + width at each width stop. Returns the two sides and two round caps (or flat ends) separately
export function limbSides(J, wd, step = 26) { const c = sample(J, false, step), N = c.length, L = [], R = []; for (let i = 0; i < N; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, u = i / (N - 1) * (wd.length - 1), k = Math.min(wd.length - 2, Math.floor(u)), t = u - k, h = lerp(wd[k], wd[k + 1], t * t * (3 - 2 * t)) / 2; L.push([c[i][0] - dy / d * h, c[i][1] + dx / d * h]); R.push([c[i][0] + dy / d * h, c[i][1] - dx / d * h]); }
  const cap = (p, q) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, a0 = Math.atan2(p[1] - m[1], p[0] - m[0]); return [1, 2, 3, 4].map(i => { const a = a0 - Math.PI * i / 5; return [m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r]; }); };
  return { L, R: R.reverse(), end: cap(L[N - 1], R[0]), start: cap(R[N - 1], L[0]) }; }
const hard = P => P.map((p, i) => i === 0 || i === P.length - 1 ? [p[0], p[1], 1] : p);
// o.flat 's' / 'e': cut that end straight.  o.open 's' / 'e': round fill but no ink on that end (for joints that must look like one piece)
export function limbPts(J, wd, step, o = {}) { const { L, R, end, start } = limbSides(J, wd, step), f = o.flat || '', LL = f ? hard(L) : L, RR = f ? hard(R) : R; return [...LL, ...(f.includes('e') ? [] : end), ...RR, ...(f.includes('s') ? [] : start)]; }
export function limbInk(J, wd, step, o) { const { L, R, end, start } = limbSides(J, wd, step), op = o.open; return op === 'se' ? [L, R] : op === 's' ? [[...L, ...end, ...R]] : [[...R, ...start, ...L]]; }
// jagged fur / torn edge from smooth points (clockwise on screen = teeth outwards)
export function jag(P, amp, step, seed = 1, closed = true) { const c = sample(P, closed, 5), r = rng(seed), out = [], N = c.length; let acc = 0, up = false, nx = step; for (let i = 0; i < N; i++) { const a = c[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = c[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (i) acc += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (acc < nx && i && i < N - 1) continue; acc = 0; up = !up; nx = step * (.6 + r() * .8) * (up ? .4 : 1); const k = up ? amp * (.6 + r() * .7) : 0; out.push([c[i][0] + dy / d * k + dx / d * k * .7, c[i][1] - dx / d * k + dy / d * k * .7, 1]); } return out; }
export const ell = (x, y, rx, ry, n = 10, rot = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(rot) - s * Math.sin(rot), y + c * Math.sin(rot) + s * Math.cos(rot)]; });
export const xf = (P, x, y, rot = 0, k = 1, flip = 1) => P.map(p => { const a = p[0] * k * flip, b = p[1] * k; return [x + a * Math.cos(rot) - b * Math.sin(rot), y + a * Math.sin(rot) + b * Math.cos(rot), ...(p[2] ? [1] : [])]; });

export class Asset {
  constructor(id, vb, palette) { this.id = id; this.vb = vb; this.palette = palette; this.n = 0; this.joints = {}; this.layers = {}; this.used = new Set(); }
  // flat fill + one hard shadow (o.sh offset and/or o.shades polygons) + details clipped to the shape + ink outline
  // this.far = true: everything is painted in the shadow tone (the arm and leg on the far side of a side view)
  shape(P, slot, o = {}) {
    if (this.far) o = { ...o, sh: null, shades: null, lit: null }; const base = this.far ? slot + '-sh' : slot;
    this.used.add(slot); const d = bez(P), id = `${this.id}-c${++this.n}`; let inn = '';
    if (o.sh) { const [x, y] = o.sh; inn += `<path class="${slot}-sh" fill-rule="evenodd" d="M-900 -900H3900V3900H-900Z${bez(P.map(p => [p[0] - x, p[1] - y, ...(p[2] ? [1] : [])]))}"/>`; }
    if (o.lit) inn += `<path class="${slot}-sh" fill-rule="evenodd" d="M-900 -900H3900V3900H-900Z${bez(o.lit)}"/>`;
    if (o.inner) inn += o.inner; for (const q of o.shades || []) inn += `<path class="${slot}-sh" d="${bez(q)}"/>`; if (o.over) inn += o.over;
    for (const l of o.lines || []) inn += line(l[0], l[1] || RULES.inner, l[2]); inn += o.marks || '';
    return `<path class="${base}" d="${d}"/>` + (inn ? `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${inn}</g>` : '') + (o.w === 0 ? '' : o.ol ? o.ol.map((q, i) => ink(ribbon(q, o.w || RULES.outline, { taper: 0, tip: o.tips && o.tips[i] }))).join('') : ink(ribbon(P, o.w || RULES.outline, { closed: true, seed: o.seed }), true));
  }
  flat(P, slot) { this.used.add(slot); return `<path class="${slot}" d="${bez(P)}"/>`; }
  limb(J, wd, slot, o = {}) { return this.shape(limbPts(J, wd, o.step, o), slot, o.open ? { ...o, ol: limbInk(J, wd, o.step, o) } : o); }
  g(id, pivot, body, o = {}) { if (pivot) this.joints[id] = { x: Math.round(pivot[0]), y: Math.round(pivot[1]) }; if (o.z != null) this.layers[id] = { z: o.z, ...(o.optional ? { optional: true } : {}), ...(o.note ? { note: o.note } : {}) }; return `<g id="${id}"${pivot ? ` data-pivot="${Math.round(pivot[0])},${Math.round(pivot[1])}"` : ''}${o.z != null ? ` data-z="${o.z}"` : ''}${o.optional ? ' data-optional="1"' : ''}${o.hide ? ' display="none"' : ''}>${body}</g>\n`; }
  css() { let s = `.ink{fill:${RULES.ink}}`; for (const k of this.used) { const [a, b] = this.palette[k]; s += `.${k}{fill:${a}}.${k}-sh{fill:${b}}`; } return s; }
  svg(title, parts) { return `<svg xmlns="http://www.w3.org/2000/svg" id="${this.id}" viewBox="${this.vb.join(' ')}">\n<title>${title}</title>\n<style>${this.css()}</style>\n${parts.join('')}</svg>\n`; }
}
