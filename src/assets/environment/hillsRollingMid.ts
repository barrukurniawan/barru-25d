import * as THREE from 'three';
import { calmNormals, createRng, foliageGeometry, merge, periodicNoise, sheet, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface HillsRollingMidOptions extends CommonOptions {
  /** false = no far tree dots on the slopes */
  trees?: boolean;
}

export const HILLS_TILE = 60;

/**
 * Two soft rows of hills. The height line is built from waves that fit a whole number of times into 60 m,
 * so the left and the right edge have the same height and the same slope.
 */
export function createHillsRollingMid(
  options: HillsRollingMidOptions = {},
): AssetInstance<{ hillBack: THREE.Group; hillFront: THREE.Group }> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const group = new THREE.Group();

  const row = (name: 'hillBack' | 'hillFront', slot: 'hillFar' | 'hillNear', z: number, base: number, swing: number, depth: number, harmonics: number[]): THREE.Group => {
    const holder = new THREE.Group();
    holder.name = name;
    holder.position.z = z;
    const rng = createRng(seed * 17 + base * 10);
    const line = periodicNoise(HILLS_TILE, seed + base, harmonics);
    const crest = (x: number): number => base + swing * line(x);
    const surface = (x: number, v: number): { y: number; z: number } => ({
      y: v <= 0 || v >= 1 ? 0 : crest(x) * Math.pow(Math.sin(Math.PI * v), 0.62),
      z: (v - 0.5) * depth,
    });
    holder.add(kit.mesh(sheet(HILLS_TILE, 72, 14, surface), slot, `${name}Land`, { outline: 0.055, castShadow: false }));

    // grass ticks that follow the slope
    const ticks: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 46; i++) {
      const x = (rng() - 0.5) * (HILLS_TILE - 2);
      const v = 0.52 + rng() * 0.38;
      const points: Vec3[] = [0, 0.5, 1].map((u) => {
        const p = surface(x + u * (0.9 + rng() * 0.1), v + u * 0.004);
        return [x + u * 1.1, p.y + 0.05 + Math.sin(u * Math.PI) * 0.12, p.z + 0.06];
      });
      ticks.push(stroke(points, 0.05));
    }
    holder.add(kit.line(merge(ticks), `${name}Ticks`));

    if (options.trees ?? true) {
      const crowns: THREE.BufferGeometry[] = [];
      const clumps = 5;
      for (let c = 0; c < clumps; c++) {
        const cx = ((c + 0.5 + (rng() - 0.5) * 0.5) / clumps - 0.5) * HILLS_TILE;
        const count = 2 + Math.floor(rng() * 3);
        for (let i = 0; i < count; i++) {
          const x = cx + (i - count / 2) * 1.25;
          const p = surface(x, 0.56 + rng() * 0.16);
          const size = 0.62 + rng() * 0.45;
          const center: Vec3 = [x, p.y + size * 0.82, p.z];
          const radius: Vec3 = [size * 0.9, size * 1.12, size * 0.9];
          // leaning crown out of three lobes of different size: no row of balls on the hill. No extra rng() here: it would move the hills of all old films
          const side = (c + i) % 2 ? -1 : 1;
          const lobe = (dx: number, dy: number, k: number): { center: Vec3; radius: Vec3 } => ({ center: [center[0] + dx * side * size, center[1] + dy * size, center[2]], radius: [radius[0] * k, radius[1] * k * 0.92, radius[2] * k] });
          const tree = foliageGeometry([lobe(-0.18, 0.2, 0.85), lobe(0.42, -0.28, 0.72), lobe(-0.5, -0.42, 0.6)], { detail: 4, bunches: [[size * 0.7, size * 0.4]], seed: seed + c * 9 + i });
          crowns.push(calmNormals(tree, center, radius, 0.6));
        }
      }
      holder.add(kit.mesh(merge(crowns), 'foliageDark', `${name}Trees`, { outline: 0.05, castShadow: false }));
    }
    group.add(holder);
    return holder;
  };

  const rig = {
    hillBack: row('hillBack', 'hillFar', -8, 6.2, 2.1, 13, [1, 2, 3]),
    hillFront: row('hillFront', 'hillNear', 3, 3.3, 1.5, 11, [1, 2, 4]),
  };
  const meta = describe(
    {
      id: 'hills-rolling-mid',
      title: 'Rolling hills, two rows',
      category: 'environment',
      zDepthZone: 'mid-bg',
      groundContact: 'base',
      isTileable: true,
      tileWidth: HILLS_TILE,
      use: 'countryside between the stage and the mountains; hides the far edge of the ground strip',
      tags: ['hill', 'countryside', 'tile', 'village', 'calm'],
    },
    group,
    rig,
  );
  return { group, rig, meta };
}
