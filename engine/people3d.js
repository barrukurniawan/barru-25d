// people3d.js - people with their own head shape, in a formal suit. Same bones as man3d, so all man movements, seats, props and light moods work.
//   const p = gent3d('pria-jas-peci'); World3.add(p); in pre: Motion.play(p, 'talk', t, {...}); p.talk(t); p.brows(.4); p.mouth('smile')
//   own person: gent3d({ ...PEOPLE['pria-jas-muda'], suit: ['#5A4A3C', '#33291F'], face: {...} })
// head.warp = shape of the head: scale (size, 1 = natural), long (chin to eyes), fore (forehead), drop (metres lower = shorter neck), wide = [[height, factor], ...] from chin 1.60 to crown 1.92
const PEOPLE = {
  'pria-jas-muda': { title: 'Pria muda berjas, rambut naik', skin: ['#F3B78E', '#C47B56'], suit: ['#383A45', '#1C1D25'], shirt: ['#EEF2FD', '#A9B4D6'], tie: ['#DB1F2C', '#8E1424'], hairStyle: 'quiff', hair: { color: ['#322F38', '#131118', '#8B8CA2'], tips: null, shine: 120, hairline: .014, nape: true }, medal: true, watch: true, girth: 1.06, lapel: 'peak',
    warp: { scale: 1.3, long: 1.02, fore: 1.02, wide: [[1.6, .92], [1.635, 1.03], [1.665, 1.04], [1.7, 1.0], [1.745, 1.07], [1.79, 1.09], [1.85, 1.06], [1.92, 1.06]] },
    face: { iris: ['#3A2720', '#231714'], hair: ['#28252B', '#111015'], age: 0, burn: .2, dirt: 0, stubble: 0, cut: false, browW: .92, rimW: .9, rough: 15, nose: .52, noseW: .94, eye: 1.17, squint: -.045, low: .11, noseY: .006, earIn: .004, cheek: .9, chin: 1.04, jaw: 1, ear: 1.08, earY: .008, lidShade: .22, philtrum: .5, brow: [[.0155, 1.7895, .12], [.031, 1.7945, .12], [.053, 1.7965, .11], [.076, 1.786, .08]], blobs: [[[0, 1.69, .082], [.03, .024, .019]], [[0, 1.6435, .076], [.024, .016, .016]], [[.034, 1.697, .062], [.027, .029, .025]]], shade: [[0, 1.6632, .13, .004, .5]] },
    lips: { w: .0262, up: .0034, lo: .0052, smile: .0022, color: ['#DB8172', '#A5584E'] } },
  'pria-jas-kurus': { title: 'Pria kurus berjas, belah samping', skin: ['#E0A062', '#B06C3C'], suit: ['#2D3557', '#171C33'], shirt: ['#DFE6F8', '#A3ACD0'], tie: ['#BE1622', '#7A0F1D'], hairStyle: 'sidepart', hair: { color: ['#26232A', '#0F0E13', '#4C4D5E'], tips: null, shine: 40, hairline: .024, corner: 1, nape: true }, girth: .9, lapel: 'notch', browRest: [.75, -.1],
    warp: { scale: 1.27, long: 1.16, fore: 1.1, wide: [[1.6, .98], [1.635, 1.04], [1.665, .98], [1.7, .94], [1.745, 1.02], [1.79, 1.05], [1.85, 1.07], [1.92, 1.02]] },
    face: { iris: ['#2A1D1A', '#1A1210'], white: ['#F1EEEA', '#C9C3C6'], hair: ['#1E1B21', '#0F0E12'], age: .8, burn: .08, dirt: 0, stubble: 0, cut: false, browW: 1.2, rimW: .9, rough: 15, frown: 0, nose: .6, noseW: 1.04, eye: 1.1, squint: .13, low: .13, noseY: .003, earIn: .004, cheek: 1, chin: 1, jaw: 1, ear: 1.26, earY: .01, lidShade: .5, hatch: false, philtrum: .5, brow: [[.0165, 1.7905, .12], [.027, 1.7965, .12], [.043, 1.7965, .11], [.064, 1.7855, .09]], blobs: [[[0, 1.69, .082], [.03, .024, .019]], [[0, 1.6435, .076], [.026, .016, .016]], [[.034, 1.697, .06], [.025, .027, .024]]], shade: [[0, 1.6622, .17, .0052, .75], [0, 1.6335, .2, .0045, .5]] },
    lips: { w: .0275, up: .0042, lo: .0038, smile: -.0022, tilt: .0016, color: ['#B9714C', '#844932'] } },
  'pria-jas-peci': { title: 'Pria gemuk berjas dan peci', skin: ['#F4BCA0', '#C58169'], suit: ['#323A4E', '#1A1E2C'], shirt: ['#F6F7FC', '#B2B8D2'], tie: ['#C01A2A', '#7A1022'], hairStyle: 'short', hair: { color: ['#38333A', '#1F1B22', '#8E8E9E'], tips: null, shine: 160, hairline: .03, nape: true }, cap: 'peci', medal: true, girth: 1.27, belly: .115, lapel: 'notch',
    warp: { scale: 1.32, long: .98, fore: .95, drop: .022, wide: [[1.6, 1.12], [1.635, 1.16], [1.665, 1.12], [1.7, 1.11], [1.745, 1.16], [1.79, 1.16], [1.85, 1.08], [1.92, 1.02]] },
    face: { iris: ['#3A2822', '#221714'], hair: ['#6A5650', '#43342F'], age: .5, burn: .32, dirt: 0, stubble: 0, cut: false, browW: .78, rimW: .9, rough: 15, frown: .45, nose: .6, noseW: 1.26, eye: 1.0, squint: -.03, low: .14, noseY: .004, earIn: .005, cheek: 1.05, chin: 1.1, jaw: 1.08, ear: 1.18, earY: .008, lidShade: .22, hatch: false, philtrum: .5, brow: [[.0165, 1.785, .12], [.032, 1.7915, .12], [.053, 1.792, .11], [.075, 1.7805, .08]], blobs: [[[.05, 1.688, .048], [.028, .036, .034]], [[0, 1.63, .035], [.05, .026, .044]], [[0, 1.69, .082], [.032, .024, .019]]], shade: [[0, 1.6632, .15, .004, .5]] },
    lips: { w: .0285, up: .003, lo: .0042, smile: .0052, color: ['#CC7C6E', '#96554E'] } },
};
const { gent3d, mouth3d, clothM, headWarp, Cloth } = (() => {
// ---------- tools ----------
// signed distance of a polygon in the front view
const poly2 = p => (x, y) => { let d = 9, s = 1; for (let i = 0, j = p.length - 1; i < p.length; j = i, i++) { const ex = p[j][0] - p[i][0], ey = p[j][1] - p[i][1], wx = x - p[i][0], wy = y - p[i][1], h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = Math.min(d, (wx - ex * h) ** 2 + (wy - ey * h) ** 2); const a = y >= p[i][1], b = y < p[j][1], c = ex * wy > ey * wx; if (a && b && c || !a && !b && !c) s = -s; } return s * Math.sqrt(d); };
const flip2 = p => p.map(([x, y]) => [-x, y]);
// the point of shape f that the eye sees from the front at x, y; h = height over the shape
function frontOf(f, x, y, h = 0) { let z = .42; for (let i = 0; i < 140; i++) { const e = f(x, y, z) - h; if (e < 2e-4) return [x, y, z]; z -= Math.max(e * .8, 2e-4); if (z < -.12) break; } return onto(f, [x, y, .08], h); }
// piece of cloth that lies on the front of shape f: outline = polygon seen from the front, h = height over f, th = half thickness. Clean edges: the outline itself is meshed, not a voxel grid
function clothM(f, p, h, th, step = .009) {
  const V = [], T = [], mid = new Map(), hit = (x, y) => frontOf(f, x, y, h);
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[i][0], q[1] - p[i][1]) / step)); for (let k = 0; k < n; k++) V.push([lerp(p[i][0], q[0], k / n), lerp(p[i][1], q[1], k / n)]); }
  const rim = V.length; let L = THREE.ShapeUtils.triangulateShape(V.map(q => new THREE.Vector2(...q)), []); const far = (a, b) => Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]) > step * 1.5, m = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (!mid.has(k)) { mid.set(k, V.length); V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2]); } return mid.get(k); };
  for (let go = true, r = 0; go && r < 7; r++) { go = false; const N = []; for (const [a, b, c] of L) { const e = [far(a, b), far(b, c), far(c, a)], n = e[0] + e[1] + e[2]; if (!n) { N.push([a, b, c]); continue; } go = true; if (n === 3) { const x = m(a, b), y = m(b, c), z = m(c, a); N.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); } else { const [i, j, k] = n === 1 ? (e[0] ? [a, b, c] : e[1] ? [b, c, a] : [c, a, b]) : (!e[2] ? [a, b, c] : !e[0] ? [b, c, a] : [c, a, b]); if (n === 1) { const x = m(i, j); N.push([i, x, k], [x, j, k]); } else { const x = m(i, j), y = m(j, k); N.push([x, j, y], [i, x, y], [i, y, k]); } } } L = N; }
  const o = { P: [], N: [], T: [] }, Q = V.map(q => hit(...q)), G = Q.map(q => gradOf(f, q)); Q.forEach((q, i) => { o.P.push(...addP(q, G[i], th)); o.N.push(...G[i]); }); for (const t of L) o.T.push(...t);
  for (let i = 0; i < rim; i++) { const j = (i + 1) % rim, b0 = o.P.length / 3, ex = V[j][1] - V[i][1], ey = V[i][0] - V[j][0], l = Math.hypot(ex, ey) || 1; for (const k of [i, j]) for (const e of [th, -th * 1.6]) { o.P.push(...addP(Q[k], G[k], e)); o.N.push(...nrmP([ex / l, ey / l, .4])); } o.T.push(b0, b0 + 1, b0 + 2, b0 + 2, b0 + 1, b0 + 3); }
  return o;
}
// smooth line through [y, value] keys
const keyed = K => y => { if (y <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (y <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };
// the same without a rest at every key: a body whose outline runs on, no steps at chest and waist (natural bodies)
const flowing = K => { const n = K.length, d = K.slice(1).map((k, i) => (k[1] - K[i][1]) / (k[0] - K[i][0])), m = K.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return y => { if (y <= K[0][0]) return K[0][1]; if (y >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (y > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (y - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; };
// body from ovals: K = [[height, half width, half depth, shift forward], ...]. f.size(y) gives the numbers at one height
const oval = (K, cz = 0, flow = false) => { const line = flow ? flowing : keyed, a = line(K.map(k => [k[0], k[1]])), b = line(K.map(k => [k[0], k[2]])), c = line(K.map(k => [k[0], k[3] || 0])); const f = (x, y, z) => { const p = a(y), q = b(y), u = x / p, v = (z - cz - c(y)) / q, l = Math.sqrt(u * u + v * v); return l < .2 ? -Math.min(p, q) * .8 : (l - 1) * l / Math.sqrt(u * u / (p * p) + v * v / (q * q)); }; f.size = y => [a(y), b(y), cz + c(y)]; return f; };
// head shape: standard head -> this person's head. All parts of the head go through it, so hair, brows and drawn lines stay in place
function headWarp({ scale = 1, long = 1, fore = 1, drop = 0, wide = [[1.6, 1]] }) {
  const w = keyed(wide), st = (d, k) => d + (k - 1) * d * d / (d + .02);
  return ([x, y, z]) => { const v = y < 1.745 ? 1.745 - st(1.745 - y, long) : y > 1.79 ? 1.79 + st(y - 1.79, fore) : y, k = w(y); return [x * k * scale, 1.655 + (v - 1.655) * scale - drop, .005 + (z - .005) * scale * (1 + (k - 1) * .35)]; };
}
function warpM(M, W) { const P = new Array(M.P.length), N = new Array(M.N.length), e = 5e-4; for (let i = 0; i < M.P.length; i += 3) { const p = [M.P[i], M.P[i + 1], M.P[i + 2]], q = W(p), J = [0, 1, 2].map(k => { const a = [...p]; a[k] += e; const b = W(a); return [(b[0] - q[0]) / e, (b[1] - q[1]) / e, (b[2] - q[2]) / e]; }), c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], C = [c(J[1], J[2]), c(J[2], J[0]), c(J[0], J[1])], n = [0, 1, 2].map(k => C[0][k] * M.N[i] + C[1][k] * M.N[i + 1] + C[2][k] * M.N[i + 2]), l = len3(...n) || 1; for (let k = 0; k < 3; k++) { P[i + k] = q[k]; N[i + k] = n[k] / l; } } return { P, N, T: M.T }; }
// ---------- mouth with shapes: R.mouth('rest' | 'smile' | 'half' | 'open' | 'round' | 'sad'), R.talk(t) ----------
const MOUTHS = { rest: { open: 0 }, smile: { open: 0, w: 1.12, smile: .0042 }, half: { open: .0062, w: .98 }, open: { open: .0135, w: .96 }, round: { open: .011, w: .66, smile: 0 }, grin: { open: .0085, w: 1.14, smile: .005 }, sad: { open: 0, w: .94, smile: -.004 },
  // only for people of serious films (R.soft): sobbing and laughing out loud
  cry: { open: .0135, w: 1.04, smile: -.0135, soft: 1 }, sob: { open: 0, w: 1.0, smile: -.0095, soft: 1 }, laugh: { open: .0215, w: 1.12, smile: .0062, soft: 1 },
  // only for drawn people (flat: true)
  scream: { open: .036, w: .92, smile: 0, flat: 1 }, teeth: { open: .0105, w: 1.02, smile: -.004, flat: 1 } };
function mouth3d(R, o = {}) {
  const f = R.faceF, L = { w: .0275, up: .0034, lo: .0046, smile: 0, tilt: 0, color: ['#C4756C', '#93504E'], ...o }, R1 = { bone: 'head', rimW: 2, shadow: false }, all = {}, front = (x, y, h) => { let z = .15; for (let i = 0; i < 70; i++) { const e = f(x, y, z) - h; if (e < .0001) break; z -= e; } return [x, y, z]; }, n = 14;
  for (const [name, m] of Object.entries(MOUTHS)) { if (m.soft && !R.soft || m.flat && !R.flat) continue;
    const w = L.w * (m.w || 1), sm = L.smile + (m.smile || 0), at = i => (i / n * 2 - 1), curve = (dy, h) => Array.from({ length: n + 1 }, (_, i) => { const u = at(i), a = u * u; return front(u * w, 1.6752 + sm * a * Math.abs(u) + L.tilt * u + dy(a, u), h); }), Z = Array(n + 1).fill([0, 0, 1]), wd = (v, p = .8) => u => v * Math.pow(Math.sin(Math.PI * (.03 + u * .94)), p), arc = a => Math.pow(1 - a, .7), P = [];
    const yU = a => m.open * .38 * arc(a), yL = a => -m.open * .62 * arc(a);
    P.push(R.part(lockM(curve((a, u) => yU(a) + L.up * .85 - .0009 * Math.exp(-u * u * 60), .0004), Z, wd(L.up), wd(L.up * .8), 8), 2.2, L.color, { ...R1, edge: .02 }));
    P.push(R.part(lockM(curve(a => yL(a) - L.lo * .85, .0006), Z, wd(L.lo), wd(L.lo * .85), 8), 2.2, L.color, { ...R1, edge: .02 }));
    if (!m.open) P.push(R.part(lockM(curve(() => 0, .003), Z, wd(.0012), wd(.0006), 6), 10, ['#4A1D24', '#2C1118'], { ...R1, edge: 1 }));
    else {
      const strip = (a0, a1, h, k = 1) => { const M = { P: [], N: [], T: [] }, rows = 5; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const u = at(i) * k, a = u * u, y = 1.6752 + sm * a * Math.abs(u) + L.tilt * u + lerp(a0(a), a1(a), j / rows), q = front(u * w, y, h); M.P.push(...q); M.N.push(0, 0, 1); if (i < n && j < rows) { const p = j * (n + 1) + i; M.T.push(p, p + n + 1, p + 1, p + 1, p + n + 1, p + n + 2); } } return M; };
      P.push(R.part(strip(a => yU(a) + .0006, a => yL(a) - .0006, .0022), 9.4, ['#5A1F28', '#3A141B'], { ...R1, edge: .02, thr: -1 }));
      P.push(R.part(strip(a => yU(a) + .0004, a => yU(a) - Math.min(.0052, m.open * .5) * Math.pow(1 - a, .4), .0034, .86), 9.6, ['#FFF9EC', '#D8CCC4'], { ...R1, edge: .02, thr: -1 }));
      if (m.open > .01) P.push(R.part(strip(a => yL(a) + .0034 * Math.pow(1 - a, .5), a => yL(a) + .0002, .0032, .62), 9.5, ['#D8625E', '#9C3E44'], { ...R1, edge: 1, thr: -1 }));
    }
    all[name] = P;
  }
  R.mouth = name => { if (!all[name]) throw Error(`mouth "${name}": ${Object.keys(all).join(', ')}`); for (const k in all) for (const p of all[k]) p.show = k === name; return R; };
  // lips move by themselves while he speaks; the same t always gives the same picture. rate = syllables per second
  const SAY = ['half', 'open', 'half', 'round', 'half', 'rest', 'open', 'half', 'grin', 'half', 'round', 'rest']; R.talk = (t, rate = 7.5) => R.mouth(SAY[((Math.floor(t * rate) * 5) % 12 + 12) % 12]);
  // one word for the whole face: R.faceState('crying' | 'angry' | 'talking' | 'laughing' | 'neutral', t, k). k = 0..1 strength; for 'crying' it is the tears (they dry smoothly), for 'laughing' the tilt of the head
  // call it after the movement (Motion.play), because laughing puts the head back; tears and hard lids only exist on people with the extras 'tears' and 'glare'
  const has = n => all[n] ? n : { cry: 'sad', sob: 'sad', laugh: 'open' }[n] || n, tilt = (x, y = 0, z = 0) => { R.b.head.quaternion.multiply(new Quat().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'))); };
  const STATES = {
    neutral: () => { R.brows(0, 0); R.mouth('rest'); }, angry: (t, k) => { R.brows(-1.2 * k, 1.15 * k); R.glare?.(k > .3); R.mouth('sad'); },
    crying: (t, k) => { const s = Math.sin(t * 13); R.brows(1.15, -1.6); R.mouth(k < .35 ? 'sad' : Math.sin(t * 5.2) > -.45 ? has('cry') : has('sob')); R.blink(k * (.24 + .2 * Math.max(0, Math.sin(t * 2.6)))); R.tears?.(k, t); tilt(.04 * k + .012 * s * k, 0, .03 * Math.sin(t * 1.7) * k); },
    talking: (t, k) => { R.talk(t, 7 + k); R.brows(.35 + .4 * Math.sin(t * 2.1), .12 * Math.sin(t * 1.3)); R.blink(t % 2.7 > 2.6 ? 1 : 0); tilt(.03 * Math.sin(t * 6.1), .04 * Math.sin(t * 2.3), .02 * Math.sin(t * 3.4)); },
    laughing: (t, k) => { const h = Math.abs(Math.sin(t * 13)); R.mouth(h > .16 ? has('laugh') : 'grin'); R.brows(.9, -.25); R.blink(.62 + .12 * h); tilt((-.2 - .06 * h) * k, 0, .05 * Math.sin(t * 2.2) * k); },
  };
  R.faceState = (name, t = 0, k = 1) => { if (!STATES[name]) throw Error(`faceState "${name}": ${Object.keys(STATES).join(', ')}`); R.tears?.(0); R.glare?.(false); STATES[name](t, k); R.state = name; return R; };
  return R.mouth('rest');
}
// ---------- suit: shirt, tie, jacket with lapels, trousers, shoes ----------
function suit3d(R, G, o) {
  const g = o.girth || 1, belly = o.belly || 0, gz = 1 + (g - 1) * 1.25, C = o.suit, ink = ['#0E0F16', '#0E0F16'], arms = ['clavL', 'upL', 'loL', 'clavR', 'upR', 'loR'], B = { bones: ['hips', 'spine', 'chest', 'neck', ...arms, 'legL', 'legR'], sharp: 6 }, T = B;
  // body under the clothes
  const b = belly, gn = 1 + (g - 1) * .6, trunk = oval([[.84, (.176 + .1 * b) * g, .128 * gz + .15 * b, b * .2], [.97, (.17 + .3 * b) * g, .124 * gz + .4 * b, b * .5], [1.09, (.156 + .5 * b) * g, .116 * gz + .55 * b, .004 + b * .62], [1.2, (.164 + .4 * b) * g, .12 * gz + .42 * b, .004 + b * .5], [1.36, .182 * g, .124 * gz + .08 * b, .004 + b * .1], [1.46, .17 * g, .108 * gz, -.004], [1.56, .1, .078, -.01]]);
  // keeps the wrists outside the jacket, also in front of a big belly (used by Motion): the point moves out along the line from the middle of the body
  R.clear = ([x, y, z, w = 0]) => { const [p, q, c] = trunk.size(y), P = p + .062, Q = q + .066, l = Math.max(.25, Math.hypot(x / P, (z - c) / Q)), k = 1 + (1 / Math.min(1, l) - 1) * smooth((1.5 - y) / .1) * smooth((y - .78) / .08) * (1 - w); return [x * k, y, c + (z - c) * k, w]; };
  const shirt = sd.add([(x, y, z) => Math.max(trunk(x, y, z), y - 1.56), ...mirror(s => sd.cap([.03 * s, 1.545, -.02], [.17 * s, 1.49, -.015], .05, .056))], .04), neckF = sd.cap([0, 1.5, -.02], [0, 1.68, .004], .0735 * (1 + (g - 1) * .8), .068 * (1 + (g - 1) * .8));
  R.part(nets(neckF, [-.1, 1.5, -.12], [.1, 1.7, .1], .006), 2, o.skin, { bones: ['chest', 'neck', 'head'], edge: .02, rough: 20 });
  const V = [[0, 1.118], [.076 * gn, 1.5], [.07 * gn, 1.63], [-.07 * gn, 1.63], [-.076 * gn, 1.5]], vq = poly2(V);
  R.part(nets((x, y, z) => Math.max(shirt(x, y, z), 1.06 - y, -.02 - z, Math.abs(x) - .13), [-.15, 1.04, -.04], [.15, 1.62, .38], .006), 3, o.shirt, { ...T, edge: .03, rimW: 2 });
  // collar: a band round the neck and two pointed wings
  const bed = sd.add([shirt, (x, y, z) => Math.max(neckF(x, y, z) - .011, y - 1.6)], .02), ringM = (y0, y1, r0, r1, from = 0) => { const M = { P: [], N: [], T: [] }, n = 56; for (let i = 0; i <= n; i++) { const a = from + i / n * (TAU - 2 * from), c = Math.cos(a), q = Math.sin(a), top = y1 + .014 * (1 - c) / 2 - .012 * Math.max(0, c); [[y0, r0], [top, r0], [top + .0015, (r0 + r1) / 2], [top, r1], [y0, r1]].forEach(([y, r], j) => { const p = onto(neckF, [q * .1, y, c * .1], r); M.P.push(p[0], y, p[2]); M.N.push(...nrmP([q * (j < 2 ? 1 : j > 2 ? -1 : 0), j === 2 ? 1 : 0, c * (j < 2 ? 1 : j > 2 ? -1 : 0)])); if (i < n && j < 4) { const k = i * 5 + j; M.T.push(k, k + 5, k + 1, k + 1, k + 5, k + 6); } }); } return M; };
  R.part(ringM(1.53, 1.602, .012, .0055), 3, o.shirt, { bones: ['chest', 'neck'], edge: .012, rimW: 2 });
  for (const s of [1, -1]) { const w = [[.003, 1.566], [.028, 1.583], [.05, 1.594], [.068, 1.584], [.072, 1.55], [.05, 1.49], [.026, 1.53]].map(([x, y]) => [x * (1 + (gn - 1) * .55), y]); R.part(clothM(bed, s > 0 ? w : flip2(w), .0085, .003), 3.7, o.shirt, { ...T, edge: .012, rimW: 2 }); }
  // tie
  const tb = [[-.011, 1.535], [.011, 1.535], [.026, 1.36], [.036, 1.19], [.0355, 1.09], [-.0355, 1.09], [-.036, 1.19], [-.026, 1.36]], tk = [[-.0225, 1.569], [-.01, 1.5735], [.01, 1.5735], [.0225, 1.569], [.0125, 1.522], [-.0125, 1.522]];
  R.part(clothM(shirt, tb, .0075, .004), 4.4, o.tie, { ...T, edge: .02, rimW: 2 }); R.part(clothM(bed, tk, .0135, .0085), 5, o.tie, { ...T, edge: .012, rimW: 2 });
  // jacket
  const arm = s => { const q = G[s > 0 ? 'L' : 'R'], end = plus(q.Wr, q.d, -.012), cut = (x, y, z) => (x - end[0]) * q.d[0] + (y - end[1]) * q.d[1] + (z - end[2]) * q.d[2]; return (x, y, z) => Math.max(sd.add([sd.cap(q.S, q.E, .069 * (1 + (g - 1) * .6), .057), sd.cap(q.E, plus(q.Wr, q.d, .03), .0565, .0445), sd.ell(plus(q.E, [.012 * s, -.004, -.006]), [.056, .06, .056])], .02)(x, y, z), cut(x, y, z)); }, armL = arm(1), armR = arm(-1);
  const trunkJ = (x, y, z) => Math.max(trunk(x, y, z) - .016, .832 - y - .012 * Math.min(1, Math.abs(x) * 6), y - 1.57), pads = mirror(s => sd.cap([.035 * s, 1.556, -.022], [.2 * s, 1.497, -.016], .052, .059)), body = sd.add([trunkJ, ...pads], .035), whole = sd.add([body, armL, armR], .05);
  const tail = poly2([[0, 1.1], [.034, .8], [-.034, .8]]), hole = (x, y, z) => Math.max(whole(x, y, z), z > -.03 ? -vq(x, y) : -9, z > 0 ? -tail(x, y) : -9, -Math.max(neckF(x, y, z) - .014, 1.535 - y));
  const jm = nets(hole, [-.62, .8, -.24], [.62, 1.64, .4], .0068); R.jacket = R.part(jm, 12, C, { ...B, edge: .03, rough: 11, rimW: .86, decal: { canvas: suitInk(o), box: [-.65, .8, 1.3, .85] } });
  // lapels lie on the jacket, collar piece above them
  const lap = [[.056 * gn, 1.522], [.104 * gn, 1.478], ...(o.lapel === 'peak' ? [[.166 * g, 1.512], [.156 * g, 1.43]] : [[.15 * g, 1.474], [.148 * g, 1.42]]), [.106 * g, 1.27], [.024, 1.125], [-.004, 1.11]], col = [[.052 * gn, 1.545], [.068 * gn, 1.594], [.094 * gn, 1.585], [.126 * g, 1.514], [.104 * gn, 1.478], [.056 * gn, 1.522]];
  for (const s of [1, -1]) { const m = p => s > 0 ? p : flip2(p), h = s > 0 ? .0065 : .0045; R.part(clothM(body, m(lap), h, .0032), s > 0 ? 13.4 : 12.7, C, { ...T, edge: .012, rough: 12, rimW: .86 }); R.part(clothM(body, m(col), h + .0035, .0032), 14.1, C, { ...T, edge: .012, rough: 12, rimW: .86 }); }
  R.part(ringM(1.53, 1.585, .0235, .0125, 1.0), 14.1, C, { ...T, edge: .012, rough: 12, rimW: .9 });
  const pin = (p, r, c, id, b = T) => R.part(ballM(p, r, 14), id, c, { ...b, rimW: 2, edge: .02 }), on = (x, y, h) => frontOf(body, x, y, h); pin(on(.006, 1.098, .003), [.0085, .0085, .005], ['#5A5C68', '#2C2D36'], 15); pin(on(.008, 1.0, .003), [.0085, .0085, .005], ['#5A5C68', '#2C2D36'], 15);
  // breast pocket and pin with ribbon
  R.part(clothM(body, [[.088 * g, 1.352], [.158 * g, 1.362], [.158 * g, 1.374], [.088 * g, 1.364]], .003, .0022), 12.6, C, { ...T, edge: .012, rimW: 2 });
  if (o.medal) { const x = .122 * g, y = 1.432; for (const [a, b, c, id] of [[-.012, 0, ['#D3202E', '#8E1828'], 16], [0, .012, ['#FBF8F2', '#C2C0CC'], 16.6]]) R.part(clothM(body, [[x + a, y], [x + b, y], [x + b, y - .05], [x + a, y - .05]], .0125, .0022), id, c, { ...T, edge: .01, rimW: 2 }); pin(on(x, y - .012, .0155), [.0062, .007, .003], ['#E9C25A', '#A5792E'], 17.2); pin(on(x, y - .062, .0135), [.0105, .0105, .0035], ['#E9C25A', '#A5792E'], 17.2); }
  // shirt cuffs, sleeve buttons, watch
  for (const [n, s] of [['L', 1], ['R', -1]]) { const q = G[n], a = plus(q.Wr, q.d, -.05), b = plus(q.Wr, q.d, .004), dot = (x, y, z, p) => (x - p[0]) * q.d[0] + (y - p[1]) * q.d[1] + (z - p[2]) * q.d[2], cf = sd.cap(a, b, .0385, .0375), L = { bones: ['lo' + n, 'hand' + n], edge: .012, rimW: 2, sharp: 9 }; R.part(nets((x, y, z) => Math.max(cf(x, y, z), dot(x, y, z, b)), a.map((v, i) => Math.min(v, b[i]) - .05), a.map((v, i) => Math.max(v, b[i]) + .05), .0042), 3.7, o.shirt, L);
    const sl = s > 0 ? armL : armR; for (let i = 0; i < 4; i++) { const p = onto(sl, plus(plus(q.Wr, q.d, -.032 - i * .0155), [.02 * s, .012, -.05]), .001); pin(p, [.0058, .0058, .0058], ['#6A6C78', '#33343E'], 15, { bone: 'lo' + n }); }
    if (o.watch && s > 0) { const W = plus(q.Wr, q.d, .014), Q = new Quat().setFromUnitVectors(new V3(0, 0, 1), v3(q.d)), place = geo => ofGeo(geo.applyQuaternion(Q).translate(...W)); R.part(place(new THREE.TorusGeometry(.0335, .0052, 8, 30).scale(1, 1, 1.7)), 18, ['#3A3A44', '#1D1D25'], { bone: 'lo' + n, edge: 1, rimW: 2 }); const out = plus(W, q.inn, -.0355); R.part(ballM(out, [.0125, .0125, .0125], 16), 18.6, ['#E8E8EE', '#9FA2B2'], { bone: 'lo' + n, edge: .02, rimW: 2 }); } }
  // trousers with a crease, shoes
  const leg = s => [sd.cap([.086 * s, .92, 0], [.109 * s, .52, .01], .094 * (1 + (g - 1) * .7), .07), sd.cap([.109 * s, .52, .01], [.124 * s, .06, -.008], .07, .06)], tr = sd.add([sd.ell([0, .955, 0], [.168 * g, .115, .124 * gz]), ...leg(1), ...leg(-1)], .028), legB = ['hips', 'legL', 'legR', 'shinL', 'shinR'];
  R.part(nets((x, y, z) => Math.max(tr(x, y, z), .042 + .02 * (z < -.02 ? -1 : 0) - y, y - 1.09), [-.28, .0, -.17], [.28, 1.1, .19], .0095), 11, C, { bones: legB, edge: .03, rough: 12, sharp: 7 });
  R.part(joinM(mirror(s => skinLine(tr, [[.092 * s, .86, .16], [.105 * s, .66, .12], [.112 * s, .48, .12], [.12 * s, .26, .1], [.126 * s, .08, .1]], .0016, .001))), 11, ink, { bones: legB, sharp: 7, rimW: 2, edge: 1, shadow: false });
  for (const [n, s] of [['L', 1], ['R', -1]]) { const F = { bones: ['shin' + n, 'foot' + n], sharp: 8 }, up = sd.add([sd.cap([.126 * s, .1, -.016], [.127 * s, .05, -.02], .044, .046), sd.ell([.133 * s, .046, .07], [.045, .037, .125]), sd.ell([.127 * s, .044, -.03], [.041, .04, .046])], .03); R.part(nets((x, y, z) => Math.max(up(x, y, z), .014 - y), [.13 * s - .08, 0, -.12], [.13 * s + .08, .17, .24], .0068), 6, ['#35313A', '#17151B'], { ...F, edge: .02, rough: 8, rimW: .82 }); R.part(nets((x, y, z) => Math.max(up(x, y, z) - .0045, Math.abs(y - .009) - .009), [.13 * s - .09, -.02, -.13], [.13 * s + .09, .05, .25], .006), 6.6, ['#1C1A20', '#0E0D11'], { ...F, edge: .02, rimW: 2 }); }
}
// drawn folds and seams of the jacket: right half of the canvas = front, left half = back
function suitInk(o) {
  const s = 1600, w = 1.3 * s, h = .85 * s, c = makeCanvas(w * 3, h * 1.5), g = c.getContext('2d'), F = (x, y) => [w + (x + .65) * s, (1.65 - y) * s], B = (x, y) => [(.65 - x) * s, (1.65 - y) * s], ink = '#0C0D14', hi = new THREE.Color(o.suit[0]).lerp(new THREE.Color('#C8CFEA'), .2).getStyle(), L = (f, p, k = 6, col = ink) => inkLine(g, p.map(q => f(...q)), k, col), both = (f, p, k, col) => { L(f, p, k, col); L(f, p.map(([x, y]) => [-x, y]), k * .9, col); }, G = o.girth || 1;
  g.scale(1.5, 1.5);
  // front: closing edge, darts, side pockets with flaps, armholes, pull at the button
  L(F, [[.012, 1.112], [.016, 1.05], [.02, .97], [.036, .83]], 7); both(F, [[.088 * G, 1.3], [.084 * G, 1.2], [.09 * G, 1.09]], 4.5); both(F, [[.066 * G, 1.012], [.11 * G, 1.004], [.156 * G, 1.012]], 7); both(F, [[.066 * G, 1.012], [.069 * G, .962], [.112 * G, .955], [.156 * G, .966]], 5);
  both(F, [[.19 * G, 1.545], [.182 * G, 1.47], [.166 * G, 1.4], [.176 * G, 1.345]], 7); for (const m of [1, -1]) { L(F, [[.02 * m, 1.1], [.06 * m, 1.112], [.1 * m, 1.135]], 4.5); L(F, [[.022 * m, 1.09], [.066 * m, 1.082], [.104 * m, 1.088]], 3.5); }
  // sleeves on both sides: elbow folds and long shine
  for (const f of [F, B]) { both(f, [[.352, 1.262], [.385, 1.262], [.416, 1.284]], 6); both(f, [[.36, 1.236], [.4, 1.224], [.437, 1.238]], 7); both(f, [[.385, 1.196], [.42, 1.19], [.448, 1.206]], 5); both(f, [[.245, 1.385], [.268, 1.35], [.278, 1.31]], 5); both(f, [[.262, 1.47], [.31, 1.41], [.348, 1.35]], 9, hi); both(f, [[.448, 1.17], [.48, 1.12], [.506, 1.07]], 7, hi); both(f, [[.47, 1.075], [.5, 1.062], [.52, 1.066]], 4); }
  // back: centre seam with a vent, armholes, two folds
  L(B, [[0, 1.55], [0, 1.3], [0, 1.0], [.004, .83]], 6); both(B, [[.185 * G, 1.54], [.172 * G, 1.45], [.164 * G, 1.37]], 7); both(B, [[.1, 1.44], [.12, 1.38], [.15, 1.35]], 5); both(B, [[.05, 1.13], [.09, 1.12], [.13, 1.135]], 5); return c;
}
// ---------- the person ----------
// everything that fn builds belongs to the head and is pushed through the head shape R.warp; eyes, lids and brows move along
function onHead(R, fn) { const W = R.warp, def = R.def, part = Rig.prototype.part; R.part = (M, ...a) => part.call(R, warpM(M, W), ...a); fn(); delete R.part; for (const n of ['lids', 'eyeL', 'eyeR', 'browL', 'browR']) if (def[n]) { const d = def[n], a = W(d[1]), h = def.head[1]; d[1] = a; R.b[n].position.set(a[0] - h[0], a[1] - h[1], a[2] - h[2]); R.b[n].home.copy(R.b[n].position); } }
// face, mouth, hair, beard, cap and moving brows on a rig that has head bones, browL, browR and R.warp
function head3d(R, o) {
  onHead(R, () => { face3d(R, { skin: o.skin, ...o.face, mouth: 'none' }); mouth3d(R, o.lips); hair3d(R, o.hairStyle, o.hair); if (o.beardStyle) beard3d(R, o.beardStyle, o.beard); });
  if (o.cap === 'peci') peci3d(R, o);
  // brows: up (+) or down (-), tilt + = angry, - = worried
  for (const [n, s, k] of [['L', 1, 0], ['R', -1, 1]]) { const e = (o.browRest || [0, 0])[k]; R.b['brow' + n].home.y += e * .007; }
  R.brows = (up = 0, tilt = 0) => { for (const [n, s] of [['L', 1], ['R', -1]]) { R.turn('brow' + n, 0, 0, tilt * .35 * s); R.b['brow' + n].position.copy(R.b['brow' + n].home).add(new V3(0, up * .007 - Math.abs(tilt) * .0015, 0)); } return R; };
}
function gent3d(o = 'pria-jas-muda') {
  if (typeof o === 'string') { if (!PEOPLE[o]) throw Error(`gent3d: "${o}" is not in PEOPLE (${Object.keys(PEOPLE).join(', ')})`); o = PEOPLE[o]; }
  const { def, G } = manBones(o.hand || 1); for (const [n, s] of [['L', 1], ['R', -1]]) def['brow' + n] = ['head', [.044 * s, 1.788, .1], [.044 * s, 1.788, .12], 0];
  const R = new Rig(def); R.warp = headWarp(o.warp || {}); R.headSize = (o.warp || {}).scale || 1; suit3d(R, G, o);
  for (const n of ['L', 'R']) hand3d(R, n, G[n], o.skin, { fat: .96 + ((o.girth || 1) - 1) * .5, ...o.handLook });
  head3d(R, o);
  manHands(R, G); R.blink(0); return R;
}
// black velvet cap: straight sides, flat top with a fold, a little lower at the back
function peci3d(R, o) {
  const W = R.warp, side = W([.0905, 1.83, -.014])[0], f0 = W([0, 1.83, .088])[2], b0 = W([0, 1.8, -.122])[2], cz = (f0 + b0) / 2, rz = (f0 - b0) / 2 + .006, rx = side + .0065, y0 = W([0, 1.811, 0])[1], y1 = W([0, 1.888, 0])[1] + .068, col = o.capColor || ['#2B2930', '#121116'], R1 = { bone: 'head' };
  const f = (x, y, z) => { const v = (y - y0) / (y1 - y0), k = 1 - .17 * v, l = Math.hypot(x / (rx * k), (z - cz + .006 * v) / (rz * k)), low = y0 - .012 * (cz - z) / rz - y, top = y - y1 + .016 * (x / rx) ** 2 - .004 * Math.exp(-((x / .012) ** 2)); return Math.max((l - 1) * Math.min(rx, rz), low, top); }, lo = [-rx - .02, y0 - .04, cz - rz - .02], hi = [rx + .02, y1 + .03, cz + rz + .02];
  R.part(nets(f, lo, hi, .005), 19, col, { ...R1, edge: .02, rough: 16, rimW: .84 });
  const ring = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * TAU, p = [Math.sin(a) * rx, 0, cz + Math.cos(a) * rz]; p[1] = y0 - .012 * (cz - p[2]) / rz + .008; return onto(f, p, .0006); }); R.part(lockM(ring, ring.map(q => nrm([q[0], 0, q[2] - cz])), () => .0009), 19.2, ['#4E4B58', '#2A2831'], { ...R1, edge: 1, rimW: 2, shadow: false });
}
// tools for other builders of dressed people (toons3d.js)
const Cloth = { poly2, flip2, frontOf, clothM, keyed, oval, warpM, onHead, head: head3d, peci: peci3d };
return { gent3d, mouth3d, clothM, headWarp, Cloth };
})();
