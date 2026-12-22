import * as THREE from 'three';
import { createRng, facet, fromTriangles, merge, mix, mixPoint, periodicNoise, sheet, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface MountainsRidgeFarOptions extends CommonOptions {
  /** false = bare rock without white tops */
  snowCaps?: boolean;
}

export const MOUNTAINS_TILE = 84;

interface Peak {
  apex: Vec3;
  shoulder: Vec3[];
  foot: Vec3[];
}

/** Steep pyramid with a crooked middle ring: a few big facets, so light and shadow meet on a sharp ridge. */
function createPeak(x: number, z: number, height: number, radius: number, rng: () => number): Peak {
  const corners = 7;
  const turn = rng() * Math.PI * 2;
  const shoulder: Vec3[] = [];
  const foot: Vec3[] = [];
  const apex: Vec3 = [x + (rng() - 0.5) * radius * 0.16, height, z];
  for (let i = 0; i < corners; i++) {
    const a = turn + ((i + (rng() - 0.5) * 0.45) / corners) * Math.PI * 2;
    const ridge = i % 2 ? 1 : 0.72;
    const middle = radius * mix(0.34, 0.48, rng()) * (ridge * 0.5 + 0.5);
    const outer = radius * mix(0.92, 1.12, rng()) * (ridge * 0.25 + 0.75);
    shoulder.push([x + Math.cos(a) * middle, height * mix(0.42, 0.58, rng()) * (ridge * 0.2 + 0.8), z + Math.sin(a) * middle * 0.7]);
    foot.push([x + Math.cos(a) * outer, 0, z + Math.sin(a) * outer * 0.7]);
  }
  return { apex, shoulder, foot };
}

function peakGeometry({ apex, shoulder, foot }: Peak): THREE.BufferGeometry {
  const n = shoulder.length;
  const triangles: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    triangles.push(0, 1 + k, 1 + i);
    triangles.push(1 + i, 1 + k, 1 + n + i, 1 + k, 1 + n + k, 1 + n + i);
  }
  return facet(fromTriangles([apex, ...shoulder, ...foot], triangles));
}

/** White top with a torn lower edge. It lies exactly on the faces of the peak, a finger in front of them. */
function snowGeometry({ apex, shoulder }: Peak, rng: () => number): THREE.BufferGeometry {
  const n = shoulder.length;
  const edge: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    const next = shoulder[(i + 1) % n];
    edge.push(mixPoint(apex, shoulder[i], mix(0.62, 0.86, rng())));
    edge.push(mixPoint(apex, mixPoint(shoulder[i], next, 0.32), mix(0.34, 0.5, rng())));
    edge.push(mixPoint(apex, mixPoint(shoulder[i], next, 0.66), mix(0.56, 0.74, rng())));
  }
  const push = (p: Vec3): Vec3 => [apex[0] + (p[0] - apex[0]) * 1.03, p[1] + 0.06, apex[2] + (p[2] - apex[2]) * 1.03];
  const points: Vec3[] = [[apex[0], apex[1] + 0.12, apex[2]], ...edge.map(push)];
  const triangles: number[] = [];
  for (let i = 0; i < edge.length; i++) triangles.push(0, 1 + ((i + 1) % edge.length), 1 + i);
  return facet(fromTriangles(points, triangles));
}

/**
 * Two ranges of peaks for the horizon. The peaks are spread over exactly one tile width, so copies at
 * x + 84 m, x + 168 m ... continue the range; feet that reach over the border simply slide under the neighbour.
 */
export function createMountainsRidgeFar(
  options: MountainsRidgeFarOptions = {},
): AssetInstance<{ ridgeBack: THREE.Group; ridgeFront: THREE.Group }> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const group = new THREE.Group();

  const range = (
    name: 'ridgeBack' | 'ridgeFront',
    count: number,
    z: number,
    low: number,
    high: number,
    slot: 'ridgeFar' | 'ridgeNear',
    snowFrom: number,
  ): THREE.Group => {
    const holder = new THREE.Group();
    holder.name = name;
    holder.position.z = z;
    const rng = createRng(seed * 13 + count);
    const spacing = MOUNTAINS_TILE / count;
    const peaks: Peak[] = [];
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5 + (rng() - 0.5) * 0.42) * spacing - MOUNTAINS_TILE / 2;
      const height = mix(low, high, i % 2 ? 0.55 + rng() * 0.45 : rng() * 0.5);
      peaks.push(createPeak(x, (rng() - 0.5) * 3, height, Math.max(spacing * 0.95, height * 0.8), rng));
    }
    const rise = periodicNoise(MOUNTAINS_TILE, seed + count);
    const base = sheet(MOUNTAINS_TILE, 42, 2, (x, v) => ({
      y: v === 0.5 ? low * (0.34 + 0.12 * rise(x)) : 0,
      z: (v - 0.5) * 9,
    }));
    holder.add(
      kit.mesh(merge([...peaks.map(peakGeometry), facet(base)]), slot, `${name}Rock`, {
        outline: 0.13,
        edgeInk: 0.075,
        edgeAngle: 34,
        castShadow: false,
        receiveShadow: false,
      }),
    );
    if (options.snowCaps ?? true) {
      const caps = peaks.filter((peak) => peak.apex[1] > snowFrom).map((peak) => snowGeometry(peak, rng));
      if (caps.length) {
        holder.add(kit.mesh(merge(caps), 'snow', `${name}Snow`, { outline: 0.06, castShadow: false, receiveShadow: false }));
      }
    }
    group.add(holder);
    return holder;
  };

  const rig = {
    ridgeBack: range('ridgeBack', 6, -13, 19, 31, 'ridgeFar', 23),
    ridgeFront: range('ridgeFront', 8, 4, 9, 17, 'ridgeNear', 14.5),
  };
  const meta = describe(
    {
      id: 'mountains-ridge-far',
      title: 'Mountain range, two depths',
      category: 'environment',
      zDepthZone: 'far-bg',
      groundContact: 'base',
      isTileable: true,
      tileWidth: MOUNTAINS_TILE,
      use: 'horizon of journeys, wars, survival. Move rig.ridgeBack slower than rig.ridgeFront for parallax in a flat pan',
      tags: ['mountain', 'horizon', 'tile', 'snow', 'journey'],
    },
    group,
    rig,
  );
  return { group, rig, meta };
}
