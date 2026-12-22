// motion.js - ready movements for the 3D characters man3d and bear3d (needs ink3d.js; the movements themselves are in motions-man.js and motions-bear.js).
//
//   Motion.play(man, 'walk', t, { x: 1, z: 0, ry: 0 })            one movement, t = seconds since it started
//   Motion.play(man, 'walk', t, { over: 'wave' })                 legs from 'walk', arms and head from 'wave'
//   const tr = Motion.track(man, [['walk', { to: [2, -3] }], ['sit-chair', { for: 3 }], ['stand-up']], { x: 0, z: 2 });  tr.pose(t)   a chain with soft joints
//   Motion.wear(man, hat)     Motion.hold(man, 'R', object)       call them after play / pose
//
// A pose is a set of numbers in metres and radians, in the space of the character: x = to its left, y = up, z = forward. Every pose depends on t only.
//   hip [x,y,z] shift of the hips from standing        rot [pitch forward, yaw left, roll right] of the hips; spine, chest, neck, head the same, on top of each other
//   hL hR [x,y,z,w] wrists: w = 0 carried by the chest (numbers as if standing), w = 1 fixed to the ground plan       eL eR where the elbows point (chest space)
//   dL dR [fingers x,y,z, palm x,y,z, weight] direction of the hand       wL wR extra turn of the wrist
//   fL fR [x,y,z,w] soles under the ankle: w = 1 fixed to the ground plan, w = 0 carried by the hips       tL tR foot [toes down, out, roll]       kL kR where the knees point
//   grip, point, spread [left, right] fingers       look [x,y]  blink [0..1]
//   move [x,z,yaw] way travelled since the start       air height above the ground       fit 1 = the lowest part of the body always touches the ground
// Short forms: h e d w f t k set both sides mirrored; grip: .5 sets both hands.
const Motion = (() => {
  const LR = [['L', 1], ['R', -1]], SYM = 'hedwftk', num = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = u => { u = num(u); return u * u * (3 - 2 * u); }, frac = v => v - Math.floor(v);
  const flip = { h: v => [-v[0], ...v.slice(1)], e: v => [-v[0], v[1], v[2]], f: v => [-v[0], ...v.slice(1)], k: v => [-v[0], v[1], v[2]], t: v => [v[0], -v[1], -v[2]], w: v => [v[0], -v[1], -v[2]], d: v => [-v[0], v[1], v[2], -v[3], v[4], v[5], v[6]] };
  const full = (k, v, D) => { const n = D[k].length, a = Array.isArray(v) ? v : k === 'grip' || k === 'point' || k === 'spread' ? [v, v] : [v]; return a.length === 6 && k[0] === 'd' ? [...a, 1] : a.length < n ? [...a, ...D[k].slice(a.length)] : a; };
  // short forms -> full fields
  function open(P, D) { const o = {}; for (const [k, v] of Object.entries(P)) { if (k.length === 1 && SYM.includes(k)) { const a = full(k + 'L', v, D); o[k + 'L'] ??= a; o[k + 'R'] ??= flip[k](a); } else o[k] = full(k, v, D); } return o; }
  const neutral = P => ({ ...P, ...Object.fromEntries([...SYM].flatMap(k => [[k + 'L', P[k]], [k + 'R', flip[k](P[k])]])) });
  const strip = P => { for (const k of SYM) delete P[k]; return P; };
  const KIND = {
    man: { hand: 'hand', zero: strip(neutral({ hip: [0, -.012, 0], rot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], h: [.285, .93, .05, 0], e: [.4, -.1, -1], d: [0, -1, .1, -1, 0, 0, 0], w: [0, 0, 0], f: [.125, 0, 0, 1], t: [0, .12, 0], k: [.12, 0, 1], grip: [.25, .25], point: [0, 0], spread: [0, 0], look: [0, 0], blink: [0], air: [0], fit: [1], move: [0, 0, 0] })),
      v: p => new V3(p[0], p[1], p[2]), e: p => new THREE.Euler(p[0], p[1], p[2], 'YXZ'), ankle: .085, ball: .115, heel: -.05,
      // round spots that can touch the ground: bone, place in the standing body, radius
      spots: [['hips', [.07, .97, -.02], .122], ['hips', [-.07, .97, -.02], .122], ['chest', [.1, 1.4, -.01], .13], ['chest', [-.1, 1.4, -.01], .13], ['chest', [.23, 1.46, -.01], .075], ['chest', [-.23, 1.46, -.01], .075], ['head', [0, 1.79, 0], .115], ...LR.flatMap(([n, s]) => [['shin' + n, [.115 * s, .5, .012], .07], ['shin' + n, [.12 * s, .3, -.01], .06], ['foot' + n, [.126 * s, 0, -.065], 0], ['foot' + n, [.142 * s, 0, .165], 0], ['foot' + n, [.126 * s, .085, 0], .045], ['lo' + n, [.405 * s, 1.235, -.025], .046], ['hand' + n, [.578 * s, .907, .005], .024]])] },
    bear: { hand: 'paw', zero: strip(neutral({ hip: [0, 0, 0], rot: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], h: [.62, 1.55, 1.25, 0], e: [1, -.4, -.5], d: [0, 0, 1, 0, -1, 0, 0], w: [0, 0, 0], f: [.57, 0, 0, 1], t: [0, .1, 0], k: [.2, 0, 1], jaw: [.06], tail: [0], air: [0], fit: [1], move: [0, 0, 0] })),
      v: p => new V3(p[2], p[1], p[0]), e: p => new THREE.Euler(-p[2], -p[1], -p[0], 'YZX'), ankle: .18, ball: .3, heel: -.12,
      spots: [['hips', [0, 1.3, -.25], .82], ['chest', [0, 2.6, -.3], .82], ['head', [0, 3.15, .7], .42], ...LR.flatMap(([n, s]) => [['foot' + n, [.57 * s, 0, .55], 0], ['foot' + n, [.57 * s, 0, -.15], 0], ['shin' + n, [.55 * s, .5, .05], .32], ['lo' + n, [1.02 * s, 1.86, .8], .3], ['paw' + n, [.44 * s, 1.42, 1.66], .22]])] },
  };
  const kindOf = R => R.b.pawL ? 'bear' : 'man', DB = { man: {}, bear: {} };

  // ---------------- numbers of a movement ----------------
  // smooth curve through the keys of one field without overshoot; holds stay still
  function curve(K, x) { const n = K.length; if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (x > K[i + 1][0]) i++; const [x0, a] = K[i], [x1, b] = K[i + 1], h = x1 - x0, u = (x - x0) / h, slope = (p, q, c) => (K[q][1][c] - K[p][1][c]) / (K[q][0] - K[p][0]), tan = (j, c) => { if (j === 0 || j === n - 1) return 0; const p = slope(j - 1, j, c), q = slope(j, j + 1, c); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
    return a.map((A, c) => { const m0 = tan(i, c) * h, m1 = tan(i + 1, c) * h, B = b[c], u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * A + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * B + (u3 - u2) * m1; }); }
  // def: { group, title, len, loop, speed, base, keys: [[seconds, pose | null], ...], make(t, o, H) -> pose, add(P, t, o) }. null = back to the base pose
  function define(kind, id, def) { const D = KIND[kind].zero, base = { ...D, ...open(def.base || {}, D) }, m = { id, kind, ...def, base };
    if (def.keys) { const ch = {}, keys = def.keys.map(([x, P]) => [x, P && open(P, D)]); for (const [, P] of keys) if (P) for (const k of Object.keys(P)) ch[k] ??= []; for (const k of Object.keys(ch)) { for (const [x, P] of keys) { if (!P) ch[k].push([x, base[k]]); else if (P[k]) ch[k].push([x, P[k]]); } if (ch[k][0][0] > 0) ch[k].unshift([0, base[k]]); } m.ch = ch; m.len ??= keys.at(-1)[0]; }
    m.uses = new Set([...Object.keys(m.ch || {}), ...Object.keys(open(def.base || {}, D)), ...(def.uses || '').split(' ').filter(Boolean)]); DB[kind][id] = m; return m; }
  function get(kind, id) { const m = DB[kind][id]; if (!m) throw Error(`Motion: ${kind} has no movement "${id}". Known: ${Object.keys(DB[kind]).join(', ')}`); return m; }
  const UPPER = ['spine', 'chest', 'neck', 'head', 'hL', 'hR', 'eL', 'eR', 'dL', 'dR', 'wL', 'wR', 'grip', 'point', 'spread', 'look', 'jaw'];
  // pose of movement id at t seconds, numbers only (works without a picture). o.rate = speed factor, o.mirror = swap left and right, o.over = second movement for arms and head, o.k = size
  function pose(kind, id, t, o = {}) { const m = get(kind, id), D = KIND[kind].zero; let x = Math.max(0, t) * (o.rate || 1), laps = 0; if (m.keys) { if (m.loop) { laps = Math.floor(x / m.len); x -= laps * m.len; } else x = Math.min(x, m.len); } const P = {}; for (const k in m.base) P[k] = [...m.base[k]];
    if (m.ch) for (const k in m.ch) P[k] = [...curve(m.ch[k], x)]; if (m.make) Object.assign(P, open(m.make(m.keys ? x : t * (o.rate || 1), o, P), D)); if (m.add) m.add(P, m.keys && !m.loop ? t : x, o);
    if (laps && m.ch?.move) { const e = m.ch.move.at(-1)[1]; for (let i = 0; i < 3; i++) P.move[i] += e[i] * laps; }
    if (o.mirror) { for (const k of SYM) { const a = P[k + 'L'], b = P[k + 'R']; if (a) { P[k + 'L'] = flip[k](b); P[k + 'R'] = flip[k](a); } } for (const k of ['rot', 'spine', 'chest', 'neck', 'head']) P[k] = [P[k][0], -P[k][1], -P[k][2]]; for (const k of ['grip', 'point', 'spread']) if (P[k]) P[k].reverse(); P.hip[0] *= -1; if (P.look) P.look[0] *= -1; P.move[0] *= -1; P.move[2] *= -1; }
    if (o.over) { const q = get(kind, o.over), O = pose(kind, o.over, o.overAt === undefined ? t : t - o.overAt, { ...o, over: null, ...o.overOpt }), w = o.overAt === undefined ? 1 : ease((t - o.overAt) / .3); for (const k of UPPER) if (P[k] && (q.uses.has(k) || q.uses.has('*'))) P[k] = P[k].map((v, i) => lerp(v, O[k][i], w)); }
    if (kind === 'man') { const br = Math.sin(t * 1.9) * (o.breath ?? 1); P.chest[0] -= .012 * br; P.hL[1] += .003 * br; P.hR[1] += .003 * br; if (!P.blink[0] && t % 3.3 > 3.16) P.blink[0] = 1; } else { const br = Math.sin(t * 1.5) * (o.breath ?? 1); P.chest[0] -= .015 * br; }
    return P; }
  const mix = (A, B, w) => { if (w <= 0) return A; if (w >= 1) return B; const o = {}; for (const k in B) o[k] = A[k] ? A[k].map((v, i) => lerp(v, B[k][i], w)) : B[k]; return o; };

  // ---------------- numbers -> bones ----------------
  // at: { x, y, z, ry } place where the movement started. y = height of the ground there, or a function (x, z) => height
  function solve(R, P, at = {}) { const K = KIND[kindOf(R)], man = K === KIND.man, r = R.root, b = R.b, s = r.scale.x, ry = at.ry || 0, c = Math.cos(ry), z = Math.sin(ry), Q = e => new Quat().setFromEuler(K.e(e)), wq = o => o.getWorldQuaternion(new Quat());
    const face = man ? 0 : -Math.PI / 2, X = (at.x || 0) + (P.move[0] * c + P.move[1] * z) * s, Z = (at.z || 0) + (P.move[1] * c - P.move[0] * z) * s, g = typeof at.y === 'function' ? at.y(X, Z) : at.y || 0; R.rest(); r.position.set(X, g, Z); r.rotation.set(0, ry + P.move[2] + face, 0);
    b.hips.position.add(K.v(P.hip)); b.hips.quaternion.copy(Q(P.rot)); if (b.spine) b.spine.quaternion.copy(Q(P.spine)); for (const n of ['chest', 'neck', 'head']) b[n].quaternion.copy(Q(P[n])); if (!man) { R.turn('jaw', 0, 0, -P.jaw[0]); R.turn('tail', 0, P.tail[0], 0); }
    r.updateMatrixWorld(true); const M = r.matrixWorld, rq = wq(r), hq = wq(b.hips), cq = wq(b.chest), plan = p => K.v(p).applyMatrix4(M), on = (bone, p) => R.carry(bone, K.v(p).toArray());
    for (const [n] of LR) { // legs
      const f = P['f' + n], t = P['t' + n], w = num(f[3]), E = Q(t), base = hq.clone().slerp(rq, w), piv = K.v([0, 0, t[0] > 0 ? K.ball : K.heel]), an = K.v([0, K.ankle, 0]).sub(piv).applyQuaternion(E).add(piv.clone().applyQuaternion(Q([0, t[1], 0]))), p = K.v(f).add(an), goal = w >= 1 ? p.applyMatrix4(M) : R.carry('hips', p.toArray()).lerp(p.applyMatrix4(M), w);
      R.reach('leg' + n, 'shin' + n, 'foot' + n, goal, K.v(P['k' + n]).applyQuaternion(base)); R.setWorldQ('foot' + n, base.multiply(E)); }
    for (const [n] of LR) { // arms
      const h = R.clear ? R.clear(P['h' + n]) : P['h' + n], w = num(h[3]), goal = on('chest', h).lerp(plan(h), w); R.reach('up' + n, 'lo' + n, K.hand + n, goal, K.v(P['e' + n]).applyQuaternion(cq));
      const d = P['d' + n], e = P['w' + n]; if (e[0] || e[1] || e[2]) b[K.hand + n].quaternion.copy(Q(e)); if (man && d[6] > 0) { const h0 = b['hand' + n], own = wq(h0), fw = cq.clone().slerp(rq, w); R.handTo(n, K.v(d).applyQuaternion(fw), K.v(d.slice(3)).applyQuaternion(fw)); if (d[6] < 1) R.setWorldQ('hand' + n, own.slerp(wq(h0), d[6])); }
      if (man) { const i = n === 'L' ? 0 : 1; R.fist(n, P.grip[i], P.spread[i]); if (P.point[i] > 0) { const q = 1 - P.point[i]; for (const j of ['f', 'g']) b[j + n + 0].quaternion.slerp(new Quat(), 1 - q); } } }
    if (man) R.look(P.look[0], P.look[1]).blink(P.blink[0]);
    r.updateMatrixWorld(true); let low = 1e9; if (P.fit[0] > 0) for (const [bone, p, rad] of K.spots) low = Math.min(low, on(bone, p).y - rad * s); else low = g; r.position.y += (g - low) * num(P.fit[0]) + P.air[0] * s; r.updateMatrixWorld(true); return R; }
  function play(R, id, t, o = {}) { const P = pose(kindOf(R), id, t, o); solve(R, P, o); return P; }

  // ---------------- a chain of movements ----------------
  // list: [id, { for: seconds, to: [x, z], face: angle, rate, mix: seconds of the soft joint, over, ... }]. to = go there in a straight line (walk, run, sneak ...); the time follows from the speed
  function track(R, list, at = {}) { const kind = kindOf(R), S = []; let x = at.x || 0, z = at.z || 0, ry = at.ry || 0, t = 0; const near = a => a - Math.round(a / TAU) * TAU;
    for (const [id, o = {}] of list) { const m = get(kind, id), k = (o.rate || 1), s = { id, o, t0: t, x, z, ry0: ry, ry, mix: o.mix ?? .3 }, sc = R.root.scale.x; if (o.to) { const dx = o.to[0] - x, dz = o.to[1] - z, far = Math.hypot(dx, dz), v = (o.speed || m.speed || 1.2) * k * sc; s.ry = ry + near(Math.atan2(dx, dz) + (m.speed < 0 ? Math.PI : 0) - ry); s.dur = o.for ?? far / Math.abs(v); s.to = o.to; } else { if (o.face !== undefined) s.ry = ry + near(o.face - ry); s.dur = o.for ?? m.len / k; }
      S.push(s); t += s.dur; if (o.to) { [x, z] = o.to; ry = s.ry; } else { const e = pose(kind, id, s.dur, o).move, c = Math.cos(s.ry), q = Math.sin(s.ry); x += (e[0] * c + e[1] * q) * sc; z += (e[1] * c - e[0] * q) * sc; ry = s.ry + e[2]; } }
    const place = (s, u, P) => { if (s.to) { const w = num(u / s.dur); return { x: s.x + (s.to[0] - s.x) * w, z: s.z + (s.to[1] - s.z) * w, ry: lerp(s.ry0, s.ry, ease(u / Math.max(.01, Math.min(.45, s.dur)))) }; } const y = lerp(s.ry0, s.ry, ease(u / .4)), c = Math.cos(s.ry), q = Math.sin(s.ry), k = R.root.scale.x; return { x: s.x + (P.move[0] * c + P.move[1] * q) * k, z: s.z + (P.move[1] * c - P.move[0] * q) * k, ry: y + P.move[2] }; };
    return { dur: t, parts: S.map(s => ({ id: s.id, start: s.t0, end: s.t0 + s.dur })), end: { x, z, ry },
      // place(T) = { id, u, x, z, ry }: where he is, without posing, for a camera that follows
      place(T) { let i = 0; while (i < S.length - 1 && T >= S[i + 1].t0) i++; const s = S[i], u = Math.max(0, T - s.t0); return { id: s.id, u, ...place(s, u, pose(kind, s.id, u, s.o)) }; },
      pose(T) { let i = 0; while (i < S.length - 1 && T >= S[i + 1].t0) i++; const s = S[i], u = Math.max(0, T - s.t0); let P = pose(kind, s.id, u, s.o), A = place(s, u, P); const w = ease(u / s.mix); if (i && w < 1) { const p = S[i - 1], B = pose(kind, p.id, p.dur + (get(kind, p.id).loop ? u : 0), p.o); P = mix(B, P, w); } P = { ...P, move: [0, 0, 0] }; solve(R, P, { ...A, y: at.y }); return { id: s.id, u, ...A }; } }; }

  // ---------------- things on the body ----------------
  const wear = (R, hat, p = [0, 1.838, -.012]) => { R.root.updateMatrixWorld(true); R.b.head.getWorldQuaternion(hat.root.quaternion); hat.root.position.copy(R.carry('head', p)); hat.root.scale.copy(R.root.scale); };
  // side 'L' | 'R': object follows that hand (origin of the object = in the palm); 'both': object between the two hands, upright, turned like the character. off = shift in metres, rot = extra turn
  // obj = an Object3D, an asset of the pack or another rig. An asset with sockets.handGrip is held at that point; things that are read or hang (letter, map, book, lantern, bag) stay upright by themselves
  function hold(R, side, obj, off = [0, 0, 0], rot = [0, 0, 0]) { const grip = obj.sockets?.handGrip, G = obj.group; obj = obj.group || obj.root || obj; R.root.updateMatrixWorld(true); const yaw = () => new THREE.Euler().setFromQuaternion(R.b.chest.getWorldQuaternion(new Quat()), 'YXZ').y;
    if (grip) { const E0 = new Quat().setFromEuler(new THREE.Euler(...rot, 'YXZ')), P0 = n => R.carry('hand' + n, R.G[n].H.map((v, i) => v + R.G[n].inn[i] * .035)), at = side === 'both' ? P0('L').add(P0('R')).multiplyScalar(.5) : P0(side), q = new Quat(); if (side === 'both' || grip.userData.upright) q.setFromEuler(new THREE.Euler(0, yaw(), 0)); else { R.b['hand' + side].getWorldQuaternion(q); q.multiply(new Quat().setFromUnitVectors(new V3(0, 1, 0), new V3(...R.G[side].d).negate())); } q.multiply(E0); at.add(new V3(...off).applyQuaternion(q));
      G.position.set(0, 0, 0); G.quaternion.identity(); const up = G.parent; let g = grip; const M = new THREE.Matrix4(); while (g && g !== G) { g.updateMatrix(); M.premultiply(g.matrix); g = g.parent; } M.scale(new V3(1, 1, 1)); const W = new THREE.Matrix4().compose(at, q, new V3(1, 1, 1)).multiply(M.invert()); if (up) { up.updateWorldMatrix(true, false); W.premultiply(up.matrixWorld.clone().invert()); } W.decompose(G.position, G.quaternion, new V3()); return; } const E = new Quat().setFromEuler(new THREE.Euler(...rot, 'YXZ')), palm = n => R.carry('hand' + n, R.G[n].H.map((v, i) => v + R.G[n].inn[i] * .035)); if (side === 'both') { const q = R.b.chest.getWorldQuaternion(new Quat()), y = new THREE.Euler().setFromQuaternion(q, 'YXZ').y; obj.quaternion.setFromEuler(new THREE.Euler(0, y, 0)).multiply(E); obj.position.copy(palm('L').add(palm('R')).multiplyScalar(.5)).add(new V3(...off).applyQuaternion(obj.quaternion)); } else { R.b['hand' + side].getWorldQuaternion(obj.quaternion); const y = new V3(...R.G[side].d).negate(), t = new Quat().setFromUnitVectors(new V3(0, 1, 0), y); obj.quaternion.multiply(t).multiply(E); obj.position.copy(palm(side)).add(new V3(...off).applyQuaternion(obj.quaternion)); } }

  // ---------------- places on the assets ----------------
  // where to stand for a seat or a bed: Motion.play(man, 'sit-chair', t, Motion.seat(chair)); Motion.play(man, 'lie-down', t, Motion.lie(bed)). name = another socket (seatLeft, seatRight, edge)
  const spot = s => { s.updateWorldMatrix(true, false); const p = new V3().setFromMatrixPosition(s.matrixWorld), y = new THREE.Euler().setFromRotationMatrix(s.matrixWorld, 'YXZ').y; return { p, y }; };
  const seat = (asset, name = 'seatAnchor') => { const { p, y } = spot(asset.sockets[name]), low = asset.sockets.feet ? spot(asset.sockets.feet).p.y : new V3().setFromMatrixPosition(asset.group.matrixWorld).y; return { x: p.x + Math.sin(y) * .36, z: p.z + Math.cos(y) * .36, ry: y, y: low, seat: p.y - low }; };
  const lie = (asset, name = 'lie') => { const { p, y } = spot(asset.sockets[name]); return { x: p.x, z: p.z, ry: y, y: p.y }; };

  // ---------------- steps ----------------
  // One foot in a step cycle. c = cycle (whole number = this foot lands), q: L = metres per cycle, st = share of the cycle on the ground, lift, heel (toes up at landing), push (heel up at leaving), fwd = share of the step in front of the body
  function foot(c, q) { c = frac(c); const way = q.L * q.st, a = way * (q.fwd ?? .46), b = a - way, heel = q.heel ?? .28, push = q.push ?? .75; if (c < q.st) { const k = c / q.st; return { z: a - way * k, y: 0, p: k < .16 ? -heel * (1 - k / .16) : k > .62 ? push * ease((k - .62) / .38) : 0 }; } const k = (c - q.st) / (1 - q.st), m = -q.L * (1 - q.st) * .7, k2 = k * k, k3 = k2 * k; return { z: (2 * k3 - 3 * k2 + 1) * b + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * a + (k3 - k2) * m, y: (q.lift ?? .07) * Math.sin(Math.PI * Math.pow(k, q.early ?? .8)), p: lerp(push, -heel, ease(k * 1.15)) }; }
  // Whole body in a step cycle; every kind of walking and running is a set of numbers for this. v = metres per second
  function stride(t, q) { const L = q.L ?? 1.32, st = q.st ?? .6, v = q.v ?? 1.25, c = v * t / L + (q.start || 0), A = TAU * c, W = q.wide ?? .1, F = { ...q, L, st }, l = foot(c, F), r = foot(c + .5, { ...F, ...(q.right || {}) }), mid = A - Math.PI * st, sw = Math.cos(A), arm = q.arm ?? .2, el = q.elbow ?? 0, hx = q.handX ?? .285, hand = s => { const z = -s * sw * arm, f = Math.max(0, z), b = Math.max(0, -z); return [s * (hx - f * .28 + b * el * .1), lerp(.935, 1.17, el) + f * (.22 + el * .55) + b * (.22 - el * .5), .05 + el * .13 + f - b * (1 - el * .35), 0]; };
    return { hip: [(q.sway ?? .022) * Math.sin(mid + Math.PI / 2), -(q.drop ?? .05) + (q.bob ?? .018) * Math.cos(2 * mid), 0], rot: [(q.lean ?? .03) * .5, -(q.twist ?? .1) * sw, -(q.roll ?? .02) * Math.sin(mid + Math.PI / 2)], spine: [(q.lean ?? .03) * .5, (q.twist ?? .1) * sw * .8, 0], chest: [q.hunch ?? 0, (q.twist ?? .1) * sw * 1.1, (q.roll ?? .02) * Math.sin(mid + Math.PI / 2)], head: [-(q.lean ?? .03) * .8 - (q.hunch ?? 0) * .6, -(q.twist ?? .1) * sw * .8, 0], hL: hand(1), hR: hand(-1), e: [.35, -.15 - el * .55, -1], fL: [W, l.y, l.z, 1], fR: [-W, r.y, r.z, 1], t: [0, q.out ?? .1, 0], tL: [l.p, q.out ?? .1, 0], tR: [r.p, -(q.out ?? .1), 0], grip: q.grip ?? .3, fit: [0], move: [0, v * t, 0] }; }
  return { define, pose, solve, play, track, wear, hold, seat, lie, stride, foot, mix, curve, ease, frac, num, KIND, DB, get,
    list: (kind = 'man') => Object.values(DB[kind]).map(m => ({ id: m.id, group: m.group, title: m.title, loop: !!m.loop, seconds: +(m.len || 0).toFixed(2), ...(m.speed ? { speed: m.speed } : {}), ...(m.needs ? { needs: m.needs } : {}), ...(m.use ? { use: m.use } : {}) })) };
})();
