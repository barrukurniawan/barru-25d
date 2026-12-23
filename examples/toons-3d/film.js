// Six unique people from engine/toons3d.js: every one has its own outline. All together, one shot each with a movement that fits, together again.
const INK = '#141014', CUT = [0, 3, 5.6, 8.2, 10.6, 13.2, 15.8, 18, 21], DURATION = CUT[8]; let P, WHO, ALL, S = {};
async function build() {
  P = Pack3; World3.init({ theme: 'sunset', shadowReach: 7 }); WHO = Object.fromEntries(['pandai-besi', 'petani-jangkung', 'koki-bulat', 'bocah', 'nona-gaun', 'ibu-kerudung'].map(id => [id, toon3d(id)])); ALL = Object.values(WHO); for (const m of ALL) World3.add(m);
  let set = 'field'; const put = (a, x, z, ry = 0, s = 1) => { World3.add(a, { set, x, z, ry, s }); return a; };
  World3.floor('grass', { set, alt: 'grassAlt' }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 40 }), 3), { set, z: -10 }); World3.add(P.tileAlongX(P.createMountainsRidgeFar(), 3), { set }); World3.add(P.tileAlongX(P.createHillsRollingMid({ seed: 4 }), 3), { set }); put(P.createHouseMedievalCottage({ doorOpen: .4 }), -5.6, -10, .3); put(P.createTreeOak({ seed: 5 }), 5.4, -10, 0, 1.1); put(P.createBushRound({ seed: 2 }), 3.8, -4);
  set = 'room'; World3.floor('grass', { set }); S.room = World3.solid(put(P.createInteriorRoomShell({ bays: ['plain', 'window', 'plain'], left: ['window', 'window'], curtains: true, rug: true })));
  S.chair = put(P.createFurnitureChairWooden({}), 0, .2, .35);
  set = 'wood'; World3.floor('grass', { set, alt: 'grassAlt' }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 40 }), 3), { set, z: -10 }); [[-2.7, -3.4, 1.1], [2.5, -4.6, 1.15], [-4.4, -6.5, 1.25], [4.2, -8, 1.25], [-2.2, -11, 1.2], [1.6, -14, 1.3], [6.2, -11, 1.3], [-7, -11, 1.3], [-.6, -20, 1.4]].forEach(([x, z, s], i) => put(i % 3 === 1 ? P.createTreeOak({ seed: i + 2 }) : P.createTreePine({ seed: i + 1 }), x, z, i, s));
}
// same moods, but the side towards the camera stays bright enough to read the faces
const FACES = Object.fromEntries(['sunset-back', 'window-rays', 'forest-rays'].map(n => [n, { ...MOODS[n], shade: '#B4ABBA', dim: MOODS[n].dim.map(v => Math.min(1, v + .3)), ...(n === 'sunset-back' && { key: [.6, .5, .7], lit: [1.0, .88, .74], bloom: .7 }) }]));
const SHOT = [
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [-1.8, 1.4, 8.9], at: [0, 1.1, 0], fov: 33 }], [3, { pos: [.9, 1.6, 8.3], at: [.02, 1.14, 0], fov: 33 }]] },
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [1.5, .5, 4.3], at: [0, 1.0, 0], fov: 37 }], [2.6, { pos: [.6, .8, 3.7], at: [0, 1.3, 0], fov: 34 }]] },
  { set: 'wood', mood: 'forest-rays', cam: [[0, { pos: [1.3, 1.4, 4.9], at: [0, 1.15, -.6], fov: 34 }], [2.6, { pos: [.6, 1.7, 4.7], at: [-.1, 1.5, .9], fov: 32 }]] },
  { set: 'room', mood: 'window-rays', cam: [[0, { pos: [1.3, 1.05, 3.3], at: [0, .86, 0], fov: 33 }], [2.4, { pos: [-.2, 1.15, 2.9], at: [0, .98, 0], fov: 31 }]] },
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [.2, .7, 4.0], at: [-.55, .6, 0], fov: 28 }], [1.3, { pos: [.4, .75, 3.0], at: [.08, .68, 0], fov: 28 }], [2.6, { pos: [.1, .8, 2.7], at: [0, .74, 0], fov: 28 }]] },
  { set: 'room', mood: 'window-rays', cam: [[0, { pos: [-.9, 1.1, 4.0], at: [0, .85, 0], fov: 31 }], [2.6, { pos: [.5, 1.2, 3.6], at: [0, .92, 0], fov: 31 }]] },
  { set: 'room', mood: 'window-rays', cam: [[0, { pos: [2.3, 1.2, 3.9], at: [.05, .74, .1], fov: 30 }], [2.2, { pos: [1.5, 1.25, 3.3], at: [.08, .82, .1], fov: 28 }]] },
  { set: 'field', mood: 'sunset-back', cam: [[0, { pos: [.9, 1.6, 8.6], at: [-.04, 1.24, 0], fov: 33 }], [3, { pos: [-.7, 1.4, 9.2], at: [-.04, 1.2, 0], fov: 33 }]] },
];
const PLACE = { 'pandai-besi': [-1.0, -.7, .12], 'petani-jangkung': [-.12, -1.3, 0], 'nona-gaun': [.66, -.5, -.06], 'ibu-kerudung': [1.12, .15, -.14], 'koki-bulat': [-.68, .85, .1], bocah: [.14, 1.05, 0] };
const laughs = (m, u) => m.mouth(['grin', 'open'][Math.floor(u * 9) % 2]);
function act(i, u) {
  const at = (x, z, ry = 0) => ({ x, z, ry }), [giant, farmer, cook, boy, lady, mother] = ALL, solo = [null, giant, farmer, cook, boy, lady, mother][i];
  ALL.forEach((m, k) => { m.on = !solo || m === solo; m.brows(0); m.mouth('rest'); m.look(0, 0); m.blink(Math.max(0, 1 - Math.abs((u + k * .47 + .9) % 2.6 - .1) / .08)); });
  if (i === 0) { const D = { 'pandai-besi': 'hands-on-hips', 'petani-jangkung': 'nod', 'koki-bulat': 'clap', bocah: 'cheer', 'nona-gaun': 'idle', 'ibu-kerudung': 'idle' }; ALL.forEach((m, k) => { const id = Object.keys(WHO)[k]; Motion.play(m, D[id], u + k * .3, at(...PLACE[id])); m.mouth(id === 'bocah' || id === 'koki-bulat' ? 'grin' : 'smile'); }); }
  if (i === 1) { S.giant.pose(u); u < 1.1 ? giant.mouth('smile') : laughs(giant, u); giant.brows(u < 1.1 ? 0 : .5); }
  if (i === 2) { Motion.play(farmer, 'walk', u, at(0, -1.4, .1)); farmer.look(.1, 0); farmer.mouth('smile'); }
  if (i === 3) { Motion.play(cook, 'talk', u, at(0, 0, .15)); cook.talk(u); cook.brows(.4 + .4 * Math.sin(u * 4)); }
  if (i === 4) { S.boy.pose(u); boy.mouth(u > 1.1 ? 'open' : 'grin'); boy.brows(.6); }
  if (i === 5) { S.lady.pose(u); lady.mouth('smile'); }
  if (i === 6) { Motion.play(mother, 'sit-chair', 3, Motion.seat(S.chair)); mother.talk(u, 5); mother.brows(.3 + .3 * Math.sin(u * 3)); mother.look(.12, 0); }
  if (i === 7) ALL.forEach((m, k) => { const id = Object.keys(WHO)[k]; Motion.play(m, 'wave', u + k * .13, at(...PLACE[id])); m.mouth(k % 2 ? 'smile' : 'grin'); });
}
function drawFrame(t) {
  if (!S.boy) { S.giant = Motion.track(WHO['pandai-besi'], [['hands-on-hips', { for: 1.1 }], ['laugh', { for: 3 }]], { x: 0, z: 0, ry: .25 }); S.boy = Motion.track(WHO.bocah, [['run', { to: [0, 0] }], ['cheer', { face: .05, for: 3 }]], { x: -1.25, z: 0, ry: Math.PI / 2 }); S.lady = Motion.track(WHO['nona-gaun'], [['spin', {}], ['bow', {}]], { x: 0, z: 0, ry: -.05 }); }
  let i = 7; while (i && t < CUT[i] - 1e-6) i--; const s = SHOT[i], path = camKeys(s.cam); World3.show(s.set); S.chair.group.visible = i === 6; World3.mood(FACES[s.mood], { at: [0, 0, 0], shadowReach: s.set === 'room' ? 5 : 8, t0: CUT[i] });
  World3.frame(t, tt => path(tt - CUT[i]), { samples: 2, bg: 9, fg: 12, pre: tt => act(i, tt - CUT[i]) });
}
