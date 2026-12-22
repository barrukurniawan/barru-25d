import * as THREE from 'three';
import { calmNormals, createRng, fromTriangles, merge, mix, mixPoint, onTube, pressToGround, stroke, tube, type Vec3 } from '../../../core/shapes';
import { describe, ToonKit } from '../../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../../core/types';
import { sway, type TreeRig } from './treeWind';

export interface TreePineOptions extends CommonOptions {
  wind?: number;
  /** true = snow on every tier */
  snow?: boolean;
}

const FORK_Y = 1.15;
const HEIGHT = 8;
const TRUNK_LINE: Vec3[] = [[0, 0, 0], [0.01, 0.3, 0], [0, 0.9, 0], [0, 2.4, 0]];
const trunkRadius = (u: number): number => 0.21 + 0.15 * Math.pow(1 - u, 6);
const TIERS = 6;
const SPIKES = 13;

interface Tier {
  top: number;
  bottom: number;
  radius: number;
  turn: number;
}

/** One skirt of needles: a cone whose rim is cut into hanging points. ribs = the fold line of every point. */
function createTier(tier: Tier, rng: () => number): { needles: THREE.BufferGeometry; ribs: [Vec3, Vec3][] } {
  const height = tier.top - tier.bottom;
  const points: Vec3[] = [[0, tier.top, 0]];
  const ring = (radius: (i: number) => number, y: (i: number) => number): void => {
    for (let i = 0; i < SPIKES * 2; i++) {
      const a = tier.turn + (i / (SPIKES * 2)) * Math.PI * 2;
      points.push([Math.cos(a) * radius(i), y(i), Math.sin(a) * radius(i)]);
    }
  };
  ring(
    (i) => tier.radius * (i % 2 ? 0.47 : 0.43),
    () => tier.bottom + height * 0.45,
  );
  const reach = Array.from({ length: SPIKES * 2 }, (_, i) => (i % 2 ? 1 + (rng() - 0.5) * 0.16 : 0.72));
  ring(
    (i) => tier.radius * reach[i],
    (i) => tier.bottom + (i % 2 ? -0.02 - rng() * 0.05 : height * 0.17),
  );
  points.push([0, tier.bottom + height * 0.3, 0]);
  const n = SPIKES * 2;
  const under = points.length - 1;
  const triangles: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    triangles.push(0, 1 + k, 1 + i);
    triangles.push(1 + i, 1 + k, 1 + n + i, 1 + k, 1 + n + k, 1 + n + i);
    triangles.push(under, 1 + n + i, 1 + n + k);
  }
  const ribs = Array.from({ length: SPIKES }, (_, i): [Vec3, Vec3] => [points[2 + i * 2], points[2 + i * 2 + n]]);
  return { needles: fromTriangles(points, triangles), ribs };
}

/** Snow that lies on the upper part of a skirt, with a dripping edge. */
function snowGeometry(tier: Tier, rng: () => number): THREE.BufferGeometry {
  const height = tier.top - tier.bottom;
  const n = SPIKES * 2;
  const points: Vec3[] = [[0, tier.top + 0.05, 0]];
  for (let i = 0; i < n; i++) {
    const a = tier.turn + (i / n) * Math.PI * 2;
    const down = i % 2 ? 0.5 + rng() * 0.16 : 0.3 + rng() * 0.08;
    const r = tier.radius * down * 0.86 + 0.035;
    points.push([Math.cos(a) * r, tier.top - height * down + 0.045, Math.sin(a) * r]);
  }
  const triangles: number[] = [];
  for (let i = 0; i < n; i++) triangles.push(0, 1 + ((i + 1) % n), 1 + i);
  return fromTriangles(points, triangles);
}

/** Tall fir for cold forests. All skirts hang in rig.canopy and turn round the first branches. */
export function createTreePine(options: TreePineOptions = {}): AssetInstance<TreeRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 60);
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  trunk.name = 'trunk';
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.y = FORK_Y;
  trunk.add(canopy);
  group.add(trunk);

  const stem = pressToGround(tube(TRUNK_LINE, trunkRadius, 9));
  trunk.add(kit.mesh(stem, 'bark', 'trunkWood', { outline: 0.024 }));
  const bark: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rng() * 0.3;
    const y = 0.2 + rng() * 0.6;
    bark.push(stroke([0, 0.5, 1].map((u) => onTube(TRUNK_LINE, trunkRadius, a + Math.sin(u * 3) * 0.05, y + u * 0.3)), 0.018));
  }
  trunk.add(kit.line(merge(bark), 'barkLines'));

  const tiers: Tier[] = Array.from({ length: TIERS }, (_, i) => {
    const u = i / (TIERS - 1);
    const bottom = mix(0, HEIGHT - FORK_Y - 1.75, Math.pow(u, 0.92));
    return { bottom, top: bottom + mix(2.35, 1.75, u), radius: mix(2.05, 0.72, u) * (0.96 + rng() * 0.08), turn: i * 0.7 + rng() * 0.4 };
  });
  tiers.forEach((tier, i) => {
    const height = tier.top - tier.bottom;
    const { needles, ribs } = createTier(tier, rng);
    calmNormals(needles, [0, tier.bottom - height * 0.2, 0], [tier.radius, height * 1.5, tier.radius], 0.55);
    canopy.add(kit.mesh(needles, 'foliageDark', `tier${i}`, { outline: 0.028 }));
    if (options.snow) canopy.add(kit.mesh(snowGeometry(tier, rng), 'snow', `tierSnow${i}`, { outline: 0.016 }));
    const marks: THREE.BufferGeometry[] = [];
    for (const [from, to] of ribs) {
      const start = 0.05 + rng() * 0.3;
      const end = start + 0.2 + rng() * 0.25;
      marks.push(stroke([start, (start + end) / 2, end].map((u) => mixPoint(from, to, u)), 0.024));
    }
    canopy.add(kit.line(merge(marks), `needleMarks${i}`));
  });

  const rig: TreeRig = { trunk, canopy };
  const meta = describe(
    {
      id: 'tree-pine',
      title: 'Pine, stacked skirts',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'cold forest, mountains, frontier, winter with snow: true',
      tags: ['tree', 'pine', 'forest', 'winter', 'mountain'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: sway(rig, { wind: options.wind ?? 1, phase: seed, trunk: 0.005, canopy: 0.014, period: 5 }) };
}
