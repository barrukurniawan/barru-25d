// TEMPLATE. Copy this file to tools/archetypes/<your-id>.mjs, change id + category ('humans'), move the points, then:
//   node tools/build-assets.mjs <your-id> && node tools/validate-assets.mjs && node tools/preview.mjs out.png 900 assets/humans/<your-id>.svg
// Points are [x, y] in units (700 = 1 m); [x, y, 1] is a hard corner. Shapes are closed and smooth. Never add gradients, strokes or a face.
import { arm, leg, boot, belt, mir } from '../lib/parts.mjs';
const body = {
  id: 'template-body', category: '_template', title: 'Template body', shape: 'say the ONE geometric shape here', heightMeters: 1.75, view: 'front', viewBox: [0, 0, 1000, 1400], ground: 1340,
  use: 'who can this be?', tags: ['strong', 'old', 'rich'],
  // chin lands about 20 units above neckAnchor. headScale = head height in units / 300
  neckAnchor: { x: 500, y: 340 }, headScale: .68, zIndex: 40, fitHeads: ['square'],
  palette: { skin: ['#E8957F', '#B05C62'], primary: ['#8F9BC8', '#5F689C'], secondary: ['#5A4668', '#3A2C4C'], leather: ['#7A4A35', '#4C2B2B'], cloak: ['#D9533C', '#962F3C'] },
  draw(A) {
    const X = 500, side = s => p => s < 0 ? [2 * X - p[0], p[1]] : p;   // write the right half once, mirror it
    const one = s => { const m = side(s); return arm(A, s, { S: m([640, 460]), E: m([690, 650]), W: m([670, 830]), up: [96, 100, 84], fo: [84, 82, 56], su: 'primary', sf: 'primary', hand: 1, z: 30, foreOver: '' }); };
    const oneLeg = s => { const m = side(s); return leg(A, s, { H: m([556, 850]), K: m([568, 1060]), F: m([576, 1276]), up: [120, 110, 92], lo: [90, 84, 64], su: 'secondary', sl: 'secondary', foot: boot(A, ...m([576, 1276]), s, 1, 'leather', { shaft: 60, w: 40 }) }); };
    const torso = A.shape(mir([[500, 280], [540, 284], [544, 350], [590, 400], [500, 460]], X), 'skin', { shades: [[[460, 326], [500, 350], [540, 320], [600, 400], [500, 470], [480, 370]]] })   // neck: reaches 60 units above the anchor so the jaw covers its end
      + A.shape(mir([[500, 440], [560, 382, 1], [630, 410], [664, 480], [640, 660], [630, 880, 1], [500, 896]], X), 'primary', { sh: [50, 6], lines: [[[[440, 560], [446, 660], [438, 760]], 4.5], [[[560, 560], [554, 660], [562, 760]], 4.5]] })
      + belt(A, 366, 634, 770, 40, 10, 'leather', { buckle: 28, bs: 'leather' });
    const cloak = A.shape([[380, 400], [620, 400], [740, 520], [800, 900], [830, 1200, 1], [500, 1226], [170, 1200, 1], [200, 900], [260, 520]], 'cloak', { sh: [60, 0] });
    return [   // back to front; z must rise. Required ids: torso, leftArm, rightArm, legs, cloak_optional
      A.g('cloak_optional', [500, 400], cloak, { z: 0, optional: true, hide: true }), A.g('legs', [500, 850], oneLeg(-1) + oneLeg(1), { z: 10 }), A.g('torso', [500, 850], torso, { z: 20 }), one(-1), one(1)];
  }
};
const head = { id: 'template-head', category: '_template', title: 'Template head', use: 'blank head for tracing: crown y 70, chin y 370, neck joint (200,400)', view: 'front', viewBox: [0, 0, 400, 480], ground: 400, socket: { x: 200, y: 400 }, fitBodies: ['any'], palette: { skin: ['#E8957F', '#B05C62'] },
  draw: A => [A.g('headBack', [200, 220], '', { z: 0 }), A.g('skull', [200, 370], A.shape([[200, 70], [284, 92], [320, 190], [300, 300], [250, 356], [200, 370], [150, 356], [100, 300], [80, 190], [116, 92]], 'skin', { sh: [34, 4], lines: [[[[90, 200], [200, 206], [310, 200]], 3], [[[200, 90], [204, 220], [200, 350]], 3]] }), { z: 10 }), A.g('mouth', [200, 312], '', { z: 20 }), A.g('eyes', [200, 200], '', { z: 24 }), A.g('brows', [200, 164], '', { z: 28 }), A.g('headFront', [200, 120], '', { z: 30 })] };
export default [body, head];
