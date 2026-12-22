import { ticks, mix, disc } from '../lib/parts.mjs';
import { jag, ell, rng, lerp, sample, TAU } from '../lib/ink-svg.mjs';
const FR = 6;
// one flame outline for loop frame f: every point sways with whole cycles, so frame FR equals frame 0. x in -.5...5, y in 0..1
const TONGUES = [[-.26, 0], [-.44, .09], [-.5, .24], [-.46, .4], [-.49, .6, 1], [-.37, .5], [-.3, .37], [-.25, .44], [-.24, .6], [-.15, .76], [-.09, .86], [-.12, 1, 1], [.04, .87], [.1, .7], [.08, .53], [.14, .45], [.21, .52], [.25, .62], [.22, .78, 1], [.35, .63], [.38, .46], [.43, .4], [.48, .45], [.51, .56, 1], [.54, .34], [.47, .13], [.28, 0], [0, -.03]];
function flame(cx, y0, w, h, f, ph, flip = 1) { const a = f / FR * TAU + ph; return (flip < 0 ? TONGUES.slice().reverse().map(p => [-p[0], ...p.slice(1)]) : TONGUES).map(([x, y, c]) => [cx + (x + Math.sin(a - y * 4.2) * .075 * y + (c ? Math.sin(a * 2 + x * 9) * .02 : 0)) * w, y0 - y * h * (1 + (c ? .09 : .04) * Math.sin(a + x * 7)), ...(c ? [1] : [])]); }
const lump = (cx, cy, rx, ry, n, seed, amp = .07) => { const q = rng(seed), P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, da = TAU / n * (.94 + q() * .12); for (const [u, k] of [[0, 1 - amp], [.24, 1 + amp * .55], [.5, 1 + amp], [.76, 1 + amp * .55]]) { const t = a + u * da; P.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k, ...(u === 0 ? [1] : [])]); } } return P; };
const fire = {
  id: 'stylized-fire-smoke', category: 'living-objects', title: 'Fire and smoke', shape: 'stacked flame tongues, lumpy smoke column', heightMeters: 1.1, heightNote: 'flame only; smoke doubles it. Scale freely', view: 'front', viewBox: [0, 0, 900, 1500], ground: 1440,
  use: 'campfire, torch, burning house, forge, magic', tags: ['fire', 'smoke', 'danger', 'night', 'warm'], loop: { frames: FR, fps: 12, groups: 'flame.f0 ... flame.f5: show one at a time' },
  palette: { flame: ['#E4603C', '#B03A34'], mark: ['#F0A03C', '#D9702F'], accent: ['#F8DC6A', '#F0B944'], cloak: ['#9AA0C8', '#6B70A4'], leather: ['#5B4038', '#38282E'] },
  draw(A) {
    let F = ''; for (let f = 0; f < FR; f++) F += `<g id="flame.f${f}"${f ? ' display="none"' : ''}>${A.shape(flame(450, 1390, 540, 800, f, 0), 'flame', { sh: [30, -14] })}${A.shape(flame(446, 1392, 372, 520, f, 2.1, -1), 'mark', { w: 5 })}${A.shape(flame(454, 1392, 214, 290, f, 4.2), 'accent', { w: 0 })}</g>`;
    const S = [[470, 560, 120], [420, 400, 138], [500, 230, 124], [440, 100, 84]].map(([x, y, r], i) => A.g(`smoke.p${i}`, [x, y], A.shape(lump(x, y, r * 1.08, r * .92, 6 + i % 2, i + 3, .08), 'cloak', { lit: lump(x - r * .24, y - r * .22, r * 1.06, r * .9, 6, i + 9, .06), lines: [[[[x - r * .5, y - r * .1], [x - r * .2, y - r * .34], [x + r * .1, y - r * .2]], 5]] }))).reverse().join('');
    const E = [[250, 760, 12], [640, 700, 10], [600, 860, 14], [300, 640, 9], [540, 600, 8]].map(([x, y, r], i) => A.g(`ember.e${i}`, [x, y], A.shape([[x, y - r * 1.5, 1], [x + r, y], [x, y + r * 1.3, 1], [x - r, y]], i % 2 ? 'accent' : 'mark', { w: 4.5 }))).join('');
    const logs = A.limb([[190, 1424], [450, 1396], [690, 1372]], [62, 60, 58], 'leather', { sh: [0, 18], lines: [[[[250, 1412], [400, 1396]], 4.5], [[[470, 1390], [620, 1372]], 4.5]] }) + A.limb([[710, 1424], [470, 1400], [220, 1370]], [62, 60, 58], 'leather', { sh: [0, 18], lines: [[[[640, 1412], [500, 1394]], 4.5]] }) + disc(A, 708, 1426, 26, 28, 'mark', { w: 6 });
    return [A.g('smoke', [450, 640], S, { z: 5, note: 'move puffs up, scale 1 to 1.6, then fade' }), A.g('flame', [450, 1390], F, { z: 20 }), A.g('embers', [450, 900], E, { z: 25 }), A.g('logs_optional', [450, 1400], logs, { z: 30, optional: true, hide: true })];
  }
};
const leafMarks = (b, n, seed) => { const r = rng(seed); return Array.from({ length: n }, () => { const x = lerp(b[0], b[2], r()), y = lerp(b[1], b[3], r()); return [[[x - 26, y + 6], [x, y - 14], [x + 28, y + 4]], 4.5]; }); };
const tree = {
  id: 'organic-tree', family: 'organic-props', category: 'living-objects', title: 'Tree', shape: 'three lumps on a twisted trunk', heightMeters: 2.25, heightNote: 'small tree; scale 1.5 to 3 for a big one', view: 'front', viewBox: [0, 0, 1400, 1700], ground: 1640,
  use: 'yard, forest edge, village square', tags: ['tree', 'nature', 'village', 'forest'], palette: { leaf: ['#5E8F5A', '#355C50'], mark: ['#86B062', '#5E8F5A'], leather: ['#7A5146', '#4B2F38'] },
  draw(A) {
    const T = [[590, 1640, 1], [640, 1560], [656, 1400], [640, 1200], [600, 1060], [500, 930], [560, 900], [660, 1010], [690, 860], [760, 860], [756, 1020], [850, 920], [900, 950], [810, 1080], [772, 1220], [772, 1400], [796, 1560], [870, 1640, 1], [780, 1626], [730, 1650, 1], [670, 1624]];
    const trunk = A.shape(T, 'leather', { sh: [46, 0], shades: [[[560, 900], [900, 900], [860, 1120], [720, 1180], [600, 1100]]], lines: [[[[690, 1200], [700, 1340], [690, 1480]], 5], [[[730, 1180], [740, 1300]], 4.5], [[[676, 1500], [660, 1580]], 4.5]] }), hole = A.shape(ell(712, 1400, 18, 30, 8), 'leather', { shades: [ell(712, 1400, 22, 34, 6)], w: 6 });
    const crown = (id, x, y, rx, ry, n, s, slot = 'leaf') => A.g(id, [x, y + ry], A.shape(lump(x, y, rx, ry, n, s), slot, { lit: lump(x - rx * .16, y - ry * .24, rx * .98, ry * .94, n - 1, s + 3), lines: leafMarks([x - rx * .6, y - ry * .5, x + rx * .5, y + ry * .4], 7, s) }));
    return [A.g('legs', [700, 1640], trunk + hole, { z: 10, note: 'trunk, fixed to the ground' }), A.g('body', [700, 900], crown('crownBack', 890, 640, 330, 280, 11, 4) + crown('crownLeft', 460, 700, 330, 260, 11, 7) + crown('crownTop', 690, 420, 380, 310, 12, 9), { z: 20, note: 'sway each crown +-1.5 degrees, out of phase' })];
  }
};
const bush = {
  id: 'organic-bush', family: 'organic-props', category: 'living-objects', title: 'Bush', shape: 'low lumpy dome', heightMeters: .8, view: 'front', viewBox: [0, 0, 1100, 720], ground: 660, use: 'hiding place, garden edge, foreground frame', tags: ['bush', 'nature', 'garden', 'hide'], palette: { leaf: ['#4F8466', '#2C5450'], mark: ['#D9533C', '#962F3C'] },
  draw(A) {
    const dome = (x, w, h, n, s, y = 660) => { const q = rng(s), P = [[x - w / 2, y, 1]]; for (let i = 0; i < n; i++) { const a0 = Math.PI * (1 + i / n), da = Math.PI / n; for (const [u, k] of [[.2, 1.02], [.5, 1.07], [.8, 1.02], [1, .92]]) { const t = a0 + u * da; if (i === n - 1 && u === 1) continue; P.push([x + Math.cos(t) * w / 2 * k, y + Math.sin(t) * h * (k + (q() - .5) * .02), ...(u === 1 ? [1] : [])]); } } P.push([x + w / 2, y, 1]); return P; };
    const one = (id, x, w, h, n, s) => A.g(id, [x, 660], A.shape(dome(x, w, h, n, s), 'leaf', { lit: dome(x - w * .07, w * .94, h * .84, n, s + 2, 610), lines: leafMarks([x - w * .32, 660 - h * .75, x + w * .3, 660 - h * .2], 6, s) }));
    const berries = [[300, 400], [380, 480], [520, 300], [610, 420], [760, 440], [700, 530], [450, 560], [860, 540]].map(([x, y]) => disc(A, x, y, 17, 17, 'mark')).join('');
    return [A.g('body', [550, 660], one('lumpRight', 810, 470, 350, 6, 3) + one('lumpLeft', 280, 440, 310, 6, 5) + one('lumpMid', 530, 620, 500, 8, 8), { z: 20 }), A.g('berries_optional', [550, 660], berries, { z: 25, optional: true, hide: true })];
  }
};
const plant = {
  id: 'organic-plant', family: 'organic-props', category: 'living-objects', title: 'Leafy plant', shape: 'fan of sword leaves', heightMeters: 1, view: 'front', viewBox: [0, 0, 1000, 900], ground: 840, use: 'pot plant, jungle foreground, field edge', tags: ['plant', 'leaf', 'pot', 'garden'], palette: { leaf: ['#6FA25A', '#3E6E52'], leather: ['#C06A4A', '#7E3D3E'] },
  draw(A) {
    const leaf = (id, a, len, w, bend) => { const B = [500, 700], S = [0, .3, .65, 1].map(u => { const t = a + bend * u * u; return [B[0] + Math.sin(t) * len * u, B[1] - Math.cos(t) * len * u]; }), P = [], Q = []; S.forEach((p, i) => { const n = S[Math.min(3, i + 1)], m = S[Math.max(0, i - 1)], d = Math.atan2(n[1] - m[1], n[0] - m[0]), h = [10, w, w * .8, 0][i]; P.push([p[0] - Math.sin(d) * h, p[1] + Math.cos(d) * h, ...(i === 3 ? [1] : [])]); if (i < 3) Q.unshift([p[0] + Math.sin(d) * h, p[1] - Math.cos(d) * h]); }); return A.g(id, B, A.shape([...P, ...Q], 'leaf', { shades: [[...S, ...P.slice().reverse()]], lines: [[S, 4.5]] })); };
    const L = [['l0', -1.35, 380, 46, -.35], ['l1', 1.35, 390, 46, .35], ['l2', -.9, 500, 54, -.4], ['l3', .92, 480, 54, .4], ['l4', -.42, 600, 56, -.3], ['l5', .46, 580, 56, .32], ['l6', .02, 640, 52, .1]].map(l => leaf(...l)).join('');
    const pot = A.shape([[380, 690, 1], [620, 690, 1], [584, 840, 1], [416, 840, 1]], 'leather', { sh: [54, 0] }) + A.shape([[364, 660, 1], [636, 660, 1], [632, 706, 1], [368, 706, 1]], 'leather', { sh: [54, 0] });
    return [A.g('body', [500, 700], L, { z: 20, note: 'rotate each leaf +-3 degrees for wind' }), A.g('pot_optional', [500, 840], pot, { z: 25, optional: true, hide: true })];
  }
};
export default [fire, tree, bush, plant];
