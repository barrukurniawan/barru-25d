import { cuff, arm, leg, boot, disc, mir, ticks, hem } from '../lib/parts.mjs';
export default {
  id: 'youth-petite', category: 'humans', title: 'Youth, petite', shape: 'small bean, 4 heads tall', heightMeters: 1.21, view: 'front', viewBox: [0, 0, 800, 1000], ground: 940,
  use: 'child, pupil, apprentice, small sidekick, young witness', tags: ['young', 'small', 'innocent', 'poor', 'sidekick'],
  neckAnchor: { x: 400, y: 330 }, headScale: .72, zIndex: 40, fitHeads: ['youth', 'round'],
  palette: { skin: ['#EFA48C', '#B8646C'], primary: ['#E4603C', '#A83A3C'], secondary: ['#3E4F96', '#27306A'], accent: ['#F1E3C4', '#BBA49C'], leather: ['#8A5A3E', '#583530'], cloak: ['#5E8F6B', '#365C55'] },
  draw(A) {
    const X = 400, side = s => p => s < 0 ? [2 * X - p[0], p[1]] : p;
    const one = s => { const m = side(s), S = m([478, 402]), E = m([520, 522]), W = m([502, 634]);
      return arm(A, s, { S, E, W, up: [64, 60, 50], fo: [48, 48, 36], su: 'skin', sf: 'skin', hand: .62, sh: [14, 4], z: 30,
        over: A.limb([m([474, 396]), m([492, 440]), m([506, 480])], [80, 90, 92], 'primary', { flat: 'e', sh: [22, 8], lines: [[[m([466, 466]), m([486, 456]), m([504, 460])], 4]] }) + cuff(A, m([508, 484]), [m([492, 440]), m([508, 484])], 98, 18, 'accent') }); };
    const oneLeg = s => { const m = side(s); return leg(A, s, { H: m([442, 640]), K: m([452, 768]), F: m([460, 899]), up: [104, 100, 96], lo: [52, 50, 36], su: 'secondary', sl: 'skin', sh: [22, 4], loFirst: true, loLines: [[[m([446, 806]), m([454, 812])], 3.5]], foot: A.limb([m([457, 852]), m([460, 896])], [46, 46], 'accent', { sh: [14, 0], w: 6 }) + boot(A, ...m([460, 899]), s, .66, 'leather', { shaft: 16, w: 42, cuff: 0, toe: .9 }), over: cuff(A, m([453, 792]), [m([442, 640]), m([452, 768])], 108, 20, 'secondary') }); };
    const shirt = [[346, 352, 1], [400, 384], [454, 352, 1], [500, 372], [520, 420], [508, 520], [520, 610], [528, 668, 1], [464, 676], [400, 670], [336, 676], [272, 668, 1], [280, 610], [292, 520], [280, 420], [300, 372]];
    const torso = A.shape(mir([[400, 276], [430, 280], [430, 330], [462, 360], [440, 410], [400, 420]], X), 'skin', { shades: [[[366, 316], [400, 338], [434, 312], [470, 360], [440, 430], [420, 380], [380, 354]]] })
      + A.shape(shirt, 'primary', { sh: [44, 6], shades: [[[300, 590], [400, 612], [508, 590], [500, 612], [400, 630], [306, 612]]], lines: [[[[330, 460], [340, 540], [330, 600]], 4], [[[462, 470], [456, 540], [466, 600]], 4], [[[360, 630], [356, 670]], 4], [[[440, 630], [444, 670]], 4]], marks: ticks([310, 450, 490, 640], 8, { len: 10, seed: 3 }) })
      + A.shape([[338, 356, 1], [352, 344, 1], [400, 376], [448, 344, 1], [462, 356, 1], [400, 402]], 'accent', { sh: [14, 0], w: 5 });
    const cloak = A.shape([[330, 360], [470, 360], [550, 440], [590, 600], [612, 800, 1], [500, 822], [400, 808], [300, 822], [188, 800, 1], [210, 600], [250, 440]], 'cloak', { sh: [40, 0], lines: [[[[250, 520], [236, 640], [226, 780]], 4.5], [[[550, 520], [564, 640], [574, 780]], 4.5]] });
    const front = A.shape([[322, 384], [344, 342], [400, 392], [456, 342], [478, 384], [440, 424], [400, 440], [360, 424]], 'cloak', { sh: [18, 10], w: 6 }) + A.shape([[388, 424], [404, 426], [410, 500], [420, 540], [400, 544], [394, 500]], 'cloak', { sh: [6, 0], w: 5 }) + disc(A, 400, 426, 16, 15, 'cloak');
    return [A.g('cloak_optional', [400, 360], cloak, { z: 0, optional: true, hide: true }), A.g('legs', [400, 640], oneLeg(-1) + oneLeg(1), { z: 10 }), A.g('torso', [400, 640], torso, { z: 20 }), one(-1), one(1), A.g('cloakFront_optional', [400, 360], front, { z: 35, optional: true, hide: true })];
  }
};
