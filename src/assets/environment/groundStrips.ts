import * as THREE from 'three';
import { blade, createRng, facet, fromTriangles, merge, mix, patch, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit, type MetaDraft } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';

export interface GroundOptions extends CommonOptions {
  /** metres along Z, default 24 (road: 5). The strip lies evenly in front of and behind z = 0 */
  depth?: number;
  /** metres of plain ground behind the strip, so that a plain reaches the horizon; default 0 */
  apron?: number;
}

/** All four strips repeat after the same width, so they can also be mixed in one row. */
export const GROUND_TILE = 16;
const THICKNESS = 0.6;

type GroundRig = { surface: THREE.Group; details: THREE.Group };

const draftOf = (id: string, title: string, use: string, tags: string[]): MetaDraft => ({
  id,
  title,
  category: 'environment',
  zDepthZone: 'stage',
  groundContact: 'surface',
  isTileable: true,
  tileWidth: GROUND_TILE,
  use,
  tags: ['ground', 'tile', ...tags],
});

/** Block with its top face at exactly `top`. No side walls at the left and right end: there the next tile begins. */
function slab(depth: number, top: number, apron = 0): THREE.BufferGeometry {
  const w = GROUND_TILE / 2;
  const d = depth / 2;
  const e = -d - apron;
  const b = top - THICKNESS;
  const face = (a: Vec3, c: Vec3, e: Vec3, g: Vec3): THREE.BufferGeometry => fromTriangles([a, c, e, g], [0, 1, 2, 0, 2, 3]);
  return merge([
    face([-w, top, d], [w, top, d], [w, top, e], [-w, top, e]),
    face([-w, b, d], [w, b, d], [w, top, d], [-w, top, d]),
    face([w, b, e], [-w, b, e], [-w, top, e], [w, top, e]),
  ]);
}

/** Calls draw once per cell of a grid, at a random place inside the cell: even, but without visible rows. density = pieces per square metre. */
function spread(depth: number, density: number, rng: () => number, draw: (x: number, z: number, index: number) => void): void {
  const columns = Math.max(2, Math.round(GROUND_TILE * Math.sqrt(density)));
  const rows = Math.max(2, Math.round((depth * GROUND_TILE * density) / columns));
  for (let row = 0; row < rows; row++) {
    const shift = rng();
    for (let column = 0; column < columns; column++) {
      const u = ((column + shift + rng() * 0.9) / columns) % 1;
      draw((u - 0.5) * GROUND_TILE, ((row + rng()) / rows - 0.5) * depth * 0.985, row * columns + column);
    }
  }
}

interface StripParts {
  kit: ToonKit;
  group: THREE.Group;
  rig: GroundRig;
  depth: number;
  rng: () => number;
}

function startStrip(options: GroundOptions, depth: number, salt: number): StripParts {
  const group = new THREE.Group();
  const surface = new THREE.Group();
  surface.name = 'surface';
  const details = new THREE.Group();
  details.name = 'details';
  group.add(surface, details);
  return { kit: new ToonKit(options), group, rig: { surface, details }, depth: options.depth ?? depth, rng: createRng((options.seed ?? 1) * 7 + salt) };
}

/** Flat colour patches in the plane of the ground. They sit 4 mm up, and the material pulls them forward as well. */
function patches(parts: StripParts, slot: ColorSlot, name: string, density: number, size: [number, number], flat: number, rough: number, corners: number, layer = 1): void {
  const list: THREE.BufferGeometry[] = [];
  spread(parts.depth, density, parts.rng, (x, z) => {
    const r = mix(size[0], size[1], parts.rng());
    list.push(patch(x, z, r, r * flat, 0.004 * layer, parts.rng, corners, rough));
  });
  parts.rig.surface.add(parts.kit.mesh(merge(list), slot, name, { castShadow: false, decal: layer }));
}

/** Meadow: brush-like colour strokes, standing tufts and a few ink ticks. */
export function createGroundGrass(options: GroundOptions = {}): AssetInstance<GroundRig> {
  const parts = startStrip(options, 24, 300);
  const { kit, group, rig, depth, rng } = parts;
  rig.surface.add(kit.mesh(slab(depth, 0, options.apron), 'grass', 'meadow', { castShadow: false, inkGroup: 'surface', paintAlt: 'grassAlt' }));

  const strokes: THREE.BufferGeometry[] = [];
  spread(depth, 1.5, rng, (x, z) => {
    const length = 0.35 + rng() * 1.1;
    const w = 0.03 + rng() * 0.06;
    const tilt = (rng() - 0.5) * 0.25;
    strokes.push(
      fromTriangles(
        [[x - length / 2, 0.004, z - tilt * length * 0.5], [x - length * 0.1, 0.004, z + w], [x + length / 2, 0.004, z + tilt * length * 0.5], [x + length * 0.05, 0.004, z - w * 0.7]],
        [0, 1, 2, 0, 2, 3],
      ),
    );
  });
  rig.surface.add(kit.mesh(merge(strokes), 'grassAlt', 'brushStrokes', { castShadow: false, decal: 1 }));

  const tuft = (x: number, z: number, size: number, out: THREE.BufferGeometry[]): void => {
    const blades = 4 + Math.floor(rng() * 3);
    for (let i = 0; i < blades; i++) {
      const lean = ((i + 0.5) / blades - 0.5) * 1.5 + (rng() - 0.5) * 0.3;
      const h = size * (1 - Math.abs(lean) * 0.35) * (0.8 + rng() * 0.4);
      const bx = x + ((i + 0.5) / blades - 0.5) * size * 0.35;
      out.push(blade([[bx, 0, z], [bx + lean * h * 0.22, h * 0.55, z], [bx + lean * h * 0.62, h, z + 0.01]], (u) => size * 0.085 * (1 - u * 0.97), [0, 0, 1], 0.35));
    }
  };
  const dark: THREE.BufferGeometry[] = [];
  const light: THREE.BufferGeometry[] = [];
  spread(depth, 0.42, rng, (x, z, i) => tuft(x, z, 0.16 + rng() * 0.16, i % 3 ? dark : light));
  rig.details.add(kit.mesh(merge(dark), 'foliage', 'tufts', { outline: 0.007, inkGroup: 'none' }));
  rig.details.add(kit.mesh(merge(light), 'grassAlt', 'tuftsLight', { outline: 0.007, inkGroup: 'none' }));

  const ticks: THREE.BufferGeometry[] = [];
  spread(depth, 0.5, rng, (x, z) => {
    const h = 0.05 + rng() * 0.06;
    ticks.push(stroke([[x, 0.004, z], [x + h * 0.15, h * 0.6, z], [x + h * 0.5, h, z]], 0.012));
  });
  rig.details.add(kit.line(merge(ticks), 'ticks'));

  const meta = describe(draftOf('ground-grass', 'Ground strip, meadow', 'field, village, park, forest floor', ['grass', 'meadow', 'village']), group, rig);
  return { group, rig, meta };
}

/** Bare earth: worn patches, cracks and pebbles; `wet` adds puddles. */
export function createGroundSoil(options: GroundOptions & { wet?: boolean } = {}): AssetInstance<GroundRig> {
  const parts = startStrip(options, 24, 330);
  const { kit, group, rig, depth, rng } = parts;
  rig.surface.add(kit.mesh(slab(depth, 0, options.apron), 'soil', 'earth', { castShadow: false, inkGroup: 'surface' }));
  patches(parts, 'soilAlt', 'wornPatches', 0.2, [0.3, 1.25], 0.34, 0.45, 17, 1);
  if (options.wet) patches(parts, 'waterLight', 'puddles', 0.035, [0.4, 0.95], 0.36, 0.22, 19, 2);

  const cracks: THREE.BufferGeometry[] = [];
  spread(depth, 0.34, rng, (x, z) => {
    let px = x;
    let pz = z;
    let a = rng() * Math.PI * 2;
    const points: Vec3[] = [[px, 0.007, pz]];
    for (let i = 0; i < 5; i++) {
      a += (i % 2 ? 1 : -1) * (0.5 + rng() * 0.9);
      const step = 0.06 + rng() * 0.12;
      px += Math.cos(a) * step;
      pz += Math.sin(a) * step * 1.3;
      points.push([px, 0.007, pz]);
    }
    cracks.push(stroke(points, 0.011));
  });
  rig.details.add(kit.line(merge(cracks), 'cracks'));

  const pebbles: THREE.BufferGeometry[] = [];
  spread(depth, 0.36, rng, (x, z) => {
    const size = 0.03 + rng() ** 2 * 0.1;
    const stone = new THREE.IcosahedronGeometry(size, 0);
    stone.rotateY(rng() * 6);
    stone.scale(1.25, 0.72, 1);
    const position = stone.getAttribute('position');
    for (let i = 0; i < position.count; i++) position.setY(i, Math.max(0, position.getY(i) + size * 0.3));
    stone.translate(x, 0, z);
    pebbles.push(facet(stone));
  });
  rig.details.add(kit.mesh(merge(pebbles), 'rock', 'pebbles', { outline: 0.007 }));

  const meta = describe(draftOf('ground-soil', 'Ground strip, earth and mud', 'dirt road, battlefield, farm yard, desert edge; wet: true for mud with puddles', ['soil', 'mud', 'road', 'war']), group, rig);
  return { group, rig, meta };
}

/** Snow field: blue drift shadows, wind lines and small sparkles. */
export function createGroundSnow(options: GroundOptions = {}): AssetInstance<GroundRig> {
  const parts = startStrip(options, 24, 360);
  const { kit, group, rig, depth, rng } = parts;
  rig.surface.add(kit.mesh(slab(depth, 0, options.apron), 'snow', 'snowField', { castShadow: false, inkGroup: 'surface', paintAlt: 'snowShade' }));
  const drifts: THREE.BufferGeometry[] = [];
  const crests: THREE.BufferGeometry[] = [];
  spread(depth, 0.13, rng, (x, z) => {
    // long lens with one round and one hollow side: the shadow behind a drift
    const length = 1.1 + rng() * 2.2;
    const belly = 0.1 + rng() * 0.16;
    const steps = 12;
    const upper: Vec3[] = [];
    const lower: Vec3[] = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const px = x + (u - 0.5) * length;
      const arch = Math.sin(Math.PI * u);
      upper.push([px, 0.004, z - arch * belly * 1.5]);
      lower.push([px, 0.004, z - arch * belly * (0.45 + 0.25 * Math.sin(u * 9 + x))]);
    }
    const triangles: number[] = [];
    for (let i = 0; i < steps; i++) triangles.push(i, i + steps + 1, i + 1, i + 1, i + steps + 1, i + steps + 2);
    drifts.push(fromTriangles([...upper, ...lower], triangles));
    if (rng() > 0.35) crests.push(stroke(upper.slice(2, 8 + Math.floor(rng() * 4)).map((p): Vec3 => [p[0], 0.007, p[2] - 0.015]), 0.016));
  });
  rig.surface.add(kit.mesh(merge(drifts), 'snowShade', 'driftShadows', { castShadow: false, decal: 1 }));
  rig.details.add(kit.line(merge(crests), 'driftLines'));

  const mounds: THREE.BufferGeometry[] = [];
  spread(depth, 0.05, rng, (x, z) => {
    const rx = 0.28 + rng() * 0.4;
    const mound = new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    mound.scale(rx, rx * 0.26, rx * 0.5);
    mound.translate(x, 0, z);
    mounds.push(mound);
  });
  rig.details.add(kit.mesh(merge(mounds), 'snow', 'mounds', { outline: 0.008, inkGroup: 'surface' }));

  const meta = describe(draftOf('ground-snow', 'Ground strip, snow', 'winter, mountains, polar journey, silence', ['snow', 'winter', 'cold']), group, rig);
  return { group, rig, meta };
}

/** Old street: rounded stones in rows, tops at exactly y = 0, dark joints below them. */
export function createGroundCobblestone(options: GroundOptions = {}): AssetInstance<GroundRig> {
  const parts = startStrip(options, 5, 390);
  const { kit, group, rig, depth, rng } = parts;
  const joint = -0.055;
  rig.surface.add(kit.mesh(slab(depth, joint), 'mortar', 'joints', { castShadow: false, inkGroup: 'surface' }));

  // three stone shapes, one unit wide and deep, top at 0; every copy is stretched to its place in the row
  const shapes = [0, 1, 2].map((k) => {
    const shape = createRng(400 + k);
    const corners = 10;
    const outline = Array.from({ length: corners }, (_, i) => {
      const a = ((i + 0.5) / corners) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const square = 1 / Math.pow(Math.abs(c) ** 4 + Math.abs(s) ** 4, 0.25);
      const r = 0.5 * square * (0.94 + shape() * 0.06);
      return [c * r, s * r] as const;
    });
    const rings: { size: number; y: number }[] = [{ size: 0.89, y: 0 }, { size: 0.97, y: -0.016 }, { size: 1, y: joint }];
    const points: Vec3[] = [[0, 0, 0]];
    rings.forEach(({ size, y }) => outline.forEach(([x, z]) => points.push([x * size, y, z * size])));
    const triangles: number[] = [];
    for (let i = 0; i < corners; i++) {
      const n = (i + 1) % corners;
      triangles.push(0, 1 + n, 1 + i);
      for (let r = 0; r < rings.length - 1; r++) {
        const a = 1 + r * corners;
        const b = a + corners;
        triangles.push(a + i, a + n, b + i, a + n, b + n, b + i);
      }
    }
    return facet(fromTriangles(points, triangles));
  });

  const placed: Record<'stone' | 'stoneAlt', THREE.Matrix4[][]> = { stone: [[], [], []], stoneAlt: [[], [], []] };
  const rows = Math.max(1, Math.round(depth / 0.34));
  const rowDepth = depth / rows;
  const gap = 0.028;
  for (let row = 0; row < rows; row++) {
    // stone lengths of one row always add up to the tile width; the row starts shifted and wraps round the border
    const lengths = Array.from({ length: 34 }, () => 0.75 + rng() * 0.5);
    const scale = GROUND_TILE / lengths.reduce((sum, length) => sum + length, 0);
    let x = -GROUND_TILE / 2 + (row % 2 ? 0.24 : 0);
    const z = -depth / 2 + (row + 0.5) * rowDepth;
    for (const length of lengths) {
      const w = length * scale;
      const matrix = new THREE.Matrix4().makeRotationY(rng() > 0.5 ? Math.PI : 0);
      matrix.scale(new THREE.Vector3(w - gap, 1, rowDepth - gap));
      matrix.setPosition(x + w / 2, 0, z + (rng() - 0.5) * 0.02);
      placed[rng() > 0.68 ? 'stoneAlt' : 'stone'][Math.floor(rng() * 3)].push(matrix);
      x += w;
    }
  }
  (['stone', 'stoneAlt'] as const).forEach((slot) =>
    placed[slot].forEach((matrices, k) => {
      if (matrices.length) rig.surface.add(kit.instances(shapes[k], slot, `${slot}${k}`, matrices));
    }),
  );

  const chips: THREE.BufferGeometry[] = [];
  spread(depth, 1.1, rng, (x, z) => {
    const l = 0.05 + rng() * 0.09;
    const a = (rng() - 0.5) * 1.6;
    chips.push(stroke([[x, 0.003, z], [x + Math.cos(a) * l * 0.5, 0.003, z + Math.sin(a) * l * 0.4], [x + Math.cos(a) * l, 0.003, z + Math.sin(a) * l * 0.3]], 0.009));
  });
  rig.details.add(kit.line(merge(chips), 'chips'));

  const meta = describe(draftOf('ground-cobblestone', 'Ground strip, cobbled street', 'old town, market, castle yard; lay it on a grass or soil strip lowered by 0.06', ['street', 'stone', 'town', 'medieval']), group, rig);
  return { group, rig, meta };
}
