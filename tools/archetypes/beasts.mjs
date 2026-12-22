import { ticks, disc, cuff } from '../lib/parts.mjs';
import { jag, ell, xf } from '../lib/ink-svg.mjs';
import { beastLeg } from './warhorse.mjs';
const quad = {
  id: 'quadruped-generic', category: 'animals', title: 'Four-legged animal, generic', shape: 'deep chest, tucked waist', heightMeters: .86, heightNote: 'at the shoulder', view: 'side, facing right', viewBox: [0, 0, 1300, 1000], ground: 940,
  use: 'dog, wolf, fox, big cat, goat, calf: change head, colour, tail and scale', tags: ['dog', 'wolf', 'cat', 'goat', 'pet', 'wild'],
  neckAnchor: { x: 1000, y: 300 }, headScale: .72, zIndex: 40, fitHeads: ['dog'], variants: { dog: { scale: .8 }, wolf: { scale: 1 }, cat: { scale: .4 }, calf: { scale: 1.2 }, bear: { scale: 1.6, note: 'draw a new archetype for close-ups' } },
  palette: { coat: ['#C98A52', '#8A5148'], mark: ['#F1E3C4', '#BBA49C'], horn: ['#3A3038', '#221B24'], leather: ['#A23B3B', '#6C2433'], metal: ['#F4D978', '#C08F3A'] },
  draw(A) {
    const L = (id, J, up, lo, o) => beastLeg(A, id, J, up, lo, { ground: 940, paw: true, k: .86, ...o });
    const far = L('hindFarLeg', [[420, 560], [348, 742], [392, 888]], [140, 108, 60], [54, 42, 44], { mid: [410, 660], sh: [70, 0] }) + L('frontFarLeg', [[870, 580], [904, 740], [896, 888]], [104, 82, 58], [54, 42, 44], { sh: [64, 0] });
    const near = L('hindNearLeg', [[350, 520], [262, 748], [304, 890]], [210, 158, 66], [60, 46, 48], { mid: [348, 640], near: 1, sh: [24, 8], upLines: [[[[400, 560], [408, 630], [370, 690]], 4.5]] }) + L('frontNearLeg', [[826, 560], [820, 740], [808, 890]], [130, 98, 64], [60, 46, 48], { near: 1, sh: [22, 4], upLines: [[[[852, 620], [844, 680]], 4.5]] });
    const B = [[760, 392], [840, 350], [910, 270], [980, 220], [1040, 240], [1060, 310], [1020, 390], [980, 470], [966, 560], [910, 640], [800, 670], [680, 646], [560, 590], [450, 600], [330, 620], [250, 560], [240, 470], [290, 404], [400, 380], [580, 400]];
    const belly = [[1010, 330], [1070, 300], [1060, 420], [1000, 520], [980, 620], [900, 700], [700, 690], [540, 640], [560, 604], [700, 610], [820, 590], [900, 520], [950, 420]];
    const body = A.shape(B, 'coat', { sh: [16, 50], over: A.shape(belly, 'mark', { w: 4, sh: [20, 24] }), lines: [[[[880, 400], [930, 480], [900, 560]], 5], [[[780, 440], [800, 520], [780, 590]], 5], [[[470, 450], [500, 520], [480, 580]], 5]], marks: ticks([290, 410, 780, 540], 26, { len: 14, seed: 4, ang: .5 }) + ticks([880, 280, 990, 400], 10, { len: 13, seed: 6, ang: 1.9 }) });
    const tail = A.shape([[280, 410], [292, 490], [220, 500], [176, 484], [150, 500, 1], [130, 440], [84, 430, 1], [84, 370], [46, 330, 1], [66, 270], [56, 180, 1], [120, 230], [150, 300], [210, 366]], 'coat', { sh: [8, 34], lines: [[[[110, 300], [150, 380], [210, 430]], 4.5]] });
    const collar = cuff(A, [972, 344], [[1010, 260], [930, 430]], 176, 34, 'leather', { bulge: 12 }) + disc(A, 1036, 392, 20, 22, 'metal');
    return [A.g('tail', [276, 450], tail, { z: 4 }), A.g('legsFar', [640, 560], far, { z: 6, note: 'far pair, always in shade' }), A.g('body', [620, 520], body, { z: 20 }), A.g('legs', [580, 540], near, { z: 24, note: 'near pair' }), A.g('collar_optional', [972, 344], collar, { z: 30, optional: true, hide: true }), A.g('headSocket', [1000, 300], '', { z: 40, note: 'empty: the head goes here' })];
  }
};
const bird = {
  id: 'bird-generic', category: 'animals', title: 'Bird, generic', shape: 'teardrop on two sticks', heightMeters: .9, heightNote: 'to the top of the neck; scale freely', view: 'side, facing right', viewBox: [0, 0, 1000, 1000], ground: 940,
  use: 'crow, pigeon, chicken, goose, parrot, eagle: change head, colour and scale', tags: ['crow', 'pigeon', 'chicken', 'goose', 'messenger', 'omen'],
  neckAnchor: { x: 690, y: 262 }, headScale: .6, zIndex: 40, fitHeads: ['bird'], variants: { crow: { scale: .5 }, pigeon: { scale: .35 }, chicken: { scale: .5 }, goose: { scale: .9 }, eagle: { scale: .9 } },
  palette: { coat: ['#4C5A8C', '#2C3560'], mark: ['#7F8FC4', '#525F96'], horn: ['#E6A23C', '#A8692F'] },
  draw(A) {
    const leg = (id, H, K, F, o = {}) => { const T = (a, x, y) => [[F[0], F[1] - 6], [F[0] + x, 936 + y]], toe = a => A.limb([[F[0], F[1] - 4], [F[0] + a[0] * .5, F[1] + 12], [F[0] + a[0], F[1] + a[1]]], [20, 18, 8], 'horn', { w: 5, sh: [0, 6] });
      return A.g(id, H, A.g(`${id}Lower`, K, A.limb([K, F], [24, 22], 'horn', { w: 6, sh: o.far ? [30, 0] : [8, 0], lines: [.3, .5, .7].map(u => [[[K[0] - 10, K[1] + (F[1] - K[1]) * u], [K[0] + 10, K[1] + (F[1] - K[1]) * u + 3]], 3.5]) }) + toe([-54, 20]) + toe([80, 16]) + toe([58, 26])) + A.limb([H, K], [104, 48], 'coat', { sh: o.far ? [120, 0] : [26, 0] })); };
    const wing = (id, x, y, o = {}) => { const W = [[x, y], [x + 60, y + 50], [x + 40, y + 150], [x - 60, y + 230], [x - 180, y + 290], [x - 330, y + 330, 1], [x - 280, y + 280, 1], [x - 330, y + 262, 1], [x - 250, y + 220, 1], [x - 300, y + 190, 1], [x - 200, y + 130], [x - 110, y + 40]];
      return A.g(id, [x, y + 20], A.shape(W, 'coat', { sh: o.far ? [500, 0] : [14, 40], over: A.shape(xf(ell(0, 0, 120, 62, 10), x - 40, y + 70, 2.5), 'mark', { w: 4.5, sh: [10, 18] }), lines: [[[[x - 40, y + 170], [x - 150, y + 230], [x - 270, y + 276]], 4.5], [[[x - 80, y + 140], [x - 170, y + 190], [x - 260, y + 216]], 4.5]] }), o); };
    const B = [[650, 236], [690, 210], [740, 236], [752, 310], [748, 400], [770, 500], [746, 620], [660, 716], [540, 752], [420, 730], [320, 660], [250, 580], [330, 520], [440, 460], [540, 420], [610, 340]];
    const body = A.shape(B, 'coat', { sh: [18, 46], over: A.shape([[720, 330], [800, 420], [800, 620], [660, 760], [520, 780], [600, 690], [690, 590], [716, 460]], 'mark', { w: 4.5, sh: [10, 30] }), marks: ticks([640, 300, 720, 420], 12, { len: 14, seed: 4, ang: 1.8 }) + ticks([420, 600, 640, 700], 14, { len: 15, seed: 7, ang: 2.6 }) });
    const tail = A.shape([[380, 540], [390, 640], [300, 690], [180, 740, 1], [200, 690, 1], [110, 710, 1], [150, 650, 1], [70, 640, 1], [180, 580], [290, 530]], 'coat', { sh: [0, 40], lines: [[[[330, 590], [230, 640], [170, 652]], 4.5], [[[340, 630], [260, 676], [210, 690]], 4.5]] });
    return [A.g('farWing', [640, 440], wing('wingFar', 600, 440, { far: 1 }), { z: 3, note: 'only visible when raised' }), A.g('tail', [360, 590], tail, { z: 6 }), A.g('legsFar', [580, 700], leg('farLeg', [590, 700], [600, 790], [592, 912], { far: 1 }), { z: 8 }), A.g('body', [560, 580], body, { z: 20 }), A.g('legs', [520, 710], leg('nearLeg', [510, 710], [504, 800], [496, 914]), { z: 22 }), A.g('wing', [600, 450], wing('wingNear', 620, 440), { z: 26, note: 'rotate wingNear -40..-120 degrees to flap' }), A.g('headSocket', [690, 262], '', { z: 40, note: 'empty: the head goes here' })];
  }
};
export default [quad, bird];
