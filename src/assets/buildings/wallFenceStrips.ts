import * as THREE from 'three';
import { box, Builder, grain, placement, pole, stone } from '../../core/build';
import { blade, createRng, lumpGeometry, mix, pressToGround, stroke, tube } from '../../core/shapes';
import { describe, ToonKit, type MetaDraft } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface FenceOptions extends CommonOptions {
  /** metres */
  height?: number;
}

type FenceRig = { barrier: THREE.Group; plants: THREE.Group };

/** Metres after which both strips repeat. */
export const FENCE_TILE = 8;

interface Strip {
  kit: ToonKit;
  rng: () => number;
  group: THREE.Group;
  rig: FenceRig;
  b: Builder;
}

function start(options: FenceOptions, salt: number): Strip {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + salt);
  const group = new THREE.Group();
  const barrier = new THREE.Group();
  barrier.name = 'barrier';
  const plants = new THREE.Group();
  plants.name = 'plants';
  group.add(barrier, plants);
  return { kit, rng, group, rig: { barrier, plants }, b: new Builder(kit, rng) };
}

/** Grass blades and a few pebbles at the foot, never nearer than 0.4 m to the border. */
function footPlants({ b, rng, rig }: Strip, depth: number): void {
  b.bin('grassy', 'foliage', { hardEdges: false, outline: 0.006 }).bin('grassyLight', 'grassAlt', { hardEdges: false, paint: 'leaf', outline: 0.006 }).bin('pebbles', 'rock', { hardEdges: false });
  for (let i = 0; i < 9; i++) {
    const x = mix(-FENCE_TILE / 2 + 0.5, FENCE_TILE / 2 - 0.5, (i + rng() * 0.8) / 9);
    const z = depth + rng() * 0.12;
    if (i % 4 === 3) {
      b.put('pebbles', pressToGround(lumpGeometry({ center: [0, 0.05, 0], radius: [0.13, 0.1, 0.1] }, { detail: 2, bumps: 6, bumpHeight: 0.2, seed: i })), [x, 0, z + 0.05]);
      continue;
    }
    for (let k = 0; k < 7; k++) {
      const h = 0.16 + rng() * 0.24;
      const tip = (rng() - 0.5) * 0.26;
      b.put(rng() < 0.7 ? 'grassy' : 'grassyLight', blade([[0, 0, 0], [tip * 0.35, h * 0.6, 0.02], [tip, h, 0.06]], (u) => 0.022 * (1 - u) + 0.001), [x + (rng() - 0.5) * 0.22, 0, z]);
    }
  }
  b.flush(rig.plants, '', true);
}

const draft = (id: string, title: string, use: string, tags: string[]): MetaDraft => ({
  id,
  title,
  category: 'buildings',
  zDepthZone: 'stage',
  groundContact: 'base',
  isTileable: true,
  tileWidth: FENCE_TILE,
  use,
  tags,
});

/** Palisade of pointed trunks, bound to two rails with rope. */
export function createFenceWoodenPalisade(options: FenceOptions = {}): AssetInstance<FenceRig> {
  const strip = start(options, 2700);
  const { b, rng, rig, group } = strip;
  b.bin('trunks', 'wood', { hardEdges: false, inkDepth: 0.02 })
    .bin('tips', 'cloth', { paint: 'wood' })
    .bin('rails', 'woodAlt', { hardEdges: false })
    .bin('rope', 'cloth', { paint: 'cloth', hardEdges: false });
  const height = options.height ?? 2.3;
  const count = 32;
  const pitch = FENCE_TILE / count;
  for (let i = 0; i < count; i++) {
    const x = -FENCE_TILE / 2 + (i + 0.5) * pitch;
    const h = height * (0.9 + rng() * 0.16);
    const r = pitch * 0.5 * (0.94 + rng() * 0.1);
    const lean = (rng() - 0.5) * 0.035;
    const trunk = tube([[0, 0, 0], [lean * 0.4, h * 0.45, 0], [lean, h - 0.3, 0]], (u) => r * (1.03 - u * 0.09), 9);
    b.put('trunks', grain(trunk, 'y'), [x, 0, (rng() - 0.5) * 0.05]);
    b.put('tips', grain(new THREE.CylinderGeometry(0.012, r * 0.95, 0.34, 7).translate(lean, h - 0.13, 0), 'y'), [x, 0, 0]);
    if (rng() < 0.4) {
      const y = mix(0.3, h - 0.8, rng());
      const z = r + 0.012;
      b.ink(stroke([[x + 0.02, y, z], [x - 0.012, y + 0.14, z], [x + 0.014, y + 0.32, z]], 0.012));
    }
  }
  for (const y of [height * 0.3, height * 0.72]) {
    for (const z of [0.17, -0.17]) b.fill('rails', pole(FENCE_TILE, 0.065, 8), [0, y, z]);
    for (let i = 1; i < count; i += 4) {
      const x = -FENCE_TILE / 2 + i * pitch + pitch / 2;
      for (const k of [-1, 0, 1]) b.put('rope', new THREE.TorusGeometry(0.1, 0.017, 5, 14).scale(1, 0.92, 1).rotateY(Math.PI / 2 + 0.45), [x + k * 0.03, y, 0.15]);
    }
  }
  b.flush(rig.barrier, '', true);
  footPlants(strip, 0.3);
  const meta = describe(draft('fence-wooden-palisade', 'Wooden palisade', 'camp, frontier fort, village border; height changes the trunks, hide rig.plants on snow or stone', ['fence', 'palisade', 'wood', 'fort', 'border']), group, rig);
  return { group, rig, meta };
}

/** Low field wall of rough stones with cap stones. Stones of every second row reach over the border, so no joint line shows. */
export function createWallStoneLow(options: FenceOptions = {}): AssetInstance<FenceRig> {
  const strip = start(options, 2800);
  const { b, rng, rig, group } = strip;
  b.bin('core', 'mortar', { paint: 'stone' })
    .bin('stones', 'stone')
    .bin('stonesDark', 'stoneAlt')
    .bin('caps', 'stone')
    .bin('moss', 'moss', { paint: 'leaf', hardEdges: false });
  const height = options.height ?? 0.95;
  const thick = 0.42;
  b.fill('core', box(FENCE_TILE, height - 0.02, thick));
  const rows = Math.max(2, Math.round(height / 0.24));
  const h = height / rows;
  for (const side of [1, -1]) {
    for (let row = 0; row < rows; row++) {
      const count = 19;
      const lengths = Array.from({ length: count }, () => 0.72 + rng() * 0.56);
      const scale = FENCE_TILE / lengths.reduce((sum, length) => sum + length, 0);
      let x = -FENCE_TILE / 2 - (row % 2 ? lengths[0] * scale * 0.46 : 0);
      for (const length of lengths) {
        const w = length * scale;
        b.set(rng() < 0.66 ? 'stones' : 'stonesDark', stone(w - 0.022, h - 0.02, 0.07 + rng() * 0.05, rng), placement([x + w / 2, (row + 0.5) * h, side * (thick / 2 - 0.02)], [0, side > 0 ? 0 : Math.PI, (rng() - 0.5) * 0.05]));
        x += w;
      }
    }
  }
  const caps = 13;
  for (let i = 0; i < caps; i++) {
    const w = FENCE_TILE / caps;
    const x = -FENCE_TILE / 2 + i * w;
    b.put(rng() < 0.7 ? 'caps' : 'stonesDark', box(w - 0.02, 0.13 + rng() * 0.035, thick + 0.2, { wobble: 0.05, rng, taper: 0.95 }), [x, height - 0.03, 0], [0, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.03]);
  }
  for (let i = 0; i < 6; i++) {
    const x = mix(-3.3, 3.3, (i + rng() * 0.7) / 6);
    b.put('moss', lumpGeometry({ center: [0, 0, 0], radius: [0.2 + rng() * 0.16, 0.055, 0.12] }, { detail: 3, bumps: 14, bumpHeight: 0.28, seed: i + 5 }), [x, height + 0.12, 0.14 + rng() * 0.06], [0.3, 0, 0]);
  }
  b.flush(rig.barrier, '', true);
  footPlants(strip, thick / 2 + 0.1);
  const meta = describe(draft('wall-stone-low', 'Low field-stone wall', 'garden, field, churchyard, village road; people can sit on it (0.95 m)', ['wall', 'stone', 'garden', 'village', 'border']), group, rig);
  return { group, rig, meta };
}
