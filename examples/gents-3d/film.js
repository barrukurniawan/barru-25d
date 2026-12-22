// Three people in suits from engine/people3d.js: together, then one shot each (face, talking lips, body from the side), together again.
const INK = '#141014', CUT = [0, 3.2, 6.6, 9.8, 13.2, 16], DURATION = CUT[5], IDS = ['pria-jas-muda', 'pria-jas-kurus', 'pria-jas-peci']; let P, A, B, C, ALL, S = {};
async function build() {
  // palms together in front of the chest: a greeting that is only used in this film
  Motion.define('man', 'greet-palms', { group: 'umum', title: 'menyapa, telapak tangan bertemu', keys: [[0, null], [.55, { h: [.052, 1.27, .285], e: [1, -.75, -.1], d: [0, .86, .5, -1, 0, 0], grip: .06, head: [.05, 0, 0] }], [1.5, { h: [.06, 1.29, .275], e: [1, -.75, -.1], d: [0, .9, .42, -1, 0, 0], grip: .1, head: [.0, .06, .05] }]] });
  P = Pack3; World3.init({ theme: 'sunset', shadowReach: 7 }); ALL = [A, B, C] = IDS.map(id => gent3d(id)); for (const m of ALL) World3.add(m);
  let set; const put = (a, x = 0, z = 0, ry = 0, s = 1) => { World3.add(a, { set, x, z, ry, s }); return a; };
  set = 'field'; World3.floor('grass', { set, alt: 'grassAlt' }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 40 }), 3), { set, z: -10 }); World3.add(P.tileAlongX(P.createMountainsRidgeFar(), 3), { set }); World3.add(P.tileAlongX(P.createHillsRollingMid({ seed: 4 }), 3), { set }); put(P.createTreeOak({ seed: 5 }), -4.6, -9, 0, 1.1); put(P.createBushRound({ seed: 2 }), 3.6, -4);
  set = 'room'; World3.floor('grass', { set }); S.room = World3.solid(put(P.createInteriorRoomShell({ bays: ['plain', 'window', 'plain'], left: ['window', 'window'], curtains: true, rug: true })));
  set = 'wood'; World3.floor('grass', { set, alt: 'grassAlt' }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 40 }), 3), { set, z: -10 }); [[-2.7, -3.4, 1.1], [2.5, -4.6, 1.15], [-4.4, -6.5, 1.25], [4.2, -8, 1.25], [-2.2, -11, 1.2], [1.6, -14, 1.3], [6.2, -11, 1.3], [-7, -11, 1.3], [-.6, -20, 1.4]].forEach(([x, z, s], i) => put(i % 3 === 1 ? P.createTreeOak({ seed: i + 2 }) : P.createTreePine({ seed: i + 1 }), x, z, i, s));
}
// same moods, but the side towards the camera stays bright enough to read the faces
const FACES = Object.fromEntries(['sunset-back', 'window-rays', 'forest-rays'].map(n => [n, { ...MOODS[n], shade: '#B4ABBA', dim: MOODS[n].dim.map(v => Math.min(1, v + .3)), ...(n === 'sunset-back' && { key: [.6, .5, .7], lit: [1.0, .88, .74], bloom: .7 }) }]));
const SHOT = [
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [-1.6, 1.2, 6.4], at: [0, 1.1, 0], fov: 33 }], [3.2, { pos: [.8, 1.4, 6.0], at: [.04, 1.18, 0], fov: 33 }]] },
  { set: 'room', mood: 'window-rays', cam: [[0, { pos: [1.25, 1.66, 1.75], at: [0, 1.56, 0], fov: 30 }], [3.4, { pos: [-.35, 1.68, 1.75], at: [0, 1.6, 0], fov: 27 }]] },
  { set: 'wood', mood: 'forest-rays', cam: [[0, { pos: [1.0, 1.5, 4.6], at: [0, 1.25, -.4], fov: 31 }], [3.2, { pos: [.42, 1.66, 4.25], at: [0, 1.6, 2.15], fov: 28 }]] },
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [2.9, 1.3, .9], at: [0, 1.2, 0], fov: 36 }], [1.7, { pos: [1.75, 1.45, 2.1], at: [0, 1.4, .08], fov: 32 }], [2.4, { pos: [1.15, 1.55, 2.25], at: [0, 1.46, .2], fov: 32 }], [3.4, { pos: [.35, 1.68, 1.95], at: [0, 1.6, 0], fov: 27 }]] },
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [.7, 1.4, 7.2], at: [-.1, 1.26, 0], fov: 33 }], [2.8, { pos: [-.5, 1.2, 7.5], at: [-.12, 1.2, 0], fov: 33 }]] },
];
const laughs = (m, u) => m.mouth(['grin', 'open'][Math.floor(u * 9) % 2]);
function act(i, u) {
  const at = (x, z, ry = 0) => ({ x, z, ry }), blink = (m, o) => m.blink(Math.max(0, 1 - Math.abs((u + o) % 2.3 - .1) / .08)); ALL.forEach((m, k) => { m.on = i === 0 || i === 4 || i === k + 1; m.brows(0); m.mouth('rest'); });
  if (i === 0) { Motion.play(A, 'greet-palms', u, at(-.66, .0, .1)); A.mouth(u > .5 && u < 2.4 ? 'grin' : 'smile'); Motion.play(B, 'nod', u + .2, at(0, -.3, 0)); Motion.play(C, 'idle', u, at(.72, .0, -.1)); C.mouth('smile'); }
  if (i === 1) { Motion.play(A, 'greet-palms', u + .35, at(0, 0, 0)); A.talk(u); A.brows(.5 + .4 * Math.sin(u * 3)); A.look(clamp(.25 - u * .15, -.2, .25), 0); }
  if (i === 2) { Motion.play(B, 'walk', u, at(0, -1.7, 0)); u > 1.2 ? B.talk(u, 6) : B.mouth('rest'); B.look(.12, 0); }
  if (i === 3) { (S.laugh ||= Motion.track(C, [['idle', { for: 1.7 }], ['laugh', { for: 3 }]], at(0, 0, 0))).pose(u); u < 1.7 ? C.talk(u) : laughs(C, u); C.brows(u < 1.7 ? .2 : .8); }
  if (i === 4) { Motion.play(A, 'wave', u + .3, at(-.66, .0, .1)); A.mouth('grin'); Motion.play(B, 'wave', u + .1, at(0, -.3, 0)); B.mouth('smile'); Motion.play(C, 'wave', u, at(.72, .0, -.1)); C.mouth('grin'); }
  if (i !== 3 || u < 1.7) ALL.forEach((m, k) => m.on && blink(m, k * .7 + .9));
}
function drawFrame(t) {
  const i = Math.min(4, CUT.findIndex((c, k) => t < CUT[k + 1] - 1e-6) < 0 ? 4 : CUT.findIndex((c, k) => t < CUT[k + 1] - 1e-6)), s = SHOT[i], path = camKeys(s.cam); World3.show(s.set); World3.mood(FACES[s.mood], { at: [0, 0, 0], shadowReach: s.set === 'room' ? 5 : 8, t0: CUT[i] });
  World3.frame(t, tt => path(tt - CUT[i]), { samples: i === 2 ? 4 : 2, bg: 9, fg: 12, pre: tt => act(i, tt - CUT[i]) });
}
