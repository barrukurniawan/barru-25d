import * as THREE from 'three';
import { calmNormals, createRng, curve, foliageGeometry, leafBlade, leafMark, lumpGeometry, merge, mix, onTube, pressToGround, scatterOnLumps, spotsOn, stroke, tube, type Lump, type LumpStyle, type Vec3 } from '../../../core/shapes';
import { describe, ToonKit } from '../../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../../core/types';
import { sway, type TreeRig } from './treeWind';

export interface TreeOakOptions extends CommonOptions {
  /** strength of the idle wind, 0 = still, 1 = breeze, 3 = storm */
  wind?: number;
  /** 'leafy' = one crown of leaf bunches (standard), 'round' = pile of round balls, only for toy worlds */
  crown?: 'leafy' | 'round';
}

const FORK: Vec3 = [0.06, 2.15, 0];
const TRUNK_LINE = curve([[0, 0, 0], [-0.07, 0.7, 0.02], [0.05, 1.5, 0], FORK, [0.1, 2.7, 0]], 14);
const trunkRadius = (u: number): number => 0.27 + 0.27 * Math.pow(1 - u, 5) - 0.05 * u;

/** Broad shady tree. The crown hangs in rig.canopy and turns round the fork of the branches. */
export function createTreeOak(options: TreeOakOptions = {}): AssetInstance<TreeRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 40);
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  trunk.name = 'trunk';
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(...FORK);
  trunk.add(canopy);
  group.add(trunk);

  // trunk with a wide foot and four roots that press into the ground
  const stem = tube(TRUNK_LINE, trunkRadius, 10);
  const roots = [0.4, 1.9, 3.3, 4.9].map((a) => {
    const reach = 0.78 + rng() * 0.3;
    const x = Math.cos(a);
    const z = Math.sin(a);
    return tube([[x * 0.18, 0.5, z * 0.18], [x * 0.42, 0.17, z * 0.42], [x * reach, 0.035, z * reach]], (u) => mix(0.17, 0.035, u), 7);
  });
  const wood = pressToGround(merge([stem, ...roots]));
  trunk.add(kit.mesh(wood, 'bark', 'trunkWood', { outline: 0.026 }));

  const lines: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + rng() * 0.3;
    const y = 0.45 + rng() * 1.1;
    const length = 0.25 + rng() * 0.45;
    lines.push(stroke([0, 0.5, 1].map((u): Vec3 => onTube(TRUNK_LINE, trunkRadius, a + Math.sin(u * 3) * 0.07, y + u * length)), 0.02));
  }
  // knot hole towards the viewer
  const ring = Array.from({ length: 9 }, (_, i): Vec3 => {
    const t = (i / 8) * Math.PI * 1.75;
    return onTube(TRUNK_LINE, trunkRadius, 1.25 + Math.cos(t) * 0.24, 1.28 + Math.sin(t) * 0.13);
  });
  lines.push(stroke(ring, 0.03));
  trunk.add(kit.line(merge(lines), 'barkLines'));

  // round crown, written in world metres and moved so that the fork is its zero point
  const crown: Lump[] = [
    { center: [-1.75, 3.35, 0.1], radius: [1.35, 1.0, 1.25] },
    { center: [1.85, 3.45, 0], radius: [1.4, 1.05, 1.25] },
    { center: [-1.0, 4.65, -0.1], radius: [1.5, 1.2, 1.35] },
    { center: [1.1, 4.75, -0.1], radius: [1.5, 1.25, 1.35] },
    { center: [0.05, 5.6, 0], radius: [1.3, 0.95, 1.2] },
    { center: [0.1, 3.75, -0.95], radius: [1.6, 1.15, 1.0] },
  ].map((lump) => ({
    center: [lump.center[0] + (rng() - 0.5) * 0.3 - FORK[0], lump.center[1] + (rng() - 0.5) * 0.22 - FORK[1], lump.center[2]] as Vec3,
    radius: lump.radius as Vec3,
  }));
  const cluster: Lump[] = [
    { center: [-0.55 - FORK[0], 3.75 - FORK[1], 1.05], radius: [1.15, 0.85, 0.75] },
    { center: [0.85 - FORK[0], 4.25 - FORK[1], 1.1], radius: [1.0, 0.75, 0.7] },
  ];
  const light = { center: [0, 1.6, 0] as Vec3, radius: [3.1, 2.3, 2.3] as Vec3 };
  if (options.crown === 'round') {
    const styleOf = (i: number): LumpStyle => ({ detail: 7, bumps: 34, bumpHeight: 0.15, seed: seed * 19 + i });
    const leaves = (lump: Lump, i: number): THREE.BufferGeometry => calmNormals(lumpGeometry(lump, styleOf(i)), light.center, light.radius, 0.6);
    crown.forEach((lump, i) => canopy.add(kit.mesh(leaves(lump, i), 'foliage', `crown${i}`, { outline: 0.026 })));
    cluster.forEach((lump, i) => canopy.add(kit.mesh(leaves(lump, i + 20), 'foliageAlt', `cluster${i}`, { outline: 0.022 })));
    const marks = scatterOnLumps([...crown, ...cluster], [...crown.map((_, i) => styleOf(i)), ...cluster.map((_, i) => styleOf(i + 20))], 74, rng).map(({ point, normal }) => leafMark(point, normal, 0.09 + rng() * 0.05, 0.018, 0.025));
    canopy.add(kit.line(merge(marks), 'leafMarks'));
  } else {
    // lobes that differ from tree to tree: one shoulder hangs lower, the top leans to one side
    const lean = seed % 2 ? 1 : -1;
    const v = (span: number): number => (rng() - 0.5) * span;
    const lobes: Lump[] = [
      { center: [-1.55 * lean + v(0.3), 1.3 + v(0.25), 0.1], radius: [1.35 + v(0.3), 0.85, 1.2] },
      { center: [1.75 * lean + v(0.3), 1.6 + v(0.4), 0.05], radius: [1.25 + v(0.35), 0.9, 1.15] },
      { center: [-0.75 * lean + v(0.3), 2.35 + v(0.25), -0.1], radius: [1.4, 1.1, 1.3] },
      { center: [0.7 * lean + v(0.4), 2.95 + v(0.35), 0], radius: [1.2 + v(0.3), 1.0, 1.15] },
      { center: [0.25, 1.35, 0.55], radius: [1.25, 0.8, 1.05] },
      { center: [2.0 * lean + v(0.3), 1.3 + v(0.2), 0.15], radius: [0.95, 0.62, 0.85] },
    ];
    const crown = foliageGeometry(lobes, { seed });
    const buried = (p: THREE.Vector3): boolean => lobes.filter((l) => Math.hypot((p.x - l.center[0]) / l.radius[0], (p.y - l.center[1]) / l.radius[1], (p.z - l.center[2]) / l.radius[2]) < 1.02).length > 0;
    const spots = spotsOn(crown, 190, rng, buried);
    const edge = spots.filter(({ normal }) => normal.y < 0).slice(0, 40);
    canopy.add(kit.mesh(calmNormals(crown, light.center, light.radius, 0.55), 'foliage', 'crown', { outline: 0.026 }));
    // loose leaves that stand over the edge, in twos and threes; the rest of the leaves is told by small ink arcs
    const blades: THREE.BufferGeometry[] = [];
    for (const { point, normal } of edge) {
      const count = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < count; i++) {
        const across = new THREE.Vector3(normal.z, 0, -normal.x).multiplyScalar((i - (count - 1) / 2) * 1.1);
        blades.push(leafBlade(point.clone().addScaledVector(normal, -0.03), normal.clone().multiplyScalar(0.55).add(across).add(new THREE.Vector3(0, -0.6, 0)), normal.clone().add(new THREE.Vector3(0, 0.6, 0)), 0.24 + rng() * 0.12, 0.11 + rng() * 0.04));
      }
    }
    canopy.add(kit.mesh(merge(blades), 'foliage', 'leaves', { outline: 0.012 }));
    const marks = spots.filter((s) => !edge.includes(s)).map(({ point, normal }) => leafMark(point, normal, 0.08 + rng() * 0.06, 0.018, 0.03));
    canopy.add(kit.line(merge(marks), 'leafMarks'));
  }

  // branches start at the fork and end inside the leaves
  const branches = [
    [[0, -0.15, 0], [-0.65, 0.55, 0.12], [-1.5, 1.05, 0.15]],
    [[0, -0.15, 0], [0.7, 0.6, 0.1], [1.6, 1.15, 0.1]],
    [[0.02, -0.1, 0], [-0.1, 1.0, 0.1], [0.1, 2.2, 0]],
    [[0, 0, 0], [0.25, 0.7, -0.5], [0.3, 1.3, -0.9]],
  ].map((points) => tube(curve(points as Vec3[], 7), (u) => mix(0.17, 0.06, u), 7));
  canopy.add(kit.mesh(merge(branches), 'bark', 'branches', { outline: 0.02 }));

  const rig: TreeRig = { trunk, canopy };
  const meta = describe(
    {
      id: 'tree-oak',
      title: 'Oak, broad crown',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'village square, farm, childhood, meeting place, shade',
      tags: ['tree', 'leaf', 'village', 'forest', 'summer'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: sway(rig, { wind: options.wind ?? 1, phase: seed, trunk: 0.004, canopy: 0.02, period: 4.2 }) };
}
