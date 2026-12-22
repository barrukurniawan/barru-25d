// Test sheet for 3D characters: the camera walks once round the man (0-5 s), then once round the bear (5-10 s).
// Do this first with every new 3D character: a mistake that is invisible from the front shows up here.
const INK = '#141414', DURATION = 10; let M, HT, B, F;
async function build() { Ink3.init(); F = sunsetField(); M = man3d(); HT = hat3d(); B = bear3d(); F.setSoil(0); }
function pose(t) {
  const man = t < 5; M.on = HT.on = man; B.on = !man;
  if (man) { M.rest(); M.stage(1); M.blink(t % 2 > 1.85 ? 1 : 0); for (const [n, s] of [['L', 1], ['R', -1]]) M.fist(n, .22).turn('up' + n, 0, 0, -s * .3).turn('lo' + n, -.25, 0, -s * .1); M.root.updateMatrixWorld(true); M.b.head.getWorldQuaternion(HT.root.quaternion); HT.root.position.copy(M.carry('head', [0, 1.838, -.012])); }
  else { B.rest(); B.turn('jaw', 0, 0, -.45 - .23 * Math.sin(t * 5)).turn('head', 0, 0, -.05); }
}
function cam(t) { const a = t / 5 * TAU; return t < 5 ? { pos: [Math.sin(a) * 4.6, 1.3, Math.cos(a) * 4.6], at: [0, .98, 0], fov: 30, focus: 4.6, bg: 10, lw: 1.7 } : { pos: [Math.sin(a) * 9.6, 1.7, Math.cos(a) * 9.6], at: [.2, 2.05, 0], fov: 30, focus: 9.4, bg: 14, lw: 1.7 }; }
function drawFrame(t) { Ink3.frame(t, cam, pose, 2); }
