import * as THREE from 'three';
import { beam, box, Builder, grain, loft, part, plate, pole, socket } from '../../core/build';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { hullPoint, hullWidth, plankHull, type HullShape } from '../../core/vehicle';

export interface RowboatOptions extends CommonOptions {
  /** coloured stripe under the upper edge */
  stripe?: boolean;
  /** oars lie inside the boat instead of in the locks */
  oarsIn?: boolean;
  /** fishing net and basket in the bow */
  net?: boolean;
}

type RowboatRig = { hull: THREE.Group; oarLeft: THREE.Group; oarRight: THREE.Group };

const HULL: HullShape = { length: 3.5, beam: 1.42, keel: -0.11, sheer: 0.5, bowRise: 0.3, sternRise: 0.14, rake: 0.22, transom: 0.62, belly: 0.5 };
/** inside, the boards lie higher than any wave of rideWaves, or the water would show between them */
const FLOOR = 0.13;
/** the movement `row` sits at this height above the floor boards */
const BENCH = 0.3;

/**
 * Clinker-built rowing boat, bow to +Z, y = 0 is the water. Whoever rows looks to the stern (sockets.rower), the guest
 * looks ahead (sockets.passenger). The oars hang in their locks: Motion.rowBoat(man, boat, t) moves them with his hands.
 */
export function createVehicleRowboat(options: RowboatOptions = {}): AssetInstance<RowboatRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.02, outline: 0.009 };
  const round = { ...small, hardEdges: false };
  b.bin('planks', 'wood', small).bin('stripe', 'envAccent', { ...small, paint: 'wood' }).bin('frame', 'woodAlt', small).bin('round', 'woodAlt', round).bin('boards', 'wood', small).bin('iron', 'metal', { ...round, paint: 'plain', outline: 0.005 }).bin('rope', 'paper', { ...round, paint: 'plain', outline: 0.004 }).bin('net', 'foliageDark', { ...round, paint: 'cloth', outline: 0.004 });
  const hull = part(group, 'hull');

  plankHull(b, HULL, 6, 0.016, (row) => (row === 5 && options.stripe !== false ? 'stripe' : 'planks'));
  const at = (u: number, v: number, off = 0): Vec3 => {
    const [x, y, z] = hullPoint(HULL, u, v);
    return [Math.max(0, x + off), y, z];
  };

  // upper edge, keel, stem
  for (const s of [-1, 1]) {
    const rail = Array.from({ length: 25 }, (_, i): Vec3 => { const p = at(i / 24, 1, 0.012); return [s * p[0], p[1] + 0.012, p[2]]; });
    b.put('round', tube(rail, (u) => 0.03 - 0.008 * Math.abs(u - 0.4), 8));
  }
  const keel = Array.from({ length: 21 }, (_, i): Vec3 => { const p = hullPoint(HULL, i / 20, 0); return [0, p[1] - 0.012, p[2]]; });
  const stem = Array.from({ length: 10 }, (_, i): Vec3 => { const p = hullPoint(HULL, 1, i / 9); return [0, p[1] + (i / 9) * 0.07, p[2] + 0.018]; });
  b.put('frame', tube([...keel, ...stem.slice(1)], () => 0.033, 6));

  // flat stern
  const edge = Array.from({ length: 9 }, (_, i) => hullPoint(HULL, 0, i / 8));
  const outline: [number, number][] = [...edge.map(([x, y]): [number, number] => [x + 0.012, y]), [0, edge[8][1] + 0.05], ...edge.slice(1).reverse().map(([x, y]): [number, number] => [-x - 0.012, y])];
  b.put('frame', grain(plate(outline, 0.045), 'x'), [0, 0, edge[4][2] - 0.045], [-0.05, 0, 0]);

  // ribs follow the skin
  for (const u of [0.14, 0.27, 0.4, 0.53, 0.66, 0.78]) {
    for (const s of [-1, 1]) b.put('frame', tube(Array.from({ length: 9 }, (_, i): Vec3 => { const p = at(u, 0.02 + (i / 8) * 0.95, -0.018); return [s * p[0], p[1] + 0.012, p[2]]; }), () => 0.02, 5));
  }
  // tight bottom under the boards
  const bilge = Array.from({ length: 25 }, (_, i): Vec3[] => {
    const z = -HULL.length / 2 + 0.02 + (i / 24) * (HULL.length + HULL.rake * 0.3);
    const half = Math.max(0.001, hullWidth(HULL, z, FLOOR - 0.035) + 0.004);
    return [[half, FLOOR - 0.035, z], [-half, FLOOR - 0.035, z]];
  });
  b.fill('frame', loft(bilge.reverse(), { closed: false, caps: false }));
  // floor boards
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.125;
    const long = 2.1 - Math.abs(i - 2) * 0.32;
    b.put('boards', box(0.117, 0.022, long, { grain: 'z', wobble: 0.008, rng }), [x, FLOOR - 0.022, -0.2]);
  }
  // benches: stern, middle, bow
  const width = (z: number, y: number): number => hullWidth(HULL, z, y) - 0.04;
  const top = FLOOR + BENCH;
  for (const [z, d] of [[-1.38, 0.34], [-0.06, 0.24], [0.98, 0.26]]) {
    const [l, h] = [width(z - d / 2, top - 0.04), width(z + d / 2, top - 0.04)];
    b.put('boards', grain(plate([[-l, -d / 2], [l, -d / 2], [h, d / 2], [-h, d / 2]], 0.032), 'x'), [0, top - 0.032, z], [-Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) b.put('frame', beam([s * (Math.min(l, h) - 0.1), top - 0.03, z], [s * (Math.min(l, h) - 0.14), FLOOR, z], 0.05, 0.05));
  }
  // foot rest of the rower
  b.put('frame', beam([-0.34, FLOOR + 0.05, -0.62], [0.34, FLOOR + 0.05, -0.62], 0.07, 0.05));

  // rope in the bow
  for (let i = 0; i < 3; i++) b.put('rope', new THREE.TorusGeometry(0.14 - i * 0.012, 0.018, 7, 26), [0.02, FLOOR + 0.02 + i * 0.032, 0.62], [Math.PI / 2, 0, 0]);
  const tip = hullPoint(HULL, 1, 1);
  b.put('iron', new THREE.TorusGeometry(0.045, 0.01, 6, 16), [0, tip[1] - 0.1, tip[2] + 0.05], [0, Math.PI / 2, 0]);
  b.put('rope', tube([[0, tip[1] - 0.14, tip[2] + 0.05], [0.03, tip[1] - 0.02, tip[2] - 0.12], [0.05, tip[1] - 0.28, tip[2] - 0.5], [0.12, FLOOR + 0.1, 0.72]], () => 0.013, 6));

  if (options.net) {
    b.fill('net', new THREE.SphereGeometry(0.26, 18, 10).scale(1, 0.5, 0.8), [0.12, FLOOR + 0.09, 0.3]);
    for (let i = 0; i < 26; i++) {
      const [a, c] = [rng() * Math.PI, rng() * Math.PI];
      b.ink(tube(Array.from({ length: 7 }, (_, k): Vec3 => { const q = (k / 6) * Math.PI; return [Math.cos(q) * Math.cos(a) * 0.262, Math.sin(q) * 0.132, Math.cos(q) * Math.sin(a + c * 0.1) * 0.21]; }), () => 0.0025, 4), [0.12, FLOOR + 0.09, 0.3]);
    }
    for (let i = 0; i < 6; i++) b.put('stripe', new THREE.SphereGeometry(0.035, 10, 8), [0.12 + Math.cos(i * 1.05) * 0.24, FLOOR + 0.11 + (i % 2) * 0.05, 0.3 + Math.sin(i * 1.05) * 0.19]);
  }

  // oar locks: iron forks on the rail, a little behind the rower's hands
  const lockZ = -0.46;
  const u = lockZ / HULL.length + 0.5;
  const lock = hullPoint(HULL, u, 1);
  const [lockX, lockY] = [lock[0] + 0.012, lock[1] + 0.075];
  for (const s of [-1, 1]) {
    b.put('frame', box(0.06, 0.04, 0.2), [s * lockX, lock[1] + 0.022, lockZ]);
    b.put('iron', tube([[s * lockX, lockY + 0.05, lockZ - 0.045], [s * lockX, lockY - 0.02, lockZ - 0.036], [s * lockX, lockY - 0.036, lockZ], [s * lockX, lockY - 0.02, lockZ + 0.036], [s * lockX, lockY + 0.05, lockZ + 0.045]], () => 0.0095, 6));
  }
  b.flush(hull, '');

  // oar: long axis = X of its group, the handle points into the boat, the blade out
  const oar = (name: 'oarLeft' | 'oarRight', s: number): THREE.Group => {
    const target = part(hull, name, options.oarsIn ? [s * 0.3, top + 0.045, -0.1] : [s * lockX, lockY, lockZ]);
    b.put('round', tube([[s * -0.72, 0, 0], [s * -0.4, 0, 0], [s * 0.4, 0, 0], [s * 1.02, 0, 0], [s * 1.14, 0, 0]], (k) => (k < 0.2 ? 0.019 : 0.026 - 0.006 * k), 10));
    b.put('round', pole(0.1, 0.036, 12), [s * -0.02, 0, 0]);
    const blade: [number, number][] = [[1.0, -0.024], [1.16, -0.055], [1.56, -0.082], [1.66, -0.07], [1.68, 0], [1.66, 0.07], [1.56, 0.082], [1.16, 0.055], [1.0, 0.024]];
    b.put('planks', grain(plate(s > 0 ? blade : blade.map(([x, y]): [number, number] => [-x, y]).reverse(), 0.016), 'x'), [0, 0, -0.008]);
    b.put('stripe', grain(plate([[s > 0 ? 1.44 : -1.56, -0.08], [s > 0 ? 1.56 : -1.44, -0.08], [s > 0 ? 1.56 : -1.44, 0.08], [s > 0 ? 1.44 : -1.56, 0.08]], 0.019), 'x'), [0, 0, -0.0095]);
    b.flush(target, name);
    // rest: blade over the water, handle in reach
    target.rotation.set(0, options.oarsIn ? s * (Math.PI / 2 + 0.04) : s * 0.06, options.oarsIn ? 0 : s * -0.1, 'YXZ');
    target.userData.handle = [s * -0.62, 0, 0];
    target.userData.blade = 1.5;
    return target;
  };
  const oarLeft = oar('oarLeft', 1);
  const oarRight = oar('oarRight', -1);

  const sockets = {
    rower: socket(hull, 'rower', [0, top, -0.06], [0, Math.PI, 0]),
    passenger: socket(hull, 'passenger', [0, top, -1.36]),
    guest: socket(hull, 'guest', [0, top, 0.98], [0, Math.PI, 0]),
    feet: socket(hull, 'feet', [0, FLOOR, -0.4]),
    bow: socket(hull, 'bow', [0, tip[1] + 0.05, tip[2]]),
    lamp: socket(hull, 'lamp', [0, tip[1] + 0.3, tip[2] - 0.12]),
  };
  const rig = { hull, oarLeft, oarRight };
  const meta = describe(
    {
      id: 'vehicle-rowboat',
      title: 'Rowing boat',
      category: 'crowd-vehicles',
      zDepthZone: 'stage',
      groundContact: 'waterline',
      isTileable: false,
      use: "bow to +Z, y = 0 is the water (on a beach lift it by 0.23); Motion.rowBoat(man, boat, t) seats him and moves the oars with his hands; sockets.passenger looks ahead; Pack3.rideWaves(boat, t, { swell, speed }) lets it rock; options stripe, oarsIn, net",
      tags: ['boat', 'rowboat', 'perahu', 'river', 'lake', 'sea', 'fishing', 'vehicle'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}
