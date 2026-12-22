// Picture catalog of every movement, one page per frame number: node engine/render.mjs examples/motions/catalog stills 0,1,2,3,4
// World3 pages 0 - 3: man3d, page 4: bear3d. Each cell shows the moment that explains the movement best; no entry in AT = 0.3 of a loop or the last pose.
const INK = '#141014', DURATION = 5, ROWS = 6;
const AT = { 'turn-around': .5, 'stand-up': .55, 'get-up': .95, jump: .8, 'jump-far': .85, 'look-around': .9, shrug: .6, think: 1.5, drink: 1.5, eat: .8, 'pick-up': .85, 'put-down': .85, throw: .42, dig: .55, chop: .6, surprised: .4, angry: .3, cheer: .31, takbir: .9, punch: .32, kick: .48, dodge: .24, 'hit-back': .2, faint: 1.1, roll: .5, 'land-hero': .9, 'blown-away': .45, robot: 1.65, 'frog-jump': .42, slip: .45, 'matrix-dodge': 1, 'cartoon-run': .5, sneeze: 1.1, spin: .8, cartwheel: .92, backflip: .8, bow: 1.2, salute: .7, 'dance-disco': .55, 'dance-chicken': .25, 'dance-floss': .22, cry: 1, 'crab-walk': .3, roar: 1, 'rear-up': 1.2, swipe: .45, slam: 1, bite: .28, hurt: .16, 'go-down': 1 };
const FRONT = new Set('wave shrug clap cross-arms hands-on-hips phone takbir pray-hands crab-walk electrocuted tornado dance-groove dance-disco dance-chicken dance-floss spin cartwheel headspin air-guitar robot shiver cheer puppet dance'.split(' '));
let men = [], bears = [], page;
async function build() { World3.init({ theme: 'day', shadowReach: 9, focus: [0, .5, 0] }); World3.floor('snow'); for (let i = 0; i < 5; i++) { const m = man3d({ clean: true }); World3.add(m); men.push(m); }; for (let i = 0; i < 4; i++) { const b = bear3d({ coat: 'brown' }); World3.add(b); bears.push(b); }; page = document.createElement('canvas'); page.width = W; page.height = H; }
function drawFrame(t) {
  const n = Math.round(t), kind = n < 4 ? 'man' : 'bear', all = Motion.list(kind), cast = kind === 'man' ? men : bears, cols = cast.length, wide = kind === 'man' ? 1.95 : 5.1, first = (kind === 'man' ? n : 0) * ROWS * cols, dist = kind === 'man' ? 48 : 60, g = page.getContext('2d'), k = kind === 'man' ? 1 : 2.35;
  men.forEach(m => m.on = kind === 'man'); bears.forEach(b => b.on = kind === 'bear'); World3.area.reach = 9 * k; g.fillStyle = '#F4EEDF'; g.fillRect(0, 0, W, H);
  for (let r = 0; r < ROWS; r++) {
    const row = all.slice(first + r * cols, first + (r + 1) * cols); if (!row.length) break; cast.forEach((c, i) => c.on = !!row[i]);
    World3.frame(0, () => ({ pos: [0, 2.2 * k, dist], at: [0, kind === 'man' ? 1.12 : 2.15, 0], fov: 2 * Math.atan(cols * wide * H / W / 2 / dist) * 180 / Math.PI, focus: dist }), { bg: 0, fg: 0, lw: 1.5, pre: () => row.forEach((m, i) => { const P = Motion.pose(kind, m.id, AT[m.id] ?? (m.loop ? m.seconds * .3 : m.seconds)); P.move = [0, 0, /turn|spin|tornado/.test(m.id) ? P.move[2] : 0]; if (/stairs/.test(m.id)) P.air = [0], P.fit = [1]; Motion.solve(cast[i], P, { x: (i - (cols - 1) / 2) * wide, ry: FRONT.has(m.id) ? .25 : .95 }); }) });
    g.drawImage(Stage.g.canvas, 0, H / 2 - 146, W, 276, 0, r * 318 + 8, W, 276); g.textAlign = 'center'; g.fillStyle = '#141014'; row.forEach((m, i) => { const x = (i + .5) * W / cols; g.font = '700 21px Futura'; g.fillText(m.id, x, r * 318 + 306); });
  }
  Stage.g.drawImage(page, 0, 0);
}
