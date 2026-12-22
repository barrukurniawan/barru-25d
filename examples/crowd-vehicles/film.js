// Crowds and vehicles: a hay cart in a village street, a rowing boat, a sailing ship, soldiers, an angry crowd at night, a car with its lights on.
const INK = '#141014', CUT = [0, 3, 5.6, 8.8, 11.4, 14.2, 17.4], DURATION = CUT[6]; let P, M = {}, S = {};
async function build() {
  P = Pack3; World3.init({ theme: 'sunset', shadowReach: 9 }); let set; const put = (a, x = 0, z = 0, ry = 0, y = 0, s = 1) => { const h = World3.add(a, { set, x, y, z, ry, s }); return Object.assign(a, { h: a.h || h }); }, who = (id, more) => { const m = id.startsWith('pria') ? gent3d(id) : toon3d(id, more); World3.add(m, { set }); return m; };
  // 0 street
  set = 'street'; World3.floor('soil', { set, alt: 'soilAlt' }); World3.add(P.tileAlongX(P.createGroundCobblestone({ depth: 26 }), 5), { set, z: -6 }); World3.add(P.tileAlongX(P.createHillsRollingMid({ seed: 4 }), 3), { set });
  put(P.createHouseMedievalCottage({ doorOpen: .4 }), -6.6, -9, .5); put(P.createHouseMedievalCottage({ seed: 3 }), 6.8, -10.5, -.5); put(P.createHouseMedievalCottage({ seed: 6 }), -7.4, -18, .4); put(P.createHouseMedievalCottage({ seed: 8 }), 7.2, -19, -.4);
  S.cart = put(P.createVehicleWoodenCart({ load: 'hay' })); M.smith = who('pandai-besi');
  World3.add(crowd3d({ who: 'desa', n: 34, area: [-5.4, 4.6, -13, 1.6], keep: [...Array.from({ length: 12 }, (_, i) => [0, 3.4 - i * 1.5, 1.75]), [3.4, -.4, 2.2], [3.2, -3.4, 2], [3.9, -5.6, 2.1], [2.4, -6, 1.9]], face: [0, -2], turn: .35, act: ['idle', 'talk', 'wave', 'clap', 'cross-arms'], seed: 12, detail: 'near' }), { set });
  World3.add(P.tileAlongX(P.createCrowdSilhouetteStrip({ seed: 3 }), 3), { set, z: -23 });
  // 1 river
  set = 'river'; World3.floor('waterBase', { set, alt: 'waterLight' }); World3.add(P.tileAlongX(P.createWaterSurfaceStrip({ depth: 26, swell: .5 }), 5), { set, z: -4 }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 30 }), 3), { set, z: -26, y: .5 });
  [[-7, -13], [-3.4, -15], [.6, -14], [4.6, -13.4], [8.4, -15], [-10.5, -16], [2.6, -19], [-5.6, -20]].forEach(([x, z], i) => put(i % 3 === 1 ? P.createTreeOak({ seed: i + 2 }) : P.createTreePine({ seed: i + 1 }), x, z, i, .4, 1.15)); World3.add(P.tileAlongX(P.createMountainsRidgeFar(), 3), { set });
  S.boat = put(P.createVehicleRowboat({ net: true })); M.farmer = who('petani-jangkung'); M.lady = who('nona-gaun');
  // 2 sea
  set = 'sea'; World3.floor('waterBase', { set, alt: 'waterLight' }); World3.add(P.tileAlongX(P.createWaterSurfaceStrip({ depth: 70, swell: 1 }), 7), { set, z: -10 });
  S.ship = put(P.createVehicleSailingShip()); S.far = put(P.createVehicleSailingShip({ kind: 'pinisi', seed: 4 }), 26, -62, .9); M.captain = who('pria-jas-peci'); M.boy = who('bocah'); M.cook = who('koki-bulat');
  // 3 soldiers
  set = 'army'; World3.floor('grass', { set, alt: 'grassAlt' }); World3.add(P.tileAlongX(P.createGroundGrass({ depth: 40 }), 3), { set, z: -14 }); World3.add(P.tileAlongX(P.createMountainsRidgeFar(), 3), { set }); World3.add(P.tileAlongX(P.createHillsRollingMid({ seed: 2 }), 3), { set });
  World3.add(crowd3d({ who: 'pasukan', rows: [7, 9, 1.05, 1.25], act: 'march', go: { speed: 1.1, angle: 0 }, seed: 3 }), { set, z: -1.6 - 1.1 * CUT[3] }); World3.add(P.tileAlongX(P.createCrowdSilhouetteStrip({ variant: 'pasukan', seed: 2 }), 4), { set, z: -17 });
  // 4 angry crowd
  set = 'mob'; World3.floor('soil', { set, alt: 'soilAlt' }); put(P.createHouseMedievalCottage({ seed: 2 }), 5.4, -13, -.3); put(P.createHouseMedievalCottage({ seed: 5 }), -5.8, -14, .3); put(World3.fireWall(12, 3.6, 2), 0, -11.4);
  World3.add(crowd3d({ who: 'massa', n: 34, area: [-3.4, 3.4, -9, -.2], face: 0, turn: .2, go: { speed: 1.25, angle: 0 }, act: ['walk+angry', 'walk+cheer', 'walk+angry'], seed: 7, detail: 'near' }), { set, z: -1.4 - 1.25 * CUT[4] }); World3.add(P.tileAlongX(P.createCrowdSilhouetteStrip({ variant: 'massa', silhouette: true, seed: 5 }), 3), { set, z: -9.6 });
  // 5 night road
  set = 'road'; World3.floor('grass', { set, alt: 'grassAlt' }); { const g = new THREE.Group(), kit = new P.ToonKit({}), flat = (w, l, x, z, y, slot) => { const q = new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(x, y, z); q.deleteAttribute('uv'); g.add(kit.mesh(q, slot, slot + z, { castShadow: false, paint: slot === 'stoneAlt' ? 'earth' : 'plain' })); }; flat(6.4, 130, .4, -50, .02, 'stoneAlt'); for (let i = 0; i < 20; i++) flat(.14, 1.7, -1.35, 6 - i * 4, .035, 'cloudLight'); World3.add(g, { set, z: 0 }); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put(P[i % 3 ? 'createBushRound' : 'createRockCluster']({ seed: i * 2 + s + 3 }), s * 4.3 + .4 + (i % 2) * .5, 2 - i * 4.6, i, 0, .8); put(P.createRoadSignpost({}), -3.6, -1.2, .3);
  for (const [x, z, k] of [[-6.6, -4, 1], [10.5, -9, 2], [-6, -11, 3], [8, -17, 4], [-5.4, -19, 5], [6.4, -23, 6], [-7, -28, 7]]) put(k % 3 ? P.createTreePine({ seed: k }) : P.createTreeDead({ seed: k }), x, z, k, 0, 1.1);
  S.car = put(P.createVehicleModernCar({ colors: { envAccent: '#EFE4D0' } })); M.driver = who('pria-jas-muda'); M.mother = who('ibu-kerudung');
}
// window-rays and forest-rays fill the air with light, which only works between walls or trees; outside the air stays clear
const OPEN = { street: { ...MOODS['window-rays'], shade: '#B3A6C8', key: [-.5, .62, .4], fog: { color: '#FFDDB4', near: 26, far: 170 }, air: { beams: 0, color: [1, .8, .5], mist: 0, reach: 9, bits: [['dust', 120]] }, bloom: .5 },
  river: { ...MOODS['forest-rays'], shade: '#93AEB4', key: [-.55, .6, .15], fog: { color: '#CFE4C4', near: 26, far: 150 }, air: { ...MOODS['forest-rays'].air, beams: .025, mist: .05 }, bloom: .5 },
  army: { ...MOODS['window-rays'], theme: 'day', shade: '#9AA6CC', key: [-.62, .55, .3], sky: { top: '#5F9FD0', middle: '#A9D3E6', horizon: '#F3F0DA' }, fog: { color: '#D5E4E6', near: 24, far: 190 }, air: { beams: 0, color: [1, .8, .5], mist: 0, reach: 9, bits: [['dust', 160]] }, bloom: .4 } };
const FACES = Object.fromEntries(['sunset-back', 'window-rays', 'forest-rays'].map(n => [n, { ...MOODS[n], shade: '#B4ABBA', dim: MOODS[n].dim.map(v => Math.min(1, v + .3)), ...(n === 'sunset-back' && { key: [.6, .5, .7], lit: [1.0, .88, .74], bloom: .7 }) }]));
const SHOT = [
  { set: 'street', mood: OPEN.street, reach: 9, cam: [[0, { pos: [4.5, 1.25, -2.7], at: [-.2, 1.2, -5.0], fov: 46 }], [3, { pos: [4.9, 1.6, .2], at: [-.2, 1.1, -2.5], fov: 46 }]] },
  { set: 'river', mood: OPEN.river, reach: 7, cam: [[0, { pos: [1.6, .7, 6.4], at: [-.9, 1.05, 0], fov: 41 }], [2.6, { pos: [-.6, 1.4, 6.6], at: [.2, .95, 0], fov: 41 }]] },
  { set: 'sea', mood: FACES['sunset-back'], reach: 22, cam: [[0, { pos: [9, 1.3, 29], at: [.5, 7.2, 0], fov: 42 }], [3.2, { pos: [5, 5.4, 26], at: [2, 6.8, 0], fov: 42 }]] },
  { set: 'army', mood: OPEN.army, reach: 10, cam: [[0, { pos: [1.7, .7, 4.8], at: [0, 1.4, -3], fov: 40 }], [2.6, { pos: [1.2, 2.9, 7.4], at: [0, 1.1, -3], fov: 40 }]] },
  { set: 'mob', mood: { ...MOODS['fire-behind'], dim: [.86, .72, .98] }, reach: 9, cam: [[0, { pos: [.7, .75, 4.6], at: [0, 1.6, 0], fov: 42 }], [2.8, { pos: [-.4, 1.0, 6.6], at: [0, 1.55, 0], fov: 42 }]] },
  { set: 'road', mood: 'moon-mist', reach: 9, cam: [[0, { pos: [2.6, 1.1, 8.6], at: [0, .9, -5], fov: 38 }], [3.2, { pos: [2.5, 1.35, 5.4], at: [.15, 1, 0], fov: 38 }]] },
];
const place = (a, x, z, y = 0, ry = 0) => { const h = a.h.position ? a.h : a.group.parent; h.position.set(x, y, z); h.rotation.y = ry; h.updateMatrixWorld(true); };
function act(i, u) {
  if (i === 0) { const z = -3.2 + .55 * u * 1.5; place(S.cart, 0, z); P.rollWheels(S.cart, z); Motion.follow(M.smith, 'push', u * 1.5, S.cart, 'pusher', { lean: .4, fwd: -.34 }); M.smith.mouth('half'); M.smith.brows(-.5); }
  if (i === 1) { place(S.boat, -.7 + u * .5, 0, 0, Math.PI / 2 - .25); P.rideWaves(S.boat, u, { speed: .8 }); Motion.rowBoat(M.farmer, S.boat, u + .1); M.farmer.mouth('smile'); Motion.play(M.lady, 'sit-chair', 3 + u, Motion.seat(S.boat, 'passenger')); M.lady.mouth('smile'); }
  if (i === 2) { place(S.ship, -1.6 + u * 1.1, -2 + u * .7, 0, 1.0); P.rideWaves(S.ship, u + 2, { swell: 1.4, speed: 2 }); P.rideWaves(S.far, u, {}); Motion.follow(M.captain, 'hands-on-hips', u, S.ship, 'helm'); Motion.follow(M.boy, 'wave', u, S.ship, 'bow'); Motion.follow(M.cook, 'idle', u, S.ship, 'deck'); }
  if (i === 4) { World3.lamp(0, [-1.1, 2.1, .4 + u * 1.25], 2.6, '#FF9C42'); World3.lamp(1, [1.3, 2.1, -.2 + u * 1.25], 2.6, '#FF9C42'); }
  if (i === 5) { const z = -15 + Math.min(u, 3.2) * 4.6; place(S.car, .2, z); P.rollWheels(S.car, z, .05 * Math.sin(u * 2)); Motion.driveCar(M.driver, S.car, u); Motion.play(M.mother, 'sit-chair', 3 + u, Motion.seat(S.car, 'passenger')); M.mother.talk(u); World3.lampAt(0, S.car.sockets.headlightLeft, 2.2, u, '#FFD98A'); World3.lampAt(1, S.car.sockets.headlightRight, 2.2, u, '#FFD98A'); }
}
function drawFrame(t) {
  let i = SHOT.length - 1; while (i && t < CUT[i] - 1e-6) i--; const s = SHOT[i], path = camKeys(s.cam); World3.show(s.set); World3.mood(s.mood, { at: [0, 0, 0], shadowReach: s.reach, t0: CUT[i] });
  World3.frame(t, tt => path(tt - CUT[i]), { samples: 2, bg: 9, fg: 12, pre: tt => { World3.lamp(0, null, 0); World3.lamp(1, null, 0); act(i, tt - CUT[i]); } });
}
