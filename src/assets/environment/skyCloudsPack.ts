import * as THREE from 'three';
import { calmNormals, createRng, leafMark, lumpGeometry, merge, scatterOnLumps, stroke, type Lump, type LumpStyle, type Vec3 } from '../../core/shapes';
import { describe, outlineWidth, ToonKit, type MetaDraft } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';

export type CloudOptions = CommonOptions;

interface CloudPart {
  name: string;
  slot: ColorSlot;
  lumps: Lump[];
  bumps: number;
  bumpHeight: number;
  /** centre and radius of the ellipsoid that decides where light ends */
  light: { center: Vec3; radius: Vec3 };
  floor: number;
  /** how far the shading follows the big ellipsoid instead of each ball, 0 to 1 */
  calm: number;
  /** number of ink arcs that draw the billows */
  arcs: number;
  /** seconds for one slow breath */
  breath: number;
}

/** Clouds stay outside the haze: they are part of the sky, not of the land. */
function buildCloud(
  draft: MetaDraft,
  parts: CloudPart[],
  options: CloudOptions,
  size: number,
  drawInk?: (kit: ToonKit, rig: Record<string, THREE.Group>) => void,
): AssetInstance<Record<string, THREE.Group>> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const group = new THREE.Group();
  const rig: Record<string, THREE.Group> = {};
  parts.forEach((part, index) => {
    const holder = new THREE.Group();
    holder.name = part.name;
    const styleOf = (i: number): LumpStyle => ({
      detail: 7,
      bumps: part.bumps,
      bumpHeight: part.bumpHeight,
      seed: seed * 31 + index * 7 + i,
      floor: part.floor,
    });
    part.lumps.forEach((lump, i) => {
      const geometry = calmNormals(lumpGeometry(lump, styleOf(i)), part.light.center, part.light.radius, part.calm);
      holder.add(
        kit.mesh(geometry, part.slot, `${part.name}${i}`, {
          outline: outlineWidth(size) * 1.7,
          fog: false,
          castShadow: false,
          receiveShadow: false,
        }),
      );
    });
    const arcs = scatterOnLumps(part.lumps, part.lumps.map((_, i) => styleOf(i)), part.arcs * 4, createRng(seed + index * 5))
      .filter(({ point, normal }) => normal.z > 0.45 && Math.abs(normal.x) < 0.75 && point.y > part.floor + size * 0.03)
      .slice(0, part.arcs)
      .map(({ point, normal }, i) => leafMark(point, normal, size * (0.036 + (i % 3) * 0.014), size * 0.0065, size * 0.006, 'billow'));
    if (arcs.length) holder.add(kit.line(merge(arcs), `${part.name}Arcs`, false));
    rig[part.name] = holder;
    group.add(holder);
  });
  drawInk?.(kit, rig);
  const meta = describe(draft, group, rig);
  return {
    group,
    rig,
    meta,
    update: (_delta, elapsed) => {
      parts.forEach((part, i) => {
        const wave = Math.sin((elapsed / part.breath) * Math.PI * 2 + i * 1.7 + seed);
        rig[part.name].scale.set(1 + wave * 0.012, 1 + wave * 0.022, 1);
        rig[part.name].position.x = Math.sin((elapsed / (part.breath * 1.6)) * Math.PI * 2 + i) * size * 0.006;
      });
    },
  };
}

const jitter = (rng: () => number, amount: number): number => (rng() - 0.5) * 2 * amount;

/** Bright fair-weather cloud: flat belly, round heads. */
export function createCloudPuffy(options: CloudOptions = {}): AssetInstance<Record<string, THREE.Group>> {
  const rng = createRng((options.seed ?? 1) + 100);
  const heads: Lump[] = [
    { center: [-7.4, 1.3, 0.6], radius: [4.3 + jitter(rng, 0.4), 2.7, 2.6] },
    { center: [-3.2, 3.1, 0], radius: [4.6, 4.4 + jitter(rng, 0.5), 3.2] },
    { center: [2.4, 4.0 + jitter(rng, 0.5), -0.4], radius: [5.0, 5.3, 3.4] },
    { center: [6.8, 1.9, 0.4], radius: [4.2 + jitter(rng, 0.4), 3.5, 2.8] },
    { center: [10.6, 0.8, 0.8], radius: [2.9, 1.9 + jitter(rng, 0.3), 2.2] },
  ];
  const front: Lump[] = [
    { center: [-0.8, 1.0, 2.6], radius: [4.6, 2.5, 2.2] },
    { center: [4.4, 0.7, 2.9], radius: [3.4, 1.9 + jitter(rng, 0.2), 1.9] },
  ];
  const light = { center: [1, 3.4, -1] as Vec3, radius: [12, 5, 6] as Vec3 };
  return buildCloud(
    {
      id: 'sky-cloud-puffy',
      title: 'Cloud, bright and round',
      category: 'environment',
      zDepthZone: 'sky',
      groundContact: 'free',
      isTileable: false,
      use: 'fair weather, hope, a calm start. Put three with different seeds at different heights',
      tags: ['cloud', 'sky', 'day', 'calm'],
    },
    [
      { name: 'heads', slot: 'cloudLight', lumps: heads, bumps: 13, bumpHeight: 0.16, light, floor: 0, calm: 0.5, arcs: 5, breath: 11 },
      { name: 'front', slot: 'cloudLight', lumps: front, bumps: 11, bumpHeight: 0.15, light, floor: 0, calm: 0.45, arcs: 2, breath: 8 },
    ],
    options,
    24,
  );
}

/** Wide flat layers without a sun: rain is near, the mood is low. */
export function createCloudOvercast(options: CloudOptions = {}): AssetInstance<Record<string, THREE.Group>> {
  const rng = createRng((options.seed ?? 1) + 200);
  const layer = (count: number, width: number, y: number, z: number, height: number): Lump[] =>
    Array.from({ length: count }, (_, i) => {
      const u = (i + 0.5) / count - 0.5;
      return {
        center: [u * width + jitter(rng, 1.2), y + jitter(rng, height * 0.18), z + jitter(rng, 0.6)] as Vec3,
        radius: [(width / count) * (0.92 + rng() * 0.3), height * (0.8 + rng() * 0.45) * (1 - Math.abs(u) * 0.7), 3 + rng()] as Vec3,
      };
    });
  return buildCloud(
    {
      id: 'sky-cloud-overcast',
      title: 'Cloud bank, grey and flat',
      category: 'environment',
      zDepthZone: 'sky',
      groundContact: 'free',
      isTileable: false,
      use: 'grey day, waiting, funeral, factory town. Overlap two banks for a closed sky',
      tags: ['cloud', 'sky', 'grey', 'rain', 'sad'],
    },
    [
      {
        name: 'upper',
        slot: 'cloudLight',
        lumps: layer(6, 34, 3.1, -1.6, 2.7),
        bumps: 14,
        bumpHeight: 0.12,
        light: { center: [0, 3.2, 0], radius: [24, 3.4, 6] },
        floor: 1.2,
        calm: 0.45,
        arcs: 4,
        breath: 14,
      },
      {
        name: 'lower',
        slot: 'cloudFlat',
        lumps: layer(7, 40, 1.0, 1.6, 1.9),
        bumps: 14,
        bumpHeight: 0.12,
        light: { center: [0, 1.6, 0], radius: [28, 2.6, 6] },
        floor: 0,
        calm: 0.45,
        arcs: 4,
        breath: 17,
      },
    ],
    options,
    40 * 0.7,
  );
}

/** Thunder tower: pale anvil on top, dark heavy belly with a torn lower edge. */
export function createCloudStorm(options: CloudOptions = {}): AssetInstance<Record<string, THREE.Group>> {
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 300);
  const crown: Lump[] = [
    { center: [-9.5, 16.4, -1], radius: [6.6, 2.7, 3.4] },
    { center: [-1.5, 17.6 + jitter(rng, 0.4), -1], radius: [8.4, 3.8, 4] },
    { center: [8.6, 16.8, -1], radius: [7.4, 2.9, 3.6] },
    { center: [15.4, 15.9, -0.6], radius: [4.6, 1.8, 2.6] },
  ];
  const tower: Lump[] = [
    { center: [-3.6, 11.6, 0], radius: [6.4, 5.2, 4.2] },
    { center: [4.6, 11.0 + jitter(rng, 0.5), 0.2], radius: [6.8, 5.4, 4.2] },
    { center: [0.4, 7.6, 1.2], radius: [8.6, 4.8, 4.6] },
  ];
  const belly: Lump[] = [
    { center: [-11.5, 3.6, 1.6], radius: [6.8, 3.3, 4] },
    { center: [-4.4, 3.6, 2.8], radius: [7.6, 4.1, 4.2] },
    { center: [4.4, 3.4 + jitter(rng, 0.3), 2.8], radius: [8, 3.9, 4.2] },
    { center: [12.2, 3.5, 1.6], radius: [6.4, 3.1, 3.8] },
  ];
  return buildCloud(
    {
      id: 'sky-cloud-storm',
      title: 'Storm cloud, tall and dark',
      category: 'environment',
      zDepthZone: 'sky',
      groundContact: 'free',
      isTileable: false,
      use: 'danger, battle, turning point. One is enough; let it grow behind the ridge',
      tags: ['cloud', 'sky', 'storm', 'danger', 'dark'],
    },
    [
      { name: 'crown', slot: 'cloudLight', lumps: crown, bumps: 15, bumpHeight: 0.14, light: { center: [1, 16.8, -1], radius: [18, 4, 6] }, floor: -Infinity, calm: 0.4, arcs: 4, breath: 13 },
      { name: 'tower', slot: 'cloudFlat', lumps: tower, bumps: 12, bumpHeight: 0.18, light: { center: [-1, 11.5, 0], radius: [10, 7, 6] }, floor: -Infinity, calm: 0.35, arcs: 6, breath: 10 },
      { name: 'belly', slot: 'cloudStorm', lumps: belly, bumps: 12, bumpHeight: 0.17, light: { center: [0, 4, 0], radius: [20, 4.4, 7] }, floor: 0, calm: 0.4, arcs: 6, breath: 9 },
    ],
    options,
    30,
    (kit, rig) => {
      // torn strokes under the belly: rain that is about to fall
      const strokes: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 16; i++) {
        const x = -14 + (i / 15) * 28 + jitter(rng, 0.6);
        const length = 0.9 + rng() * 1.6;
        const y = 1.5 + rng() * 1.4;
        const z = 7.3 - (x / 15) ** 2 * 3.6;
        strokes.push(stroke([[x, y, z], [x - length * 0.16, y - length * 0.5, z + 0.05], [x - length * 0.36, y - length, z]], 0.13));
      }
      rig.belly.add(kit.line(merge(strokes), 'bellyStrokes', false));
    },
  );
}
