import * as THREE from 'three';
import { blade, createRng, curve, merge, mix, stroke, tube, type Vec3 } from '../../../core/shapes';
import { describe, ToonKit } from '../../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../../core/types';
import { sway, type TreeRig } from './treeWind';

export interface TreePalmOptions extends CommonOptions {
  wind?: number;
  /** false = no coconuts, for date palms and deserts */
  coconuts?: boolean;
}

const TOP: Vec3 = [1.15, 5.5, 0];
const TRUNK_LINE: Vec3[] = [[0, 0, 0], [0.1, 1.1, 0], [0.42, 2.7, 0], [0.85, 4.3, 0], TOP];
const RINGS = 17;

/** Hanging leaf with cut edges: wide and narrow places take turns along the spine. */
function frond(angle: number, length: number, lift: number, droop: number, rng: () => number): { leaf: THREE.BufferGeometry; vein: THREE.BufferGeometry } {
  const steps = 26;
  const x = Math.cos(angle);
  const z = Math.sin(angle);
  const bend = (rng() - 0.5) * 0.5;
  const spine = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
    const u = i / steps;
    const out = length * (u - 0.13 * u * u);
    const side = bend * u * u;
    return [x * out - z * side, lift * u * length - droop * u * u * length, z * out + x * side];
  });
  const half = (u: number): number => {
    const outline = 0.36 * Math.pow(Math.sin(Math.PI * (0.05 + u * 0.94)), 0.62);
    const cut = Math.round(u * steps) % 2 ? 1 : 0.5;
    return u < 0.1 ? 0.035 : outline * cut;
  };
  const vein = spine.filter((_, i) => i % 3 === 0 && i > 1).map((p): Vec3 => [p[0], p[1] + 0.075, p[2]]);
  return { leaf: blade(spine, half, [0, 1, 0], 0.2), vein: stroke(vein, 0.022) };
}

/** Leaning palm. rig.canopy sits exactly on the end of the trunk. */
export function createTreePalm(options: TreePalmOptions = {}): AssetInstance<TreeRig> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 120);
  const group = new THREE.Group();
  const trunk = new THREE.Group();
  trunk.name = 'trunk';
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(...TOP);
  trunk.add(canopy);
  group.add(trunk);

  // trunk made of stacked collars, each a little wider at its top
  const steps = RINGS * 3;
  const line = curve(TRUNK_LINE, steps);
  const thick = (u: number): number => mix(0.2, 0.125, u) + 0.12 * Math.pow(1 - u, 9);
  const stem = tube(line, (u) => thick(u) * (1 + 0.16 * ((Math.round(u * steps) % 3) / 2)), 10);
  const position = stem.getAttribute('position');
  for (let i = 0; i < position.count; i++) if (position.getY(i) < 0.02) position.setY(i, 0);
  trunk.add(kit.mesh(stem, 'bark', 'trunkWood', { outline: 0.022 }));
  const collars: THREE.BufferGeometry[] = [];
  for (let i = 1; i < RINGS; i++) {
    const p = line[i * 3];
    const r = thick((i * 3) / steps) * 1.06;
    const arc = Array.from({ length: 13 }, (_, k): Vec3 => {
      const a = (k / 12) * Math.PI * 2;
      return [p[0] + Math.cos(a) * r, p[1] + Math.cos(a) * -0.045, p[2] + Math.sin(a) * r];
    });
    collars.push(tube(arc, () => 0.008, 4));
  }
  trunk.add(kit.line(merge(collars), 'collars'));

  const leaves: THREE.BufferGeometry[] = [];
  const young: THREE.BufferGeometry[] = [];
  const veins: THREE.BufferGeometry[] = [];
  const count = 10;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.25;
    const { leaf, vein } = frond(angle, 2.75 + rng() * 0.5, 0.42 + rng() * 0.12, 0.92 + rng() * 0.22, rng);
    leaves.push(leaf);
    veins.push(vein);
  }
  for (let i = 0; i < 5; i++) {
    const { leaf, vein } = frond((i / 5) * Math.PI * 2 + 0.35, 1.9 + rng() * 0.4, 0.95 + rng() * 0.15, 0.85, rng);
    young.push(leaf);
    veins.push(vein);
  }
  canopy.add(kit.mesh(merge(leaves), 'foliage', 'fronds', { outline: 0.02 }));
  canopy.add(kit.mesh(merge(young), 'foliageAlt', 'youngFronds', { outline: 0.018 }));
  canopy.add(kit.line(merge(veins), 'veins'));
  if (options.coconuts ?? true) {
    const nuts = [[0.17, -0.16, 0.14], [-0.15, -0.18, 0.15], [0.02, -0.2, -0.17]].map(([x, y, z]) => {
      const nut = new THREE.IcosahedronGeometry(0.145, 3);
      nut.translate(x, y, z);
      return nut;
    });
    canopy.add(kit.mesh(merge(nuts), 'soilAlt', 'coconuts', { outline: 0.018 }));
  }

  const rig: TreeRig = { trunk, canopy };
  const meta = describe(
    {
      id: 'tree-palm',
      title: 'Palm, leaning',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'coast, desert oasis, tropics, old Arabia or Nusantara; coconuts: false for date palms',
      tags: ['tree', 'palm', 'desert', 'beach', 'tropical'],
    },
    group,
    rig,
  );
  return { group, rig, meta, update: sway(rig, { wind: options.wind ?? 1, phase: seed, trunk: 0.008, canopy: 0.045, period: 3.4 }) };
}
