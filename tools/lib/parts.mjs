// parts.mjs - reusable body parts. All parts are drawn in the asset's own units (700 = 1 m).
// side: -1 = left in the picture, +1 = right in the picture.
import { xf, ell, line, ink, ribbon, ticks, bez, RULES, lerp } from './ink-svg.mjs';
const ang = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2;   // limb direction, 0 = hanging straight down
export const mir = (P, cx) => [...P, ...P.slice().reverse().filter(p => Math.abs(p[0] - cx) > .5).map(p => [2 * cx - p[0], p[1], ...(p[2] ? [1] : [])])];  // right half -> closed symmetric outline
export const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];

// Hands: wrist at (0,0), fingers point down (+y), thumb on the inner side. Three poses, only "relaxed" is visible by default.
const FINGER = (x, y, tx, ty, w) => { const a = Math.atan2(ty - y, tx - x), c = Math.cos(a) * w, s = Math.sin(a) * w; return { a: [x + s, y - c], ta: [tx + s * .9 - c * .7, ty - c * .9 - s * .7], t: [tx + c * .25, ty + s * .25], tb: [tx - s * .9 - c * .7, ty + c * .9 - s * .7], b: [x - s, y + c] }; };
const HAND = {
  relaxed: { out: [[-30, -8, 1], [-45, 38], [-50, 84], [-45, 126], [-22, 146], [8, 146], [32, 128], [40, 88], [38, 40], [30, -8, 1]], lines: [[[-24, 98], [-23, 141]], [[-1, 102], [0, 144]], [[20, 98], [21, 136]]], thumb: [[24, 18], [48, 44], [58, 82], [52, 110], [38, 108], [32, 82], [18, 58]] },
  grip: { out: [[-30, -8, 1], [-50, 30], [-57, 70], [-44, 104], [-6, 114], [34, 106], [50, 74], [44, 30], [30, -8, 1]], lines: [[[-29, 66], [-31, 104]], [[-6, 70], [-6, 111]], [[18, 68], [20, 107]]], thumb: [[40, 22], [60, 48], [54, 78], [22, 92], [2, 86], [4, 68], [28, 58]] },
  bony: { out: [[-22, -8, 1], [-36, 36], [-46, 82], [-48, 140], [-36, 176], [-22, 150], [-14, 188], [2, 190], [8, 152], [18, 178], [30, 164], [32, 96], [30, 40], [22, -8, 1]], lines: [[[-24, 92], [-23, 150]], [[-2, 96], [2, 156]], [[16, 90], [18, 146]], [[-22, 40], [-26, 76], 3], [[2, 36], [0, 78], 3]], thumb: [[18, 16], [44, 44], [56, 92], [54, 128], [42, 126], [36, 92], [14, 56]] }
};
function openHand() { const F = [FINGER(-36, 74, -60, 122, 12), FINGER(-14, 86, -24, 152, 13), FINGER(12, 86, 16, 158, 13), FINGER(36, 74, 52, 138, 12.5)], P = [[-29, -8, 1], [-44, 34]]; F.forEach(f => P.push(f.b, f.tb, f.t, f.ta, f.a)); P.push([44, 56], [70, 76], [92, 84], [97, 70], [80, 50], [54, 26], [29, -8, 1]); return P; }
export function hand(A, id, at, a, k, side, slot = 'skin', base = 'relaxed', open = false) {
  const T = P => xf(P, at[0], at[1], a, k, side < 0 ? 1 : -1), w = Math.max(5, RULES.outline * Math.min(1, k)), sh = [side < 0 ? 12 * k : 14 * k, 10 * k];
  const ol = P => open ? { ol: [T(P)] } : {}, pose = (name, H) => A.shape(T(H.out), slot, { sh, w, ...ol(H.out), lines: H.lines.map(l => [T(l.filter(Array.isArray)), l.find(Number.isFinite) || 4]) }) + A.shape(T(H.thumb), slot, { sh: [8 * k, 6 * k], w: w * .85 });
  const pack = (n, body, hide) => `<g id="${id}.${n}"${hide ? ' display="none"' : ''}>${body}</g>`;
  const g = A.g(id, at, pack('relaxed', pose('relaxed', HAND[base])) + pack('grip', pose('grip', HAND.grip), 1) + pack('open', A.shape(T(openHand()), slot, { sh, w, ...ol(openHand()), lines: [[T([[-22, 36], [2, 50], [22, 40]]), 3.5], [T([[34, 30], [22, 52], [20, 72]]), 3.5]] }), 1));
  A.hands ??= {}; A.hands[id.replace('Hand', '')] = { group: id, grip: pt(T([[0, 78]])[0]), angle: Math.round(a * 57.296), poses: ['relaxed', 'grip', 'open'] }; return g;
}
const pt = p => ({ x: Math.round(p[0]), y: Math.round(p[1]) });
// arm: shoulder S, elbow E, wrist W. up/fo = widths, su/sf = colour slots, over = extra drawing on top (sleeve, armour), foreOver = drawn inside the forearm group.
// When both pieces share a colour the elbow has no ink across it: an inked disc under the joint keeps the outline closed at any bend.
const joint = (A, p, r, slot) => A.shape(ell(p[0], p[1], r + 1.5, r + 1.5, 14), slot, {});
export function arm(A, side, o) {
  const n = o.name || (side < 0 ? 'left' : 'right'), { S, E, W } = o, a = ang(E, W), sh = o.sh || [22, 6], one = o.su === o.sf, hs = o.hs || 'skin', hOne = hs === o.sf && !o.foreOver, fo = o.foreFirst ? 'e' : 's';
  if (one) o.fo = [o.up.at(-1), ...o.fo.slice(1)];
  const fOpen = (one ? fo.replace('e', 's') : '') + (hOne ? 'e' : '');
  const fore = A.g(`${n}Forearm`, E, (hOne ? joint(A, W, o.fo.at(-1) / 2, o.sf) : '') + A.limb([E, mix(E, W, .5), W], o.fo, o.sf, { sh, marks: o.foreMarks, lines: o.foreLines, open: fOpen || undefined }) + hand(A, `${n}Hand`, W, a, o.hand, side, hs, o.pose, hOne) + (o.foreOver || ''));
  const upper = A.limb([S, mix(S, E, .5), E], o.up, o.su, { sh, marks: o.upMarks, lines: o.upLines, open: one ? 'e' : undefined, capSide: o.melt ? (side < 0 ? 'L' : 'R') : undefined });
  return A.g(`${n}Arm`, S, (one ? joint(A, E, o.up.at(-1) / 2, o.su) : '') + (o.foreFirst ? fore + A.g(`${n}UpperArm`, S, upper) : A.g(`${n}UpperArm`, S, upper) + fore) + (o.over || ''), { z: o.z ?? 30 });
}
// leg: hip H, knee K, ankle F
export function leg(A, side, o) {
  const n = o.name || (side < 0 ? 'left' : 'right'), { H, K, F } = o, sh = o.sh || [24, 4], one = o.su === o.sl; if (one) o.lo = [o.up.at(-1), ...o.lo.slice(1)];
  const shin = A.g(`${n}Shin`, K, A.limb([K, mix(K, F, .5), F], o.lo, o.sl, { sh, marks: o.loMarks, lines: o.loLines, open: one ? 's' : undefined }) + (o.foot || '')), up = A.limb([H, mix(H, K, .5), K], o.up, o.su, { sh, lines: o.upLines, open: one ? 'e' : undefined });
  return A.g(`${n}Leg`, H, (one ? joint(A, K, o.up.at(-1) / 2, o.su) : '') + (o.loFirst ? shin + up : up + shin) + (o.over || ''));
}
// straight band across a limb: p = centre, dir = [from, to] limb direction, w = width across, h = length along
export function cuff(A, p, dir, w, h, slot, o = {}) { const a = ang(...dir), b = o.bulge ?? 6; return A.shape(xf([[-w / 2, -h / 2, 1], [0, -h / 2 + b], [w / 2, -h / 2, 1], [w / 2 + (o.flare || 0), h / 2, 1], [0, h / 2 + b], [-w / 2 - (o.flare || 0), h / 2, 1]], p[0], p[1], a), slot, { sh: [w * .22, 4], w: 6, ...o }); }
// boot: ankle at (x,y), sole 62*k below, toes point outward. shaft = height above the ankle
export function boot(A, x, y, side, k, slot = 'leather', o = {}) { const s = o.shaft ?? 110, w = o.w ?? 46, t = o.toe ?? 1, T = P => P.map(p => [x + p[0] * k * side, y + p[1] * k, ...(p[2] ? [1] : [])]);
  let r = A.shape(T([[-w, -s, 1], [w, -s, 1], [w * .86, -24], [w + 14, 6], [w + 52 * t, 20], [w + 76 * t, 42], [w + 72 * t, 62, 1], [-w - 2, 62, 1], [-w - 4, 24], [-w * .84, -26]]), slot, { sh: side < 0 ? [26 * k, 6] : [22 * k, 14 * k], lines: [[T([[-w - 4, 48], [w + 76 * t, 48]]), 4, { taper: 0 }], [T([[-w * .6, -14], [-4, -2], [w * .5, -10]]), 4], ...(o.lines || []).map(l => [T(l), 4])] });
  if (o.cuff !== 0) { const c = o.cuff ?? 30; r += A.shape(T([[-w - 6, -s - 6, 1], [w + 6, -s - 6, 1], [w + 4, -s + c, 1], [-w - 4, -s + c, 1]]), o.cuffSlot || slot, { sh: [16 * k, 0], w: 6 }); } return r; }
export function bareFoot(A, x, y, side, k, slot = 'skin', strap) { const T = P => P.map(p => [x + p[0] * k * side, y + p[1] * k, ...(p[2] ? [1] : [])]), w = 26; let r = A.shape(T([[-w, -30], [w, -30], [w + 6, 8], [w + 44, 30], [w + 72, 44], [w + 70, 60], [w + 20, 62], [-w - 6, 62], [-w - 10, 40], [-w, 10]]), slot, { sh: [side < 0 ? 12 * k : 16 * k, 12 * k], w: 6, lines: [[T([[w + 50, 42], [w + 46, 60]]), 4], [T([[w + 34, 40], [w + 30, 60]]), 4], [T([[w + 18, 42], [w + 14, 60]]), 3.5], [T([[-w + 2, 2], [-w + 14, 8]]), 3.5]] }); if (strap) { r += A.shape(T([[-w - 12, 54, 1], [w + 78, 54, 1], [w + 78, 68, 1], [-w - 12, 68, 1]]), strap, { w: 5 }); r += A.shape(T([[-2, 8], [w + 22, 22], [w + 8, 56], [w - 10, 56], [w, 34], [-8, 22]]), strap, { w: 5 }); } return r; }
// belt band following a sag, with buckle
export function belt(A, x0, x1, y, h, sag, slot = 'leather', o = {}) { const cx = (x0 + x1) / 2, U = [[x0, y, 1], [cx, y + sag], [x1, y, 1]], L = [[x1, y + h, 1], [cx, y + h + sag], [x0, y + h, 1]]; let r = A.shape([...U, ...L], slot, { sh: [(x1 - x0) * .16, 6], w: 6 }); if (o.buckle) { const b = o.buckle, yy = y + sag + h / 2 - (o.up || 0); r += A.shape([[cx - b, yy - h * .72, 1], [cx + b, yy - h * .72, 1], [cx + b, yy + h * .72, 1], [cx - b, yy + h * .72, 1]], o.bs || 'metal', { sh: [9, 6], w: 6 }) + A.shape([[cx - b * .45, yy - h * .28, 1], [cx + b * .45, yy - h * .28, 1], [cx + b * .45, yy + h * .28, 1], [cx - b * .45, yy + h * .28, 1]], slot, { w: 5 }); } return r; }
export const disc = (A, x, y, rx, ry, slot, o = {}) => A.shape(ell(x, y, rx, ry, o.n || 10, o.rot || 0), slot, { w: 5, sh: [rx * .35, ry * .25], ...o });
// wavy / scalloped hem from (x0,y) to (x1,y)
export const hem = (x0, x1, y, n, amp) => Array.from({ length: n * 2 + 1 }, (_, i) => [lerp(x0, x1, i / (n * 2)), y + (i % 2 ? amp : 0) + Math.sin(i / (n * 2) * Math.PI) * amp * 1.2]);
export { ell, line, ink, ribbon, ticks, xf, lerp };
