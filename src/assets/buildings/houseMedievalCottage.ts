import * as THREE from 'three';
import {
  archOutline,
  beam,
  box,
  Builder,
  coverRoof,
  doorLeaf,
  drawnStones,
  gableOutline,
  ivy,
  lantern,
  placement,
  plate,
  roofHeight,
  roofPoint,
  stone,
  windowUnit,
  type GableRoof,
} from '../../core/build';
import { createRng, lumpGeometry, mix, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface CottageOptions extends CommonOptions {
  /** 0 = closed, 1 = wide open */
  doorOpen?: number;
  /** climbing plants on the front corner */
  ivy?: boolean;
}

type CottageRig = { door: THREE.Group; lantern: THREE.Group };

const WIDTH = 7.2;
const DEPTH = 5;
const FLOOR = 2.7;

/** Half-timbered house with a jettied front gable, a dormer and a stone chimney. The front looks to +Z. */
export function createHouseMedievalCottage(options: CottageOptions = {}): AssetInstance<CottageRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2000);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('walls', 'envPrimary', { paint: 'plaster', outline: 0.022 })
    .bin('base', 'mortar', { paint: 'stone' })
    .bin('stones', 'stone')
    .bin('stonesDark', 'stoneAlt')
    .bin('timber', 'envSecondary', { paint: 'wood' })
    .bin('boards', 'woodAlt', { outline: 0.02 })
    .bin('tiles', 'roof', { inkDepth: 0.02 })
    .bin('trim', 'wood')
    .bin('shutters', 'envAccent', { paint: 'wood' })
    .bin('door', 'wood')
    .bin('iron', 'metal', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('leaves', 'foliage', { hardEdges: false })
    .bin('leavesDark', 'foliageDark', { hardEdges: false })
    .bin('flowers', 'envAccent', { paint: 'plain', hardEdges: false });
  const [w, d] = [WIDTH / 2, DEPTH / 2];
  const roof: GableRoof = { length: WIDTH + 1, run: d + 0.65, eave: 2.55, ridge: 6.75, sag: 0.16, flare: 0.2 };
  const bay = { x: -1.45, front: d + 0.75, half: 1.7 };
  const bayRoof: GableRoof = { length: bay.front + 0.45, run: bay.half + 0.45, eave: 3.9, ridge: 6.45, sag: 0.05, flare: 0.13 };
  const dormer: GableRoof = { length: 1.9, run: 0.78, eave: 4.12, ridge: 4.92, flare: 0.04 };
  const T = 0.18;
  const post = (x: number, y0: number, y1: number, z: number, lean = 0): void => b.put('timber', beam([x - lean, y0, z], [x + lean, y1, z], T, 0.11, { wobble: 0.03, rng }));
  const rail = (x0: number, x1: number, y: number, z: number, high = T): void => b.put('timber', beam([x0, y, z], [x1, y, z], high, 0.12, { wobble: 0.03, rng }));

  // ground floor: stone plinth, plaster box, timber frame
  b.fill('base', box(WIDTH + 0.16, 0.62, DEPTH + 0.16));
  for (const [length, at, turn] of [[WIDTH + 0.16, [0, 0, d + 0.08], 0], [DEPTH + 0.16, [w + 0.08, 0, 0], Math.PI / 2], [DEPTH + 0.16, [-w - 0.08, 0, 0], -Math.PI / 2], [WIDTH + 0.16, [0, 0, -d - 0.08], Math.PI]] as [number, Vec3, number][]) {
    b.inside(at, turn, () => drawnStones(b, ['stones', 'stonesDark'], length, 0.62, 0.21, 1, (x, y) => placement([x, y, -0.01]), 0.07));
  }
  b.fill('walls', box(WIDTH, FLOOR - 0.55, DEPTH), [0, 0.55, 0]);
  const zf = d + 0.02;
  [-w + 0.09, -2.35, -0.55, 0.45, 2.3, w - 0.09].forEach((x) => post(x, 0.62, FLOOR, zf));
  rail(-w, -2.35, 0.7, zf);
  rail(-0.55, w, 0.7, zf);
  rail(-w - 0.05, w + 0.05, FLOOR, zf + 0.02, 0.24);
  rail(-w, -2.35, 1.7, zf, 0.14);
  post((w + 2.3) / 2, 0.75, FLOOR - 0.1, zf - 0.01, 0.42);
  for (const side of [1, -1]) {
    b.inside([side * w, 0, 0], (side * Math.PI) / 2, () => {
      [-d + 0.09, -0.85, 0.85, d - 0.09].forEach((x) => post(x, 0.62, FLOOR, 0.02));
      rail(-d, d, 0.7, 0.02);
      rail(-d - 0.05, d + 0.05, FLOOR, 0.04, 0.24);
      post(-1.65, 0.75, FLOOR - 0.1, 0.01, -0.42);
      post(1.65, 0.75, FLOOR - 0.1, 0.01, 0.42);
      // side gable
      b.fill('walls', plate(gableOutline(roof, d, FLOOR - 0.1), 0.02), [0, 0, 0]);
      const top = (x: number): number => roofHeight(roof, x) - 0.2;
      [-1.3, 0, 1.3].forEach((x) => post(x, FLOOR, top(x) - (x ? 0.1 : 0.2), 0.02));
      rail(-1.62, 1.62, 4.35, 0.03);
      b.inside([side > 0 ? -0.66 : 0.66, 3.15, 0.02], 0, () => windowUnit(b, { width: 0.62, height: 0.8, columns: 2, rows: 2 }));
    });
  }
  coverRoof(b, roof, {
    tiles: 'tiles',
    boards: 'boards',
    courses: 11,
    tileWidth: 0.4,
    skip: (x, z, y) => z > 0 && ((Math.abs(x - bay.x) < bayRoof.run - 0.3 && y < roofHeight(bayRoof, x - bay.x) - 0.25) || (Math.abs(x - 1.85) < 0.5 && z < 2.3 && y < roofHeight(dormer, x - 1.85) - 0.2)),
  });

  // jettied front gable over the door
  b.fill('walls', box(bay.half * 2, 1.45, bay.front - 0.4), [bay.x, FLOOR + 0.12, bay.front / 2 + 0.2]);
  b.inside([bay.x, 0, bay.front], 0, () => {
    b.fill('walls', plate(gableOutline(bayRoof, bay.half, FLOOR + 0.12), 0.02));
    rail(-bay.half - 0.12, bay.half + 0.12, FLOOR + 0.16, 0.05, 0.26);
    [-bay.half + 0.09, -0.62, 0.62, bay.half - 0.09].forEach((x) => post(x, FLOOR + 0.2, roofHeight(bayRoof, x) - 0.24, 0.04));
    rail(-bay.half, bay.half, 4.42, 0.05);
    post(-1.15, FLOOR + 0.3, 4.3, 0.03, 0.3);
    post(1.15, FLOOR + 0.3, 4.3, 0.03, -0.3);
    post(0, 4.5, roofHeight(bayRoof, 0) - 0.3, 0.04);
    b.put('timber', beam([-0.95, 4.45, 0.03], [-0.1, 5.5, 0.03], 0.14, 0.09));
    b.put('timber', beam([0.95, 4.45, 0.03], [0.1, 5.5, 0.03], 0.14, 0.09));
    b.inside([0, 3.22, 0.04], 0, () => windowUnit(b, { width: 0.94, height: 0.98, columns: 3, rows: 3 }));
    // carved brackets carry the overhang
    for (const x of [-bay.half + 0.1, bay.half - 0.1]) {
      const bend = [0, 1, 2, 3].map((i): Vec3 => [x, mix(1.75, FLOOR - 0.02, Math.sin((i / 3) * (Math.PI / 2))), mix(-0.68, -0.02, 1 - Math.cos((i / 3) * (Math.PI / 2)))]);
      for (let i = 0; i < 3; i++) b.put('timber', beam(bend[i], bend[i + 1], 0.16, 0.16, { face: [1, 0, 0] }));
    }
    for (let i = 0; i < 5; i++) b.put('timber', box(0.13, 0.15, 0.85), [mix(-bay.half + 0.35, bay.half - 0.35, i / 4), FLOOR - 0.08, -0.3]);
  });
  b.fill('boards', box(bay.half * 2, 0.1, bay.front - d), [bay.x, FLOOR + 0.05, (bay.front + d) / 2]);
  b.inside([bay.x, 0, bayRoof.length / 2], Math.PI / 2, () =>
    coverRoof(b, bayRoof, { tiles: 'tiles', boards: 'boards', courses: 7, tileWidth: 0.4, skip: (x, _z, y) => y < roofHeight(roof, bayRoof.length / 2 - x) - 0.15 }),
  );

  // dormer on the main slope
  b.fill('walls', box(1.1, 0.95, 1.5), [1.85, 3.32, 1.5]);
  b.inside([1.85, 0, 2.25], 0, () => {
    b.fill('walls', plate(gableOutline(dormer, 0.55, 3.6, 0.1), 0.02));
    b.inside([0, 3.7, 0.02], 0, () => windowUnit(b, { width: 0.58, height: 0.56, columns: 2, rows: 2 }));
    post(-0.52, 3.35, 4.2, 0.03);
    post(0.52, 3.35, 4.2, 0.03);
  });
  b.inside([1.85, 0, 1.52], Math.PI / 2, () => coverRoof(b, dormer, { tiles: 'tiles', boards: 'boards', courses: 3, tileWidth: 0.36 }));

  // window right of the door, shutters and flower box
  b.inside([1.38, 1.2, d + 0.03], 0, () => {
    windowUnit(b, { width: 1.05, height: 1.02, columns: 3, rows: 2, shutters: 'shutters' });
    b.put('trim', box(1.3, 0.22, 0.26, { wobble: 0.02, rng, taper: 1.06 }), [0, -0.36, 0.2]);
    for (let i = 0; i < 9; i++) {
      const x = mix(-0.56, 0.56, i / 8);
      b.put(i % 3 ? 'leaves' : 'leavesDark', lumpGeometry({ center: [0, 0, 0], radius: [0.12, 0.1, 0.11] }, { detail: 2, bumps: 9, bumpHeight: 0.2, seed: i + 3 }), [x, -0.1 + (rng() - 0.5) * 0.06, 0.2 + (rng() - 0.5) * 0.08]);
      for (let k = 0; k < 2; k++) b.put('flowers', new THREE.IcosahedronGeometry(0.036 + rng() * 0.016, 1), [x + (rng() - 0.5) * 0.12, -0.02 + rng() * 0.06, 0.28 + rng() * 0.06]);
    }
  });

  // door frame, steps and the dark passage behind the leaf
  const door = new THREE.Group();
  door.name = 'door';
  const [dw, dh] = [1.02, 2.0];
  b.inside([bay.x, 0.16, d], 0, () => {
    b.fill('glow', plate(archOutline(dw, dh, 'round'), 0.02), [0, 0.02, 0.02]);
    const ring = archOutline(dw + 0.34, dh + 0.17, 'round');
    b.put('timber', plate(ring, 0.16, [archOutline(dw, dh, 'round').map(([x, y]) => [x, y + 0.02])]));
    const blocks = 9;
    for (let i = 0; i < blocks; i++) {
      const a = mix(0.04, 0.96, i / (blocks - 1)) * Math.PI;
      const r = dw / 2 + 0.29;
      b.set(i % 3 ? 'stones' : 'stonesDark', stone(0.29, 0.25, 0.2, rng), placement([Math.cos(a) * r, dh - dw / 2 + Math.sin(a) * r, -0.01], [0, 0, a - Math.PI / 2]));
    }
    for (let i = 0; i < 5; i++) for (const side of [-1, 1]) b.put(i % 2 ? 'stones' : 'stonesDark', stone(i % 2 ? 0.34 : 0.26, 0.29, 0.2, rng), [side * (dw / 2 + (i % 2 ? 0.3 : 0.27)), 0.02 + i * 0.3, -0.01]);
  });
  b.put('stones', box(1.9, 0.16, 0.95, { wobble: 0.05, rng, taper: 0.96 }), [bay.x, 0, d + 0.5]);
  b.put('stonesDark', box(1.45, 0.13, 0.5, { wobble: 0.04, rng, taper: 0.96 }), [bay.x, 0.16, d + 0.27]);

  // chimney on the right gable
  const chimney: Vec3 = [w + 0.42, 0, -0.35];
  b.inside(chimney, 0, () => {
    b.fill('base', box(0.92, 3.3, 1.3, { taper: 0.97 }));
    b.fill('base', box(0.88, 0.7, 1.25, { taper: 0.8, taperZ: 0.66 }), [0, 3.3, 0]);
    b.fill('base', box(0.68, 3.45, 0.8), [0, 4, 0]);
    const faces: [number, number, number][] = [[0, 0.92, 1.3], [Math.PI / 2, 1.3, 0.92], [Math.PI, 0.92, 1.3], [-Math.PI / 2, 1.3, 0.92]];
    for (const [turn, across, away] of faces) {
      b.inside([0, 0, 0], turn, () => {
        drawnStones(b, ['stones', 'stonesDark'], across - 0.02, 3.25, 0.3, 1, (x, y) => placement([x * (1 - y * 0.009), y, away / 2 - 0.03 - y * 0.004], [-0.004, 0, 0]), 0.075, 1.5);
        const [a, z] = turn % Math.PI ? [0.8, 0.34] : [0.68, 0.4];
        b.inside([0, 4.02, z - 0.02], 0, () => drawnStones(b, ['stones', 'stonesDark'], a - 0.02, 3.3, 0.27, 1, (x, y) => placement([x, y, 0]), 0.06, 1.4));
      });
    }
    b.put('stones', box(1.0, 0.16, 1.12, { wobble: 0.03, rng }), [0, 7.38, 0]);
    b.put('stonesDark', box(0.62, 0.14, 0.72), [0, 7.54, 0]);
    for (const z of [-0.17, 0.17]) b.put('tiles', new THREE.CylinderGeometry(0.1, 0.13, 0.34, 9), [0, 7.84, z]);
  });

  // cracks in the plaster, loose lines on the beams
  for (const [x, y, z] of [[-2.9, 2.35, d + 0.012], [2.75, 1.25, d + 0.012], [0.05, 2.3, d + 0.012], [-2.75, 3.6, bay.front + 0.03]] as Vec3[]) {
    b.ink(stroke([[x, y, z], [x + 0.08, y - 0.12, z], [x + 0.03, y - 0.22, z], [x + 0.13, y - 0.34, z]], 0.016));
    b.ink(stroke([[x + 0.03, y - 0.22, z], [x - 0.07, y - 0.29, z]], 0.012));
  }
  if (options.ivy ?? true) {
    ivy(b, ['leaves', 'leavesDark'], [[w - 0.1, 0.1, d + 0.1], [w - 0.35, 1.1, d + 0.1], [w - 0.15, 2, d + 0.12], [w - 0.7, 2.6, d + 0.16]], [0, 0, 1], 0.42, 120);
    ivy(b, ['leaves', 'leavesDark'], [[w + 0.08, 0.1, d - 0.3], [w + 0.08, 1.1, d - 0.4], [w + 0.08, 2.1, d - 0.2]], [1, 0, 0], 0.36, 60);
  }
  b.flush(group, '', true);

  doorLeaf(b, dw, dh, 'round', { boards: 'door', iron: 'iron' });
  b.flush(door, 'door');
  door.position.set(bay.x - dw / 2, 0.18, d + 0.055);
  door.rotation.y = -(options.doorOpen ?? 0) * 1.75;
  group.add(door);

  // iron arm with a lantern that swings in the wind
  const lamp = new THREE.Group();
  lamp.name = 'lantern';
  const hook: Vec3 = [bay.x + 0.98, 2.28, d + 0.5];
  b.put('iron', beam([hook[0], hook[1] + 0.02, d], [hook[0], hook[1] + 0.02, d + 0.56], 0.04, 0.04));
  b.put('iron', beam([hook[0], hook[1] - 0.3, d], [hook[0], hook[1], d + 0.36], 0.03, 0.03));
  b.flush(group, 'arm');
  lantern(b, 0.52, { iron: 'iron', glow: 'glow' });
  b.flush(lamp, 'lantern');
  lamp.position.set(...hook);
  group.add(lamp);

  const socket = (name: string, at: Vec3): THREE.Object3D => {
    const mark = new THREE.Object3D();
    mark.name = name;
    mark.position.set(...at);
    group.add(mark);
    return mark;
  };
  const ridge = roofPoint(roof, 0.2, 0, 1);
  const sockets = { chimney: socket('chimneySocket', [chimney[0], 8, chimney[2]]), threshold: socket('thresholdSocket', [bay.x, 0.29, d + 0.5]), ridge: socket('ridgeSocket', [ridge.x, ridge.y, 0]) };
  const rig = { door, lantern: lamp };
  const meta = describe(
    {
      id: 'house-medieval-cottage',
      title: 'Half-timbered village house',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'village street, home of a hero, fairy tale; the door opens (rig.door.rotation.y 0 to -1.75), smoke goes on sockets.chimney',
      tags: ['house', 'village', 'medieval', 'timber', 'cottage'],
    },
    group,
    rig,
  );
  const phase = rng() * 6;
  return {
    group,
    rig,
    sockets,
    meta,
    update: (_delta, elapsed) => {
      lamp.rotation.z = Math.sin(elapsed * 1.9 + phase) * 0.07 + Math.sin(elapsed * 3.1) * 0.025;
      lamp.rotation.x = Math.sin(elapsed * 1.4 + phase) * 0.04;
    },
  };
}
