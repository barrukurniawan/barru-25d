// Test scene for serious 3D people, before any long film is rendered: child next to grown-ups, gun from hand to hand, muzzle, holster, faces in close-up, tree and fall.
//   node engine/render.mjs examples/west-check stills 1,3.2,4.1,5.3,7,8.6,10,11.2,12.3,14.6 ; node tools/gate-3d.mjs examples/west-check ; node engine/render.mjs examples/west-check video
const INK = '#141414', DURATION = 16, M = {}; let gun, flash;
const { revolver3d, aimGun, holdGun, inHolster, handOver, flash3d, shotAt, posed: act, fortGate, falseFront, tufts, hillsAround, sunTo } = West;
const DAY = { theme: 'day', key: [-.45, .7, .6], lit: [1.1, 1.05, .95], dim: [.95, .93, 1], shade: '#8A7FC0', rim: { color: [1.3, 1.16, .86], add: .03, dir: [.5, .5, -.75] } };
const DUSK = { ...MOODS['sunset-back'], sky: { ...MOODS['sunset-back'].sky, top: '#7A5AA0', middle: '#F28B78', horizon: '#FFD494' } };
const ROW = [['anak', 'bocah-tani', -1.24], ['ayah', 'ayah-tani', -.54], ['ketua', 'koboi-ketua', .28], ['orator', 'juru-pidato', 1.18]], SHOTS = [5.7, 6.1], CUTS = [3, 4.9, 6.6, 9, 13];
const st = (a, b, t) => smooth((t - a) / (b - a)), FACES = [[9, 'crying'], [10.4, 'angry'], [11.3, 'talking'], [12.1, 'laughing']], wetness = t => 1 - st(9.75, 10.3, t);
async function build() {
  World3.init({ theme: 'sunset', shadowReach: 6, near: .03 }); World3.floor('soil', { alt: 'grass', y: 0 });
  for (const [id, who] of [...ROW, ['kakek', 'kakek-tani'], ['remaja', 'jagoan-muda']]) World3.add(M[id] = toon3d(who)); World3.add(gun = revolver3d()); World3.add(flash = flash3d());
  hillsAround('ladang'); World3.add(Pack3.createTreeOak({ seed: 3 }), { set: 'ladang', x: -3.4, z: -5.6 }); World3.add(Pack3.createTreeOak({ seed: 6 }), { set: 'ladang', x: 4.6, z: -9 }); World3.add(tufts(260, [-7, 7, -8, 1.4], { keep: (x, z) => Math.abs(x) > 1.7 || z < -1.2, seed: 4 }), { set: 'ladang' });
  hillsAround('gerbang'); World3.add(fortGate(), { set: 'gerbang', z: -3.4 }); World3.add(falseFront({ seed: 1, color: '#7F9E8E' }), { set: 'gerbang', x: 6.4, z: -6, ry: -.5 });
}
const eye = m => m.carry('head', m.warp([0, 1.75, .1])), grip = () => gun.socketAt('grip').p;
function people(t) {
  for (const k in M) M[k].on = false; gun.on = flash.on = false; gun.free();
  if (t < 3) { for (const [id, , x] of ROW) { M[id].on = true; Motion.play(M[id], 'idle', t, { x, z: 0, ry: -.9 * st(1.5, 2.1, t) }); M[id].faceState('neutral', t); } return; }
  if (t < 4.9) {                                                                               // hand-over: the giver holds the frame and offers the grip; when the taker's hand is closed round it the gun changes its parent
    const A = M.kakek, B = M.anak, a = { x: .05, z: .93, ry: Math.PI }, b = { x: 0, z: 0, ry: 0 }, out = st(3.1, 3.6, t), back = st(4.2, 4.6, t), take = st(3.35, 3.8, t), meet = new V3(-.06, .84, .485), hold = { by: 'frame', turn: [0, Math.PI, 0] }; A.on = B.on = gun.on = true;
    act(A, 'idle', t, a, { spine: [.22 * out * (1 - back * .6), 0, 0], head: [.18, 0, 0], grip: [.35, lerp(.8, .25, st(4.1, 4.25, t))], eR: [-.6, -.8, -.1], dR: [0, -.1, 1, 1, 0, 0, 1] }, 1, { R: new V3(.24, .92, .73).lerp(meet, out * (1 - back)) }); A.faceState(t < 4.1 ? 'talking' : 'neutral', t, .7); A.mount('rightHandGrip', gun, { s: 1, ...hold }); const g = grip();
    act(B, 'idle', t, b, { head: [-.05, 0, 0], grip: [.35, lerp(.25, .92, st(3.8, 3.95, t))], eR: [-.7, -.8, -.2], dR: [0, -.05, 1, 1, 0, 0, 1] }, 1, { R: new V3(-.17, .56, .1).lerp(g, take).lerp(new V3(-.1, .74, .3), back) }); B.faceState('neutral', t); handOver(gun, A, B, t, 3.95, 4.15, { s: 1, a: hold }); return;
  }
  if (t < 6.6) { const B = M.anak, up = st(4.95, 5.35, t), n = SHOTS.filter(s => t >= s).at(-1), kick = n ? Math.exp(-(t - n) * 10) : 0; B.on = gun.on = true; aimGun(B, { x: 0, z: 0, ry: 0 }, { gun, s: 1, y: lerp(.7, .955, up) + kick * .03, reach: lerp(.27, .33, up) - kick * .02, t, pitch: lerp(-.5, 0, up) + kick * .45, own: { head: [.04, 0, 0] } }); B.faceState('angry', t); shotAt(flash, gun, t, n, .2); return; }
  if (t < 9) { const m = M.remaja; m.on = gun.on = true; Motion.play(m, 'walk', t - 6.6, { x: 0, z: -2.3, ry: 0 }); m.faceState('neutral', t); inHolster(m, gun); return; }
  if (t < 13) { const m = M.anak, s = FACES.filter(f => t >= f[0]).at(-1)[1]; m.on = true; Motion.play(m, 'idle', t, { x: 0, z: 0, ry: 0 }); m.faceState(s, t, s === 'crying' ? wetness(t) : 1); return; }
  const m = M.ayah; m.on = true; Motion.play(m, 'fallen-asymmetric', t - 13.4, { x: .15, z: 1.1, ry: 1.0 }); m.mouth(t < 13.4 ? 'rest' : t < 14.4 ? 'open' : 'half').brows(t < 13.4 ? .2 : .9, t < 13.4 ? 0 : -.9);
}
function camera(t) {
  if (t < 3) return { pos: [0, 1.15, 11], at: [0, 1.1, 0], fov: 32 };
  if (t < 4.9) { const g = grip(), w = { pos: [-2.7, 1.15, 1.3], at: [0, .95, .52], fov: 38 }, c = { pos: [g.x - .95, g.y + .14, g.z + .3], at: [g.x, g.y + .01, g.z + .04], fov: 30 }, u = st(3.4, 3.8, t) * (1 - st(4.35, 4.8, t)), mix = (a, b, u) => a.map((v, i) => lerp(v, b[i], u)); return { pos: mix(w.pos, c.pos, u), at: mix(w.at, c.at, u), fov: lerp(w.fov, c.fov, u) }; }
  if (t < 6.6) { const u = st(4.9, 6.6, t); return { pos: [lerp(-1.85, -1.65, u), 1.02, lerp(1.35, 1.5, u)], at: [0, .92, lerp(.32, .36, u)], fov: 38 }; }
  if (t < 9) { const p = M.remaja.carry('hips', M.remaja.def.hips[1]), u = st(7.5, 8.1, t); return { pos: [lerp(-1.5, -1.25, u), lerp(1.5, 1.0, u), p.z + lerp(3.6, 1.15, u)], at: [lerp(.0, -.12, u), lerp(1.7, .82, u), p.z + lerp(0, .02, u)], fov: lerp(46, 30, u) }; }
  if (t < 13) { const e = eye(M.anak), u = st(9, 13, t); return { pos: [e.x + lerp(.2, .1, u), e.y + .015, .1 + lerp(.86, .72, u)], at: [e.x, e.y + .005, .1], fov: 21 }; }
  const u = st(13.5, 15.4, t); return { pos: [lerp(-.4, -.9, u), lerp(1.5, 2.15, u), lerp(6.6, 4.9, u)], at: [lerp(-.3, -.12, u), lerp(1.5, .42, u), lerp(-1, .55, u)], fov: lerp(42, 40, u) };
}
// ---------- measuring marks over the picture ----------
const pin = p => { const q = new V3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).project(Ink3.cam); return [(q.x * .5 + .5) * W, (.5 - q.y * .5) * H]; };
function note(g, text, x, y, size = 38, align = 'center') { g.save(); g.font = `700 ${size}px Futura, "Trebuchet MS", sans-serif`; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = INK; g.fillStyle = '#FFE9B0'; g.strokeText(text, x, y); g.fillText(text, x, y); g.restore(); }
function dot(g, p, text, dx = 60, dy = -60) { const [x, y] = pin(p); g.save(); g.strokeStyle = '#FFE9B0'; g.fillStyle = '#E5484D'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.stroke(); g.restore(); note(g, text, x + dx, y + dy + (dy < 0 ? -14 : 40), 34, dx > 0 ? 'left' : 'right'); }
function marks(g, t) {
  if (t < 3) for (const [id, who, x] of ROW) { const q = proportions(TOONS[who]), s = q.head; for (let i = 0; i <= Math.floor(q.heads); i++) { const [a, y] = pin([x - .3, q.height - i * s, 0]), [b] = pin([x + .3, 0, 0]); g.strokeStyle = 'rgba(255,233,176,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); } const [cx, cy] = pin([x, 0, .2]); note(g, `1 : ${q.heads.toFixed(1)}`, cx, cy + 70); note(g, `${q.height.toFixed(2)} m`, cx, cy + 116, 32); }
  else if (t < 6.6) { if (t > 3.6 && t < 4.7) dot(g, grip(), { rightHandGrip: gun.root.parent === M.anak.sockets.rightHandGrip ? 'grip: tangan anak' : 'grip: tangan kakek' }[gun.heldAt()], 90, 210); if (t > 5.3) dot(g, gun.socketAt('muzzleTip').p, 'muzzleTip', -50, -190); }
  else if (t > 8.1 && t < 9) dot(g, M.remaja.socketAt('holster').p, 'holster', -120, -150);
  else if (t >= 9 && t < 13) note(g, { crying: 'menangis', angry: 'marah', talking: 'bicara', laughing: 'tertawa' }[FACES.filter(f => t >= f[0]).at(-1)[1]], W / 2, H * .87, 54); else if (t > 15.1) note(g, 'pose jatuh', W / 2, H * .87, 54);
}
function drawFrame(t) {
  World3.show(t < 6.6 || t >= 9 ? 'ladang' : 'gerbang'); World3.mood(t < 3 || t >= 13 ? DAY : DUSK, { at: [0, 0, t < 9 && t >= 6.6 ? -1 : 0], ry: t >= 9 && t < 13 ? sunTo(.12, 1) : t >= 6.6 && t < 9 ? sunTo(-.35, -1) : t >= 3 && t < 6.6 ? sunTo(1, .35) : 0, shadowReach: t < 9 && t >= 3 ? 5 : 9 });
  World3.frame(t, tt => { people(SHOTS.some(n => t - n > -.03 && t - n < .13) ? t : tt); return camera(tt); }, { samples: t > 3.1 && t < 4.9 || t > 13.4 && t < 14.7 ? 8 : 2, bg: t >= 9 && t < 13 ? 9 : 4, cuts: [...CUTS, ...SHOTS, 13.4], pre: (tt, c) => { if (flash.on) { flash.root.lookAt(...c.pos); flash.root.updateMatrixWorld(true); } } }); marks(Stage.g, t);
}
const GATE = { who: () => ({ ...M, pistol: gun }), say: [{ text: 'empat orang', at: [.4, 2.6], count: 4, of: ROW.map(r => r[0]) }, { text: 'tangis berhenti', at: [10.4, 10.9], who: 'anak', state: 'crying', on: false }, { text: 'tertawa', at: [12.2, 12.9], who: 'anak', state: 'laughing' }, { text: 'roboh', at: [14, 15.5], who: 'ayah', lying: true }], loose: [] };
