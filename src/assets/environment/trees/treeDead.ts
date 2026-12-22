import * as THREE from 'three';
import { createRng, facet, merge, mix, onTube, pressToGround, stroke, tube, type Vec3 } from '../../../core/shapes';
import { describe, ToonKit } from '../../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../../core/types';
import { sway, type TreeRig } from './treeWind';

export interface TreeDeadOptions extends CommonOptions {
  wind?: number;
}

const FORK: Vec3 = [0.22, 2.35, 0];

/** One crooked limb and, at its elbows, thinner limbs. It ends in a needle-sharp point. */
function limb(from: THREE.Vector3, direction: THREE.Vector3, length: number, thickness: number, level: number, rng: () => number, out: THREE.BufferGeometry[]): void {
  const steps = level === 0 ? 5 : 4;
  const points: Vec3[] = [[from.x, from.y, from.z]];
  const at = from.clone();
  const heading = direction.clone().normalize();
  const elbows: { point: THREE.Vector3; heading: THREE.Vector3; u: number }[] = [];
  for (let i = 1; i <= steps; i++) {
    const kink = level === 0 ? 0.62 : 0.85;
    heading.add(new THREE.Vector3((rng() - 0.5) * kink, (rng() - 0.42) * kink * 0.8, (rng() - 0.5) * kink * 0.7)).normalize();
    at.addScaledVector(heading, length / steps);
    points.push([at.x, at.y, at.z]);
    elbows.push({ point: at.clone(), heading: heading.clone(), u: i / steps });
  }
  out.push(tube(points, (u) => thickness * Math.pow(1 - u, 0.8) + 0.004, 6));
  if (level >= 2) return;
  elbows.slice(0, -1).forEach((elbow, i) => {
    const turn = (i % 2 ? 1 : -1) * (0.75 + rng() * 0.55);
    const branch = elbow.heading
      .clone()
      .applyAxisAngle(new THREE.Vector3(0, 0, 1), turn)
      .add(new THREE.Vector3(0, 0.18, (rng() - 0.5) * 0.9))
      .normalize();
    limb(elbow.point, branch, length * mix(0.42, 0.62, rng()), thickness * Math.pow(1 - elbow.u, 0.8) * 0.72, level + 1, rng, out);
  });
}

/** Bare tree with claws for branches. rig.canopy holds all limbs above the fork. */
export function createTreeDead(options: TreeDeadOptions = {}): AssetInstance<TreeRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 83);
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  trunk.name = 'trunk';
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(...FORK);
  trunk.add(canopy);
  group.add(trunk);

  const line: Vec3[] = [[0, 0, 0], [-0.1, 0.5, 0], [0.12, 1.15, 0.05], [0.04, 1.8, 0], FORK, [0.3, 2.62, 0]];
  const radius = (u: number): number => 0.24 + 0.26 * Math.pow(1 - u, 4) - 0.03 * u;
  const roots = [0.2, 1.4, 2.6, 3.7, 5.2].map((a) => {
    const reach = 0.8 + rng() * 0.55;
    const x = Math.cos(a);
    const z = Math.sin(a);
    return tube([[x * 0.15, 0.48, z * 0.15], [x * 0.42, 0.2, z * 0.42], [x * reach * 0.8, 0.09, z * reach * 0.7], [x * reach, 0.004, z * reach]], (u) => 0.15 * Math.pow(1 - u, 0.8) + 0.004, 6);
  });
  const wood = pressToGround(merge([tube(line, radius, 7), ...roots]));
  trunk.add(kit.mesh(facet(wood), 'deadwood', 'trunkWood', { outline: 0.026 }));

  const cracks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.3;
    const y = 0.4 + rng() * 1.1;
    const length = 0.3 + rng() * 0.5;
    const point = (u: number): Vec3 => onTube(line, radius, a + Math.sin(u * 4 + i) * 0.1, y + u * length);
    cracks.push(stroke([point(0), point(0.35), point(0.7), point(1)], 0.022));
  }
  trunk.add(kit.line(merge(cracks), 'cracks'));

  // hollow: a dark mouth in the trunk
  const hollow = new THREE.SphereGeometry(1, 12, 10);
  hollow.scale(0.105, 0.24, 0.05);
  hollow.rotateZ(0.18);
  hollow.translate(0.05, 1.32, 0.285);
  trunk.add(kit.mesh(hollow, 'mortar', 'hollow', { outline: 0.022, castShadow: false }));

  const limbs: THREE.BufferGeometry[] = [];
  const start = new THREE.Vector3(0, -0.12, 0);
  limb(start, new THREE.Vector3(-0.85, 1, 0.1), 2.9, 0.17, 0, rng, limbs);
  limb(start, new THREE.Vector3(0.9, 0.85, -0.1), 2.8, 0.16, 0, rng, limbs);
  limb(start, new THREE.Vector3(0.1, 1.2, -0.25), 3.2, 0.18, 0, rng, limbs);
  canopy.add(kit.mesh(facet(merge(limbs)), 'deadwood', 'limbs', { outline: 0.02 }));

  const rig: TreeRig = { trunk, canopy };
  const meta = describe(
    {
      id: 'tree-dead',
      title: 'Dead tree with sharp limbs',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'fear, graveyard, battlefield, winter, bad news',
      tags: ['tree', 'dead', 'horror', 'winter', 'war'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: sway(rig, { wind: options.wind ?? 1, phase: seed, trunk: 0.003, canopy: 0.009, period: 3.6 }) };
}
