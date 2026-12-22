import * as THREE from 'three';
import { beam, box, Builder, drum, grain, plate, pole } from '../../core/build';
import { createRng, lumpGeometry, mix, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface ModernBlockOptions extends CommonOptions {
  /** storeys above the shops, 2 to 14 */
  floors?: number;
  /** window columns on the front, 2 to 7 */
  bays?: number;
  /** share of windows with light behind them, 0 to 1 */
  lit?: number;
  /** false = no balconies: an office block */
  balconies?: boolean;
}

type ModernRig = { entrance: THREE.Group; fan: THREE.Group };

const FLOOR = 3.05;
const SHOP = 3.9;
const BAY = 2.75;

/** City block: shops with awnings, a grid of windows, balconies, and a roof with tank, vents and aerial. */
export function createBuildingModernBlock(options: ModernBlockOptions = {}): AssetInstance<ModernRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2300);
  const group = new THREE.Group();
  const floors = Math.max(2, Math.min(14, Math.round(options.floors ?? 6)));
  const bays = Math.max(2, Math.min(7, Math.round(options.bays ?? 4)));
  const lit = options.lit ?? 0.55;
  const balconies = options.balconies ?? true;
  const b = new Builder(kit, rng);
  b.bin('walls', 'envPrimary', { paint: 'plaster', outline: 0.04 })
    .bin('trim', 'envSecondary', { paint: 'stone' })
    .bin('plinth', 'stoneAlt')
    .bin('frames', 'metal', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('glass', 'glass', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('curtains', 'cloth', { castShadow: false })
    .bin('awning', 'envAccent', { paint: 'cloth' })
    .bin('awningLight', 'cloth')
    .bin('sign', 'envAccent', { paint: 'plain' })
    .bin('tank', 'wood')
    .bin('tankRoof', 'roofAlt', { paint: 'plain' })
    .bin('plants', 'foliage', { hardEdges: false });
  const width = bays * BAY + 0.9;
  const depth = 8.4;
  const top = SHOP + floors * FLOOR;
  const sideBays = 3;

  b.fill('walls', box(width, top, depth));
  b.fill('plinth', box(width + 0.14, 0.42, depth + 0.14));
  b.fill('trim', box(width + 0.36, 0.34, depth + 0.36), [0, SHOP - 0.34, 0]);

  const glazed = (w: number, h: number, y: number): void => {
    const on = rng() < lit;
    b.fill(on ? 'glow' : 'glass', box(w, h, 0.03), [0, y, 0.01]);
    if (rng() < 0.45) {
      const drop = rng() < 0.5 ? h * (0.22 + rng() * 0.4) : 0;
      if (drop) b.put('curtains', box(w * 0.98, drop, 0.02), [0, y + h - drop, 0.035]);
      else for (const side of [-1, 1]) b.put('curtains', box(w * 0.22, h, 0.02, { grain: 'y' }), [side * w * 0.38, y, 0.035]);
    }
  };
  const window = (w: number, h: number, y: number, columns: number): void => {
    glazed(w, h, y);
    b.put('frames', plate([[-w / 2 - 0.08, -0.08], [w / 2 + 0.08, -0.08], [w / 2 + 0.08, h + 0.08], [-w / 2 - 0.08, h + 0.08]], 0.1, [[[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]]), [0, y, 0]);
    for (let i = 1; i < columns; i++) b.put('frames', box(0.06, h, 0.07), [(i / columns - 0.5) * w, y, 0.035]);
    b.put('frames', box(w, 0.05, 0.06), [0, y + h * 0.68, 0.03]);
    b.put('trim', box(w + 0.42, 0.11, 0.26), [0, y - 0.19, 0.1]);
  };
  const airUnit = (x: number, y: number): void => {
    b.put('frames', box(0.78, 0.5, 0.34), [x, y, 0.2]);
    b.put('glass', new THREE.CircleGeometry(0.19, 14), [x - 0.13, y + 0.25, 0.378]);
    b.put('frames', new THREE.TorusGeometry(0.19, 0.022, 5, 16), [x - 0.13, y + 0.25, 0.38]);
    for (let k = 0; k < 3; k++) b.put('trim', box(0.16, 0.025, 0.02), [x + 0.24, y + 0.14 + k * 0.1, 0.375]);
  };
  const balcony = (w: number, y: number): void => {
    b.put('trim', box(w, 0.16, 1.05), [0, y, 0.5]);
    for (const side of [-1, 1]) {
      b.put('frames', box(0.05, 0.05, 1.0), [side * (w / 2 - 0.05), y + 1.08, 0.5]);
      for (let k = 0; k < 4; k++) b.put('frames', box(0.035, 0.94, 0.035), [side * (w / 2 - 0.05), y + 0.15, 0.2 + k * 0.25]);
    }
    b.put('frames', box(w, 0.07, 0.07), [0, y + 1.07, 0.98]);
    const posts = Math.round(w / 0.17);
    for (let i = 0; i <= posts; i++) b.put('frames', box(0.035, 0.94, 0.035), [mix(-w / 2 + 0.04, w / 2 - 0.04, i / posts), y + 0.15, 0.98]);
    if (rng() < 0.65) {
      for (let i = 0; i < 3; i++) {
        const x = (rng() - 0.5) * (w - 0.5);
        b.put('sign', box(0.28, 0.2, 0.2, { taper: 1.12 }), [x, y + 0.16, 0.75]);
        b.put('plants', lumpGeometry({ center: [0, 0, 0], radius: [0.2, 0.22, 0.17] }, { detail: 3, bumps: 11, bumpHeight: 0.24, seed: Math.floor(rng() * 90) }), [x, y + 0.5, 0.75]);
      }
    }
  };

  // window grid on all four sides
  const facade = (count: number, across: number, away: number, turn: number, front: boolean): void => {
    b.inside([Math.sin(turn) * away, 0, Math.cos(turn) * away], turn, () => {
      const pitch = (across - 0.9) / count;
      for (let i = 0; i <= count; i++) b.fill('trim', box(0.34, top - SHOP + 0.3, 0.16), [(i / count - 0.5) * (across - 0.42), SHOP - 0.1, 0.05]);
      for (let floor = 0; floor < floors; floor++) {
        const y = SHOP + floor * FLOOR;
        if (floor) b.fill('trim', box(across - 0.3, 0.13, 0.12), [0, y - 0.05, 0.04]);
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * pitch;
          b.inside([x, 0, 0], 0, () => {
            const open = front && balconies && (i % 3 === 1 || (count < 4 && i === 0));
            if (open) {
              window(1.7, 2.2, y + 0.24, 2);
              balcony(2.3, y + 0.05);
            } else {
              window(1.62, 1.5, y + 0.92, 2);
              if (rng() < (front ? 0.2 : 0.4)) airUnit(0.25, y + 0.14);
            }
          });
        }
      }
    });
  };
  facade(bays, width, depth / 2, 0, true);
  facade(sideBays, depth, width / 2, Math.PI / 2, false);
  facade(sideBays, depth, width / 2, -Math.PI / 2, false);
  facade(bays, width, depth / 2, Math.PI, false);

  // street level: shop windows with striped awnings, entrance in the middle bay
  const entry = Math.floor(bays / 2);
  const door = { width: 1.9, height: 2.55, x: (entry - (bays - 1) / 2) * BAY };
  b.inside([0, 0, depth / 2], 0, () => {
    for (let i = 0; i < bays; i++) {
      const x = (i - (bays - 1) / 2) * BAY;
      b.inside([x, 0, 0], 0, () => {
        if (i === entry) {
          b.fill('glass', box(door.width, door.height, 0.03), [0, 0.12, 0.01]);
          b.put('trim', plate([[-1.2, 0], [1.2, 0], [1.2, 3.1], [-1.2, 3.1]], 0.2, [[[-0.95, 0.001], [0.95, 0.001], [0.95, 2.68], [-0.95, 2.68]]]));
          b.put('frames', box(2.7, 0.13, 1.15), [0, 2.86, 0.55]);
          for (const side of [-1, 1]) b.put('frames', beam([side * 1.2, 3.35, 0.05], [side * 1.2, 2.98, 1.05], 0.035, 0.035));
          b.put('plinth', box(2.5, 0.12, 0.85, { wobble: 0.02, rng }), [0, 0, 0.42]);
          return;
        }
        const w = BAY - 0.5;
        b.fill('glow', box(w, 2.05, 0.03), [0, 0.62, 0.01]);
        b.put('frames', plate([[-w / 2 - 0.1, 0.5], [w / 2 + 0.1, 0.5], [w / 2 + 0.1, 2.78], [-w / 2 - 0.1, 2.78]], 0.12, [[[-w / 2, 0.62], [w / 2, 0.62], [w / 2, 2.67], [-w / 2, 2.67]]]));
        for (const u of [-0.17, 0.17]) b.put('frames', box(0.06, 2.05, 0.08), [u * w * 1.0, 0.62, 0.04]);
        // goods in the window
        for (let k = 0; k < 4; k++) b.put(k % 2 ? 'sign' : 'curtains', box(0.18 + rng() * 0.2, 0.25 + rng() * 0.4, 0.02), [mix(-w * 0.4, w * 0.4, (k + 0.5) / 4), 0.63, 0.03]);
        const stripes = 8;
        const run = 1.1;
        for (let k = 0; k < stripes; k++) {
          const sx = mix(-w / 2 - 0.18, w / 2 + 0.18, (k + 0.5) / stripes);
          const sw = (w + 0.36) / stripes;
          const bin = k % 2 ? 'awningLight' : 'awning';
          b.put(bin, beam([sx, 3.32, 0.04], [sx, 2.78, run], sw, 0.035, { face: [0, 1, 0.5] }));
          b.put(bin, plate([[-sw / 2, 0], [-sw / 2, -0.16], [-sw * 0.3, -0.25], [sw * 0.3, -0.25], [sw / 2, -0.16], [sw / 2, 0]], 0.025), [sx, 2.79, run - 0.02]);
        }
      });
    }
    b.put('sign', box(BAY * 1.35, 0.52, 0.12), [((entry > 0 ? 0 : 1) - (bays - 1) / 2) * BAY + (entry > 1 ? BAY / 2 : 0), SHOP + 0.12, 0.2]);
  });

  // side walls at street level: two small windows, a meter box and a drain pipe
  for (const side of [1, -1]) {
    b.inside([(side * width) / 2, 0, 0], (side * Math.PI) / 2, () => {
      for (const x of [-2.1, 1.3]) b.inside([x, 0, 0], 0, () => window(1.35, 0.95, 1.75, 2));
      b.put('frames', box(0.55, 0.8, 0.2), [-0.45, 1.15, 0.1]);
      b.put('sign', box(0.62, 0.86, 0.03, { wobble: 0.02, rng }), [2.85, 1.3, 0.02]);
      b.put('curtains', box(0.44, 0.3, 0.02), [2.85, 1.7, 0.04]);
      b.fill('frames', drum(0.075, 0.075, top - 0.2, 8), [depth / 2 - 0.35, 0.15, 0.13]);
      for (let k = 0; k < floors + 1; k++) b.put('frames', box(0.24, 0.07, 0.2), [depth / 2 - 0.35, 2.4 + k * FLOOR, 0.1]);
    });
  }

  // roof
  b.inside([0, top, 0], 0, () => {
    b.fill('trim', box(width + 0.44, 0.3, depth + 0.44));
    for (const [w, d, x, z] of [[width + 0.44, 0.3, 0, depth / 2 + 0.07], [width + 0.44, 0.3, 0, -depth / 2 - 0.07], [0.3, depth, width / 2 + 0.07, 0], [0.3, depth, -width / 2 - 0.07, 0]]) b.fill('walls', box(w, 0.75, d), [x, 0.28, z]);
    b.fill('trim', box(width + 0.52, 0.1, 0.42), [0, 1.03, depth / 2 + 0.07]);
    b.fill('walls', box(2.9, 2.5, 2.6), [-width / 2 + 2.3, 0.28, -1]);
    b.fill('trim', box(3.2, 0.16, 2.9), [-width / 2 + 2.3, 2.78, -1]);
    b.put('frames', box(0.9, 1.95, 0.06), [-width / 2 + 2.3, 0.3, 0.32]);
    // water tank on legs
    const tx = width / 2 - 2.1;
    for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.put('frames', beam([tx + x, 0.28, z], [tx + x * 0.9, 1.9, z * 0.9], 0.13, 0.13));
    b.put('frames', beam([tx - 0.8, 0.4, 0.8], [tx + 0.75, 1.8, 0.74], 0.06, 0.06));
    b.put('frames', beam([tx + 0.8, 0.4, 0.8], [tx - 0.75, 1.8, 0.74], 0.06, 0.06));
    const staves = 18;
    for (let i = 0; i < staves; i++) {
      const a = (i / staves) * Math.PI * 2;
      b.put('tank', box(((Math.PI * 2 * 1.15) / staves) * 0.98, 1.9, 0.08, { grain: 'y', taper: 0.95, taperZ: 1 }), [tx + Math.sin(a) * 1.13, 1.88, Math.cos(a) * 1.13], [0, a, 0]);
    }
    b.fill('tank', drum(1.08, 1.05, 1.85, 18), [tx, 1.9, 0]);
    for (const y of [2.2, 3.35]) b.put('frames', new THREE.TorusGeometry(1.19, 0.03, 5, 28).rotateX(Math.PI / 2), [tx, y, 0]);
    b.put('tankRoof', new THREE.ConeGeometry(1.36, 0.85, 18), [tx, 4.2, 0]);
    // aerial and pipes
    b.put('frames', pole(3.4, 0.035, 6), [-width / 2 + 1.5, 4.5, -1.4], [0, 0, Math.PI / 2]);
    for (let k = 0; k < 4; k++) b.put('frames', pole(1.1 - k * 0.2, 0.022, 5), [-width / 2 + 1.5, 4.9 + k * 0.32, -1.4], [0, 0.4, 0]);
    for (const [x, h] of [[0.3, 1.2], [0.75, 0.9]]) b.put('frames', drum(0.13, 0.13, h, 10), [x, 0.28, 2.4]);
  });
  for (const [x, y] of [[-width / 2 + 0.7, SHOP + 1.2], [width / 2 - 0.6, top - 1.4]] as [number, number][]) {
    const z = depth / 2 + 0.135;
    b.ink(stroke([[x, y, z], [x + 0.06, y - 0.2, z], [x - 0.03, y - 0.38, z], [x + 0.05, y - 0.62, z]], 0.022));
  }
  b.flush(group, '', true);

  // glass door
  const entrance = new THREE.Group();
  entrance.name = 'entrance';
  const leaf = door.width / 2 - 0.02;
  b.put('frames', plate([[0, 0], [leaf, 0], [leaf, door.height], [0, door.height]], 0.07, [[[0.1, 0.24], [leaf - 0.1, 0.24], [leaf - 0.1, door.height - 0.1], [0.1, door.height - 0.1]]]));
  b.fill('glow', box(leaf - 0.16, door.height - 0.3, 0.02), [leaf / 2, 0.2, 0.03]);
  b.put('sign', box(0.05, 0.62, 0.06), [leaf - 0.18, 0.95, 0.1]);
  b.flush(entrance, 'entrance');
  entrance.position.set(door.x - door.width / 2, 0.12, depth / 2 + 0.06);
  group.add(entrance);
  b.put('frames', plate([[0, 0], [leaf, 0], [leaf, door.height], [0, door.height]], 0.07, [[[0.1, 0.24], [leaf - 0.1, 0.24], [leaf - 0.1, door.height - 0.1], [0.1, door.height - 0.1]]]), [door.x + 0.02, 0.12, depth / 2 + 0.06]);
  b.fill('glow', box(leaf - 0.16, door.height - 0.3, 0.02), [door.x + 0.02 + leaf / 2, 0.32, depth / 2 + 0.09]);
  b.flush(group, 'fixed');

  // roof vent that turns
  const fan = new THREE.Group();
  fan.name = 'fan';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    b.put('frames', grain(box(0.2, 0.55, 0.02, { taper: 0.6 }), 'y'), [Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3], [0, a + 0.7, 0]);
  }
  b.put('frames', new THREE.SphereGeometry(0.33, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), [0, 0.52, 0]);
  b.flush(fan, 'fan');
  fan.position.set(-0.35, top + 0.62, 2.0);
  group.add(fan);
  b.put('frames', drum(0.26, 0.26, 0.36, 12), [-0.35, top + 0.28, 2.0]);
  b.flush(group, 'vent');

  const socket = (name: string, at: Vec3): THREE.Object3D => {
    const mark = new THREE.Object3D();
    mark.name = name;
    mark.position.set(...at);
    group.add(mark);
    return mark;
  };
  const sockets = { sign: socket('signSocket', [((entry > 0 ? 0 : 1) - (bays - 1) / 2) * BAY + (entry > 1 ? BAY / 2 : 0), SHOP + 0.38, depth / 2 + 0.27]), threshold: socket('thresholdSocket', [door.x, 0.12, depth / 2 + 0.6]), roof: socket('roofSocket', [0, top + 0.28, 1]) };
  const rig = { entrance, fan };
  const meta = describe(
    {
      id: 'building-modern-block',
      title: 'City block with shops',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'city street, office, flat; floors, bays, lit and balconies change the block, two or three of them side by side make a street; text goes on sockets.sign',
      tags: ['building', 'city', 'modern', 'apartment', 'office', 'shop'],
    },
    group,
    rig,
  );
  return {
    group,
    rig,
    sockets,
    meta,
    update: (_delta, elapsed) => {
      fan.rotation.y = elapsed * 2.6;
    },
  };
}
