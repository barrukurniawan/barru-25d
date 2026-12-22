import * as THREE from 'three';
import { arc, beam, box, Builder, grain, pad, part, plate, socket, strip } from '../../core/build';
import { createRng, mix, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface BedOptions extends CommonOptions {
  /** metres across; 1.1 = one person, 1.6 = two */
  width?: number;
  /** 0 = flat empty bed, 1 = the blanket lies over a sleeping body */
  filled?: number;
  /** 1 = blanket up to the chest, 0.3 = pushed down to the feet */
  cover?: number;
}

type BedRig = { blanket: THREE.Group; pillow: THREE.Group };

/** Height of the mattress: a sleeping character stands at y = this height. */
export const MATTRESS_HEIGHT = 0.5;

/** Wooden bed, head to -Z, foot to +Z. `rig.blanket` has its pivot at the foot end: scale.z pulls it up or down. */
export function createFurnitureBedSimple(options: BedOptions = {}): AssetInstance<BedRig> {
  const { width: w = 1.12, filled = 0, cover = 1 } = options;
  const length = 2.04;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3400);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.02, outline: 0.008 };
  const soft = { ...small, hardEdges: false, paint: 'cloth', rim: false } as const;
  b.bin('boards', 'wood', small).bin('frame', 'woodAlt', small).bin('sheet', 'paper', soft).bin('pillow', 'snow', soft).bin('blanket', 'envAccent', soft).bin('stripe', 'cloth', soft);
  const [H, z0, z1] = [MATTRESS_HEIGHT, -length / 2, length / 2];

  // head and foot board: posts, upright boards, rail with a curved top
  const end = (z: number, high: number): void => {
    for (const s of [-1, 1]) {
      b.put('frame', box(0.085, high + 0.06, 0.085, { grain: 'y', wobble: 0.006, rng }), [s * (w / 2 + 0.05), 0, z]);
      b.put('frame', box(0.11, 0.035, 0.11), [s * (w / 2 + 0.05), high + 0.06, z]);
      b.put('frame', new THREE.OctahedronGeometry(0.05, 1), [s * (w / 2 + 0.05), high + 0.135, z]);
    }
    const count = Math.max(4, Math.round(w / 0.16));
    const top = (x: number): number => high - 0.02 + 0.13 * Math.cos((x / w) * Math.PI);
    for (let i = 0; i < count; i++) {
      const [l, r] = [(i / count - 0.5) * w + 0.003, ((i + 1) / count - 0.5) * w - 0.003];
      b.put('boards', grain(plate([[l, 0.24], [r, 0.24], [r, top(r) - 0.04], [l, top(l) - 0.04]], 0.028), 'y'), [0, 0, z - 0.014]);
    }
    const rail = Array.from({ length: 13 }, (_, i) => (i / 12 - 0.5) * w);
    b.put('frame', grain(plate([...rail.map((x): [number, number] => [x, top(x) - 0.06]), ...[...rail].reverse().map((x): [number, number] => [x, top(x) + 0.02])], 0.06), 'x'), [0, 0, z - 0.03]);
  };
  end(z0 - 0.04, 0.98);
  end(z1 + 0.04, 0.62);
  for (const s of [-1, 1]) b.put('frame', beam([s * (w / 2 + 0.045), 0.3, z0], [s * (w / 2 + 0.045), 0.3, z1], 0.17, 0.035, { face: [1, 0, 0], wobble: 0.006, rng }));
  b.put('frame', box(w + 0.06, 0.03, length - 0.02, { grain: 'z' }), [0, 0.26, 0]);

  // mattress with a round edge, a sheet over it
  const side = [...arc(-w / 2 + 0.06, H - 0.06, 0.06, Math.PI, Math.PI / 2, 5), ...arc(w / 2 - 0.06, H - 0.06, 0.06, Math.PI / 2, 0, 5)];
  b.fill('sheet', strip([[-w / 2, 0.29], ...side, [w / 2, 0.29]], length - 0.03, 0.001, 6));
  b.fill('sheet', plate([[-w / 2 + 0.004, 0.29], [w / 2 - 0.004, 0.29], ...[...side].reverse()], 0.01), [0, 0, z1 - 0.022]);
  b.fill('sheet', plate([[-w / 2 + 0.004, 0.29], [w / 2 - 0.004, 0.29], ...[...side].reverse()], 0.01), [0, 0, z0 + 0.012]);
  b.flush(group);

  const pillow = part(group, 'pillow', [0, H, z0 + 0.27]);
  const heads = w > 1.35 ? [-w / 4, w / 4] : [0];
  for (const x of heads) {
    b.put('pillow', pad(heads.length > 1 ? w * 0.42 : w * 0.7, 0.16, 0.4, 3.6), [x, 0.07, 0], [0.16, 0.05 * (options.seed ?? 1) % 0.2, 0]);
    for (const s of [-1, 1]) b.ink(tube([[x + s * 0.2, 0.125, 0.09], [x + s * 0.14, 0.139, 0.06], [x + s * 0.09, 0.142, 0.01]], (u) => 0.004 * Math.sin(Math.PI * (0.1 + u * 0.8)), 4));
  }
  b.flush(pillow, 'pillow');

  // blanket: hangs over both sides; with `filled` it follows a body on its back
  const blanket = part(group, 'blanket', [0, H, z1 - 0.02]);
  const reach = 1.42;
  const body = (x: number, z: number): number => {
    // z = 0 foot end ... reach = chest; feet, legs, belly, chest
    const along = z < 0.16 ? mix(0, 0.3, Math.sin((z / 0.16) * Math.PI * 0.5)) : z < 0.5 ? mix(0.3, 0.295, (z - 0.16) / 0.34) : mix(0.295, 0.43, Math.sin(Math.min(1, (z - 0.5) / 0.32) * Math.PI * 0.5));
    const wide = z < 0.5 ? mix(0.19, 0.24, z / 0.5) : mix(0.24, 0.38, Math.min(1, (z - 0.5) / 0.4));
    // two sleepers: the cloth is stretched from one to the other and only sags a little between them
    const humps: [number, number][] = heads.map((hx) => [hx, 1]);
    if (heads.length > 1) humps.push([0, 0.84]);
    return humps.reduce((high, [hx, k]) => Math.max(high, k * along * Math.pow(Math.max(0, 1 - (Math.abs(x - hx) / (wide + 0.12)) ** 2.4), 0.6)), 0) * filled;
  };
  const fold = (x: number, z: number): number => 0.006 * Math.sin(x * 17 + z * 5) + 0.005 * Math.sin(z * 13 - x * 6);
  const over: [number, number][] = [[-w / 2 - 0.095, -0.24], [-w / 2 - 0.09, -0.12], ...arc(-w / 2 - 0.02, -0.03, 0.07, Math.PI, Math.PI / 2, 4), ...Array.from({ length: 21 }, (_, i): [number, number] => [mix(-w / 2 + 0.03, w / 2 - 0.03, i / 20), 0.04]), ...arc(w / 2 + 0.02, -0.03, 0.07, Math.PI / 2, 0, 4), [w / 2 + 0.09, -0.12], [w / 2 + 0.095, -0.24]];
  const lay = ([x, y, z]: Vec3): Vec3 => {
    const far = -(z - reach / 2) / 1; // 0 at the foot end, reach at the chest
    const hang = Math.max(0, 0.02 - y);
    return [x + Math.sign(x) * hang * 0.11 * Math.sin(far * 13 + Math.sign(x)), y + (y > 0 ? body(x, far) + fold(x, far) : hang * 0.12 * Math.sin(far * 9)), z];
  };
  b.fill('blanket', strip(over, reach, 0.014, 34, lay), [0, 0, -reach / 2]);
  // turned-down edge and two woven stripes follow the same shape
  const band = (from: number, wide: number, bin: string, up: number): void => {
    const shape = ([x, y, z]: Vec3): Vec3 => {
      const [px, py] = lay([x, y, z - from + reach / 2 - wide / 2]);
      return [px, py, z];
    };
    b.fill(bin, strip(over.map(([x, y]): [number, number] => [x + Math.sign(x) * (y < 0 ? up : 0), y + (y > 0 ? up : 0)]), wide, 0.0145, Math.max(3, Math.round(wide / 0.0418)), shape), [0, 0, -from - wide / 2]);
  };
  band(0.2, 0.06, 'stripe', 0.002);
  band(0.31, 0.025, 'stripe', 0.002);
  band(reach - 0.2, 0.2, 'sheet', 0.011);
  b.flush(blanket, 'blanket');
  blanket.scale.z = cover;

  const sockets = {
    lie: socket(group, 'lie', [0, H, 0.06]),
    edge: socket(group, 'edge', [w / 2 - 0.06, H, 0.1], [0, Math.PI / 2, 0]),
    pillowTop: socket(group, 'pillowTop', [0, H + 0.13, z0 + 0.27]),
  };
  const rig = { blanket, pillow };
  const meta = describe(
    {
      id: 'furniture-bed-simple',
      title: 'Wooden bed',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "sleep, illness, waking up; head to -Z; Motion.play(man, 'lie-down', t, Motion.lie(bed)) with filled: 1, or filled: 1 alone as somebody under the blanket; rig.blanket.scale.z pulls the blanket down",
      tags: ['bed', 'sleep', 'night', 'interior', 'furniture'],
    },
    group,
    rig,
  );
  return {
    group,
    rig,
    sockets,
    meta,
    // a filled blanket breathes
    ...(filled ? { update: (_delta: number, elapsed: number) => blanket.scale.setY(1 + Math.sin(elapsed * 1.5) * 0.035 * filled) } : {}),
  };
}
