// The movement pack: man3d and bear3d play ready movements by name, five short scenes. All names: references/motions.md
const INK = '#141014', DURATION = 14.2, CUT = [0, 3.2, 5.6, 8.2, 10.8], SETS = ['village', 'forest', 'forest', 'castle', 'camp'], LIGHT = ['day', 'day', 'sunset', 'dramaticDark', 'night'];
let P, man, hat, bear, shown = -1, castle, runs;
const tile = (asset, count, at) => World3.add(P.tileAlongX(asset, count), at);
async function build() {
  P = Pack3; World3.init({ theme: 'day', shadowReach: 15 }); man = man3d({ clean: true }); hat = hat3d(); bear = bear3d({ coat: 'brown' }); for (const r of [man, hat, bear]) World3.add(r); let set;
  const put = (a, x, z, ry = 0, s = 1) => World3.add(a, { set, x, z, ry, s });
  set = 'village'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createGroundGrass({ depth: 44 }), 5, { set, z: -23.4 }); tile(P.createGroundCobblestone({ depth: 3.4 }), 5, { set, z: .3 }); tile(P.createGroundGrass({ depth: 8, seed: 2 }), 5, { set, z: 5.9 }); tile(P.createHillsRollingMid({}), 3, { set }); tile(P.createMountainsRidgeFar({}), 3, { set });
  put(P.createHouseMedievalCottage({ doorOpen: .6 }), -3.4, -5.6, .1); put(P.createHouseMedievalCottage({ seed: 4, ivy: false, colors: { roof: '#6F8A9E', envAccent: '#3F7F78' } }), 7.6, -8.2, -.32); put(P.createTreeOak({ seed: 3 }), 2.6, -13, 0, 1.05); tile(P.createWallStoneLow({}), 1, { set, x: 6.4, z: -2.2 }); World3.add(P.createCloudPuffy({ seed: 2 }), { set, x: 12, y: 74 });
  set = 'forest'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createGroundGrass({ depth: 60, seed: 6 }), 9, { set, z: -18 }); tile(P.createGroundGrass({ depth: 9, seed: 8 }), 9, { set, z: 16.5 }); tile(P.createHillsRollingMid({ seed: 2 }), 5, { set }); tile(P.createMountainsRidgeFar({ seed: 3 }), 5, { set }); for (let i = 0; i < 13; i++) put(P.createTreePine({ seed: i % 4 + 2 }), -22 + i * 4.6 + (i % 3) * .8, -6.5 - (i * 7 % 5) * 1.4, i, .95 + (i % 3) * .1); for (let i = 0; i < 6; i++) put(P.createBushRound({ seed: i % 3 + 1 }), -18 + i * 8.5, -3.4 - (i % 2) * .8, i, .65); put(P.createRockCluster({ seed: 4 }), 3, -4.4, 0, .8);
  set = 'castle'; World3.floor('soil', { set }); tile(P.createGroundSoil({ depth: 70, wet: true }), 5, { set, z: -24 }); castle = P.createCastleFortressTower({ wind: 1.5 }); World3.add(castle, { set, z: -17 }); tile(P.createMountainsRidgeFar({ seed: 5, snowCaps: false }), 3, { set }); put(P.createTreeDead({ seed: 2, wind: 2 }), 5.4, -6.5, 0, 1); World3.add(P.createCloudStorm({ seed: 1 }), { set, x: 24, y: 62, s: 1.3 }); World3.add(P.createCloudStorm({ seed: 3 }), { set, x: -34, y: 50, s: 1.2 });
  set = 'camp'; World3.floor('grass', { set, alt: 'grassAlt' }); tile(P.createGroundGrass({ depth: 60, seed: 6 }), 5, { set, z: -18 }); tile(P.createHillsRollingMid({ seed: 2 }), 3, { set }); put(P.createTentCampModular({}), 0, 0); tile(P.createFenceWoodenPalisade({}), 3, { set, z: -5.6 }); [[-6.5, -9, 1], [-1.6, -11, 1.15], [3.4, -9.4, .95], [7.6, -11, 1.1]].forEach(([x, z, s], i) => put(P.createTreePine({ seed: i + 2 }), x, z, i, s));
  // who does what: one chain per scene. to = walk there, for = seconds, over = arms and head from a second movement
  runs = [
    { man: Motion.track(man, [['walk', { to: [.5, 1.1] }], ['wave', { face: .25, for: 1.1 }], ['surprised']], { x: -1.0, z: 1.1, ry: Math.PI / 2 }) },
    { man: Motion.track(man, [['sprint', { to: [16, 1] }]], { x: 0, z: 1, ry: Math.PI / 2 }), bear: Motion.track(bear, [['gallop', { to: [16, .4] }]], { x: -4.6, z: .4, ry: Math.PI / 2 }) },
    { man: Motion.track(man, [['run', { to: [-.9, 1] }], ['jump-far', { rate: 1.25, mix: .15 }], ['cheer', { face: .2, mix: .35 }]], { x: -2.6, z: 1, ry: Math.PI / 2 }) },
    { man: Motion.track(man, [['land-hero']], { x: 0, z: 1.2, ry: .5 }) },
    { man: Motion.track(man, [['dance-disco', { for: 4 }]], { x: -.2, z: 3.1, ry: .2 }), bear: Motion.track(bear, [['dance', { for: 4 }]], { x: 2.9, z: -1.7, ry: -.3 }) },
  ];
}
const CAMS = [
  camKeys([[0, { pos: [-2.6, 1.5, 8.6], at: [-.3, 1.75, 0], fov: 34 }], [3.2, { pos: [1.7, 1.6, 7.2], at: [.35, 1.5, 0], fov: 32 }]]),
  t => { const x = 5.6 * t; return { pos: [x + 3.9 - .5 * t, 1.25, 11.6], at: [x - 1.35, 1.75, 0], fov: 38, focus: 10.6 }; },
  camKeys([[0, { pos: [-1.4, 1.1, 8.4], at: [-1.1, 1.5, 1], fov: 34 }], [.9, { pos: [.9, 1.0, 8.6], at: [.4, 1.7, 1], fov: 35 }], [2.6, { pos: [2.2, 1.3, 7.2], at: [1.35, 1.6, 1], fov: 34 }]]),
  camKeys([[0, { pos: [1.3, .6, 7.4], at: [0, 3.4, -6], fov: 40, focus: 6.6 }], [.45, { pos: [1.2, .55, 7.2], at: [0, 2.4, -6], fov: 40, focus: 6.4 }], [2.6, { pos: [.7, .75, 5.8], at: [0, 1.75, -6], fov: 38, focus: 4.8 }]]),
  camKeys([[0, { pos: [-1.0, 1.4, 12.6], at: [1.05, 2.0, 0], fov: 36, focus: 10.6 }], [3.4, { pos: [.2, 1.5, 11.1], at: [.8, 2.0, 0], fov: 36, focus: 8.6 }]]),
];
const NAME = [t => t < 1.2 ? 'walk' : t < 2.3 ? 'wave' : 'surprised', () => 'sprint  +  gallop', t => t < .5 ? 'run' : t < 1.9 ? 'jump-far' : 'cheer', () => 'land-hero', () => 'dance-disco  +  dance'];
function drawFrame(t) {
  let i = 0; while (i < 4 && t >= CUT[i + 1] - 1e-6) i++; const set = SETS[i], u = t - CUT[i], hit = i === 3 ? Math.max(0, 1 - Math.abs(u - .55) / .3) : 0; if (shown !== i) { World3.show(set).theme(LIGHT[i], { focus: [0, 1, -1], shadowReach: 15 }); shown = i; } if (i === 1) World3.area.look = [5.6 * u, 1, -1];
  const f = 1 + .05 * Math.sin(t * 11) + .035 * Math.sin(t * 17.3); World3.lamp(0, [1.05, .65, 1.05], i === 4 ? 5.2 * f : 0).lamp(2, [0, 3, -13.6], i === 3 ? 4.6 * f : 0, '#FF9A4A'); if (i === 3) castle.rig.gate.position.y = 2.4;
  World3.frame(t, tt => { const c = CAMS[i](Math.max(0, tt - CUT[i])); if (hit) c.pos = [c.pos[0], c.pos[1] + .05 * hit * Math.sin(tt * 75), c.pos[2]]; return c; }, { samples: 4, bg: i === 1 ? 2.5 : 4, fg: 9, pre: tt => { const q = tt - CUT[i], r = runs[i]; bear.on = !!r.bear; bear.root.scale.setScalar(.8); r.man.pose(q); r.bear?.pose(q); Motion.wear(man, hat); } });
  const g = Stage.g, s = NAME[i](u); g.font = '600 38px Futura'; const w = g.measureText(s).width; g.fillStyle = 'rgba(20,16,20,.78)'; g.fillRect(W / 2 - w / 2 - 26, H - 250, w + 52, 66); g.fillStyle = '#F6EBD2'; g.textBaseline = 'middle'; g.fillText(s, W / 2 - w / 2, H - 216); g.textBaseline = 'alphabetic';
}
