// Batch 2 of the 3D asset pack with the 3D characters: five places, 2.5 s each. Single buildings: examples/environment/film.js, t = 118 ... 128.
const INK = '#141014', DURATION = 12.5, SETS = ['village', 'bridge', 'camp', 'castle', 'city'], LIGHT = { village: 'day', bridge: 'sunset', camp: 'night', castle: 'dramaticDark', city: 'night' };
let P, man, hat, bear, shown = '', camp, castle, hero;
const tile = (asset, count, at) => World3.add(P.tileAlongX(asset, count), at);
function figure() { const g = new THREE.Group(), m = bodyCard('hero-muscular', { head: 'head-square' }).mesh; m.material.depthWrite = true; m.scale.multiplyScalar(P.HUMAN_HEIGHT / 1.8); g.add(m); return g; }
const ASSETS = ['hero-muscular', 'head-square'];
async function build() {
  P = Pack3; World3.init({ theme: 'day', shadowReach: 15 }); man = man3d({ clean: true }); hat = hat3d(); bear = bear3d(); for (const r of [man, hat, bear]) World3.add(r); let set;
  const put = (a, x, z, ry = 0, s = 1, y = 0) => World3.add(a, { set, x, y, z, ry, s });
  // village street
  set = 'village'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createGroundGrass({ depth: 44 }), 5, { set, z: -23.4 }); tile(P.createGroundCobblestone({ depth: 3.4 }), 5, { set, z: .3 }); tile(P.createGroundGrass({ depth: 8, seed: 2 }), 5, { set, z: 5.9 }); tile(P.createHillsRollingMid({}), 3, { set }); tile(P.createMountainsRidgeFar({}), 3, { set });
  put(P.createHouseMedievalCottage({ doorOpen: .6 }), -2.2, -5.6, .1); put(P.createHouseMedievalCottage({ seed: 4, ivy: false, colors: { roof: '#6F8A9E', envAccent: '#3F7F78' } }), 8.4, -8.2, -.32); put(P.createHouseMedievalCottage({ seed: 7, colors: { roof: '#B98A4C' } }), -13.5, -9, .3); tile(P.createWallStoneLow({}), 1, { set, x: 6.6, z: -2.2 }); put(P.createRoadSignpost({ boards: 3 }), 2.75, -1.65, -.1); put(P.createTreeOak({ seed: 3 }), 4.9, -13, 0, 1.05); World3.add(P.createCloudPuffy({ seed: 2 }), { set, x: 12, y: 74 }); World3.add(P.createCloudPuffy({ seed: 5 }), { set, x: -30, y: 58, s: .9 });
  // bridge over a river in front of the old town
  set = 'bridge'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createWaterSurfaceStrip({ depth: 5.8, swell: .7 }), 7, { set, z: -30, y: -.12, ry: Math.PI / 2 }); for (const s of [-1, 1]) tile(P.createGroundGrass({ depth: 90, seed: 3 + s }), 3, { set, x: s * 26.8, z: -36 }); put(P.createBridgeStoneArch({}), 0, 0); put(P.createTreePalm({ seed: 3 }), 5.6, -4.5, 0, .95); put(P.createTreePalm({ seed: 5 }), -6.2, -7, 2, 1.05); put(P.createBushRound({ seed: 3 }), 4.4, 2.3, 0, .7); put(P.createBushJagged({ seed: 4 }), -4.3, 2.6, 0, .8); tile(P.createCitySkylineOldTown({ lit: .8 }), 3, { set, z: -100 });
  // camp behind a palisade
  set = 'camp'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createGroundGrass({ depth: 60, seed: 6 }), 5, { set, z: -18 }); tile(P.createHillsRollingMid({ seed: 2 }), 3, { set }); camp = P.createTentCampModular({}); put(camp, 0, 0); tile(P.createFenceWoodenPalisade({}), 3, { set, z: -5.6 }); [[-6.5, -9, 1], [-1.6, -11, 1.15], [3.4, -9.4, .95], [7.6, -11, 1.1], [-10, -12, 1.2]].forEach(([x, z, s], i) => put(P.createTreePine({ seed: i + 2 }), x, z, i, s));
  // castle under a storm
  set = 'castle'; World3.floor('soil', { set }); tile(P.createGroundSoil({ depth: 70, wet: true }), 5, { set, z: -24 }); castle = P.createCastleFortressTower({ wind: 1.5 }); World3.add(castle, { set, z: -17 }); tile(P.createMountainsRidgeFar({ seed: 5, snowCaps: false }), 3, { set }); put(P.createTreeDead({ seed: 2, wind: 2 }), 5.4, -6.5, 0, 1); put(P.createTreeDead({ seed: 6, wind: 2 }), -7.5, -10, 1, 1.05); put(P.createRockCluster({ seed: 4 }), -3, -3.4, 0, .8); World3.add(P.createCloudStorm({ seed: 1 }), { set, x: 24, y: 62, s: 1.3 }); World3.add(P.createCloudStorm({ seed: 3 }), { set, x: -34, y: 50, s: 1.2 });
  // city at night
  set = 'city'; World3.floor('mortar', { set }); tile(P.createGroundCobblestone({ depth: 38 }), 5, { set, z: 9.5 }); put(P.createBuildingModernBlock({ floors: 6, lit: .6 }), -5.6, -9.4); put(P.createBuildingModernBlock({ seed: 5, floors: 4, bays: 3, lit: .5, colors: { envPrimary: '#B9C4C9', envSecondary: '#5E6B78', envAccent: '#E0A83C' } }), 7.4, -10.5); tile(P.createCitySkylineModern({ lit: .75 }), 3, { set, z: -100 }); hero = put(figure(), .2, -1.2);
}
const ease = u => u * u * (3 - 2 * u), MOVES = [
  [{ pos: [-5.2, 1.5, 14.6], at: [-2.1, 2.9, 0], fov: 34, focus: 14 }, { pos: [-.6, 1.8, 11.4], at: [.5, 2.5, 0], fov: 33, focus: 10.4 }],
  [{ pos: [-5.4, 1.1, 12.5], at: [-.4, 3.4, 0], fov: 34 }, { pos: [-2.6, 2.2, 11.4], at: [.2, 3.2, 0], fov: 32 }],
  [{ pos: [-1.6, 1.8, 13.2], at: [1.0, 1.75, 0], fov: 36, focus: 12.6 }, { pos: [.6, 1.5, 11.2], at: [1.35, 1.9, 0], fov: 35, focus: 11 }],
  [{ pos: [1.7, .7, 8.4], at: [0, 6.2, -17], fov: 38, focus: 10 }, { pos: [.5, .8, 7.6], at: [0, 6, -17], fov: 38, focus: 11 }],
  [{ pos: [3.4, 1.5, 11], at: [.3, 2.9, -4], fov: 36, focus: 12.4 }, { pos: [4.6, 6.4, 24], at: [.9, 8.6, -8], fov: 38, focus: 25.5 }],
].map(([a, b]) => camKeys([[0, a], [2.5, b]]));
// poses for this moment: u = seconds inside the place
function act(set, u) {
  man.rest(); man.on = set !== 'city'; hat.on = man.on; bear.on = set === 'camp'; const V = man.root, walk = (x, z, ry, d, y = 0) => { V.rotation.set(0, ry, 0); const b = manWalk(man, d / .75); V.position.set(x, y + b, z); };
  if (set === 'village') { const d = 1.25 * u; walk(-2.5 + d, 1.15, Math.PI / 2 - .25, d); man.turn('head', 0, -.45, 0); }
  if (set === 'bridge') { const d = 1.1 * u, x = -1.6 + d; walk(x, .2, Math.PI / 2 - .3, d, P.bridgeDeckHeight(x)); man.turn('head', 0, -.5, 0); }
  if (set === 'camp') {                                              // he sees the bear and steps back from the fire
    const k = ease(Math.min(1, Math.max(0, (u - .7) / .45))); V.rotation.set(0, 1.0 + k * .5, 0); V.position.set(-.05 - .3 * k, 0, .9); for (const [n, s] of [['L', 1], ['R', -1]]) man.turn('up' + n, -.35 * k, 0, -s * (.42 - .15 * k)).turn('lo' + n, -.25 - .9 * k, 0, 0).fist(n, .3); man.turn('legR', .3 * k, 0, 0).turn('shinR', .2 * k, 0, 0).turn('chest', -.12 * k, 0, 0).turn('head', -.18 * k, .25 * k, 0);
    const r = ease(Math.min(1, Math.max(0, (u - .9) / .5))), q = Math.sin(u * 34) * .015; bear.rest(); bear.root.position.set(3.0 - .3 * r, 0, -2.1 + .4 * r); bear.root.rotation.set(0, -2.15, 0); bear.root.scale.setScalar(.8); bear.turn('chest', 0, 0, -.05 * r).turn('neck', 0, 0, .1 - .2 * r).turn('head', 0, 0, -.2 + .12 * r + q).turn('jaw', 0, 0, -.1 - .55 * r + q); for (const [n, s] of [['L', 1], ['R', -1]]) bear.turn('up' + n, 0, s * .55 * r, -.12 * r);
  }
  if (set === 'castle') { const d = 1.2 * u; walk(.15, 1.2 - d, Math.PI, d); castle.rig.gate.position.y = 3.5 * ease(Math.min(1, Math.max(0, (u - .3) / 1.9))); }
  man.blink(u % 2 > 1.88 ? 1 : 0); V.updateMatrixWorld(true); man.b.head.getWorldQuaternion(hat.root.quaternion); hat.root.position.copy(man.carry('head', [0, 1.838, -.012]));
}
function drawFrame(t) {
  const i = Math.min(4, Math.floor(t / 2.5 + 1e-6)), set = SETS[i]; if (shown !== set) { World3.show(set).theme(LIGHT[set], { focus: set === 'castle' ? [0, 4, -10] : set === 'city' ? [0, 3, -4] : [0, 1, -1], shadowReach: set === 'castle' ? 20 : 15 }); shown = set; }
  const f = 1 + .05 * Math.sin(t * 11) + .035 * Math.sin(t * 17.3); World3.lamp(0, [1.05, .65, 1.05], set === 'camp' ? 5.2 * f : 0).lamp(1, [-1.6, 1.4, -2.2], set === 'city' ? 7 : 0, '#FFCF7A').lamp(2, [0, 3, -13.6], set === 'castle' ? 4.6 * f : 0, '#FF9A4A');
  World3.frame(t, tt => MOVES[i](tt - i * 2.5), { samples: 3, bg: set === 'castle' ? 1.6 : 4, fg: 9, pre: (tt, c) => { act(set, tt - i * 2.5); hero.children[0].rotation.y = Math.atan2(c.pos[0] - .2, c.pos[2] + 1.2); } });
}
