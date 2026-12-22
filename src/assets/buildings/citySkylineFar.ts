import * as THREE from 'three';
import { box, Builder, drum, plate } from '../../core/build';
import { createRng, mix, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface SkylineOptions extends CommonOptions {
  /** share of lit windows, 0 to 1 */
  lit?: number;
  /** 1 = normal, 1.4 = taller city */
  rise?: number;
}

type SkylineRig = { far: THREE.Group; near: THREE.Group; beacons: THREE.Group };

/** Metres after which both skylines repeat. */
export const SKYLINE_TILE = 90;

interface SkylineParts {
  kit: ToonKit;
  rng: () => number;
  group: THREE.Group;
  rig: SkylineRig;
  b: Builder;
  lit: number;
  rise: number;
}

function start(options: SkylineOptions, salt: number): SkylineParts {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + salt);
  const group = new THREE.Group();
  const part = (name: string): THREE.Group => {
    const holder = new THREE.Group();
    holder.name = name;
    group.add(holder);
    return holder;
  };
  const b = new Builder(kit, rng);
  const wall = { paint: 'plaster' as const, castShadow: false, outline: 0.09, inkDepth: 0.35 };
  b.bin('farWalls', 'skylineFar', wall)
    .bin('farRound', 'skylineFar', { ...wall, hardEdges: false })
    .bin('nearWalls', 'skylineNear', wall)
    .bin('nearRound', 'skylineNear', { ...wall, hardEdges: false })
    .bin('domes', 'roofAlt', { ...wall, paint: 'plain', hardEdges: false })
    .bin('roofs', 'roof', { ...wall, paint: 'plain' })
    .bin('spires', 'metal', { ...wall, paint: 'plain', outline: 0.05 })
    .bin('lights', 'windowGlow', { paint: 'plain', castShadow: false, hardEdges: false, inkGroup: 'lights', inkDepth: 2, outline: 0 })
    .bin('glass', 'glass', { paint: 'plain', castShadow: false, hardEdges: false, inkGroup: 'lights', inkDepth: 2, outline: 0 });
  return { kit, rng, group, rig: { far: part('far'), near: part('near'), beacons: part('beacons') }, b, lit: options.lit ?? 0.5, rise: options.rise ?? 1 };
}

/** Rows of small windows on a wall that looks to +Z. */
function windows(p: SkylineParts, width: number, height: number, columns: number, rows: number, w: number, h: number, dark = false): void {
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const on = p.rng() < p.lit;
      if (!on && !dark) continue;
      p.b.fill(on ? 'lights' : 'glass', box(w, h, 0.06), [((i + 0.5) / columns - 0.5) * width, ((j + 0.5) / rows) * height - h / 2, 0.02]);
    }
  }
}

/** Fills one tile from border to border with lots of changing width; nothing crosses the border. */
function lots(rng: () => number, from: number, to: number, place: (x: number, width: number, index: number) => void): void {
  const widths: number[] = [];
  let sum = 0;
  while (sum < SKYLINE_TILE) {
    const width = mix(from, to, rng());
    widths.push(width);
    sum += width;
  }
  let x = -SKYLINE_TILE / 2;
  widths.forEach((width, index) => {
    const w = (width / sum) * SKYLINE_TILE;
    place(x + w / 2, w, index);
    x += w;
  });
}

function finish(p: SkylineParts, beacons: Vec3[], id: string, title: string, use: string, tags: string[]): AssetInstance<SkylineRig> {
  const { rig, group } = p;
  const lamps = beacons.map((at, i) => {
    const lamp = new THREE.Group();
    lamp.name = `beacon${i}`;
    lamp.position.set(...at);
    lamp.add(p.kit.mesh(new THREE.SphereGeometry(0.55, 10, 8), 'fire', `beaconLight${i}`, { paint: 'plain', castShadow: false, inkGroup: 'lights', inkDepth: 2 }));
    rig.beacons.add(lamp);
    return lamp;
  });
  const meta = describe(
    {
      id,
      title,
      category: 'buildings',
      zDepthZone: 'far-bg',
      groundContact: 'base',
      isTileable: true,
      tileWidth: SKYLINE_TILE,
      use,
      tags,
    },
    group,
    rig,
  );
  return {
    group,
    rig,
    meta,
    update: (_delta, elapsed) => {
      lamps.forEach((lamp, i) => lamp.scale.setScalar(0.62 + 0.38 * Math.max(0, Math.sin(elapsed * 2.4 + i * 1.9))));
    },
  };
}

/** Old town: stacked houses, arcades, domes on drums and slim round towers. Two rows in different depth. */
export function createCitySkylineOldTown(options: SkylineOptions = {}): AssetInstance<SkylineRig> {
  const p = start(options, 2400);
  const { b, rng, rise, rig } = p;
  const lamps: Vec3[] = [];
  const dome = (row: string, at: Vec3, r: number, tall: number): void => {
    b.inside(at, 0, () => {
      b.fill(`${row}Round`, drum(r * 1.04, r, r * 0.55, 24));
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.42;
        if (rng() < 0.3 + p.lit * 0.7) b.inside([Math.sin(a) * r * 1.02, r * 0.12, Math.cos(a) * r * 1.02], a, () => b.fill('lights', plate([[-0.22, 0], [0.22, 0], [0.22, 0.6], [0, 0.95], [-0.22, 0.6]], 0.05)));
      }
      const profile = Array.from({ length: 13 }, (_, i) => {
        const u = i / 12;
        const swell = 1 + Math.sin(u * Math.PI) * 0.09;
        return new THREE.Vector2(Math.max(0.01, Math.pow(Math.cos((u * Math.PI) / 2), 0.78) * r * swell), u * r * tall);
      });
      b.fill('domes', new THREE.LatheGeometry(profile, 26), [0, r * 0.55, 0]);
      b.fill('spires', drum(0.09, 0.03, r * 0.75, 6), [0, r * (0.5 + tall), 0]);
      b.fill('spires', new THREE.SphereGeometry(r * 0.085, 8, 6), [0, r * (0.68 + tall), 0]);
    });
  };
  const tower = (row: string, at: Vec3, r: number, height: number): void => {
    lamps.push([at[0], height * 0.86 + 1.1, at[2] + r * 1.05]);
    b.inside(at, 0, () => {
      b.fill(`${row}Round`, drum(r * 1.12, r, height * 0.66, 14));
      b.fill(`${row}Round`, drum(r * 1.75, r * 1.75, 0.5, 14), [0, height * 0.66, 0]);
      b.fill(`${row}Round`, drum(r * 0.8, r * 0.72, height * 0.2, 14), [0, height * 0.66 + 0.5, 0]);
      b.fill(`${row}Round`, drum(r * 1.2, r * 1.2, 0.35, 14), [0, height * 0.86 + 0.5, 0]);
      b.fill('domes', new THREE.ConeGeometry(r * 1.02, height * 0.13, 14), [0, height * 0.925 + 0.85, 0]);
      for (const y of [0.2, 0.38, 0.55]) if (rng() < 0.4 + p.lit) b.fill('lights', box(0.24, 0.75, 0.1), [0, height * y, r * 1.06]);
    });
  };
  const house = (row: string, x: number, w: number, height: number, z: number): void => {
    b.inside([x, 0, z], 0, () => {
      const d = 6;
      b.fill(`${row}Walls`, box(w - 0.12, height, d, { wobble: 0.18, rng }));
      const kind = rng();
      if (kind < 0.36) {
        const h = w * (0.26 + rng() * 0.16);
        b.fill('roofs', plate([[-w / 2 - 0.25, 0], [w / 2 + 0.25, 0], [0, h]], d + 0.4), [0, height - 0.05, -d / 2 - 0.2]);
      } else {
        b.fill(`${row}Walls`, box(w + 0.1, 0.4, d + 0.3), [0, height - 0.1, 0]);
        if (kind > 0.68) b.fill(`${row}Walls`, box(w * 0.5, 2.4, d * 0.6), [(rng() - 0.5) * w * 0.35, height + 0.2, 0]);
      }
      b.inside([0, 0.6, d / 2], 0, () => windows(p, w - 1.2, height - 1.6, Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(height / 3)), 0.55, 1.05));
    });
  };
  for (const [row, z, low, high] of [['far', -9, 9, 17], ['near', 2, 5, 11]] as [string, number, number, number][]) {
    b.fill(`${row}Walls`, box(SKYLINE_TILE, 2.6, 7), [0, 0, z]);
    lots(rng, 5, 9.5, (x, w) => house(row, x, w, mix(low, high, rng()) * rise, z + (rng() - 0.5) * 1.6));
    const marks = row === 'far' ? [[-27, 5.4, 15], [8, 7.2, 19], [33, 4.4, 14]] : [[-12, 3.6, 8.5], [24, 4.2, 9]];
    for (const [x, r, y] of marks) {
      const at = x + (rng() - 0.5) * 5;
      const high2 = y * rise * (0.92 + rng() * 0.16);
      b.fill(`${row}Walls`, box(r * 2.5, high2, 8, { taper: 0.98 }), [at, 0, z + 0.6]);
      b.fill(`${row}Walls`, box(r * 2.7, 0.55, 8.6), [at, high2 - 0.3, z + 0.6]);
      b.inside([at, 0, z + 4.62], 0, () => windows(p, r * 2.2, high2 - 1, Math.round(r * 1.1), 3, 0.7, 1.5));
      dome(row, [at, high2 + 0.2, z + 0.6], r, 1.02);
      for (const side of [-1, 1]) dome(row, [at + side * r * 0.98, high2 + 0.2, z + 3.4], r * 0.26, 1.05);
    }
    const slim = row === 'far' ? [-36, -17, -2.5, 19.5, 41] : [-31, 6];
    for (const x of slim) tower(row, [x + (rng() - 0.5) * 2.5, 0, z + 2.2], row === 'far' ? 1.15 : 0.95, (row === 'far' ? 34 : 22) * rise * (0.88 + rng() * 0.24));
    b.flush(row === 'far' ? rig.far : rig.near, row, true);
  }
  return finish(p, lamps, 'city-skyline-old-town', 'Old town skyline with domes', 'history, desert or port city, long shot behind a street or hills; turn lit up to 0.9 at night', ['city', 'skyline', 'old town', 'dome', 'history', 'far']);
}

/** Modern city: towers with set-backs, slanted tops, masts with blinking lights, a crane. */
export function createCitySkylineModern(options: SkylineOptions = {}): AssetInstance<SkylineRig> {
  const p = start(options, 2450);
  const { b, rng, rise, rig } = p;
  const beacons: Vec3[] = [];
  const tower = (row: string, x: number, w: number, height: number, z: number): void => {
    b.inside([x, 0, z], 0, () => {
      const d = 7;
      const kind = rng();
      const ribs = (width: number, from: number, to: number, face: number): void => {
        const columns = Math.max(3, Math.round(width / 1.25));
        const rows = Math.max(3, Math.round((to - from) / 2.1));
        b.inside([0, from, face], 0, () => windows(p, width - 0.8, to - from, columns, rows, 0.68, 1.15, rng() < 0.5));
      };
      if (kind < 0.34) {
        const [a, c] = [height * 0.62, height * 0.86];
        b.fill(`${row}Walls`, box(w - 0.2, a, d));
        b.fill(`${row}Walls`, box(w * 0.74, c - a, d * 0.8), [0, a, 0]);
        b.fill(`${row}Walls`, box(w * 0.46, height - c, d * 0.6), [0, c, 0]);
        ribs(w - 0.2, 2, a - 0.6, d / 2);
        ribs(w * 0.74, a + 0.5, c - 0.5, d * 0.4);
        b.fill('spires', drum(0.2, 0.05, height * 0.2, 6), [0, height, 0]);
        if (row === 'far') beacons.push([x, height * 1.2, z]);
      } else if (kind < 0.6) {
        const lift = w * (0.4 + rng() * 0.4) * (rng() < 0.5 ? 1 : -1);
        b.fill(`${row}Walls`, plate([[-w / 2 + 0.1, 0], [w / 2 - 0.1, 0], [w / 2 - 0.1, height + lift / 2], [-w / 2 + 0.1, height - lift / 2]], d), [0, 0, -d / 2]);
        ribs(w - 0.2, 2, height - Math.abs(lift) / 2 - 0.8, d / 2);
      } else if (kind < 0.76) {
        const r = w * 0.46;
        b.fill(`${row}Round`, drum(r, r * 0.96, height, 20));
        b.fill(`${row}Round`, drum(r * 0.7, r * 0.7, 1.6, 20), [0, height, 0]);
        for (let j = 0; j < Math.round(height / 2.4); j++) b.fill(rng() < p.lit ? 'lights' : 'glass', drum(r * 1.012, r * 1.012, 0.7, 20, true), [0, 1.8 + j * 2.4, 0]);
      } else {
        b.fill(`${row}Walls`, box(w - 0.2, height, d));
        b.fill(`${row}Walls`, box(w * 0.4, 2.2, d * 0.5), [w * 0.16, height, 0]);
        for (const u of [-0.5, -0.17, 0.17, 0.5]) b.fill(`${row}Walls`, box(0.35, height + 0.7, 0.4), [u * (w - 0.55), 0, d / 2]);
        ribs(w - 0.2, 2, height - 0.8, d / 2);
      }
    });
  };
  for (const [row, z, low, high] of [['far', -12, 22, 54], ['near', 2, 9, 27]] as [string, number, number, number][]) {
    b.fill(`${row}Walls`, box(SKYLINE_TILE, 3.4, 7.4), [0, 0, z]);
    lots(rng, row === 'far' ? 6.5 : 6, row === 'far' ? 11 : 10, (x, w, i) => tower(row, x, w, mix(low, high, i % 3 === 1 ? 0.55 + rng() * 0.45 : rng() * 0.55) * rise, z + (rng() - 0.5) * 2));
    if (row === 'near') {
      // crane over a building site
      b.inside([-29, 0, 5.2], 0, () => {
        const h = 32 * rise;
        for (const x of [-0.45, 0.45]) b.fill('spires', box(0.17, h, 0.17), [x, 0, 0]);
        for (let i = 0; i < 16; i++) b.fill('spires', box(1.2, 0.12, 0.12), [0, (i / 16) * h + 0.6, 0], [0, 0, i % 2 ? 0.6 : -0.6]);
        b.fill('spires', box(17, 0.45, 0.4), [4.6, h, 0]);
        b.fill('spires', box(0.24, 3.2, 0.24), [0, h, 0]);
        b.fill('spires', box(11.2, 0.09, 0.09), [6, h + 1.75, 0], [0, 0, -0.22]);
        b.fill('spires', box(1.8, 1.5, 1), [-3.4, h - 1.1, 0]);
        b.fill('spires', box(0.07, 9, 0.07), [9.5, h - 9, 0]);
        beacons.push([-29, h + 3.4, 5.2]);
      });
    }
    b.flush(row === 'far' ? rig.far : rig.near, row, true);
  }
  return finish(p, beacons, 'city-skyline-modern', 'Modern city skyline', 'business, crime, present day; long shot behind a street, a roof or a window; turn lit up to 0.8 at night', ['city', 'skyline', 'modern', 'skyscraper', 'business', 'far']);
}
