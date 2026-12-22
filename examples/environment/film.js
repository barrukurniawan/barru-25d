// Batch 1 of the 3D asset pack. 0-10 s: four places in four times of day. From t = 100: every catalog entry alone, 100 + n (+ .1 .2 .3 = sunset, night, dramaticDark).
const INK = '#141414', DURATION = 10, ASSETS = ['hero-muscular', 'head-square'], SETS = ['day', 'sunset', 'night', 'dramaticDark'];
let hero, single, shown = '', P;
const tile = (make, count, o, at) => World3.add(P.tileAlongX(make(o), count), at);
function figure() { const g = new THREE.Group(), m = bodyCard('hero-muscular', { head: 'head-square' }).mesh; m.material.depthWrite = true; m.material.alphaTest = .4; m.scale.multiplyScalar(P.HUMAN_HEIGHT / 1.8); g.add(m, contactShadow(.42)); return g; }
function place(set, o) {                                             // o: ground, hills, trees...
  const at = (a, x, z, s = 1, ry = 0, zone) => World3.add(a, { x, z, s, ry, set, ...(zone ? { zone } : {}) }); return at;
}
async function build() {
  P = Pack3; World3.init({ theme: 'day', shadowReach: 15, focus: [0, 0, -3] }); let at, set;
  // day: village road
  set = 'day'; at = place(set); tile(P.createGroundGrass, 5, { depth: 44 }, { set, z: -23.1 }); tile(P.createGroundCobblestone, 5, { depth: 2.6 }, { set, z: .2 }); tile(P.createGroundGrass, 5, { depth: 8, seed: 2 }, { set, z: 5.5 }); tile(P.createHillsRollingMid, 3, {}, { set }); tile(P.createMountainsRidgeFar, 3, {}, { set });
  at(P.createTreeOak({ seed: 1 }), -2.7, -5.2, .92); at(P.createTreeOak({ seed: 4 }), 5.6, -11, 1); at(P.createTreeOak({ seed: 9 }), -8.4, -12.5, .9); at(P.createBushRound({ seed: 2, berries: true }), 1.9, -2.5, 1); at(P.createBushRound({ seed: 5 }), -.9, -4, .9); at(P.createRockCluster({ seed: 1 }), 2.7, -1.7, .55); at(P.createBushJagged({ seed: 3 }), -1.25, 4.7, .6, 0, 'foreground');
  World3.add(P.createCloudPuffy({ seed: 1 }), { set, x: -17, y: 55 }); World3.add(P.createCloudPuffy({ seed: 3 }), { set, x: 22, y: 78, s: 1.15 }); World3.add(P.createCloudPuffy({ seed: 6 }), { set, x: 34, y: 38, s: .7 });
  // sunset: palm coast
  set = 'sunset'; at = place(set); tile(P.createWaterSurfaceStrip, 11, { depth: 46, swell: 1.2, apron: 90 }, { set, z: -26, y: -.14 }); tile(P.createGroundSoil, 5, { depth: 9 }, { set, z: 1.4 }); tile(P.createMountainsRidgeFar, 3, { snowCaps: false, seed: 4 }, { set, z: -125 });
  at(P.createTreePalm({ seed: 1 }), -1.75, -1.8, .82); at(P.createTreePalm({ seed: 2 }), 2.3, -2.4, .62, Math.PI * .92); at(P.createRockBoulder({ seed: 2 }), 1.65, -1.5, .5); at(P.createRockCluster({ seed: 5 }), -2.2, -.5, .5); at(P.createBushJagged({ seed: 6 }), 1.3, 4.6, .62, 0, 'foreground');
  World3.add(P.createCloudPuffy({ seed: 8 }), { set, x: -22, y: 66, s: 1.2 }); World3.add(P.createCloudOvercast({ seed: 2 }), { set, x: 16, y: 96 });
  // night: winter forest
  set = 'night'; at = place(set); tile(P.createGroundSnow, 5, { depth: 50 }, { set, z: -14 }); tile(P.createHillsRollingMid, 3, { seed: 3, colors: { hillNear: '#E6EEFB', hillFar: '#D5E1F5' } }, { set }); tile(P.createMountainsRidgeFar, 3, { seed: 2 }, { set });
  [[-2.5, -4.6, .86], [2.9, -6, .98], [-5.4, -9, 1.05], [.3, -13, 1.1], [6.4, -12, 1.12], [-9, -14, 1.2], [3.6, -14, 1.02]].forEach(([x, z, s], i) => at(P.createTreePine({ seed: i + 1, snow: true }), x, z, s, i)); at(P.createRockBoulder({ seed: 7 }), 1.7, -2.4, .5); at(P.createTreePine({ seed: 11, snow: true }), 2.1, 3.9, .5, 1, 'foreground');
  World3.add(P.createCloudOvercast({ seed: 5 }), { set, x: 14, y: 46, s: .8 });
  // dramaticDark: battlefield under a storm
  set = 'dramaticDark'; at = place(set); tile(P.createGroundSoil, 5, { depth: 50, wet: true }, { set, z: -14 }); tile(P.createHillsRollingMid, 3, { seed: 6, trees: false }, { set }); tile(P.createMountainsRidgeFar, 3, { seed: 7, snowCaps: false }, { set });
  at(P.createTreeDead({ seed: 1, wind: 2 }), -2.1, -3.6, .95); at(P.createTreeDead({ seed: 4, wind: 2 }), 3.6, -8, 1, 2); at(P.createTreeDead({ seed: 8, wind: 2 }), -6, -12, 1.05, 1); at(P.createRockCluster({ seed: 3 }), 1.8, -1.8, .7); at(P.createBushJagged({ seed: 9 }), -1.35, 4.5, .6, 0, 'foreground');
  World3.add(P.createCloudStorm({ seed: 1 }), { set, x: 4, y: 42, s: 1.35 }); World3.add(P.createCloudStorm({ seed: 4 }), { set, x: -40, y: 58, s: 1.1 }); World3.add(P.createCloudStorm({ seed: 6 }), { set, x: 52, y: 50, s: 1.25 });
  hero = World3.add(figure(), { x: .35, z: 0 }); single = World3.add(new THREE.Group(), { x: 0, z: 0 }); World3.sets.one = [single]; World3.show('day');
}
// one move per place: truck along the road, crane down from the palm tops, push in past a pine, low half circle under the storm
const MOVES = [
  [{ pos: [-2.6, 1.3, 10.4], at: [-.7, 2, 0], fov: 30 }, { pos: [1.9, 1.7, 9.2], at: [.3, 1.95, 0], fov: 30 }],
  [{ pos: [-.9, 5.6, 11.5], at: [.2, 4.6, -4], fov: 31 }, { pos: [.5, 1.35, 9.4], at: [.25, 1.75, 0], fov: 29 }],
  [{ pos: [2.5, 2.3, 13.5], at: [.6, 2.5, 0], fov: 32 }, { pos: [-.5, 1.45, 7.2], at: [.3, 1.55, 0], fov: 29 }],
  [{ pos: [3.2, .55, 8.6], at: [.1, 2.5, -1], fov: 32 }, { pos: [-2.4, .8, 7.8], at: [.25, 2.05, -1], fov: 30 }],
].map(([from, to]) => camKeys([[0, from], [2.5, to]]));
function drawFrame(t) {
  if (t >= 100) return drawSingle(Math.floor(t - 100 + 1e-6), Math.round((t % 1) * 10));
  const i = Math.min(3, Math.floor(t / 2.5)), set = SETS[i]; if (shown !== set) { World3.show(set).theme(set); hero.visible = true; shown = set; }
  World3.frame(t, tt => MOVES[i](tt - i * 2.5), { samples: 6, pre: (tt, c) => { hero.children[0].rotation.y = Math.atan2(c.pos[0] - .35, c.pos[2]); }, blur: { sky: 1.2, 'far-bg': 1.2, foreground: 13 } });
}
function drawSingle(n, theme) {
  const key = 'one' + n; if (shown !== key) { single.clear(); const a = P.catalog[n].create(); if (a.update) a.update(0, .8); single.add(a.group); single.userData.meta = a.meta; World3.show('one'); shown = key; }
  World3.theme(SETS[theme]); Object.assign(World3.scene.fog, { near: 4e3, far: 9e3 }); const m = single.userData.meta, b = P.measure(single), c = b.getCenter(new THREE.Vector3()), flat = m.groundContact === 'surface';
  hero.visible = m.zDepthZone === 'stage' || m.zDepthZone === 'foreground'; hero.position.set(flat ? 0 : -m.boundingSize.width / 2 - .75, 0, flat ? 0 : .3); hero.children[0].rotation.y = 0;
if (hero.visible) b.union(P.measure(hero)); b.getCenter(c); const size = b.getSize(new THREE.Vector3());
  const d = flat ? 14 : Math.max(size.y / 2 / Math.tan(.2618), size.x / 2 / Math.tan(.1495)) * 1.18 + size.z / 2, y = flat ? .9 : c.y; World3.frame(0, () => ({ pos: [c.x + d * .22, y + d * (flat ? .4 : .08), c.z + d], at: [flat ? 0 : c.x, y, flat ? 0 : c.z], fov: 30 })); hero.position.set(.35, 0, 0);
}
