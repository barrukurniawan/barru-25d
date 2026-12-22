import { cuff, arm, leg, boot, disc, mir, ticks, hem } from '../lib/parts.mjs';
// pleated ruff collar: petals round an ellipse, one fold line per petal
const ruff = (A, x, y, rx, ry, n = 15) => A.shape(Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * Math.PI * 2, k = i % 2 ? .87 : 1.05; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]; }), 'accent', { sh: [34, 14], lines: Array.from({ length: n }, (_, i) => { const a = (i * 2 + 1) / (n * 2) * Math.PI * 2; return [[[x + Math.cos(a) * rx * .86, y + Math.sin(a) * ry * .86], [x + Math.cos(a) * rx * .46, y + Math.sin(a) * ry * .46]], 4.5]; }) });
export default {
  id: 'noble-pear', category: 'humans', title: 'Noble, pear-shaped', shape: 'pear', heightMeters: 1.72, view: 'front', viewBox: [0, 0, 1200, 1500], ground: 1440,
  use: 'king, landlord, rich merchant, greedy boss, comic official', tags: ['rich', 'fat', 'ruler', 'comic', 'greedy'],
  neckAnchor: { x: 600, y: 480 }, headScale: .74, zIndex: 40, fitHeads: ['round', 'square', 'elder'],
  palette: { skin: ['#F0A08C', '#BC6670'], primary: ['#B68FD6', '#7C5AA6'], secondary: ['#D9533C', '#962F3C'], accent: ['#EBC04A', '#B07C32'], leather: ['#A23B3B', '#6C2433'], metal: ['#F4D978', '#C08F3A'], cloak: ['#F1ECF4', '#B3A6CC'] },
  draw(A) {
    const X = 600, side = s => p => s < 0 ? [2 * X - p[0], p[1]] : p;
    const one = s => { const m = side(s), S = m([724, 586]), E = m([842, 762]), W = m([762, 914]);
      return arm(A, s, { S, E, W, up: [96, 118, 122], fo: [116, 126, 132], su: 'primary', sf: 'primary', hand: .96, sh: [30, 10], z: 30, upLines: [[[m([786, 738]), m([816, 722]), m([850, 728])], 4.5]], foreLines: [[[m([800, 800]), m([830, 806]), m([852, 796])], 4.5], [[m([790, 830]), m([770, 880])], 4]],
        foreOver: cuff(A, m([766, 906]), [m([842, 762]), m([762, 914])], 150, 44, 'accent') }); };
    const oneLeg = s => { const m = side(s); return leg(A, s, { H: m([662, 1130]), K: m([664, 1260]), F: m([668, 1384]), up: [90, 80, 70], lo: [66, 62, 56], su: 'secondary', sl: 'secondary', foot: boot(A, ...m([668, 1384]), s, .9, 'leather', { shaft: 22, w: 40, cuff: 0, toe: 1.15 }) }); };
    const H = hem(886, 314, 1368, 5, 16).map((p, i, a) => i === 0 || i === a.length - 1 ? [...p, 1] : p);
    const robe = [[522, 492, 1], [678, 492, 1], [752, 530], [806, 640], [884, 810], [938, 990], [930, 1140], [900, 1270], ...H, [300, 1270], [270, 1140], [262, 990], [316, 810], [394, 640], [448, 530]];
    const hemBand = [...hem(314, 886, 1322, 5, 16), ...H]; const Hb = hemBand.map((p, i) => i === 0 || i === 10 ? [p[0], p[1], 1] : p);
    const neck = A.shape([[548, 408], [652, 408], [656, 470], [664, 520], [600, 540], [536, 520], [544, 470]], 'skin', { shades: [[[540, 440], [600, 476], [664, 440], [700, 560], [620, 560], [600, 506], [540, 480]]] });
    const torso = A.shape(robe, 'primary', { sh: [92, 26], shades: [[[330, 1150], [450, 1236], [600, 1262], [760, 1236], [880, 1140], [830, 1230], [700, 1292], [600, 1302], [480, 1290], [380, 1236]]], lines: [[[[470, 640], [440, 760], [420, 860]], 4.5], [[[724, 650], [764, 770], [780, 850]], 4.5], [[[404, 1250], [386, 1310]], 5], [[[492, 1284], [484, 1350]], 5], [[[720, 1284], [728, 1350]], 5], [[[806, 1250], [822, 1310]], 5]], marks: ticks([330, 760, 870, 1120], 20, { len: 14, seed: 6, ang: 1.5 }) })
      + A.shape(Hb, 'accent', { sh: [92, 0], w: 5 })
      + A.shape([[562, 540, 1], [638, 540, 1], [650, 800], [656, 1000], [650, 1200], [642, 1392, 1], [558, 1392, 1], [550, 1200], [544, 1000], [550, 800]], 'accent', { sh: [34, 0], w: 6 })
      + [620, 720, 820, 920, 1020].map((y, i) => disc(A, 600, y, 20 + i, 19 + i, 'metal')).join('')
      + A.shape([[270, 1096, 1], [360, 1168], [480, 1208], [600, 1220], [720, 1208], [840, 1168], [930, 1096, 1], [922, 1144, 1], [838, 1216], [720, 1258], [600, 1270], [480, 1258], [362, 1216], [278, 1144, 1]], 'secondary', { sh: [80, 8], lines: [[[[380, 1186], [480, 1230], [600, 1242]], 4], [[[640, 1240], [740, 1226], [830, 1190]], 4]] })
      + ruff(A, 600, 528, 168, 60) + neck;
    const cloak = A.shape([[480, 500], [720, 500], [850, 600], [960, 800], [1040, 1050], [1090, 1400, 1], [960, 1424], [240, 1424], [110, 1400, 1], [160, 1050], [240, 800], [350, 600]], 'cloak', { sh: [70, 10], shades: [[[260, 1000], [600, 900], [940, 1000], [960, 1440], [240, 1440]]], marks: ticks([130, 760, 280, 1380], 12, { len: 26, w: 9, spread: .2, seed: 8 }) + ticks([930, 760, 1070, 1380], 12, { len: 26, w: 9, spread: .2, seed: 9 }) });
    const front = A.shape([[470, 508], [540, 560], [600, 572], [660, 560], [730, 508], [838, 580], [892, 700], [800, 752], [700, 700], [600, 690], [500, 700], [400, 752], [308, 700], [362, 580]], 'cloak', { sh: [46, 20], marks: ticks([340, 560, 860, 720], 26, { len: 24, w: 9, spread: .25, seed: 12 }), lines: [[[[480, 560], [470, 640], [480, 696]], 4], [[[720, 560], [730, 640], [720, 696]], 4]] }) + disc(A, 600, 600, 34, 34, 'metal');
    return [A.g('cloak_optional', [600, 500], cloak, { z: 0, optional: true, hide: true }), A.g('legs', [600, 1130], oneLeg(-1) + oneLeg(1), { z: 10 }), A.g('torso', [600, 1150], torso, { z: 20 }), one(-1), one(1), A.g('cloakFront_optional', [600, 500], front, { z: 35, optional: true, hide: true })];
  }
};
