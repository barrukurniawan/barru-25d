// sockets3d.js - fixed points on a person or a thing. A thing hangs on a point as a child, so it goes along with every movement; no film writes world coordinates for a gun, a flash or a holster.
//   every person   man.sockets.rightHandGrip, leftHandGrip, holster (right thigh, moves with the leg)
//   every gun      gun.sockets.grip, frame (trigger guard, for a spin round the finger), muzzleTip (end of the barrel, z = the way of the bullet)
//   man.mount('rightHandGrip', gun, { s: 1, by: 'grip', turn: [x, y, z], shift: [x, y, z] })   after the pose of the man
//   man.mount('holster', gun)            a gun nobody uses belongs here, never loose at the leg
//   Rig.handOver(gun, giver, taker, t, t0, t1, { s, from, to })   the gun changes its parent half way; before t0 it is with the giver, after t1 with the taker
//   rig.socketAt('muzzleTip') = { p, dir, up } in the world;  gun.free() = back to the world
// Frame of a socket: z = where the barrel looks, y = upper side of the gun.
Object.assign(Rig.prototype, {
  socket(name, bone, p, o = {}) {
    const j = this.def[bone][1], s = new THREE.Object3D(), z = v3(o.z || [0, 0, 1]).normalize(), y = v3(o.y || [0, 1, 0]), x = y.clone().cross(z).normalize(); s.name = name; s.isSocket = true; s.position.set(p[0] - j[0], p[1] - j[1], p[2] - j[2]); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
    this.sockets ||= {}; this.sockets[name]?.removeFromParent(); this.b[bone].add(s); return this.sockets[name] = s;
  },
  socketAt(name) { const s = this.sockets?.[name]; if (!s) throw Error(`socket "${name}": ${Object.keys(this.sockets || {}).join(', ') || 'none on this rig'}`); this.sync(); const q = s.getWorldQuaternion(new Quat()); return { p: new V3().setFromMatrixPosition(s.matrixWorld), dir: new V3(0, 0, 1).applyQuaternion(q), up: new V3(0, 1, 0).applyQuaternion(q), q }; },
  // where the point `by` of a thing lies inside the thing
  inside(by) { const s = this.sockets?.[by]; if (!s) return new THREE.Matrix4(); let g = s; const M = new THREE.Matrix4(); while (g && g !== this.root) { g.updateMatrix(); M.premultiply(g.matrix); g = g.parent; } return M; },
  mount(name, thing, o = {}) {
    const s = this.sockets?.[name]; if (!s) throw Error(`mount "${name}": ${Object.keys(this.sockets || {}).join(', ') || 'no sockets on this rig'}`); if (this.flat && this.hand && thing.solid && thing.grip && name.endsWith('HandGrip') && !(o.by || o.q || o.turn || o.shift)) return this.grasp(name[0] === 'l' ? 'L' : 'R', thing.grip, thing, o); this.sync(); const r = thing.root, size = thing.size = o.s ?? thing.size ?? r.scale.x, k = size / s.getWorldScale(new V3()).x, M = thing.inside(o.by || 'grip'), p = new V3(), q = new Quat(); M.decompose(p, q, new V3());
    if (r.parent !== s) s.add(r); const e = o.q ? o.q.clone() : new Quat().setFromEuler(new THREE.Euler(...(o.turn || [0, 0, 0]), 'YXZ')); r.quaternion.copy(e.multiply(q.invert())); r.scale.setScalar(k); r.position.copy(p.multiplyScalar(-k).applyQuaternion(r.quaternion)); if (o.shift) r.position.add(v3(o.shift).multiplyScalar(k / size)); thing.on = o.on ?? true; thing.sync(); return thing;
  },
  free() { const r = this.root; if (r.parent && r.parent.isSocket) { r.removeFromParent(); if (this.size) r.scale.setScalar(this.size); } return this; },
  // name of the person's point the thing hangs on, or null when it is loose in the world
  heldAt() { const p = this.root.parent; return p && p.isSocket ? p.name : null; },
});
Rig.handOver = function (gun, A, B, t, t0, t1, o = {}) {
  const from = o.from || 'rightHandGrip', to = o.to || 'rightHandGrip', put = { s: o.s }; if (t <= t0) return A.mount(from, gun, { ...put, ...o.a }); if (t >= t1) return B.mount(to, gun, { ...put, ...o.b });
  const r = gun.root, take = () => { r.updateWorldMatrix(true, false); const p = new V3(), q = new Quat(), s = new V3(); r.matrixWorld.decompose(p, q, s); return { p, q, s }; }; const late = t > (t0 + t1) / 2, other = (late ? A.mount(from, gun, { ...put, ...o.a }) : B.mount(to, gun, { ...put, ...o.b }), take()), own = (late ? B.mount(to, gun, { ...put, ...o.b }) : A.mount(from, gun, { ...put, ...o.a }), take()), k = smooth((t - t0) / (t1 - t0)), u = late ? 1 - k : k;
  own.p.lerp(other.p, u); own.q.slerp(other.q, u); new THREE.Matrix4().compose(own.p, own.q, own.s).premultiply(r.parent.matrixWorld.clone().invert()).decompose(r.position, r.quaternion, r.scale); gun.sync(); return gun;
};

// ---------- drawn people (rig.flat): how a hand sits on a thing ----------
// A thing with thing.solid (its shape) and thing.grip (name in GRIPS) is held this way by every plain mount('rightHandGrip', thing). GRIPS is written once, for the RIGHT hand, in the own frame of the thing (x = its left side, y = up, z = where it looks); the left hand is the mirror picture. So thumb and index finger can never land on the wrong side.
//   d = where the fingers point, palm = where the palm looks, o = a point of the thing that lies at p = [along the fingers, toward the index finger, out of the palm] of the hand (metres of a normal hand)
//   shape = one of HANDS; the fingers in `close` bend joint by joint until they touch thing.solid; tip = place of the thumb on the thing, nail = where its nail looks (frame of the thing), hint = side to which the thumb bows (hand frame)
//   m.graspWay(n, grip, z, y) = { dir, palm, wrist(O) } for a thing that looks along z   m.grasp(n, grip, thing) after the pose: hangs it into the hand   m.clasp(n, grip, thing, otherHand) = second hand on it
const gripAxes = (turn, down) => { const c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(down), b = -Math.sin(down); return { d: [-s, c * b, c * a], palm: [c, s * b, s * a] }; };
const flatOn = lean => ({ d: [-Math.sin(lean), Math.cos(lean), 0], palm: [0, 0, 1] });
const GRIPS = {
  pistol: { ...gripAxes(.25, .12), o: [0, -.005, -.0205], p: [.052, .001, .031], shape: 'pistol', close: [1, 2, 3], tip: [.0205, .030, .004], nail: [1, .25, 0], hint: [-.6, .5, .4] },
  support: { ...gripAxes(.12, .55), o: [0, -.005, -.0205], p: [.060, .004, .052], shape: 'support', close: [0, 1, 2, 3], tip: [-.036, .034, .0], nail: [-1, .25, 0], hint: [-.3, .8, -.3] },
  photo: { ...flatOn(.8), o: [0, -.012, -.0065], p: [.068, 0, .0235], shape: 'phone', close: [0, 1, 2, 3], tip: [.010, .012, .0085], nail: [.35, 0, 1], hint: [-.7, .1, .7] },
  phone: { ...flatOn(1.2), o: [0, -.010, -.0065], p: [.078, 0, .0235], shape: 'phone', close: [0, 1, 2, 3], tip: [.010, .010, .0085], nail: [.35, 0, 1], hint: [-.7, .1, .7] },
  ear: { ...flatOn(1.15), o: [0, -.012, -.0065], p: [.076, 0, .0235], shape: 'phone', close: [0, 1, 2, 3], tip: [.018, .004, .0085], nail: [.35, 0, 1], hint: [-.7, .1, .7] },
  over: { d: [0, 0, 1], palm: [1, 0, 0], o: [0, 0, 0], p: [0, 0, 0], shape: 'over', close: [0, 1, 2, 3] },
  stick: { d: [0, Math.sin(.3), Math.cos(.3)], palm: [1, 0, 0], o: [0, -.004, 0], p: [.070, 0, .032], shape: 'stick', close: [0, 1, 2, 3], hint: [-.5, .3, .6] },
};
const gripOf = (n, grip) => { const g = typeof grip === 'string' ? GRIPS[grip] : grip; if (!g) throw Error(`grip "${grip}": ${Object.keys(GRIPS).join(', ')}`); const m = v => v && (n === 'L' ? [-v[0], v[1], v[2]] : v), d = v3(m(g.d)).normalize(), palm = v3(m(g.palm)); palm.addScaledVector(d, -palm.dot(d)).normalize(); return { ...g, d, palm, sp: d.clone().cross(palm).multiplyScalar(n === 'L' ? -1 : 1), o: v3(m(g.o)), tip: g.tip && m(g.tip), nail: g.nail && m(g.nail) }; };
Object.assign(Rig.prototype, {
  graspWay(n, grip, z, y = [0, 1, 0], thing) { const g = gripOf(n, grip), Z = v3(z).normalize(), X = v3(y).cross(Z).normalize(), Y = Z.clone().cross(X), W = v => X.clone().multiplyScalar(v.x).addScaledVector(Y, v.y).addScaledVector(Z, v.z), k = (this.G[n].k || 1) * this.root.scale.x, dir = W(g.d), palm = W(g.palm), sp = W(g.sp); return { dir, palm, wrist: O => v3(O).clone().addScaledVector(dir, -g.p[0] * k).addScaledVector(sp, -g.p[1] * k).addScaledVector(palm, -g.p[2] * k) }; },
  grasp(n, grip, thing, o = {}) { const g = gripOf(n, grip), k = (this.G[n].k || 1) * this.root.scale.x, q = n === 'L' ? -1 : 1, size = thing.size = o.s ?? thing.size ?? thing.root.scale.x, x = g.palm.clone().multiplyScalar(q), Q = new Quat().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, g.sp, g.d)).invert(), O = g.o.clone().multiplyScalar(-size).applyQuaternion(Q);
    this.mount(n === 'L' ? 'leftHandGrip' : 'rightHandGrip', thing, { by: 'model', q: Q, shift: [q * (g.p[2] - .0335) * k + O.x, g.p[1] * k + O.y, (g.p[0] - .088) * k + O.z], s: size }); this.clasp(n, grip, thing); return thing; },
  clasp(n, grip, thing, other) { const g = gripOf(n, grip), G = this.G[n], k = (G.k || 1) * this.root.scale.x, H = HAND2D, X = HANDS[g.shape], c = X.c.map(v => [...v]), t = X.t; this.sync(); const at = (a, b, e) => this.carry('hand' + n, G.p(a, b, e)), O = at(0, 0, 0), D = at(1, 0, 0).sub(O), B = at(0, 1, 0).sub(O), I = at(0, 0, 1).sub(O), inv = thing && thing.root.matrixWorld.clone().invert(), size = thing && thing.root.getWorldScale(new V3()).x, ball = [];
    if (other) { const o = this.G[other]; for (let i = 0; i < 4; i++) { const [a, m, e, j] = o.F[i], P = [this.carry('f' + other + i, a), this.carry('g' + other + i, m), this.carry('k' + other + i, j), this.carry('k' + other + i, e)]; for (let s = 0; s < 3; s++) ball.push([P[s], P[s + 1], (.0118 - s * .0012) * k]); } for (const b of [.022, .004, -.016]) ball.push([this.carry('hand' + other, o.p(.012, b * .7, 0)), this.carry('hand' + other, o.p(.076, b, 0)), .0155 * k]); }
    const v = new V3(), f = (a, b, e) => { v.copy(O).addScaledVector(D, a).addScaledVector(B, b).addScaledVector(I, e); let d = 9; for (const [p, q, r] of ball) { const l = q.clone().sub(p), u = clamp(v.clone().sub(p).dot(l) / l.lengthSq(), 0, 1); d = Math.min(d, p.clone().addScaledVector(l, u).distanceTo(v) - r); } if (!thing) return d / k; v.applyMatrix4(inv); return Math.min(d, thing.solid ? thing.solid(v.x, v.y, v.z) * size : 9) / k; };
    if (other || thing.solid) for (const i of g.close || []) { let a = H.a[i], e = H.c[i], w = 0; const b = H.b[i] * .95, L = [H.l1[i], H.l2[i], H.l3[i]], r = [.0112, .0100, .0086], rest = [.075, .105, .12], lo = [-.30, .10, .05], hi = [1.45, 1.80, 1.05]; for (let j = 0; j < 3; j++) { let q = lo[j]; const top = j === 2 ? Math.min(hi[2], .15 + .62 * c[i][1]) : hi[j], hit = x => { const y = w + rest[j] + x; for (const u of [.4, .7, 1]) if (f(a + Math.cos(y) * L[j] * u, b, e + Math.sin(y) * L[j] * u) < r[j] * H.r[i] - .0016) return true; return false; }; while (q < top && !hit(q + .04)) q += .04; c[i][j] = q; w += rest[j] + q; a += Math.cos(w) * L[j]; e += Math.sin(w) * L[j]; } }
    let T = t, N = X.n; if (g.nail) { const w = v3(g.nail).transformDirection(thing.root.matrixWorld); N = [w.dot(D), w.dot(B), w.dot(I)].map(v => v / k); } if (g.tip) { const p = thing.root.localToWorld(v3(g.tip)).sub(O), K = k * k, tip = new V3(p.dot(D) / K, p.dot(B) / K, p.dot(I) / K), A = new V3(.033, .029, .011), l1 = Math.hypot(.033, .019, .0095), l2 = Math.hypot(.0285, .008, .004), u = tip.clone().sub(A), l = clamp(u.length(), .02, (l1 + l2) * .995); u.normalize(); const x = (l1 * l1 + l * l - l2 * l2) / (2 * l), h = v3(g.hint || [-1, 0, 0]); h.addScaledVector(u, -h.dot(u)).normalize(); const J = A.clone().addScaledVector(u, x).addScaledVector(h, Math.sqrt(Math.max(0, l1 * l1 - x * x))); T = [J.clone().sub(A).toArray(), A.clone().addScaledVector(u, l).sub(J).toArray()]; }
    this.hand(n, { c, s: X.s, t: T, n: N }); this.sync(); return { c, t: T }; },
});
