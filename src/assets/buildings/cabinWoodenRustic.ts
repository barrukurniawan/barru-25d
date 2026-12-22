import * as THREE from 'three';
import {
  beam,
  box,
  Builder,
  coverRoof,
  doorLeaf,
  drawnStones,
  gableOutline,
  grain,
  lantern,
  placement,
  plate,
  pole,
  roofHeight,
  roofPoint,
  windowUnit,
  type GableRoof,
} from '../../core/build';
import { createRng, fromTriangles, lumpGeometry, mix, pressToGround, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface CabinOptions extends CommonOptions {
  /** 0 = closed, 1 = wide open */
  doorOpen?: number;
  /** thick snow on the roof, on the porch and round the walls */
  snow?: boolean;
}

type CabinRig = { door: THREE.Group; lantern: THREE.Group };

/** Log cabin with a covered porch, a shingle roof and a field-stone chimney. The gable with the door looks to +Z. */
export function createCabinWoodenRustic(options: CabinOptions = {}): AssetInstance<CabinRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('logs', 'wood', { hardEdges: false, inkDepth: 0.025 })
    .bin('logEnds', 'cloth', { paint: 'wood' })
    .bin('core', 'woodAlt', { outline: 0.02 })
    .bin('boards', 'woodAlt')
    .bin('gable', 'wood')
    .bin('shingles', 'roofAlt', { paint: 'wood', inkDepth: 0.02 })
    .bin('trim', 'envSecondary', { paint: 'wood' })
    .bin('door', 'wood')
    .bin('stones', 'stone')
    .bin('stonesDark', 'stoneAlt')
    .bin('mortar', 'mortar', { paint: 'stone' })
    .bin('iron', 'metal', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('moss', 'moss', { paint: 'leaf', hardEdges: false })
    .bin('snow', 'snow', { hardEdges: false, inkGroup: 'snow', outline: 0.014 });
  // ridge along Z: the frame of the roof is turned by 90 degrees
  const [w, d] = [2.9, 3];
  const LOG = 0.145;
  const base = 0.42;
  const rows = 9;
  const top = base + rows * LOG * 1.82;
  const roof: GableRoof = { length: d * 2 + 2.9, run: w + 0.75, eave: 2.35, ridge: 5.15, sag: 0.13, flare: 0.05 };
  const roofZ = 0.95;

  // field stones and floor
  for (const [x, z] of [[-w, d], [0, d], [w, d], [-w, -d], [w, -d], [-w, 0], [w, 0], [-w, d + 2], [w, d + 2]]) {
    b.put(rng() < 0.5 ? 'stones' : 'stonesDark', pressToGround(lumpGeometry({ center: [0, 0.16, 0], radius: [0.42, 0.24, 0.34] }, { detail: 2, bumps: 8, bumpHeight: 0.16, seed: Math.floor(rng() * 99) })), [x, 0, z]);
  }
  b.fill('core', box(w * 2 - 0.1, top - 0.22, d * 2 - 0.1), [0, 0.22, 0]);

  // walls of round logs with crossed ends
  const logEnd = (at: Vec3, turn: number, radius: number): void => {
    b.put('logEnds', grain(new THREE.CylinderGeometry(radius * 0.86, radius * 0.86, 0.02, 12).rotateX(Math.PI / 2), 'x'), at, [0, turn, 0]);
    b.inside(at, turn, () => b.ink(tube(Array.from({ length: 13 }, (_, i): Vec3 => [Math.cos((i / 12) * 6.1) * radius * 0.5, Math.sin((i / 12) * 6.1) * radius * 0.5, 0.012]), () => 0.007, 4)));
  };
  const door = { x: -0.75, width: 1.0, height: 1.95 };
  const window = { x: 1.25, width: 1.0, low: 0.95, height: 0.86 };
  const layLog = (from: number, to: number, y: number, z: number): void => {
    if (to - from > 0.1) b.put('logs', pole(to - from, LOG * (0.96 + rng() * 0.09), 9), [(from + to) / 2, y, z], [0, 0, (rng() - 0.5) * 0.006]);
  };
  for (let row = 0; row < rows; row++) {
    const y = base + (row + 0.5) * LOG * 1.82;
    let over = 0.34 + rng() * 0.1;
    while (over > 0.02 && roofHeight(roof, w + over) - 0.16 < y + LOG) over -= 0.04;
    // front: openings for door and window
    const cuts = [
      ...(y < base + door.height ? [[door.x - door.width / 2 - 0.08, door.x + door.width / 2 + 0.08]] : []),
      ...(y > window.low + base - 0.4 && y < window.low + base - 0.4 + window.height + 0.12 ? [[window.x - window.width / 2 - 0.06, window.x + window.width / 2 + 0.06]] : []),
    ];
    let x = -w - over;
    for (const [l, r] of cuts) {
      layLog(x, l, y, d);
      x = r;
    }
    layLog(x, w + over, y, d);
    layLog(-w - over, w + over, y, -d);
    logEnd([-w - over, y, d], -Math.PI / 2, LOG);
    logEnd([w + over, y, d], Math.PI / 2, LOG);
    if (row < rows - 1) for (const side of [-1, 1]) {
      const long = d * 2 + (0.34 + rng() * 0.08) * 2;
      b.put('logs', pole(long, LOG * (0.96 + rng() * 0.09), 9), [side * w, y + LOG * 0.9, 0], [0, Math.PI / 2, 0]);
      logEnd([side * w, y + LOG * 0.9, long / 2], 0, LOG);
    }
  }

  // gables of upright boards
  const gable = gableOutline(roof, w, top - 0.1, 0.16);
  b.fill('core', plate(gable, 0.04), [0, 0, d - 0.06]);
  b.fill('core', plate(gable, 0.04), [0, 0, -d + 0.02]);
  const boards = 15;
  for (let i = 0; i < boards; i++) {
    const [l, r] = [mix(-w, w, i / boards) + 0.012, mix(-w, w, (i + 1) / boards) - 0.012];
    const high = (x: number): number => roofHeight(roof, x) - 0.17;
    const shape: [number, number][] = [[l, top + rng() * 0.05], [r, top + rng() * 0.05], [r, high(r)], [l, high(l)]];
    if (Math.min(high(l), high(r)) > top + 0.1) b.put('gable', grain(plate(shape, 0.05 + rng() * 0.02), 'y'), [0, 0, d]);
  }
  b.inside([0, 3.35, d + 0.065], 0, () => windowUnit(b, { width: 0.62, height: 0.62, columns: 2, rows: 2 }));
  b.put('trim', beam([-w - 0.1, top + 0.04, d + 0.05], [w + 0.1, top + 0.04, d + 0.05], 0.2, 0.12, { wobble: 0.03, rng }));

  // roof with purlins that stick out at the front
  b.inside([0, 0, roofZ], Math.PI / 2, () => {
    coverRoof(b, roof, { tiles: 'shingles', boards: 'boards', courses: 10, tileWidth: 0.3, round: 0.96, thickness: 0.05, worn: options.snow ? 0 : 0.02 });
    if (!options.snow) {
      for (let i = 0; i < 9; i++) {
        const [u, v, side] = [rng() - 0.5, 0.3 + rng() * 0.6, rng() < 0.6 ? -1 : 1];
        const p = roofPoint(roof, u * 0.94, v, side);
        b.put('moss', lumpGeometry({ center: [0, 0, 0], radius: [0.26 + rng() * 0.26, 0.15, 0.2 + rng() * 0.16] }, { detail: 4, bumps: 18, bumpHeight: 0.14, seed: i + 4 }), [p.x, p.y + 0.03, p.z], [side * Math.atan2(roof.ridge - roof.eave, roof.run), 0, 0]);
      }
    }
  });
  const front = roofZ + roof.length / 2;
  for (const [x, y] of [[0, roofHeight(roof, 0) - 0.3], [-1.75, roofHeight(roof, 1.75) - 0.32], [1.75, roofHeight(roof, 1.75) - 0.32]]) {
    b.put('logs', pole(front - d + 0.5, 0.1, 9), [x, y, (front + d) / 2 + 0.05], [0, Math.PI / 2, 0]);
    logEnd([x, y, front + 0.31], 0, 0.1);
  }

  // porch: deck, posts, rail, steps
  const deck = d + 2.1;
  const planks = 13;
  for (let i = 0; i < planks; i++) b.put('gable', box(w * 2 / planks - 0.014, 0.075, deck - d, { grain: 'z', wobble: 0.012, rng }), [mix(-w, w, (i + 0.5) / planks), base - 0.13, (deck + d) / 2]);
  b.put('trim', beam([-w, base - 0.2, deck - 0.05], [w, base - 0.2, deck - 0.05], 0.16, 0.1));
  const postX = [-w + 0.08, door.x + 0.92, w - 0.08];
  for (const x of postX) {
    const high = roofHeight(roof, x) - 0.24;
    b.put('logs', pole(high - base, 0.085, 9), [x, (high + base) / 2, deck - 0.14], [0, 0, Math.PI / 2]);
    b.put('logs', pole(0.62, 0.055, 7), [x + (x > 0.5 ? -0.2 : 0.2), high - 0.24, deck - 0.14], [0, 0, x > 0.5 ? -0.8 + Math.PI : 0.8]);
  }
  b.put('logs', pole(w * 2 + 0.1, 0.1, 9), [0, roofHeight(roof, w) - 0.27, deck - 0.14]);
  for (const y of [0.86, 0.45]) b.put('logs', pole(postX[2] - postX[1], 0.05, 8), [(postX[1] + postX[2]) / 2, base + y, deck - 0.14]);
  for (let i = 1; i < 5; i++) b.put('logs', pole(0.42, 0.035, 7), [mix(postX[1], postX[2], i / 5), base + 0.655, deck - 0.14], [0, 0, Math.PI / 2]);
  b.put('trim', box(1.5, 0.14, 0.42, { wobble: 0.03, rng }), [door.x - 0.35, 0.06, deck + 0.22]);
  for (const x of [-0.6, 0.6]) b.put('stones', box(0.24, 0.1, 0.3, { wobble: 0.04, rng }), [door.x - 0.35 + x, 0, deck + 0.22]);

  // window and door frame in the log wall
  b.inside([window.x, base + window.low - 0.4 + 0.02, d + 0.02], 0, () => windowUnit(b, { width: window.width, height: window.height, columns: 2, rows: 2, shutters: 'trim', open: 0.22 }));
  b.fill('glow', box(door.width, door.height, 0.02), [door.x, base, d - 0.06]);
  for (const side of [-1, 1]) b.put('trim', beam([door.x + side * (door.width / 2 + 0.07), base, d + 0.07], [door.x + side * (door.width / 2 + 0.07), base + door.height + 0.1, d + 0.07], 0.15, 0.24, { wobble: 0.02, rng }));
  b.put('trim', beam([door.x - door.width / 2 - 0.22, base + door.height + 0.12, d + 0.08], [door.x + door.width / 2 + 0.22, base + door.height + 0.12, d + 0.08], 0.18, 0.28, { wobble: 0.03, rng }));

  // chimney on the left wall
  b.inside([-w - 0.5, 0, -0.9], 0, () => {
    b.fill('mortar', box(0.86, 2.9, 1.35, { taper: 0.95 }));
    b.fill('mortar', box(0.8, 3.0, 0.84, { taper: 0.94 }), [0, 2.9, 0]);
    const faces: [number, number, number][] = [[0, 0.86, 1.35], [Math.PI / 2, 1.35, 0.86], [Math.PI, 0.86, 1.35], [-Math.PI / 2, 1.35, 0.86]];
    for (const [turn, across, away] of faces) {
      b.inside([0, 0, 0], turn, () => {
        drawnStones(b, ['stones', 'stonesDark'], across - 0.02, 2.9, 0.33, 1, (x, y) => placement([x * (1 - y * 0.012), y, away / 2 - 0.03 - y * 0.009]), 0.09, 1.35);
        const [a, z] = turn % Math.PI ? [0.84, 0.4] : [0.8, 0.42];
        b.inside([0, 2.92, z - 0.03], 0, () => drawnStones(b, ['stones', 'stonesDark'], a - 0.03, 2.95, 0.3, 1, (x, y) => placement([x * (1 - y * 0.012), y, -y * 0.007]), 0.08, 1.3));
      });
    }
    b.put('stonesDark', box(1.02, 0.17, 1.06, { wobble: 0.05, rng }), [0, 5.88, 0]);
  });

  // chopped wood under the window, a bucket next to the steps
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 6 - row; i++) {
      const [x, y] = [0.62 + row * 0.1 + i * 0.2, base + 0.1 + row * 0.17 - 0.05];
      b.put('logs', pole(0.42, 0.095, 8), [x, y, d + 0.42], [0, Math.PI / 2, 0]);
      logEnd([x, y, d + 0.635], 0, 0.095);
    }
  }

  if (options.snow) addSnow(b, roof, roofZ, { w, d, deck, base }, rng);
  b.flush(group, '', true);

  const leaf = new THREE.Group();
  leaf.name = 'door';
  doorLeaf(b, door.width - 0.03, door.height, 'flat', { boards: 'door', iron: 'iron' }, 5);
  b.flush(leaf, 'door');
  leaf.position.set(door.x - door.width / 2 + 0.015, base, d + 0.04);
  leaf.rotation.y = -(options.doorOpen ?? 0) * 1.7;
  group.add(leaf);

  const lamp = new THREE.Group();
  lamp.name = 'lantern';
  lantern(b, 0.55, { iron: 'iron', glow: 'glow' });
  b.flush(lamp, 'lantern');
  lamp.position.set(0.2, roofHeight(roof, w) - 0.36, deck - 0.14);
  group.add(lamp);

  const smoke = new THREE.Object3D();
  smoke.name = 'chimneySocket';
  smoke.position.set(-w - 0.5, 6.1, -0.9);
  const threshold = new THREE.Object3D();
  threshold.name = 'thresholdSocket';
  threshold.position.set(door.x, base, deck - 0.7);
  group.add(smoke, threshold);

  const rig = { door: leaf, lantern: lamp };
  const meta = describe(
    {
      id: 'cabin-wooden-rustic',
      title: 'Log cabin with porch',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'forest, mountains, survival story; snow: true for winter; the porch floor lies at y = 0.42 (sockets.threshold)',
      tags: ['cabin', 'forest', 'wood', 'winter', 'survival'],
    },
    group,
    rig,
  );
  const phase = rng() * 6;
  return {
    group,
    rig,
    sockets: { chimney: smoke, threshold },
    meta,
    update: (_delta, elapsed) => {
      lamp.rotation.z = Math.sin(elapsed * 1.7 + phase) * 0.08 + Math.sin(elapsed * 2.9) * 0.02;
      lamp.rotation.x = Math.sin(elapsed * 1.3 + phase) * 0.05;
    },
  };
}

/** Snow blanket with a soft lower edge on both slopes, caps on rail and steps, drifts at the walls. */
function addSnow(b: Builder, roof: GableRoof, roofZ: number, plan: { w: number; d: number; deck: number; base: number }, rng: () => number): void {
  b.inside([0, 0, roofZ], Math.PI / 2, () => {
    for (const side of [1, -1]) {
      const [nu, nv] = [44, 10];
      const points: Vec3[] = [];
      for (let i = 0; i <= nu; i++) {
        const u = i / nu - 0.5;
        const reach = 0.97 + Math.sin(i * 0.9 + side) * 0.028 + Math.sin(i * 2.3) * 0.022;
        for (let j = 0; j <= nv; j++) {
          const v = (j / nv) * reach;
          const p = roofPoint(roof, u, Math.min(v, 1), side);
          const puff = 0.2 * Math.pow(Math.max(0, 1 - (j / nv) ** 9), 0.5) * Math.pow(Math.max(0, 1 - Math.abs(u * 2) ** 18), 0.5);
          points.push([p.x, p.y + 0.13 + puff * (1 + Math.sin(i * 0.5 + j) * 0.12), p.z + side * (v > 1 ? (v - 1) * roof.run : 0)]);
        }
      }
      const triangles: number[] = [];
      for (let i = 0; i < nu; i++) {
        for (let j = 0; j < nv; j++) {
          const a = i * (nv + 1) + j;
          if (side > 0) triangles.push(a, a + 1, a + nv + 2, a, a + nv + 2, a + nv + 1);
          else triangles.push(a, a + nv + 2, a + 1, a, a + nv + 1, a + nv + 2);
        }
      }
      b.fill('snow', fromTriangles(points, triangles));
    }
  });
  const drift = (x: number, z: number, rx: number, rz: number, high: number): void =>
    b.fill('snow', pressToGround(lumpGeometry({ center: [x, 0, z], radius: [rx, high, rz] }, { detail: 4, bumps: 12, bumpHeight: 0.14, seed: Math.floor(rng() * 99), floor: 0 })));
  drift(plan.w + 0.35, 0.6, 0.7, 2.6, 0.55);
  drift(-plan.w - 0.4, 1.9, 0.7, 1.3, 0.5);
  drift(1.6, plan.deck + 0.3, 1.5, 0.5, 0.36);
  drift(-2.6, plan.deck + 0.2, 0.7, 0.45, 0.32);
  b.fill('snow', lumpGeometry({ center: [1.5, plan.base + 0.93, plan.deck - 0.14], radius: [1.3, 0.055, 0.09] }, { detail: 4, bumps: 10, bumpHeight: 0.2, seed: 4 }));
  b.fill('snow', lumpGeometry({ center: [-plan.w - 0.5, 6.1, -0.9], radius: [0.55, 0.13, 0.56] }, { detail: 3, bumps: 10, bumpHeight: 0.15, seed: 7 }));
}
