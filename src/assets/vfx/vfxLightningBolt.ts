import * as THREE from 'three';
import { part, socket } from '../../core/build';
import { createRng, fromTriangles, merge, mix, pressToGround, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { clamp01, faces, ramp, sinceStart, strengths } from '../../core/vfx';

export interface VfxLightningOptions extends CommonOptions {
  /** metres from the ground to the cloud */
  height?: number;
  /** how far to the side of the hit it begins in the sky, in metres */
  slant?: number;
  /** thickness of the trunk in metres at half height */
  thickness?: number;
  /** side arms */
  branches?: number;
  /** circle of light on the ground where it hits, default true; false when it hits a roof or a tree top */
  pool?: boolean;
  /** second of the film at which it strikes; without it it strikes again every `every` seconds */
  start?: number | null;
  every?: number;
}

export type LightningBolt = AssetInstance<{ strikeA: THREE.Group; strikeB: THREE.Group; ground: THREE.Group }> & { start: number | null; flash: number };

/** Seconds from the first light to darkness. */
export const STRIKE = 0.55;

type Point = [number, number];
interface Arm {
  points: Point[];
  /** half width at the start and at the end */
  from: number;
  to: number;
}

/** Zigzag between two points: every pass breaks each piece once more, a little less than before. */
function zigzag(a: Point, b: Point, passes: number, rough: number, rng: () => number): Point[] {
  let line: Point[] = [a, b];
  let push = Math.hypot(b[0] - a[0], b[1] - a[1]) * rough;
  for (let pass = 0; pass < passes; pass++) {
    const next: Point[] = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      const u = mix(0.38, 0.62, rng());
      const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const off = (rng() < 0.5 ? -1 : 1) * push * mix(0.45, 1, rng());
      next.push([mix(p[0], q[0], u) - ((q[1] - p[1]) / length) * off, mix(p[1], q[1], u) + ((q[0] - p[0]) / length) * off], q);
    }
    line = next;
    push *= 0.5;
  }
  return line;
}

/** Flat band along a zigzag with sharp corners. extra = metres added on both sides. */
function band(arm: Arm, extra: number, z: number): THREE.BufferGeometry {
  const { points, from, to } = arm;
  const last = points.length - 1;
  const out: Vec3[] = [];
  const index: number[] = [];
  points.forEach(([x, y], i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(last, i + 1)];
    const one = [x - before[0], y - before[1]];
    const two = [after[0] - x, after[1] - y];
    const size = (v: number[]): number => Math.hypot(v[0], v[1]) || 1;
    const [a, b] = [i ? one.map((v) => v / size(one)) : two.map((v) => v / size(two)), i < last ? two.map((v) => v / size(two)) : one.map((v) => v / size(one))];
    let normal = [-(a[1] + b[1]), a[0] + b[0]];
    const long = Math.max(0.35, size(normal));
    normal = normal.map((v) => v / long);
    // a corner needs more width than a straight piece, otherwise it looks pinched
    const corner = Math.min(1.7, 1 / Math.max(0.35, Math.abs(normal[0] * -a[1] + normal[1] * a[0])));
    const half = Math.max(0.001, (mix(from, to, i / last) + extra * (i === last ? 0.4 : 1)) * corner);
    out.push([x + normal[0] * half, y + normal[1] * half, z], [x - normal[0] * half, y - normal[1] * half, z]);
    if (i < last) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const geometry = fromTriangles(out, index);
  // runs down or up: the front has to look to +Z either way
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 0, 1);
  return geometry;
}

/** Soft shine round the trunk: three rows of points, bright in the middle. */
function shine(arm: Arm, reach: number, strength: number): THREE.BufferGeometry {
  const points: Vec3[] = [];
  const index: number[] = [];
  const steps = [-1, -0.45, 0, 0.45, 1];
  arm.points.forEach(([x, y], i) => {
    for (const side of steps) points.push([x + side * reach, y, -0.05]);
    if (i) for (let k = 0; k < 4; k++) { const a = (i - 1) * 5 + k; index.push(a, a + 1, a + 5, a + 1, a + 6, a + 5); }
  });
  return strengths(fromTriangles(points, index), (_x, _y, _z, i) => [0, 0.3, 1, 0.3, 0][i % 5] * strength * ramp(0, 0.12, 1 - Math.floor(i / 5) / arm.points.length) * ramp(0, 0.3, Math.floor(i / 5) / arm.points.length));
}

/** Lightning in two colours, a white core with a coloured border, that hits the ground at the origin and lights up the whole picture. */
export function createVfxLightningBolt(options: VfxLightningOptions = {}): LightningBolt {
  const { seed = 1, height = 13, slant = 2.2, thickness = 0.16, branches = 6, every = 3 } = options;
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const rig = {
    strikeA: faces(part(group, 'strikeA'), 'upright'),
    strikeB: faces(part(group, 'strikeB'), 'upright'),
    ground: part(group, 'ground'),
  };
  const style = { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, fog: false, inkGroup: 'none', side: 'double' } as const;

  // the second flash runs through the same channel, but its arms are different: that makes it flicker
  const rng = createRng(seed * 97 + 13);
  const trunk: Arm = { points: zigzag([slant, height], [0, 0], 4, 0.17, rng), from: thickness * 0.75, to: thickness * 0.34 };
  const armsOf = (count: number): Arm[] =>
    Array.from({ length: count }, (_, i): Arm => {
      const at = Math.floor(mix(0.08, 0.74, (i + rng() * 0.8) / count) * (trunk.points.length - 1));
      const [x, y] = trunk.points[at];
      const side = i % 2 ? 1 : -1;
      const long = Math.min(y * 0.8, height * mix(0.16, 0.36, rng()));
      return { points: zigzag([x, y], [x + side * long * mix(0.6, 1, rng()), y - long * mix(0.55, 0.95, rng())], 3, 0.16, rng), from: thickness * 0.36, to: 0.002 };
    });
  const build = (holder: THREE.Group, name: string, thin: number, arms: Arm[]): void => {
    const all = [trunk, ...arms].map((arm) => ({ ...arm, from: arm.from * thin, to: arm.to * thin }));
    holder.add(kit.light(shine(trunk, thickness * 7, 0.42 * thin), 'bolt', `${name}Shine`));
    holder.add(kit.mesh(pressToGround(merge(all.map((arm) => band(arm, thickness * 0.5 * thin, 0)))), 'bolt', `${name}Border`, style));
    holder.add(kit.mesh(pressToGround(merge(all.map((arm) => band(arm, 0, 0.03)))), 'boltCore', `${name}Core`, style));
  };
  build(rig.strikeA, 'boltFirst', 1, armsOf(branches));
  build(rig.strikeB, 'boltSecond', 0.62, armsOf(Math.max(1, branches - 2)));

  // where it hits: a star of light on the ground
  const disc = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
  if (options.pool ?? true) rig.ground.add(kit.light(strengths(disc, (x, _y, z) => 0.85 * (1 - ramp(0, 1, Math.hypot(x, z)))), 'bolt', 'boltPool', 0));

  const sockets = { hit: socket(group, 'hit', [0, 0.1, 0]), sky: socket(group, 'sky', [slant, height, 0]) };
  const asset = {
    group,
    rig,
    sockets,
    start: options.start ?? null,
    flash: 0,
    update(_delta: number, elapsed: number): void {
      const q = sinceStart(asset.start, elapsed, every);
      const on = q >= 0 && q < STRIKE;
      const second = q - 0.2;
      // two flashes: the big one and a weaker one shortly after
      asset.flash = on ? clamp01(Math.exp(-q * 13) + (second > 0 ? 0.6 * Math.exp(-second * 11) : 0)) : 0;
      rig.strikeA.visible = on && q < 0.14;
      rig.strikeB.visible = on && second >= 0 && second < 0.2;
      const wide = (life: number): number => Math.max(0.05, 1 - ramp(0.35, 1, life));
      for (const holder of [rig.strikeA, rig.strikeB]) holder.scale.set(1, 1, 1);
      if (rig.strikeA.visible) squeeze(rig.strikeA, wide(q / 0.14));
      if (rig.strikeB.visible) squeeze(rig.strikeB, wide(second / 0.2));
      rig.ground.visible = on;
      rig.ground.scale.setScalar(Math.max(1e-3, height * 0.3 * Math.sqrt(asset.flash)));
    },
  };
  /** A dying bolt gets thinner in the middle; its border and its shine go first. */
  function squeeze(holder: THREE.Group, size: number): void {
    holder.children.forEach((child, i) => { child.visible = i === 2 || size > (i ? 0.35 : 0.6); });
  }
  asset.update(0, asset.start ?? 0);
  const meta = describe(
    {
      id: 'vfx-lightning-bolt',
      title: 'Lightning',
      category: 'vfx',
      zDepthZone: 'mid-bg',
      groundContact: 'base',
      isTileable: false,
      loop: every,
      use: 'strikes at second start and lights up the whole picture (asset.flash, World3 does it by itself); origin = the place it hits. Sound: "thunder" 0 to 1.5 s later, the farther the later',
      tags: ['lightning', 'thunder', 'petir', 'kilat', 'storm', 'badai', 'flash', 'magic'],
    },
    group,
    rig,
  );
  return Object.assign(asset, { meta });
}
