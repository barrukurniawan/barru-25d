// node tools/validate-motions.mjs   checks every movement of engine/motions-*.js on numbers alone: no gaps, no jumps, loops close, hands and feet stay within reach
import { nodeMotion } from './lib/motion.mjs';
const Motion = await nodeMotion(), bad = [], FPS = 48, LIMB = { man: { hand: [[.222, 1.475, -.015], .575], foot: [[.088, .93, 0], .848], ankle: .085 }, bear: { hand: [[.72, 2.5, .14], 2.05], foot: [[.48, 1.1, -.15], 1.12], ankle: .18 } }, FREE = new Set(['electrocuted', 'shiver', 'robot', 'zapped-back']);
let count = 0; const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const kind of ['man', 'bear']) for (const m of Object.values(Motion.DB[kind])) {
  count++; const said = new Set(), say = s => { const k = s.replace(/[\d.]+/g, '#'); if (!said.has(k)) { said.add(k); bad.push(`${kind} ${m.id}: ${s}`); } }, L = LIMB[kind], n = Math.ceil(m.len * FPS); let last = null;
  if (!m.group || !m.title || !/^[a-z0-9-]+$/.test(m.id)) say('group, title or id missing'); if (!(m.len > 0)) { say('no length'); continue; }
  for (let i = 0; i <= n + 6; i++) {
    const t = i / FPS, P = Motion.pose(kind, m.id, t, { breath: 0 }); const hole = Object.keys(P).find(k => !Array.isArray(P[k]) || !P[k].every(Number.isFinite)); if (hole) { say(`${hole} has no number at ${t.toFixed(2)} s`); break; }
    for (const [side, s] of [['L', 1], ['R', -1]]) { const h = P['h' + side], f = P['f' + side]; if (h[3] === 0) { const d = dist(h, [L.hand[0][0] * s, L.hand[0][1], L.hand[0][2]]); if (d > L.hand[1] * 1.3) say(`hand ${side} ${d.toFixed(2)} m from the shoulder at ${t.toFixed(2)} s`); } if (f[3] === 0) { const d = dist([f[0], f[1] + L.ankle, f[2]], [L.foot[0][0] * s, L.foot[0][1], L.foot[0][2]]); if (d > L.foot[1] * 1.12) say(`foot ${side} ${d.toFixed(2)} m from the hip at ${t.toFixed(2)} s`); } }
    if (last && !FREE.has(m.id)) for (const k of ['hL', 'hR', 'fL', 'fR', 'hip', 'move']) { const lim = (kind === 'bear' ? 3 : 1) * (k === 'move' ? .4 : .3) + Math.abs(m.speed || 0) / FPS * 3, a = [...P[k]], b = [...last[k]]; if (k === 'move') a.length = b.length = 2; else if (a[3] !== b[3]) continue; const d = Math.hypot(...a.slice(0, 3).map((v, j) => v - b[j])); if (d > lim) say(`${k} jumps ${d.toFixed(2)} m at ${t.toFixed(2)} s`); }
    last = P;
  }
  if (m.loop) { const A = Motion.pose(kind, m.id, 0, { breath: 0 }), B = Motion.pose(kind, m.id, m.len - 1e-6, { breath: 0 }), C = Motion.pose(kind, m.id, m.len + 1e-6, { breath: 0 }); for (const k of Object.keys(A)) { if (k === 'move' || k === 'blink' || k === 'air' && /stairs|climb/.test(m.id) || FREE.has(m.id)) continue; const d = Math.max(...B[k].map((v, i) => Math.abs(v - C[k][i]))); if (d > .02) say(`loop does not close: ${k} differs by ${d.toFixed(3)}`); } }
}
console.log(bad.length ? bad.join('\n') + `\n${bad.length} problems` : `ok: ${count} movements are smooth, closed and within reach`); process.exit(bad.length ? 1 : 0);
