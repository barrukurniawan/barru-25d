import * as THREE from 'three';
import { createRng, fromTriangles, merge, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface WaterSurfaceStripOptions extends CommonOptions {
  /** metres along Z, default 12 */
  depth?: number;
  /** metres of plain water behind the strip, so that a sea reaches the horizon; default 0 */
  apron?: number;
  /** height of the waves: 0.4 = pond, 1 = river or calm sea, 2.5 = rough sea */
  swell?: number;
  /** speed of the current along X in metres per second; negative = to the left */
  current?: number;
}

export const WATER_TILE = 16;

interface WaveRow {
  z: number;
  height: number;
  /** wave length: always a whole fraction of the tile width */
  length: number;
  width: number;
  phase: number;
}

const COLUMNS_PER_WAVE = 16;

/** Height of a wave: 1 on the crest, a little under the still surface in the hollow, so that every crest stands alone. */
const waveHeight = (turn: number): number => 1.12 * Math.pow(0.5 + 0.5 * Math.cos(turn), 1.5) - 0.12;

/** One rolling ridge of water. Its two ends meet, because whole waves fit into the tile. */
function ridgeGeometry(row: WaveRow): THREE.BufferGeometry {
  const columns = Math.round(WATER_TILE / row.length) * COLUMNS_PER_WAVE;
  const points: Vec3[] = [];
  const triangles: number[] = [];
  const profile = [
    { z: -0.62, y: 0 },
    { z: -0.2, y: 0.72 },
    { z: 0.05, y: 1 },
    { z: 0.2, y: 0.55 },
    { z: 0.38, y: 0 },
  ];
  for (const [j, step] of profile.entries()) {
    for (let i = 0; i <= columns; i++) {
      const x = (i / columns - 0.5) * WATER_TILE;
      const top = waveHeight((x / row.length) * Math.PI * 2 + row.phase);
      points.push([x, step.y * row.height * top - (j === 0 || j === 4 ? 0.03 : 0), row.z + step.z * row.width]);
    }
  }
  const stride = columns + 1;
  for (let j = 0; j < profile.length - 1; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * stride + i;
      triangles.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  return fromTriangles(points, triangles);
}

/** X positions of all crests of a row, one per wave length, starting at the left edge of the tile. */
function crestPositions(row: WaveRow): number[] {
  const waves = Math.round(WATER_TILE / row.length);
  const shift = (row.phase / (Math.PI * 2)) * row.length;
  const first = Math.ceil((shift - WATER_TILE / 2) / row.length) * row.length - shift;
  return Array.from({ length: waves }, (_, wave) => first + wave * row.length);
}

/** Foam that hangs over the crests, with drops running down the front. */
function foamGeometry(row: WaveRow, rng: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const steps = 14;
  for (const crest of crestPositions(row)) {
    const half = row.length * 0.23;
    const points: Vec3[] = [];
    const triangles: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = crest + (u - 0.5) * 2 * half;
      const top = waveHeight(((x - crest) / row.length) * Math.PI * 2);
      const body = Math.sin(Math.PI * u);
      const drip = (i % 2 ? 0.62 : 0.28 + rng() * 0.16) * body;
      const y = row.height * top;
      points.push(
        [x, y * (1 - 0.1 * body) + 0.004, row.z + (0.05 - 0.13 * body) * row.width],
        [x, y + 0.012, row.z + 0.055 * row.width],
        [x, y * (1 - 0.45 * drip) + 0.008, row.z + (0.055 + 0.15 * drip) * row.width + 0.01],
      );
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 3;
      triangles.push(a, a + 1, a + 3, a + 3, a + 1, a + 4, a + 1, a + 2, a + 4, a + 4, a + 2, a + 5);
    }
    parts.push(fromTriangles(points, triangles));
  }
  return merge(parts);
}

/** Ink along the crest line. */
function crestInk(row: WaveRow, width: number): THREE.BufferGeometry {
  const lines: THREE.BufferGeometry[] = [];
  for (const crest of crestPositions(row)) {
    const points = Array.from({ length: 13 }, (_, i): Vec3 => {
      const x = crest + (i / 12 - 0.5) * row.length * 0.62;
      const top = waveHeight(((x - crest) / row.length) * Math.PI * 2);
      return [x, row.height * top + width * 0.4, row.z + 0.03 * row.width];
    });
    lines.push(stroke(points, width));
  }
  return merge(lines);
}

/**
 * River or sea. The still surface is y = 0. rig.waveBack and rig.waveFront run at different speeds;
 * each slides by one wave length and jumps back unseen, so the loop never ends and tiles stay joined.
 */
export function createWaterSurfaceStrip(
  options: WaterSurfaceStripOptions = {},
): AssetInstance<{ waveBack: THREE.Group; waveFront: THREE.Group; glints: THREE.Group }> {
  const kit = new ToonKit(options);
  const seed = options.seed ?? 1;
  const rng = createRng(seed + 500);
  const depth = options.depth ?? 12;
  const back = -depth / 2 - (options.apron ?? 0);
  const swell = options.swell ?? 1;
  const current = options.current ?? 0.55;
  const group = new THREE.Group();

  const w = WATER_TILE / 2;
  const d = depth / 2;
  const bottom = -0.6;
  const body = merge([
    fromTriangles([[-w, 0, d], [w, 0, d], [w, 0, back], [-w, 0, back]], [0, 1, 2, 0, 2, 3]),
    fromTriangles([[-w, bottom, d], [w, bottom, d], [w, 0, d], [-w, 0, d]], [0, 1, 2, 0, 2, 3]),
  ]);
  group.add(kit.mesh(body, 'waterBase', 'waterBody', { castShadow: false, paint: 'water', paintAlt: 'waterLight', inkGroup: 'surface' }));

  const layer = (name: 'waveBack' | 'waveFront', rows: WaveRow[], slot: 'waterBase' | 'waterLight', ink: number): THREE.Group => {
    const holder = new THREE.Group();
    holder.name = name;
    holder.add(kit.mesh(merge(rows.map(ridgeGeometry)), slot, `${name}Body`, { castShadow: false, paint: 'water', paintAlt: 'waterLight', inkGroup: 'surface' }));
    holder.add(kit.mesh(merge(rows.map((row) => foamGeometry(row, rng))), 'waterFoam', `${name}Foam`, { castShadow: false, side: 'double', inkGroup: 'surface' }));
    holder.add(kit.line(merge(rows.map((row) => crestInk(row, ink))), `${name}Ink`));
    group.add(holder);
    return holder;
  };
  const rowsOf = (count: number, from: number, to: number, height: number, length: number, width: number): WaveRow[] =>
    Array.from({ length: count }, (_, i) => ({
      z: from + ((to - from) * (i + 0.5)) / count,
      height: height * swell * (0.88 + rng() * 0.24),
      length,
      width,
      phase: rng() * Math.PI * 2,
    }));
  const backLength = WATER_TILE / 8;
  const frontLength = WATER_TILE / 5;
  const waveBack = layer('waveBack', rowsOf(Math.max(2, Math.round(depth / 2.6)), -d * 0.96, -d * 0.02, 0.15, backLength, 0.75), 'waterBase', 0.02);
  const waveFront = layer('waveFront', rowsOf(Math.max(2, Math.round(depth / 3.6)), d * 0.04, d * 0.93, 0.26, frontLength, 1.15), 'waterLight', 0.026);

  // flat light flecks between the waves
  const glints = new THREE.Group();
  glints.name = 'glints';
  const flecks: THREE.BufferGeometry[] = [];
  const count = Math.round(WATER_TILE * depth * 0.4);
  for (let i = 0; i < count; i++) {
    const x = (rng() - 0.5) * WATER_TILE;
    const z = ((i + rng()) / count - 0.5) * depth * 0.97;
    const l = 0.15 + rng() * 0.5;
    const t = 0.018 + rng() * 0.03;
    flecks.push(fromTriangles([[x - l, 0.006, z], [x - l * 0.1, 0.006, z + t], [x + l, 0.006, z], [x + l * 0.15, 0.006, z - t]], [0, 1, 2, 0, 2, 3]));
  }
  glints.add(kit.mesh(merge(flecks), 'waterLight', 'flecks', { castShadow: false, decal: 1 }));
  group.add(glints);

  const rig = { waveBack, waveFront, glints };
  const meta = describe(
    {
      id: 'water-surface-strip',
      title: 'Water surface with two wave layers',
      category: 'environment',
      zDepthZone: 'stage',
      groundContact: 'surface',
      isTileable: true,
      tileWidth: WATER_TILE,
      use: 'river, lake, sea; swell 0.4 for a pond, 2.5 for a storm. Boats float with their waterline at y = 0',
      tags: ['water', 'river', 'sea', 'tile', 'boat', 'journey'],
    },
    group,
    rig,
  );

  const slide = (distance: number, length: number): number => distance - Math.floor(distance / length) * length;
  return {
    group,
    rig,
    meta,
    update: (_delta, elapsed) => {
      waveBack.position.x = slide(elapsed * current * 0.6, backLength) - backLength / 2;
      waveBack.position.y = Math.sin(elapsed * 1.3) * 0.018 * swell;
      waveFront.position.x = slide(elapsed * current, frontLength) - frontLength / 2;
      waveFront.position.y = Math.sin(elapsed * 1.7 + 1.2) * 0.03 * swell;
      waveFront.scale.y = 1 + Math.sin(elapsed * 1.1) * 0.1;
      glints.position.x = Math.sin(elapsed * 0.6) * 0.18;
    },
  };
}
