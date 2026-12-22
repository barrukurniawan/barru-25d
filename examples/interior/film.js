// Batch 3 of the 3D asset pack: rooms, furniture, lamps and story props with the 3D characters. Five scenes, 2.7 s each.
const INK = '#141014', LEN = 2.7, DURATION = LEN * 5, SETS = ['study', 'plan', 'throne', 'vault', 'bed'], LIGHT = { study: 'night', plan: 'day', throne: 'dramaticDark', vault: 'night', bed: 'sunset' };
const TITLE = { study: 'meja tulis + lilin + surat', plan: 'meja + peta', throne: 'singgasana + obor', vault: 'peti + lentera', bed: 'ranjang' };
let P, man, bear, shown = '', S = {};
async function build() {
  P = Pack3; World3.init({ theme: 'night', shadowReach: 5 }); man = man3d({ clean: true }); bear = bear3d({ coat: 'brown' }); World3.add(man); World3.add(bear); let set;
  const put = (a, x = 0, z = 0, ry = 0, y = 0, s = 1) => { World3.add(a, { set, x, y, z, ry, s }); return a; };
  // puts an asset on a socket of another one, for example a chair in front of a desk
  const on = (a, socket, dx = 0, dz = 0, ry = 0) => { socket.updateWorldMatrix(true, false); const m = socket.matrixWorld, p = new V3(dx, 0, dz).applyMatrix4(m), y = new THREE.Euler().setFromRotationMatrix(m, 'YXZ').y; return put(a, p.x, p.z, y + ry, p.y); };
  const outside = (snow, trees) => { World3.floor(snow ? 'snow' : 'grass', { set, ...(snow ? {} : { alt: 'grassAlt' }) }); trees.forEach(([x, z, s], i) => put(P.createTreePine({ seed: i + 3, snow }), x, z, i, 0, s)); World3.add(P.tileAlongX(P.createHillsRollingMid({ seed: 4, trees: false }), 3), { set }); };
  // night study: a letter by candle light, fire in the hearth
  set = 'study'; outside(true, [[-3.4, -7, .9], [-1.2, -9, 1], [-5, -10, 1.1], [1.5, -8, .9]]); S.study = put(P.createInteriorRoomShell({ bays: ['window', 'hearth', 'plain'] })); S.desk = put(P.createFurnitureTableWooden({ shape: 'desk' }), -.35, .25, -1.25); S.chair = on(P.createFurnitureChairWooden({ cushion: true }), S.desk.sockets.seatFront); const top = S.desk.sockets.surfaceTop;
  S.candle = on(P.createLightCandle({}), top, .42, -.2, .4); S.letter = on(P.createStoryScrollLetter({ lines: 7 }), top, .03, .19); on(P.createStoryScrollLetter({ rolled: true, seed: 2 }), top, -.42, -.18, .5); on(P.createStoryMoneyBag({ spilled: 4 }), top, -.45, .1, -.3); put(P.createFurnitureBookshelf({ seed: 3 }), 1.95, -2.08); on(P.createLightCandle({ count: 3, seed: 2 }), S.study.sockets.mantel, -.45, 0);
  // planning over a map
  set = 'plan'; outside(false, [[-3, -8, 1], [2.6, -9, 1.1]]); put(P.createInteriorRoomShell({ style: 'cabin', bays: ['window', 'door', 'window'], doorOpen: .5, rug: false })); S.table = put(P.createFurnitureTableWooden({ width: 1.8, depth: .95 }), 0, -.3); S.map = on(P.createStoryMapSheet({}), S.table.sockets.surfaceTop, .02, .12, .06); on(P.createLightCandle({ left: .4 }), S.table.sockets.surfaceTop, -.6, -.2); on(P.createStoryOpenBook({ turn: .12 }), S.table.sockets.surfaceTop, .62, -.12, -.25); on(P.createStoryMoneyBag({}), S.table.sockets.surfaceTop, -.62, .16, .4); put(P.createFurnitureChairWooden({ seed: 4 }), .15, -1.25, .2); put(P.createFurnitureChairWooden({ kind: 'stool' }), 1.35, .1);
  // throne room
  set = 'throne'; World3.floor('soil', { set }); put(P.createInteriorRoomShell({ style: 'castle', bays: ['window', 'plain', 'window'], height: 3.5, depth: 6 })); S.throne = put(P.createFurnitureThroneOrnate({}), 0, -1.7); S.torch = [-1, 1].map(s => put(P.createLightWallTorch({ seed: s + 3 }), s * .95, -2.83, 0, 1.75)); World3.add(P.createCloudStorm({ seed: 1 }), { set, x: 20, y: 40 });
  // vault with a chest
  set = 'vault'; World3.floor('soil', { set }); put(P.createInteriorRoomShell({ style: 'castle', seed: 5, bays: ['plain', 'arch', 'plain'], left: ['plain', 'plain'] })); S.chest = put(P.createStoryChest({}), .35, -.35, -.18); S.open = Motion.track(man, [['kneel', { for: 1.7 }], ['surprised', { for: 3 }]], { x: -.62, z: -.05, ry: 1.2 }); S.lantern = put(P.createLightLantern({})); put(P.createFurnitureBookshelf({ seed: 8, fill: .5 }), 1.95, -2.05); put(P.createFurnitureChairWooden({ kind: 'bench', seed: 2 }), -1.8, -1.9);
  // somebody sleeps in the wrong bed
  set = 'bed'; outside(false, [[-2.2, -7, 1], [-4.4, -9, 1.1], [3, -9, 1.05]]); put(P.createInteriorRoomShell({ seed: 3, bays: ['window', 'plain', 'door'], doorOpen: 1, colors: { envPrimary: '#CFE0D0' } })); S.bed = put(P.createFurnitureBedSimple({ filled: 1 }), -.5, -.35, 1.12); put(P.createFurnitureChairWooden({ kind: 'stool', seed: 3 }), -1.35, .55); put(P.createLightCandle({ lit: false, left: .3 }), -1.35, .55, 0, .46);
}
const CAM = [
  [{ pos: [1.9, 1.7, 5.3], at: [-.35, 1.2, -.3], fov: 37, focus: 5.7 }, { pos: [.75, 1.4, 3.5], at: [-.62, 1.05, .1], fov: 36, focus: 3.7 }],
  [{ pos: [.75, 2.1, 3.9], at: [-.12, 1.12, -.2], fov: 38, focus: 3.9 }, { pos: [.1, 1.75, .8], at: [.06, .74, -.13], fov: 40, focus: 1.35 }],
  [{ pos: [1.5, .5, 3.9], at: [0, 1.45, -1.7], fov: 37, focus: 5.4 }, { pos: [.35, .95, 2.1], at: [0, 1.4, -1.7], fov: 36, focus: 3.7 }],
  [{ pos: [1.7, 1.75, 5.3], at: [-.05, 1.0, -.2], fov: 37, focus: 5.7 }, { pos: [.5, 1.6, 5.1], at: [-.16, 1.02, -.2], fov: 37, focus: 5.4 }],
  [{ pos: [-1.1, 1.65, 4.3], at: [-.82, .98, -.6], fov: 36, focus: 4.8 }, { pos: [-.2, 1.85, 5.4], at: [-.52, 1.15, -.7], fov: 37, focus: 6 }],
].map(([a, b]) => camKeys([[0, a], [LEN, b]]));
const ease = u => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
function act(set, u) {                                                // u = seconds inside the scene
  man.on = true; bear.on = set === 'bed'; bear.root.scale.setScalar(.62);
  if (set === 'study') Motion.play(man, 'write', u, Motion.seat(S.chair));
  if (set === 'plan') { const Q = Motion.pose('man', 'idle', u), k = ease(u / .6); Q.rot = [.3, 0, 0]; Q.spine = [.22, .1, 0]; Q.head = [.3, -.15 + .25 * Math.sin(u * 1.2), 0]; Q.hip = [0, -.03, -.12]; Q.hL = [.34, .79, .42, 1]; Q.hR = [-.3 + .22 * k, .8 + .06 * (1 - k), .46 + .08 * k, 1]; Q.point = [0, k]; Q.grip = [.05, 1.1 * k]; Q.eL = [1, 0, -.4]; Q.eR = [-1, 0, -.4]; Q.dL = [.2, -.1, 1, 0, -1, 0, 1]; Q.dR = [.1, -.55, 1, .2, -.8, -.4, 1]; Motion.solve(man, Q, { x: -.3, z: .8, ry: Math.PI - .2 }); const n = S.map.rig.route.children.length; S.map.rig.route.children.forEach((d, i) => { d.visible = i < (u - .5) / 1.6 * n; }); S.map.rig.goal.visible = u > 2.12; }
  if (set === 'throne') Motion.play(man, 'sit-chair', 3, { ...Motion.seat(S.throne), over: 'point', overAt: .75 });
  if (set === 'vault') { const k = ease((u - .35) / .8); S.chest.rig.lid.rotation.x = -1.9 * k; S.open.pose(u + .9); S.lantern.group.position.set(-.24, 0, .6); }
  if (set === 'bed') { Motion.play(man, 'lie-down', 3, Motion.lie(S.bed)); if (u > 1.75) man.blink(0); const r = ease((u - .5) / .8); Motion.play(bear, u < 1.1 ? 'stand' : 'scratch-back', u, { x: .02, z: -1.5, ry: -.3 }); bear.turn('head', 0, 0, .12 * r); }
}
function drawFrame(t) {
  const i = Math.min(4, Math.floor(t / LEN + 1e-6)), set = SETS[i]; if (shown !== set) { World3.show(set).theme(LIGHT[set], { focus: [0, 1, -.5], shadowReach: 4.5 }); shown = set; }
  World3.frame(t, tt => CAM[i](tt - i * LEN), { samples: 3, bg: 5, fg: 9, pre: tt => { const u = tt - i * LEN; act(set, u); for (let k = 0; k < 4; k++) World3.lamp(k, null, 0);
    if (set === 'study') World3.lampAt(0, S.candle.sockets.light, 2.3, tt).lampAt(1, S.study.sockets.fire, 3.2, tt, '#FF9A4A');
    if (set === 'throne') World3.lampAt(0, S.torch[0].sockets.light, 1.9, tt, '#C97A38').lampAt(1, S.torch[1].sockets.light, 1.9, tt, '#C97A38');
    if (set === 'vault') World3.lampAt(0, S.lantern.sockets.light, 1.7, tt, '#D9904A').lampAt(1, S.chest.sockets.inside, 1.45 * ease((u - .45) / .7), tt, '#D9A83E'); } });
  const g = Stage.g, s = TITLE[set]; g.font = '600 38px Futura'; const w = g.measureText(s).width; g.fillStyle = 'rgba(20,16,20,.78)'; g.fillRect(W / 2 - w / 2 - 26, H - 250, w + 52, 66); g.fillStyle = '#F6EBD2'; g.textBaseline = 'middle'; g.fillText(s, W / 2 - w / 2, H - 216); g.textBaseline = 'alphabetic';
}
