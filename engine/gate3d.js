// gate3d.js - measures a 3D film for tools/gate-3d.mjs. Only `node engine/render.mjs <film> gate` loads it; a normal render never does.
// Everything is measured on the finished picture or on the posed bodies: which person really covers which pixels, how bright it is there, where the barrel ends.
const Gate3 = (() => {
  const SW = W / 4, SH = H / 4, BASE = 5000, P = new V3(); let rt, buf, small, names = null;
  const kindOf = r => r.sockets?.muzzleTip ? 'gun' : r.sockets?.rightHandGrip ? 'man' : r.kind || null, shown = r => { if (!r.on) return false; for (let o = r.root; o; o = o.parent) if (o.visible === false) return false; return true; };
  const all = () => Ink3.rigs.filter(r => kindOf(r)), live = () => all().filter(shown), num = v => +v.toFixed(3);
  const nameOf = r => { if (!names) { names = new Map(); const who = typeof GATE !== 'undefined' && GATE.who ? GATE.who() : {}; for (const [k, v] of Object.entries(who)) (Array.isArray(v) ? v : [v]).forEach((q, i) => names.set(q, Array.isArray(v) ? k + (i + 1) : k)); } if (!names.has(r)) names.set(r, kindOf(r) + '-' + (all().indexOf(r) + 1)); return names.get(r); };
  // picture of numbers, a quarter of the size: every pixel says which rig is in front there. alone = without everything else
  function mask(list, alone) {
    rt ||= Ink3.tex(SW, SH, 2, THREE.FloatType, THREE.NearestFilter); buf ||= new Float32Array(SW * SH * 4); const gl = Stage.gl, G = Ink3.G, keep = [], hid = [], mine = new Set(list.flatMap(r => r.meshes));
    list.forEach((r, i) => { for (const m of r.meshes) { const u = m.material.uniforms.id; if (!u) continue; keep.push([u, u.value]); u.value = BASE + i; } }); if (alone) for (const o of Ink3.scene.children) if (!mine.has(o) && o.visible) { hid.push(o); o.visible = false; }
    G.mode.value = 0; gl.setClearColor(0, 0); gl.setRenderTarget(rt); gl.clear(); gl.render(Ink3.scene, Ink3.cam); const c = gl.getContext(); c.readBuffer(c.COLOR_ATTACHMENT1); c.readPixels(0, 0, SW, SH, c.RGBA, c.FLOAT, buf); c.readBuffer(c.COLOR_ATTACHMENT0); gl.setRenderTarget(null);
    keep.reverse().forEach(([u, v]) => { u.value = v; }); hid.forEach(o => { o.visible = true; }); const out = new Int16Array(SW * SH); for (let i = 0; i < out.length; i++) { const v = Math.round(buf[i * 4]) - BASE; out[(SH - 1 - (i / SW | 0)) * SW + i % SW] = v >= 0 && v < list.length ? v + 1 : 0; } return out;
  }
  // brightness 0-1 of the picture before captions and grain
  const light = () => { small ||= makeCanvas(SW, SH); const g = small.getContext('2d', { willReadFrequently: true }); g.drawImage(Stage.acc, 0, 0, SW, SH); const d = g.getImageData(0, 0, SW, SH).data, L = new Float32Array(SW * SH); for (let i = 0; i < L.length; i++) L[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255; return L; };
  const at = p => { const q = P.copy(p).project(Ink3.cam); return [(q.x * .5 + .5) * SW, (.5 - q.y * .5) * SH, q.z]; }, eyes = r => r.carry('head', r.warp ? r.warp([0, 1.76, .12]) : r.def.head[2]);
  // per limb: [angle to the trunk (0 = hangs down along it), angle in the elbow or knee (180 = straight)]
  function pose(r) {
    const j = n => r.carry(n, r.def[n][1]), deg = (a, b) => a.angleTo(b) * 180 / Math.PI, down = j('hips').sub(j('neck')).normalize(), o = { up: num(-down.y), arms: [], legs: [] }, limb = (a, b, c) => { const u = j(b).sub(j(a)), f = j(c).sub(j(b)); return [Math.round(deg(u, down)), Math.round(180 - deg(u, f))]; };
    for (const n of ['L', 'R']) { o.arms.push(limb('up' + n, 'lo' + n, 'hand' + n)); o.legs.push(limb('leg' + n, 'shin' + n, 'foot' + n)); } return o;
  }
  // deep = also how much of head and shoulders is free (upper 40 % of the figure; a rider's legs may be hidden by the horse)
  function look(t, deep) {
    const L = live(), M = mask(L), Y = light(), row = { t: num(t), who: [], guns: [], flash: null }, S = L.map(() => ({ x0: 1e9, y0: 1e9, x1: -1, y1: -1, v: [] })); for (let i = 0; i < M.length; i++) if (M[i]) { const s = S[M[i] - 1], x = i % SW, y = i / SW | 0; s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.y0 = Math.min(s.y0, y); s.y1 = Math.max(s.y1, y); s.v.push([y, Y[i]]); }
    const mean = v => v.length ? num(v.reduce((a, q) => a + q[1], 0) / v.length) : null, guns = L.filter(r => kindOf(r) === 'gun'), men = L.filter(r => kindOf(r) === 'man');
    L.forEach((r, i) => {
      const k = kindOf(r), s = S[i], n = s.v.length; if (k === 'gun') return row.guns.push({ name: nameOf(r), px: n, held: r.heldAt(), muzzle: r.socketAt('muzzleTip').p.toArray().map(num) }); if (k === 'flash') return row.flash = { p: r.root.position.toArray().map(num), px: n }; if (k !== 'man' && k !== 'horse') return;
      const h = s.y1 - s.y0 + 1, q = { name: nameOf(r), kind: k, px: n, luma: mean(s.v), top: mean(s.v.filter(v => v[0] < s.y0 + h / 3)), low: mean(s.v.filter(v => v[0] > s.y1 - h / 3)), box: [s.x0, s.y0, s.x1, s.y1].map(v => v * 4) }, e = at(k === 'man' ? eyes(r) : r.carry('head', r.def.head[1])), X = Math.round(e[0]), Z = Math.round(e[1]); let seen = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (X + dx >= 0 && X + dx < SW && Z + dy >= 0 && Z + dy < SH && M[(Z + dy) * SW + X + dx] === i + 1) seen++; q.head = e[2] < 1 && seen > 4;
      if (k === 'man') { if (r.def.legL && r.def.upL) q.pose = pose(r); q.state = r.state || null; q.wet = r.wet === undefined ? null : num(r.wet); } if (deep && n) { const A = mask([r], true); let a = 1e9, b = -1, whole = 0, seen = 0; for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (A[y * SW + x]) { a = Math.min(a, y); b = y; } for (let y = a; y <= a + (b - a) * .4; y++) for (let x = 0; x < SW; x++) if (A[y * SW + x]) { whole++; if (M[y * SW + x] === i + 1) seen++; } q.free = num(seen / Math.max(1, whole)); } row.who.push(q);
    });
    if (row.flash) { const f = new V3(...row.flash.p); row.flash.muzzle = guns.length ? num(Math.min(...guns.map(g => g.socketAt('muzzleTip').p.distanceTo(f)))) : null; row.flash.head = men.length ? num(Math.min(...men.map(r => eyes(r).distanceTo(f)))) : null; } return row;
  }
  function signs() { const out = []; World3.root.traverse(m => { if (m.userData.words !== undefined) out.push({ words: m.userData.words, missing: m.userData.missing || [] }); }); return out; }
  const bodies = () => all().filter(r => kindOf(r) === 'man' && r.person?.body?.organic).map(r => ({ name: nameOf(r), build: r.person.plan?.build || 'dewasa', scale: num(r.root.scale.x), ...proportions(r.person) }));
  // seconds of a phrase in the narration (build/captions.json); an entry may give them itself: at: [from, to]
  function when(e) { if (e.at) return e.at; const C = window.CHUNKS || [], flat = q => q.toLowerCase().replace(/[^a-z0-9 -]/g, '').trim(), want = flat(e.text); for (let i = 0; i < C.length; i++) { let q = ''; for (let j = i; j < Math.min(C.length, i + 6); j++) { q = (q + ' ' + flat(C[j].text)).trim(); if (q.includes(want) && flat(C[i].text).split(' ').some(w => want.startsWith(w))) return [C[i].s, C[j].e]; } } return null; }
  // runs through every frame without drawing it, to find the short things a look now and then would miss: when does a flash burn?
  function flashes(dur) { const one = Ink3.one, fin = Stage.finish, img = Stage.a.drawImage, out = [], F = Ink3.rigs.filter(r => r.kind === 'flash'); if (!F.length) return out; Ink3.one = Stage.finish = () => {}; Stage.a.drawImage = () => {}; try { for (let i = 0; i < Math.round(dur * FPS); i++) { drawFrame(i / FPS); if (F.some(shown)) out.push(i / FPS); } } finally { Ink3.one = one; Stage.finish = fin; Stage.a.drawImage = img; } return out; }
  // moments to look at: four a second, more of them inside the phrases with a promise; true = count hidden pixels too
  function moments(dur) { const T = new Map(), put = (t, d) => { const k = Math.round(clamp(t, 0, dur - .05) * FPS); T.set(k, T.get(k) || d); }; for (let t = .1; t < dur; t += .25) put(t, false); for (const t of flashes(dur)) put(t, false); for (const e of (typeof GATE === 'undefined' ? [] : GATE.say || [])) { const w = when(e); if (!w) continue; if (e.count) for (let i = 0; i < 7; i++) put(lerp(w[0], w[1] + .3, i / 6), true); else for (let t = w[0] - 1.6; t <= w[0] + .8; t += .1) put(t, false); } return [...T].sort((a, b) => a[0] - b[0]).map(([k, d]) => [k / FPS, !!d]); }
  const promises = () => (typeof GATE === 'undefined' ? [] : GATE.say || []).map(e => ({ ...e, when: when(e) }));
  return { look, signs, bodies, moments, promises };
})();
