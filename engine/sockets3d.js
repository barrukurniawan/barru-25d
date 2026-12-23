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
    const s = this.sockets?.[name]; if (!s) throw Error(`mount "${name}": ${Object.keys(this.sockets || {}).join(', ') || 'no sockets on this rig'}`); this.sync(); const r = thing.root, size = thing.size = o.s ?? thing.size ?? r.scale.x, k = size / s.getWorldScale(new V3()).x, M = thing.inside(o.by || 'grip'), p = new V3(), q = new Quat(); M.decompose(p, q, new V3());
    if (r.parent !== s) s.add(r); const e = new Quat().setFromEuler(new THREE.Euler(...(o.turn || [0, 0, 0]), 'YXZ')); r.quaternion.copy(e.multiply(q.invert())); r.scale.setScalar(k); r.position.copy(p.multiplyScalar(-k).applyQuaternion(r.quaternion)); if (o.shift) r.position.add(v3(o.shift).multiplyScalar(k / size)); thing.on = o.on ?? true; thing.sync(); return thing;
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
