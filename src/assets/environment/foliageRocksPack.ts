import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { blade, calmNormals, createRng, leafMark, lumpGeometry, merge, mix, pressToGround, scatterOnLumps, stroke, type Lump, type LumpStyle, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface BushOptions extends CommonOptions {
  /** strength of the idle wind, 0 = still */
  wind?: number;
  /** round bush only: small berries in the accent colour */
  berries?: boolean;
}

export type RockOptions = CommonOptions;

type BushRig = { canopy: THREE.Group };
type RockRig = { stone: THREE.Group };

/** Bushes grow from the ground, so the whole plant leans round y = 0. */
function rustle(canopy: THREE.Group, wind: number, phase: number, amount: number): (delta: number, elapsed: number) => void {
  return (_delta, elapsed) => {
    const t = elapsed * 1.7 + phase * 2.1;
    canopy.rotation.z = (Math.sin(t) * 0.7 + Math.sin(t * 2.6) * 0.3) * amount * wind;
    canopy.scale.y = 1 + Math.sin(t * 1.3 + 1) * 0.008 * wind;
  };
}

/** Soft garden bush. */
export function createBushRound(options: BushOptions = {}): AssetInstance<BushRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 150);
  const group = new THREE.Group();
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  group.add(canopy);
  const lumps: Lump[] = [
    { center: [-0.52, 0.42, 0], radius: [0.56, 0.52, 0.48] },
    { center: [0.5, 0.4, -0.02], radius: [0.58, 0.48, 0.48] },
    { center: [0.02, 0.72 + rng() * 0.08, -0.06], radius: [0.6, 0.55, 0.5] },
  ];
  const front: Lump = { center: [0.14 + (rng() - 0.5) * 0.3, 0.3, 0.34], radius: [0.46, 0.36, 0.34] };
  const styleOf = (i: number): LumpStyle => ({ detail: 6, bumps: 26, bumpHeight: 0.17, seed: seed * 23 + i, floor: 0 });
  const leaves = (lump: Lump, i: number): THREE.BufferGeometry => calmNormals(lumpGeometry(lump, styleOf(i)), [0, 0.3, 0], [1.1, 0.95, 0.8], 0.58);
  lumps.forEach((lump, i) => canopy.add(kit.mesh(leaves(lump, i), 'foliage', `leaves${i}`, { outline: 0.012 })));
  canopy.add(kit.mesh(leaves(front, 9), 'foliageAlt', 'frontLeaves', { outline: 0.011 }));
  const all = [...lumps, front];
  const styles = [0, 1, 2, 9].map(styleOf);
  const marks = scatterOnLumps(all, styles, 60, rng)
    .filter(({ point }) => point.y > 0.12)
    .map(({ point, normal }) => leafMark(point, normal, 0.05 + rng() * 0.02, 0.0105, 0.012));
  canopy.add(kit.line(merge(marks), 'leafMarks'));
  if (options.berries) {
    const berries = scatterOnLumps(all, styles, 18, rng)
      .filter(({ point }) => point.y > 0.15)
      .map(({ point, normal }) => {
        const berry = new THREE.IcosahedronGeometry(0.034, 2);
        const p = point.clone().addScaledVector(normal, 0.03);
        berry.translate(p.x, p.y, p.z);
        return berry;
      });
    canopy.add(kit.mesh(merge(berries), 'envAccent', 'berries', { outline: 0.008 }));
  }
  const rig: BushRig = { canopy };
  const meta = describe(
    {
      id: 'bush-round',
      title: 'Round bush',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'garden, village edge, hiding place; berries: true for a colour spot',
      tags: ['bush', 'leaf', 'garden', 'village'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: rustle(canopy, options.wind ?? 1, seed, 0.022) };
}

/** Spiky wild bush: a fan of hard leaves. Works well dark and blurred right at the lens. */
export function createBushJagged(options: BushOptions = {}): AssetInstance<BushRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 170);
  const group = new THREE.Group();
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  group.add(canopy);
  const leaf = (angle: number, lean: number, length: number, width: number): THREE.BufferGeometry => {
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const spine = Array.from({ length: 9 }, (_, i): Vec3 => {
      const u = i / 8;
      const out = 0.06 + Math.sin(lean) * length * u + 0.12 * length * u * u;
      const y = Math.cos(lean) * length * u - 0.16 * length * u * u * Math.sin(lean);
      return [x * out, Math.max(0, y), z * out];
    });
    return blade(spine, (u) => width * Math.pow(Math.sin(Math.PI * (0.12 + u * 0.87)), 0.8), [x * -0.4, 1, z * -0.4], 0.3);
  };
  const outer: THREE.BufferGeometry[] = [];
  const inner: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 17; i++) outer.push(leaf((i / 17) * Math.PI * 2 + rng() * 0.3, 0.78 + rng() * 0.38, 0.85 + rng() * 0.35, 0.085 + rng() * 0.025));
  for (let i = 0; i < 12; i++) inner.push(leaf((i / 12) * Math.PI * 2 + rng() * 0.4, 0.16 + rng() * 0.36, 1.0 + rng() * 0.4, 0.075 + rng() * 0.025));
  canopy.add(kit.mesh(pressToGround(merge(outer)), 'foliageDark', 'outerLeaves', { outline: 0.011 }));
  canopy.add(kit.mesh(pressToGround(merge(inner)), 'foliage', 'innerLeaves', { outline: 0.011 }));
  const rig: BushRig = { canopy };
  const meta = describe(
    {
      id: 'bush-jagged',
      title: 'Jagged bush',
      category: 'environment',
      zDepthZone: 'foreground',
      groundContact: 'base',
      isTileable: false,
      use: 'jungle, wilderness, ambush; close to the lens it frames the picture',
      tags: ['bush', 'spiky', 'jungle', 'wild', 'foreground'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: rustle(canopy, options.wind ?? 1, seed, 0.03) };
}

interface StoneShape {
  center: Vec3;
  radius: Vec3;
  seed: number;
  /** number of cuts: 13 = few big faces, 20 = many small ones */
  cuts?: number;
}

/** Block cut by random planes: few big flat faces with full, clean edges. The lowest face lies on the ground. */
function stoneGeometry({ center, radius, seed, cuts = 13 }: StoneShape): THREE.BufferGeometry {
  const rng = createRng(seed);
  const planes = Array.from({ length: cuts }, (_, i) => {
    const y = 0.96 - (i / (cuts - 1)) * 1.5;
    const a = i * 2.39996 + rng() * 1.1;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    return new THREE.Plane(new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring), -(0.78 + rng() * 0.2));
  });
  planes.push(new THREE.Plane(new THREE.Vector3(0, -1, 0), -Math.min(0.92, center[1] / radius[1])));
  // the corners of the block are the points where three planes meet and no other plane cuts them off
  const corners: THREE.Vector3[] = [];
  const cross = new THREE.Vector3();
  const total = planes.length;
  for (let i = 0; i < total; i++) {
    for (let j = i + 1; j < total; j++) {
      for (let k = j + 1; k < total; k++) {
        const [a, b, c] = [planes[i], planes[j], planes[k]];
        const determinant = a.normal.dot(cross.crossVectors(b.normal, c.normal));
        if (Math.abs(determinant) < 1e-4) continue;
        const corner = new THREE.Vector3()
          .addScaledVector(cross, -a.constant)
          .addScaledVector(new THREE.Vector3().crossVectors(c.normal, a.normal), -b.constant)
          .addScaledVector(new THREE.Vector3().crossVectors(a.normal, b.normal), -c.constant)
          .divideScalar(determinant);
        if (corner.lengthSq() < 4 && planes.every((plane) => plane.distanceToPoint(corner) < 1e-5)) corners.push(corner);
      }
    }
  }
  const lowest = Math.min(...corners.map((corner) => corner.y));
  const placed = corners.map(
    (corner) => new THREE.Vector3(center[0] + corner.x * radius[0], (corner.y - lowest) * radius[1], center[2] + corner.z * radius[2]),
  );
  const stone = new ConvexGeometry(placed);
  stone.computeVertexNormals();
  return stone;
}

/** Cracks drawn on the front of a stone: rays from the middle outwards find the surface. */
function crackLines(mesh: THREE.Mesh, starts: Vec3[][], width: number): THREE.BufferGeometry {
  const ray = new THREE.Raycaster();
  mesh.updateMatrixWorld(true);
  const lines: THREE.BufferGeometry[] = [];
  for (const path of starts) {
    const points: Vec3[] = [];
    for (const [x, y, z] of path) {
      ray.set(new THREE.Vector3(x, y, z + 6), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObject(mesh, false)[0];
      if (hit) points.push([hit.point.x, hit.point.y, hit.point.z + width * 0.3]);
    }
    if (points.length > 1) lines.push(stroke(points, width));
  }
  return merge(lines);
}

/** One big boulder: cover, seat, landmark. */
export function createRockBoulder(options: RockOptions = {}): AssetInstance<RockRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const group = new THREE.Group();
  const stone = new THREE.Group();
  stone.name = 'stone';
  group.add(stone);
  const body = kit.mesh(stoneGeometry({ center: [0, 0.62, 0], radius: [1.32, 1.08, 1.0], seed: seed + 210, cuts: 21 }), 'rock', 'boulder', {
    outline: 0.018,
    edgeInk: 0.013,
    edgeAngle: 12,
  });
  stone.add(body);
  const cracks = crackLines(
    body,
    [
      [[-0.35, 1.05, 0], [-0.28, 0.9, 0], [-0.36, 0.76, 0], [-0.25, 0.6, 0]],
      [[-0.28, 0.9, 0], [-0.12, 0.84, 0], [-0.04, 0.74, 0]],
      [[0.5, 0.55, 0], [0.56, 0.42, 0], [0.48, 0.3, 0]],
      [[0.15, 0.34, 0], [0.24, 0.27, 0], [0.38, 0.25, 0]],
    ],
    0.018,
  );
  stone.add(kit.line(cracks, 'cracks'));
  const rig: RockRig = { stone };
  const meta = describe(
    {
      id: 'rock-boulder',
      title: 'Boulder',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'cover, seat, obstacle, landmark on a road',
      tags: ['rock', 'stone', 'mountain', 'desert'],
    },
    group,
    rig,
  );
  return { group, rig, meta };
}

/** A big stone with four smaller ones and moss at the foot. */
export function createRockCluster(options: RockOptions = {}): AssetInstance<RockRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 230);
  const group = new THREE.Group();
  const stone = new THREE.Group();
  stone.name = 'stone';
  group.add(stone);
  const shapes: StoneShape[] = [
    { center: [-0.28, 0.42, -0.1], radius: [0.68, 0.82, 0.58], seed: seed + 241 },
    { center: [0.55, 0.26, 0.02], radius: [0.54, 0.5, 0.48], seed: seed + 242 },
    { center: [-0.98, 0.18, 0.12], radius: [0.42, 0.34, 0.4], seed: seed + 243 },
    { center: [0.12, 0.13, 0.52], radius: [0.36, 0.26, 0.3], seed: seed + 244 },
    { center: [1.08, 0.1, 0.3], radius: [0.24, 0.2, 0.22], seed: seed + 245 },
  ];
  shapes.forEach((shape, i) => {
    stone.add(kit.mesh(stoneGeometry(shape), 'rock', `stone${i}`, { outline: 0.013, edgeInk: mix(0.011, 0.007, i / 4), edgeAngle: 12 }));
  });
  const moss: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const x = Math.cos(a) * (0.85 + rng() * 0.45);
    const z = 0.14 + Math.sin(a) * (0.55 + rng() * 0.25);
    const height = 0.1 + rng() * 0.15;
    const lean = (rng() - 0.5) * 0.14;
    moss.push(blade([[x, 0, z], [x + lean * 0.4, height * 0.6, z + 0.01], [x + lean, height, z + 0.02]], (u) => 0.026 * (1 - u * 0.96), [0, 0, 1], 0.4));
  }
  stone.add(kit.mesh(pressToGround(merge(moss)), 'moss', 'mossTufts', { outline: 0.007, castShadow: false }));
  const rig: RockRig = { stone };
  const meta = describe(
    {
      id: 'rock-cluster',
      title: 'Rock cluster with moss',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'path edge, river bank, camp; breaks up an empty ground',
      tags: ['rock', 'stone', 'moss', 'river', 'forest'],
    },
    group,
    rig,
  );
  return { group, rig, meta };
}
