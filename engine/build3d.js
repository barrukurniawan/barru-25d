// build3d.js - natural bodies for serious films: one formula turns any person of TOONS, CROWD or WEST into a body with real proportions.
//   const boy = toon3d(natural(TOONS['bocah'], { build: 'anak', h: 1.2 }))          same face, hair and clothes, natural body
//   const own = natural('petani-jangkung', { build: 'jangkung', h: 1.84, heads: 6.9, waist: 1.05 })
// h = height without hat in metres, heads = total height / height of the head (chin to crown). The other numbers are factors on the build: shoulders chest waist hips limbs hands feet neck belly stoop (metres).
// Rule of the repo (tools/validate-people.mjs checks it): grown-up 6.5-7.0 heads, heavy fighter 6.0-6.5, teenager 5.6-6.4, child 7-11 years 4.8-5.2; waist at least .62 of the chest;
// shoulders without a step. The comic people of TOONS and PEOPLE with their big heads stay as they are: they belong to funny films, never to a serious one.
const BUILDS = {
  // [half width, half depth, forward] in shares of the height; sh = shoulder joint, arm, armR, leg, legR likewise
  dewasa: { title: 'orang dewasa', heads: [6.5, 7], h: 1.78, hip: .52, neck: .03, drop: .046, sh: .108, arm: [.172, .152], armR: [.0305, .025, .0262, .0178], leg: [.047, .066], legR: [.049, .0335, .0245], neckR: .0285, hand: 1, foot: 1,
    trunk: { crotch: [.086, .06, 0], hip: [.094, .067, 0], waist: [.083, .058, .003], ribs: [.092, .066, .005], chest: [.103, .07, .005], pit: [.096, .06, .001], top: [.066, .046, -.004] } },
  jangkung: { title: 'orang jangkung dan kurus', like: 'dewasa', heads: [6.5, 7], h: 1.86, hip: .53, sh: .1, armR: [.0262, .0215, .0225, .0158], legR: [.0415, .0295, .0218], neckR: .0255, waist: .9, chest: .9, hips: .92 },
  kekar: { title: 'laki-laki besar dan kuat', like: 'dewasa', heads: [6, 6.5], h: 1.94, hip: .505, sh: .127, armR: [.0395, .0325, .0335, .0225], leg: [.054, .076], legR: [.058, .04, .029], neckR: .037, chest: 1.17, waist: 1.17, hips: 1.08, hand: 1.14, foot: 1.08 },
  gemuk: { title: 'orang berisi', like: 'dewasa', heads: [6.3, 7], h: 1.72, hip: .51, sh: .11, armR: [.035, .029, .03, .02], leg: [.053, .072], legR: [.056, .038, .027], neckR: .033, chest: 1.08, waist: 1.3, hips: 1.14, belly: .022 },
  perempuan: { title: 'perempuan dewasa', like: 'dewasa', heads: [6.5, 7], h: 1.65, hip: .52, sh: .094, armR: [.024, .02, .021, .0148], leg: [.046, .054], legR: [.05, .032, .0225], neckR: .0235, chest: .88, waist: .84, hips: 1.06, hand: .92, foot: .92 },
  remaja: { title: 'remaja 12-16 tahun', like: 'dewasa', heads: [5.6, 6.4], h: 1.6, hip: .515, sh: .101, arm: [.17, .15], armR: [.026, .0215, .0225, .0162], legR: [.044, .031, .023], neckR: .0255, chest: .92, waist: .95, hips: .95 },
  anak: { title: 'anak 7-11 tahun', like: 'dewasa', heads: [4.8, 5.2], h: 1.24, hip: .485, neck: .032, drop: .042, sh: .092, arm: [.158, .142], armR: [.0262, .0218, .0222, .0168], leg: [.046, .062], legR: [.043, .032, .0245], neckR: .0252, chest: .9, waist: 1.0, hips: .93, belly: .006, hand: .98, foot: 1.02 },
};
const { natural, proportions } = (() => {
  const CHIN = 1.62, CROWN = 1.881, plan = id => { const b = BUILDS[id]; if (!b) throw Error(`natural: build "${id}": ${Object.keys(BUILDS).join(', ')}`); return b.like ? { ...plan(b.like), ...b } : b; };
  const headOf = w => { const W = headWarp({ ...w, scale: 1, drop: 0 }), y = v => W([0, v, 0])[1] - 1.655; return { low: y(CHIN), high: y(CROWN) }; };
  function bodyOf(o, p) {
    const b = { ...plan(p.build || 'dewasa'), ...p }, h = b.h, heads = p.heads ?? (b.heads.length ? (b.heads[0] + b.heads[1]) / 2 : b.heads), q = headOf(o.warp || {}), s = h / heads / (q.high - q.low), k = (n, d = 1) => (b[n] ?? 1) * d, chin = h * (1 - 1 / heads);
    const N = chin - b.neck * h, H = b.hip * h, T = N - H, sy = N - b.drop * h, W = { crotch: k('hips'), hip: k('hips'), waist: k('waist'), ribs: (k('waist') + k('chest')) / 2, chest: k('chest'), pit: (k('chest') + (b.shoulders || 1)) / 2, top: 1 }, Y = { crotch: H - .062 * h, hip: H + .01 * T, waist: H + .3 * T, ribs: H + .5 * T, chest: H + .7 * T, pit: H + .84 * T, top: N - .016 * h };
    const trunk = Object.entries(b.trunk).map(([n, [w, d, z]]) => [Y[n], w * h * W[n], d * h * ((W[n] - 1) * 1.05 + 1) + (b.belly || 0) * h * ({ waist: .5, hip: .25, ribs: .3 }[n] || 0), z * h + (b.belly || 0) * h * ({ waist: .75, hip: .4, ribs: .5, chest: .12 }[n] || 0)]); trunk.push([N + .012 * h, b.neckR * h * 1.06, b.neckR * h * 1.02, -.006 * h]);
    const limb = k('limbs'), size = h / 1.85;
    return { heads, body: { hip: H, neck: N, head: h - q.high * s, headZ: (b.stoop || 0) + .006 * h, trunk, sh: [b.sh * h * (b.shoulders || 1), sy], arm: b.arm.map(v => v * h), armR: b.armR.map(v => v * h * limb), splay: b.splay ?? 60, hand: (b.hand || 1) * (p.hands || 1) * size, leg: b.leg.map(v => v * h), legR: b.legR.map(v => v * h * limb), foot: (b.foot || 1) * (p.feet || 1) * size * 1.02, neckR: b.neckR * h, organic: true, h }, warp: { ...o.warp, scale: s, drop: 0 } };
  }
  // the heights of the clothes go along: the hem that lay on the knee lies on the knee of the new body
  function dressed(o, A, B) {
    const fit = y => { const K = [[0, 0], [A.hip, B.hip], [A.neck, B.neck]]; for (let i = 1; i < 3; i++) if (y <= K[i][0] || i === 2) return lerp(K[i - 1][1], K[i][1], (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); }, wide = Math.max(...B.trunk.map(k => k[1])) / Math.max(...A.trunk.map(k => k[1])), k = B.neck / A.neck;
    const wear = (o.wear || []).map(([n, c]) => { const d = { ...c }; for (const f of ['hem', 'top']) if (d[f] !== undefined) d[f] = fit(d[f]); if (n === 'sash' && d.y) d.y = fit(d.y); if (d.skirt) d.skirt = d.skirt.map(([y, w, z]) => [fit(y), w * wide, z * wide]); for (const f of ['w', 'hemW']) if (n === 'apron' && d[f]) d[f] *= wide; return [n, d]; });
    const extra = (o.extra || []).map(([n, c]) => { if (!c) return [n]; const d = { ...c }; for (const f of { kerchief: ['w', 'l'], lapels: ['l'], patch: ['s'] }[n] || []) if (d[f]) d[f] *= k; return [n, d]; }); return { wear, ...(o.extra ? { extra } : {}) };
  }
  function natural(o, p = {}) { if (typeof o === 'string') { const all = { ...(typeof CROWD === 'undefined' ? {} : CROWD), ...(typeof TOONS === 'undefined' ? {} : TOONS) }; if (!all[o]) throw Error(`natural: "${o}" is not known`); o = all[o]; } if (!o.body) throw Error('natural: needs a person with a body plan (TOONS, CROWD, WEST)'); const n = bodyOf(o, p); return { ...o, body: n.body, warp: n.warp, ...dressed(o, o.body, n.body), plan: { build: p.build || 'dewasa', h: n.body.h, heads: +n.heads.toFixed(2) } }; }
  // the numbers of a finished plan, measured and not believed: total height, heads, waist : chest, shoulder width : height
  function proportions(o) { const W = headWarp(o.warp || {}), b = o.body, y = v => W([0, v, 0])[1] + b.head - 1.655, crown = y(CROWN), chin = y(CHIN), K = b.trunk, at = (a, c) => K.filter(k => k[0] > lerp(b.hip, b.neck, a) && k[0] < lerp(b.hip, b.neck, c)).map(k => k[1]), chest = Math.max(...at(.5, .95)), waist = Math.min(...at(.1, .62)); return { height: crown, head: crown - chin, heads: crown / (crown - chin), chest, waist, slim: waist / chest, shoulders: 2 * (b.sh[0] + b.armR[0]) / crown, legs: b.hip / crown }; }
  return { natural, proportions };
})();
