import * as THREE from 'three';
import { arc, beam, box, Builder, drum, lantern, pad, part, plate, pole, socket, strip } from '../../core/build';
import { createRng, curve, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { woodenWheel } from '../../core/vehicle';

export interface WoodenCartOptions extends CommonOptions {
  /** what lies on it */
  load?: 'empty' | 'hay' | 'crates' | 'sacks';
  /** round cloth roof on hoops: travellers, traders */
  cover?: boolean;
  /** lantern on a pole next to the driver */
  lamp?: boolean;
}

type CartRig = { hull: THREE.Group; wheelFront: THREE.Group; wheelBack: THREE.Group; tongue: THREE.Group };

const FLOOR = 0.84;
const FRONT = { z: 0.78, r: 0.4 };
const BACK = { z: -0.78, r: 0.52 };

/**
 * Four-wheeled wooden cart, front to +Z. rig.wheelFront and rig.wheelBack are one axle with two wheels each, the pivot
 * lies in the axle: rollWheels(cart, metres) turns them.
 */
export function createVehicleWoodenCart(options: WoodenCartOptions = {}): AssetInstance<CartRig> {
  const { load = 'empty' } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.02, outline: 0.009 };
  const round = { ...small, hardEdges: false };
  b.bin('boards', 'wood', small).bin('frame', 'woodAlt', small).bin('turned', 'woodAlt', round).bin('rims', 'woodAlt', small).bin('iron', 'metal', { ...small, paint: 'plain' });
  b.bin('hay', 'gold', { ...round, paint: 'grass', paintAlt: 'paper', inkGroup: 'hay' }).bin('straw', 'gold', { ...round, paint: 'plain', outline: 0.003, inkGroup: 'hay' }).bin('sacks', 'cloth', { ...round, paint: 'cloth' }).bin('ropes', 'paper', { ...round, paint: 'plain', outline: 0.004 });
  b.bin('canvas', 'cloth', { ...round, paint: 'cloth', rim: false }).bin('glow', 'windowGlow', { ...small, paint: 'plain' });
  const hull = part(group, 'hull');
  const [w, back, front] = [0.58, -1.32, 1.12];

  // floor, long beams and cross beams
  for (let i = 0; i < 6; i++) b.put('boards', box((w * 2) / 6 - 0.008, 0.04, front - back + (rng() - 0.5) * 0.05, { grain: 'z', wobble: 0.01, rng }), [((i + 0.5) / 6 - 0.5) * w * 2, FLOOR - 0.04, (front + back) / 2]);
  for (const s of [-1, 1]) b.put('frame', beam([s * 0.36, FLOOR - 0.09, back + 0.05], [s * 0.36, FLOOR - 0.09, front + 0.3], 0.1, 0.08, { face: [1, 0, 0] }));
  for (const z of [back + 0.12, 0, front - 0.12]) b.put('frame', beam([-w - 0.05, FLOOR - 0.075, z], [w + 0.05, FLOOR - 0.075, z], 0.07, 0.08));

  // sides lean outwards: posts, boards with gaps, top rail
  const lean = 0.2;
  const side = (y: number): number => w + 0.02 + (y - FLOOR) * lean;
  const top = FLOOR + 0.52;
  for (const s of [-1, 1]) {
    for (const z of [back + 0.06, -0.52, 0.3, front - 0.06]) b.put('frame', beam([s * side(FLOOR - 0.12), FLOOR - 0.12, z], [s * (side(top + 0.06) + 0.03), top + 0.06, z], 0.055, 0.06, { face: [0, 0, 1] }));
    for (let i = 0; i < 3; i++) {
      const y = FLOOR + 0.09 + i * 0.165;
      b.put('boards', beam([s * side(y), y, back + 0.01 - rng() * 0.03], [s * side(y), y, front + rng() * 0.03], 0.13, 0.026, { face: [s, -lean, 0], wobble: 0.012, rng }));
    }
    b.put('frame', beam([s * (side(top) + 0.012), top + 0.03, back - 0.05], [s * (side(top) + 0.012), top + 0.03, front + 0.05], 0.05, 0.06, { face: [s, -lean, 0] }));
  }
  // headboard and tailboard
  for (const [z, turn] of [[front - 0.01, 0], [back + 0.01, 0]] as const) {
    for (let i = 0; i < 3; i++) {
      const y = FLOOR + 0.025 + i * 0.165;
      const [l, h] = [side(y) - 0.015, side(y + 0.14) - 0.015];
      b.put('boards', plate([[-l, 0], [l, 0], [h, 0.14 + rng() * 0.01], [-h, 0.14 + rng() * 0.01]], 0.028), [0, y, z - 0.014], [turn, 0, 0]);
    }
    for (const x of [-0.34, 0.34]) b.put('iron', box(0.04, 0.46, 0.012), [x, FLOOR + 0.03, z + (z > 0 ? 0.02 : -0.022)]);
  }

  // driver's bench on two brackets, footboard in front of the cart
  const seat = FLOOR + 0.6;
  const bench = front + 0.12;
  for (const s of [-1, 1]) b.put('frame', plate([[0, 0], [0.32, 0.3], [0.32, 0.34], [-0.02, 0.34]], 0.045), [s * 0.42 + 0.022, seat - 0.37, front - 0.12], [0, -Math.PI / 2, 0]);
  for (const z of [-0.085, 0.085]) b.put('boards', box(1.16, 0.04, 0.16, { wobble: 0.01, rng }), [0, seat - 0.04, bench + z]);
  b.put('boards', beam([-0.56, seat + 0.22, bench - 0.19], [0.56, seat + 0.22, bench - 0.19], 0.13, 0.026));
  for (const x of [-0.46, 0.46]) b.put('frame', beam([x, seat - 0.06, bench - 0.16], [x, seat + 0.27, bench - 0.2], 0.05, 0.03));
  const foot = seat - 0.46;
  for (const s of [-1, 1]) b.put('frame', beam([s * 0.36, FLOOR - 0.1, front + 0.1], [s * 0.36, foot - 0.01, front + 0.62], 0.06, 0.06, { face: [1, 0, 0] }));
  for (let i = 0; i < 3; i++) b.put('boards', box(1.0, 0.032, 0.13, { wobble: 0.01, rng }), [0, foot - 0.032 + i * 0.006, front + 0.35 + i * 0.14], [0.08, 0, 0]);
  b.put('boards', box(1.0, 0.16, 0.028, { wobble: 0.01, rng }), [0, foot, front + 0.72], [0.35, 0, 0]);

  if (load === 'hay') {
    b.fill('hay', pad(1.32, 1.0, 2.3, 3), [0, FLOOR + 0.42, -0.1]);
    b.fill('hay', pad(1.02, 0.7, 1.6, 2.6), [0.05, FLOOR + 0.86, -0.18]);
    for (let i = 0; i < 70; i++) {
      const [a, h] = [rng() * Math.PI * 2, rng()];
      const [x, z] = [Math.cos(a) * 0.66 * (1 - h * 0.3), Math.sin(a) * 1.08 * (1 - h * 0.3) - 0.12];
      const y = FLOOR + 0.42 + h * 0.62;
      const d: Vec3 = [Math.cos(a) * 0.12 + (rng() - 0.5) * 0.16, -0.12 + rng() * 0.16, Math.sin(a) * 0.14 + (rng() - 0.5) * 0.16];
      b.fill('straw', tube(curve([[x, y, z], [x + d[0], y + d[1] * 0.4 + 0.03, z + d[2]], [x + d[0] * 1.7, y + d[1] * 1.6, z + d[2] * 1.7]], 7), (u) => 0.0075 * (1 - u * 0.6), 4));
    }
    for (const z of [-0.55, 0.32]) b.put('ropes', tube(Array.from({ length: 15 }, (_, i): Vec3 => { const a = (i / 14) * Math.PI; return [Math.cos(a) * (0.72 - Math.sin(a) * 0.12), FLOOR + 0.45 + Math.pow(Math.sin(a), 0.75) * 0.79, z]; }), () => 0.013, 6));
  }
  if (load === 'crates') {
    const crate = (x: number, y: number, z: number, s: number, turn: number): void => b.inside([x, y, z], turn, () => {
      b.put('boards', box(s - 0.03, s * 0.9, s - 0.03, { grain: 'y' }), [0, 0.01, 0]);
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.put('frame', box(0.05, s * 0.93, 0.05, { grain: 'y' }), [(i * (s - 0.05)) / 2, 0, (j * (s - 0.05)) / 2]);
      for (const h of [0, s * 0.42, s * 0.86]) for (let q = 0; q < 4; q++) b.put('frame', box(s - 0.08, 0.07, 0.022, { wobble: 0.006, rng }), [Math.sin((q * Math.PI) / 2) * (s / 2 - 0.012), h, Math.cos((q * Math.PI) / 2) * (s / 2 - 0.012)], [0, (q * Math.PI) / 2, 0]);
    });
    crate(-0.26, FLOOR, -0.92, 0.52, 0.06);
    crate(0.3, FLOOR, -0.9, 0.5, -0.05);
    crate(0.02, FLOOR + 0.48, -0.94, 0.42, 0.3);
    for (const [x, z] of [[-0.27, -0.2], [0.29, -0.12]]) barrel(b, [x, FLOOR, z], 0.24, 0.66);
    b.fill('sacks', pad(0.5, 0.36, 0.42, 3), [-0.1, FLOOR + 0.17, 0.55]);
  }
  if (load === 'sacks') {
    for (const [x, y, z, turn, tall] of [[-0.28, 0, -0.95, 0.2, 1], [0.27, 0, -0.9, -0.3, 1], [-0.27, 0, -0.35, 0.1, 1.05], [0.29, 0, -0.3, 0.5, 0.95], [-0.25, 0, 0.28, -0.2, 1], [0.27, 0, 0.36, 0.3, 1.02], [0, 0.4, -0.64, 0.7, 0.9], [0.04, 0.42, -0.02, -0.4, 0.92]] as const) {
      b.inside([x, FLOOR + y, z], [(rng() - 0.5) * 0.2, turn, (rng() - 0.5) * 0.24], () => {
        b.put('sacks', pad(0.5 * tall, 0.56, 0.42, 3), [0, 0.26, 0]);
        b.put('sacks', tube([[0, 0.5, 0], [0.02, 0.57, 0], [0.05, 0.66, 0.01]], (u) => 0.06 + 0.045 * u * u, 9));
        b.put('ropes', new THREE.TorusGeometry(0.066, 0.014, 6, 14), [0.02, 0.545, 0], [Math.PI / 2, 0, 0]);
      });
    }
  }
  if (options.cover) {
    const hoop = (z: number, r: number): Vec3[] => arc(0, top - 0.02, r, 0, Math.PI, 16).map(([x, y]): Vec3 => [x * 1.0, top + (y - top) * 1.25, z]);
    for (let i = 0; i < 4; i++) b.put('frame', tube(hoop(back + 0.08 + (i / 3) * (front - back - 0.2), side(top) - 0.005), () => 0.018, 7));
    const outline = arc(0, 0, side(top) + 0.015, Math.PI + 0.12, -0.12, 26).map(([x, y]): [number, number] => [x, y * 1.25]);
    const long = front - back + 0.3;
    b.fill('canvas', strip(outline, long, 0.014, 18, ([x, y, z], u, v) => {
      const between = 0.5 - 0.5 * Math.cos(v * Math.PI * 6);
      const hang = Math.sin(u * Math.PI);
      return [x * (1 - 0.045 * between * hang), y * (1 - 0.055 * between) - (1 - hang) * 0.015 * Math.sin(v * 40), z];
    }), [0, top + 0.02, (front + back) / 2 + 0.02]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.put('ropes', tube([[s * (side(top) + 0.03), top - 0.1, back + 0.2 + i * 0.66], [s * (side(top) + 0.045), top - 0.03, back + 0.24 + i * 0.66], [s * (side(top) + 0.025), top + 0.05, back + 0.28 + i * 0.66]], () => 0.009, 5));
  }
  if (options.lamp) {
    b.put('turned', tube([[w - 0.02, FLOOR, front + 0.02], [w + 0.04, seat + 0.4, front + 0.05], [w + 0.03, seat + 0.86, front + 0.1], [w + 0.0, seat + 0.96, front + 0.3]], () => 0.02, 8));
    b.inside([w, seat + 0.95, front + 0.31], 0, () => lantern(b, 0.42, { iron: 'iron', glow: 'glow' }));
  }
  b.flush(hull, '');

  // two axles: turn with their wheels
  const axle = (name: 'wheelFront' | 'wheelBack', { z, r }: { z: number; r: number }): THREE.Group => {
    for (const s of [-1, 1]) b.put('frame', box(0.12, FLOOR - 0.14 - r, 0.13, { grain: 'y' }), [s * 0.36, r, z]);
    b.put('frame', beam([-0.5, r + 0.02, z], [0.5, r + 0.02, z], 0.13, 0.12));
    b.flush(hull, `${name}Bracket`);
    const wheels = part(group, name, [0, r, z]);
    wheels.userData.wheelRadius = r;
    b.put('turned', pole(1.52, 0.032, 10));
    for (const s of [-1, 1]) woodenWheel(b, [s * 0.71, 0, 0], r, 0.075, s, { wood: 'turned', rim: 'rims', iron: 'iron' }, r > 0.45 ? 12 : 10);
    b.flush(wheels, name);
    return wheels;
  };
  const wheelFront = axle('wheelFront', FRONT);
  const wheelBack = axle('wheelBack', BACK);

  // pole with a crossbar to pull it by hand or to hitch an animal
  const tongue = part(group, 'tongue', [0, FRONT.r + 0.05, FRONT.z + 0.1]);
  b.put('frame', beam([0, 0, 0], [0, 0.42, 1.62], 0.075, 0.075, { face: [1, 0, 0] }));
  b.put('turned', pole(0.92, 0.026, 10), [0, 0.43, 1.64]);
  for (const s of [-1, 1]) b.put('frame', beam([s * 0.26, 0.0, 0.0], [0, 0.17, 0.66], 0.05, 0.05, { face: [1, 0, 0] }));
  b.put('iron', new THREE.TorusGeometry(0.05, 0.012, 6, 14), [0, 0.35, 1.5], [0, Math.PI / 2, 0]);
  b.flush(tongue, 'tongue');

  const sockets: Record<string, THREE.Object3D> = {
    driver: socket(hull, 'driver', [-0.27, seat, bench + 0.02]),
    passenger: socket(hull, 'passenger', [0.27, seat, bench + 0.02]),
    feet: socket(hull, 'feet', [0, foot, front + 0.5]),
    load: socket(hull, 'load', [0, FLOOR, -0.25]),
    pusher: socket(group, 'pusher', [0, 0, back - 0.68]),
    handle: socket(tongue, 'handle', [0, 0.43, 1.64]),
    lamp: socket(hull, 'lamp', [w, seat + 0.68, front + 0.31]),
  };
  const rig = { hull, wheelFront, wheelBack, tongue };
  const meta = describe(
    {
      id: 'vehicle-wooden-cart',
      title: 'Wooden cart',
      category: 'crowd-vehicles',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "front to +Z; load: empty, hay, crates, sacks; cover: cloth roof; lamp; Pack3.rollWheels(cart, metres) turns the wheels; Motion.play(man, 'sit-chair', t, Motion.seat(cart, 'driver')); sockets.pusher = feet of somebody who plays push behind it",
      tags: ['cart', 'wagon', 'gerobak', 'market', 'travel', 'farm', 'medieval', 'vehicle'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}

/** Barrel with staves and hoops, standing on `at`. Bins: boards and iron. */
export function barrel(b: Builder, at: Vec3, radius: number, height: number): void {
  const staves = 14;
  for (let i = 0; i < staves; i++) {
    const a = (i / staves) * Math.PI * 2;
    const half = (Math.PI / staves) * radius * 0.96;
    const r = (y: number): number => radius * (0.84 + 0.18 * Math.sin((y / height) * Math.PI));
    const rows = Array.from({ length: 7 }, (_, k) => (k / 6) * height);
    const outline: Vec3[][] = rows.map((y) => [[-half * (r(y) / radius), y, r(y)], [half * (r(y) / radius), y, r(y)], [half * 0.7, y, r(y) - 0.03], [-half * 0.7, y, r(y) - 0.03]]);
    b.put('boards', staveGeometry(outline), at, [0, a, 0]);
  }
  for (const [y, h] of [[0.1, 0.045], [0.3, 0.04], [0.7, 0.04], [0.9, 0.045]]) {
    const r = radius * (0.84 + 0.18 * Math.sin(y * Math.PI)) + 0.006;
    b.put('iron', drum(r, r, h, 22, true), [at[0], at[1] + y * height - h / 2, at[2]]);
  }
  b.put('boards', drum(radius * 0.82, radius * 0.82, 0.02, 20), [at[0], at[1] + height - 0.05, at[2]]);
}

function staveGeometry(rings: Vec3[][]): THREE.BufferGeometry {
  const points = rings.flat();
  const triangles: number[] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const [a, c] = [i * 4 + k, i * 4 + ((k + 1) % 4)];
      triangles.push(a, c, a + 4, c, c + 4, a + 4);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(triangles);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
