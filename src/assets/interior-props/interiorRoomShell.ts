import * as THREE from 'three';
import { archOutline, arc, beam, box, Builder, courses, doorLeaf, drawnStones, part, placement, plate, pole, socket, strip, type ArchKind } from '../../core/build';
import { createFlame, type Flame } from '../../core/flame';
import { createRng, mix, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, AssetRig, CommonOptions } from '../../core/types';

/** One piece of wall between two posts. */
export type BayKind = 'plain' | 'window' | 'door' | 'arch' | 'hearth';
export type RoomStyle = 'cottage' | 'castle' | 'cabin';

export interface RoomOptions extends CommonOptions {
  /** cottage = plaster and timber, castle = stone, cabin = boards */
  style?: RoomStyle;
  /** back wall from left to right, one entry per bay of 1.9 m */
  bays?: BayKind[];
  /** side walls from the back corner to the front; false = open side */
  left?: BayKind[] | false;
  right?: BayKind[] | false;
  depth?: number;
  height?: number;
  /** false = no ceiling, for a camera from above */
  ceiling?: boolean;
  /** 0 = shut, 1 = wide open */
  doorOpen?: number;
  /** fire in the hearth */
  burning?: boolean;
  /** true = a lit panel fills windows and open doors, for shots without a landscape outside */
  glow?: boolean;
  rug?: boolean;
  curtains?: boolean;
}

interface Opening {
  x: number;
  y: number;
  width: number;
  height: number;
  arch: ArchKind;
  kind: BayKind;
}

const BAY = 1.9;
const WALL = 0.22;

const OPENINGS: Record<RoomStyle, Record<'window' | 'door' | 'arch', Omit<Opening, 'x' | 'kind'>>> = {
  cottage: { window: { y: 1.0, width: 0.96, height: 1.1, arch: 'flat' }, door: { y: 0, width: 1.0, height: 2.05, arch: 'segment' }, arch: { y: 0, width: 1.3, height: 2.25, arch: 'segment' } },
  castle: { window: { y: 1.0, width: 0.74, height: 1.42, arch: 'pointed' }, door: { y: 0, width: 1.08, height: 2.15, arch: 'round' }, arch: { y: 0, width: 1.34, height: 2.3, arch: 'round' } },
  cabin: { window: { y: 1.05, width: 0.94, height: 0.92, arch: 'flat' }, door: { y: 0, width: 0.98, height: 2.02, arch: 'flat' }, arch: { y: 0, width: 1.3, height: 2.15, arch: 'flat' } },
};

/** Board that runs up one side of an opening, over its head and down the other side. */
function archFrame(width: number, height: number, board: number, arch: ArchKind): [number, number][] {
  const outer = archOutline(width + board * 2, height + board, arch).slice(1);
  const inner = archOutline(width, height, arch).slice(1);
  return [...outer, [-width / 2 - board, 0], [-width / 2, 0], ...inner.reverse()];
}

/** true when a point of the wall lies in an opening or closer than `rim` to it */
function inOpening(openings: Opening[], x: number, y: number, rimX: number, rimY = rimX): boolean {
  return openings.some((o) => Math.abs(x - o.x) < o.width / 2 + rimX && y > o.y - rimY && y < o.y + o.height + rimY);
}

/** Everything the walls share while the room is built. */
interface Site {
  b: Builder;
  style: RoomStyle;
  height: number;
  options: RoomOptions;
}

/** Wall of bays. Its inner face is z = 0 and looks to +Z, the thickness goes back to -Z, y = 0 is the floor. */
function wallRun({ b, style, height: H, options }: Site, bays: BayKind[], width: number): Opening[] {
  const { rng } = b;
  const bay = width / bays.length;
  const middle = (i: number): number => (i + 0.5) * bay - width / 2;
  const openings = bays.flatMap((kind, i): Opening[] => (kind === 'window' || kind === 'door' || kind === 'arch' ? [{ ...OPENINGS[style][kind], x: middle(i), kind }] : []));
  const holes = openings.map((o) => archOutline(o.width, o.height + (o.y ? 0 : 0.02), o.arch).map(([x, y]): [number, number] => [x + o.x, y + (o.y || (y > 0 ? 0 : 0.001))]));
  const outline: [number, number][] = [[-width / 2, 0], [width / 2, 0], [width / 2, H], [-width / 2, H]];
  b.fill('wall', plate(outline, WALL, holes), [0, 0, -WALL]);
  const posts = Array.from({ length: bays.length + 1 }, (_, i) => i * bay - width / 2);

  if (style === 'cottage') {
    for (const x of posts) b.put('timber', box(0.17, H, 0.14, { grain: 'y', wobble: 0.015, rng }), [x, 0, 0.02]);
    b.put('timber', beam([-width / 2, H - 0.1, 0.03], [width / 2, H - 0.1, 0.03], 0.2, 0.13, { wobble: 0.015, rng }));
    bays.forEach((kind, i) => {
      const x = middle(i);
      for (const s of [-1, 1]) b.put('timber', beam([x + s * (bay / 2 - 0.08), H - 0.62, 0.015], [x + s * (bay / 2 - 0.46), H - 0.2, 0.015], 0.11, 0.1, { wobble: 0.01, rng }));
      if (kind !== 'plain' && kind !== 'window') return;
      const count = 9;
      const inner = bay - 0.17;
      for (let k = 0; k < count; k++) b.put('panel', box(inner / count - 0.008, 0.74, 0.03, { grain: 'y', wobble: 0.004, rng }), [x + ((k + 0.5) / count - 0.5) * inner, 0.06, 0.016]);
      b.put('timber', box(inner, 0.13, 0.05), [x, 0, 0.026]);
      b.put('timber', box(inner, 0.05, 0.075), [x, 0.79, 0.032]);
    });
  }

  if (style === 'castle') {
    const stones = (share: number, low: number, high: number): void => {
      drawnStones(b, ['stones', 'stonesDark'], width - 0.1, high - low, 0.27, share, (x, y) => (inOpening(openings, x, y + low, 0.3, 0.14) || posts.some((p) => Math.abs(p - x) < 0.36) ? null : placement([x, y + low, -0.012])), 0.045);
    };
    stones(0.5, 0.02, H - 0.2);
    for (const x of posts) {
      let y = 0;
      for (let k = 0; y < H - 0.24; k++) {
        const h = Math.min(H - 0.24 - y, k ? 0.3 + rng() * 0.08 : 0.28);
        b.put(k % 3 === 1 ? 'stonesDark' : 'stones', box((k ? 0.35 : 0.5) + rng() * 0.03, h - 0.008, k ? 0.34 : 0.46, { wobble: 0.014, rng }), [x, y, 0]);
        y += h;
      }
      b.put('stones', box(0.56, 0.1, 0.28, { taper: 1.12 }), [x, H - 0.3, 0.1]);
    }
    const blocks = Math.round(width / 0.62);
    for (let i = 0; i < blocks; i++) b.put(rng() < 0.7 ? 'stones' : 'stonesDark', box(width / blocks - 0.012, 0.2, 0.2, { wobble: 0.012, rng }), [((i + 0.5) / blocks - 0.5) * width, H - 0.2, 0.05]);
  }

  if (style === 'cabin') {
    const rows = Math.round(H / 0.235);
    const h = H / rows;
    for (let row = 0; row < rows; row++) {
      const y = row * h;
      const cuts = openings.filter((o) => y + h > o.y - 0.04 && y < o.y + o.height + 0.04).map((o) => [o.x - o.width / 2 - 0.05, o.x + o.width / 2 + 0.05]);
      let from = -width / 2;
      for (const [l, r] of [...cuts.sort((a, c) => a[0] - c[0]), [width / 2, width / 2]]) {
        const joint = l - from > 2.6 ? mix(from, l, 0.35 + rng() * 0.3) : l;
        for (const [a, c] of [[from, joint], [joint, l]]) if (c - a > 0.06) b.put('panel', box(c - a - 0.008, h - 0.008, 0.045, { wobble: 0.008, rng }), [(a + c) / 2, y, 0.012]);
        from = r;
      }
    }
    for (const x of posts) b.put('timber', pole(H, 0.105, 10), [x, H / 2, 0.06], [0, 0, Math.PI / 2]);
    b.put('timber', pole(width, 0.11, 10), [0, H - 0.1, 0.08]);
  }

  for (const o of openings) {
    b.inside([o.x, o.y, 0], 0, () => {
      const board = style === 'castle' ? 0.13 : 0.11;
      const bin = style === 'castle' ? 'stones' : 'timber';
      if (o.kind === 'window') {
        if (style === 'castle') {
          // cut stones round the pointed window
          const line = archOutline(o.width + board, o.height + board * 0.5, o.arch, 8).slice(1);
          line.push([-o.width / 2 - board / 2, 0]);
          for (let k = 0; k < line.length - 1; k++) {
            const [[ax, ay], [cx, cy]] = [line[k], line[k + 1]];
            const long = Math.hypot(cx - ax, cy - ay);
            const parts = Math.max(1, Math.round(long / 0.3));
            for (let q = 0; q < parts; q++) {
              const p = (u: number): Vec3 => [mix(ax, cx, (q + u) / parts), mix(ay, cy, (q + u) / parts), 0.03];
              b.put(q % 2 ? 'stonesDark' : 'stones', beam(p(0.02), p(0.98), board * (q % 2 ? 1 : 1.25), 0.1));
            }
          }
          b.put('stones', box(o.width + 0.42, 0.1, 0.34, { wobble: 0.01, rng }), [0, -0.1, 0.03]);
        } else {
          b.put(bin, plate(archOutline(o.width + board * 2, o.height + board * 2, o.arch).map(([x, y]): [number, number] => [x, y - board]), 0.05, [archOutline(o.width, o.height, o.arch)]), [0, 0, 0.008]);
          b.put(bin, box(o.width + board * 3, 0.05, 0.27, { wobble: 0.008, rng }), [0, -0.055, 0.03]);
        }
        const deep = -WALL * 0.6;
        const bar = style === 'castle' ? 0.022 : 0.045;
        const lattice = style === 'castle' ? 'iron' : 'timber';
        b.put(lattice, plate(archOutline(o.width, o.height, o.arch), bar, [archOutline(o.width - bar * 2.4, o.height - bar * 2.4, o.arch).map(([x, y]): [number, number] => [x, y + bar * 1.2])]), [0, 0, deep - bar / 2]);
        const rows = style === 'castle' ? 4 : 2;
        b.put(lattice, box(bar, o.height - 0.03, bar, { grain: 'y' }), [0, 0.01, deep]);
        for (let k = 1; k < rows; k++) b.put(lattice, box(o.width - 0.02, bar, bar), [0, (k / rows) * (o.arch === 'pointed' ? o.height * 0.86 : o.height) - bar / 2, deep]);
        if (style === 'castle') for (const s of [-1, 1]) b.put(lattice, box(bar, o.height * 0.66, bar, { grain: 'y' }), [s * o.width * 0.25, 0.01, deep]);
      } else {
        if (style === 'castle') {
          const line = archOutline(o.width + board * 1.2, o.height + board * 0.6, o.arch, 9).slice(1);
          const spring = line[0][1];
          for (const s of [-1, 1]) {
            const count = Math.round(spring / 0.32);
            for (let k = 0; k < count; k++) b.put(k % 2 ? 'stonesDark' : 'stones', box(board * (k % 2 ? 1.2 : 1.9), spring / count - 0.01, 0.13, { wobble: 0.01, rng }), [s * (o.width / 2 + board * (k % 2 ? 0.6 : 0.95)), (k * spring) / count, 0.03]);
          }
          for (let k = 0; k < line.length - 1; k++) b.put(k % 2 ? 'stonesDark' : 'stones', beam([line[k][0], line[k][1], 0.035], [line[k + 1][0], line[k + 1][1], 0.035], board * (k === 4 ? 1.7 : 1.3), k === 4 ? 0.18 : 0.13));
        } else b.put(bin, plate(archFrame(o.width, o.height, board, o.arch), 0.075), [0, 0, 0.005]);
      }
      if (options.glow) b.fill('glow', plate(archOutline(o.width + 0.02, o.height + 0.01, o.arch), 0.012), [0, 0.002, -WALL + 0.004]);
    });
  }
  return openings;
}

/** Fireplace in front of a wall: stone breast with an arch, oak mantel, logs. Middle of its back on [0, 0, 0]. */
function hearth({ b, height: H }: Site): void {
  const { rng } = b;
  const [w, d, high] = [1.5, 0.44, 1.2];
  const mouth = archOutline(0.92, 0.8, 'segment', 10);
  const outline: [number, number][] = [[-w / 2, 0], mouth[0], ...mouth.slice(2).reverse(), mouth[1], [w / 2, 0], [w / 2, high], [-w / 2, high]];
  b.fill('mortar', plate(outline, d));
  b.fill('soot', box(1.0, 0.9, 0.03), [0, 0, 0.015]);
  const blocked = (x: number, y: number): boolean => Math.abs(x) < 0.55 && y < 0.93;
  b.inside([0, 0, d - 0.03], 0, () => drawnStones(b, ['stones', 'stonesDark'], w - 0.02, high, 0.22, 1, (x, y) => (blocked(x, y) ? null : placement([x, y, 0])), 0.075, 1.5));
  for (const s of [-1, 1]) b.inside([s * (w / 2 - 0.03), 0, d / 2], (s * Math.PI) / 2, () => drawnStones(b, ['stones', 'stonesDark'], d - 0.02, high, 0.22, 1, (x, y) => placement([x, y, 0]), 0.07, 1.3));
  // wedge stones over the mouth and door-post stones beside it
  for (let i = 0; i < 9; i++) {
    const [u0, u1] = [(i / 9) * 2 - 1, ((i + 1) / 9) * 2 - 1];
    const at = (u: number): Vec3 => [u * 0.5, 0.86 - 0.147 * u * u, d + 0.012];
    b.put(i % 2 ? 'stonesDark' : 'stones', beam(at(u0 + 0.01), at(u1 - 0.01), i === 4 ? 0.23 : 0.18, 0.13, { wobble: 0.008, rng }));
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.put(k % 2 ? 'stonesDark' : 'stones', box(k % 2 ? 0.13 : 0.17, 0.215, 0.13, { wobble: 0.01, rng }), [s * 0.525, k * 0.225, d + 0.005]);
  b.put('mantel', box(w + 0.26, 0.12, d + 0.2, { wobble: 0.02, rng }), [0, high, d / 2 + 0.06]);
  for (const s of [-1, 1]) b.put('mantel', box(0.12, 0.17, 0.16, { taper: 1.25 }), [s * (w / 2 - 0.12), high - 0.17, d + 0.09]);
  // breast up to the ceiling
  const up = H - high - 0.12;
  b.fill('mortar', box(1.2, up, 0.3, { taper: 0.82, taperZ: 1 }), [0, high + 0.12, 0.15]);
  b.inside([0, high + 0.12, 0.27], 0, () => drawnStones(b, ['stones', 'stonesDark'], 1.0, up - 0.02, 0.24, 1, (x, y) => placement([x * (1.16 - (y / up) * 0.2), y, 0]), 0.06, 1.5));
  b.put('stonesDark', box(1.56, 0.045, 0.42, { wobble: 0.015, rng }), [0, 0, d + 0.24]);
  for (const x of [-0.2, 0.2]) {
    b.put('iron', beam([x, 0.075, 0.06], [x, 0.075, d - 0.04], 0.022, 0.022, { face: [1, 0, 0] }));
    b.put('iron', box(0.022, 0.26, 0.022), [x, 0, d - 0.045]);
    b.put('iron', new THREE.OctahedronGeometry(0.027), [x, 0.275, d - 0.045]);
  }
}

/** Woven carpet in the XZ plane, long side along X. */
function rug(b: Builder, w: number, d: number): void {
  const { rng } = b;
  const layer = (bin: string, inset: number, y: number): void => b.fill(bin, box(w - inset * 2, 0.006, d - inset * 2), [0, y, 0]);
  layer('rug', 0, 0);
  layer('rugLight', 0.07, 0.0035);
  layer('rug', 0.105, 0.007);
  const count = 5;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * (w - 0.5);
    const lozenge = (size: number): THREE.BufferGeometry => plate([[-size * 0.62, 0], [0, -size], [size * 0.62, 0], [0, size]], 0.004).rotateX(-Math.PI / 2);
    b.fill('rugLight', lozenge(d * 0.27), [x, 0.0125, 0]);
    b.fill('rugDark', lozenge(d * 0.17), [x, 0.0155, 0]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
    const z = ((i + 0.5) / 24 - 0.5) * d;
    b.put('rugLight', tube([[s * w * 0.5, 0.005, z], [s * (w * 0.5 + 0.04), 0.005, z + (rng() - 0.5) * 0.014], [s * (w * 0.5 + 0.075), 0.005, z + (rng() - 0.5) * 0.03]], () => 0.0055, 4));
  }
}

/** Pair of curtains with tie-backs, middle of the window foot on [0, 0, 0]. */
function curtains(b: Builder, o: Opening): void {
  const [top, low] = [o.height + 0.24, -0.34];
  const long = top - low;
  b.put('iron', pole(o.width + 0.75, 0.014, 8), [0, top + 0.01, 0.15]);
  for (const s of [-1, 1]) {
    b.put('iron', new THREE.SphereGeometry(0.03, 10, 8), [s * (o.width / 2 + 0.39), top + 0.01, 0.15]);
    b.put('iron', beam([s * (o.width / 2 + 0.3), top + 0.01, 0.0], [s * (o.width / 2 + 0.3), top + 0.01, 0.15], 0.018, 0.018));
    const wide = 0.36;
    const profile = Array.from({ length: 41 }, (_, i): [number, number] => [(i / 40 - 0.5) * wide, Math.sin((i / 40) * Math.PI * 9) * 0.021]);
    // z of the strip becomes the height; at the tie-back the cloth is gathered towards the wall side
    const tie = 0.36;
    const shape = ([x, y, z]: Vec3): Vec3 => {
      const v = z / long + 0.5;
      const pinch = Math.exp(-(((v - tie) / 0.17) ** 2));
      return [mix(x, s * (wide * 0.3) + x * 0.3, pinch) + (v < tie ? s * 0.035 * (1 - v / tie) : 0), y * (1 - pinch * 0.4), z];
    };
    b.fill('curtain', strip(profile, long, 0.004, 22, shape), [s * (o.width / 2 + 0.11), (top + low) / 2, 0.135], [-Math.PI / 2, 0, 0]);
    b.put('rugLight', new THREE.TorusGeometry(0.07, 0.014, 6, 18).rotateX(Math.PI / 2).scale(1, 1, 0.6), [s * (o.width / 2 + 0.11 + wide * 0.31), low + long * tie, 0.135], [0, 0, s * 0.25]);
  }
}

/**
 * Room to play in, open towards the camera. The floor lies at y = 0, the origin is the middle of the floor. The back
 * wall is a row of bays, windows and doors are real holes, so a landscape behind the room shows through them.
 */
export function createInteriorRoomShell(options: RoomOptions = {}): AssetInstance<AssetRig> {
  const { style = 'cottage', bays = ['window', 'hearth', 'door'], depth = 4.6, height = 2.95, doorOpen = 0, burning = true } = options;
  const left = options.left ?? ['plain', 'window'];
  const right = options.right ?? ['plain', 'plain'];
  const width = bays.length * BAY;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3000);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  // walls and ceiling throw no shadow: the light of a stage comes from where the camera stands
  const still = { castShadow: false, rim: false, inkDepth: 0.03 };
  b.bin('wall', style === 'castle' ? 'stoneAlt' : style === 'cabin' ? 'woodAlt' : 'envPrimary', { ...still, inkDepth: 0.08 })
    .bin('timber', 'woodAlt', still).bin('panel', 'wood', still).bin('stones', 'stone', still).bin('stonesDark', 'stoneAlt', still)
    .bin('mortar', 'mortar', { paint: 'stone', castShadow: true }).bin('soot', 'mortar', { ...still, paint: 'plain' }).bin('mantel', 'wood', {}).bin('iron', 'metal', { ...still, paint: 'plain', outline: 0.005 })
    .bin('glow', 'windowGlow', { ...still, paint: 'plain', hardEdges: false, outline: 0 })
    .bin('floor', style === 'castle' ? 'stone' : 'wood', { castShadow: false, rim: false, outline: 0.006 }).bin('floorAlt', style === 'castle' ? 'stoneAlt' : 'woodAlt', { castShadow: false, outline: 0.006 }).bin('under', 'mortar', { castShadow: false, paint: 'plain' })
    .bin('boards', 'wood', still).bin('leaf', 'wood', {}).bin('logs', 'bark', { hardEdges: false })
    .bin('rug', 'envAccent', { castShadow: false, outline: 0.004, inkDepth: 0.004 }).bin('rugLight', 'cloth', { castShadow: false, outline: 0.003, inkDepth: 0.004 }).bin('rugDark', 'roofAlt', { castShadow: false, outline: 0, inkDepth: 0.004, paint: 'cloth' })
    .bin('curtain', 'envAccent', { castShadow: false, rim: false, hardEdges: false, inkDepth: 0.02, outline: 0.006 });
  const site: Site = { b, style, height, options };
  const rig: AssetRig = {};
  const sockets: Record<string, THREE.Object3D> = {};
  const fires: Flame[] = [];
  const sway: THREE.Object3D[] = [];

  // floor: boards run into the depth, or flagstones; the tops lie exactly at y = 0
  const surface = part(group, 'surface');
  rig.surface = surface;
  b.fill('under', box(width + WALL * 2, 0.09, depth + WALL), [0, -0.135, -WALL / 2]);
  if (style === 'castle') {
    b.inside([0, 0, -depth / 2], 0, () => courses(width, depth, 0.56, rng, (x, y, w, h) => b.put(rng() < 0.66 ? 'floor' : 'floorAlt', box(w - 0.012, 0.06, h - 0.012, { taper: 0.985 }), [x, -0.06, y]), 1.45));
  } else {
    const count = Math.round(width / 0.215);
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * width;
      let z = -depth / 2;
      let long = depth * (0.25 + rng() * 0.5);
      while (z < depth / 2 - 0.01) {
        const end = depth / 2 - (z + long) < 0.5 ? depth / 2 : z + long;
        b.put(rng() < 0.12 ? 'floorAlt' : 'floor', box(width / count - 0.006, 0.05, end - z - 0.006, { grain: 'z' }), [x, -0.05, (z + end) / 2]);
        for (const e of [z + 0.05, end - 0.05]) for (const s of [-1, 1]) b.ink(new THREE.CylinderGeometry(0.007, 0.007, 0.001, 6), [x + s * 0.06, -0.0004, e]);
        z = end;
        long = 1.1 + rng() * 1.5;
      }
    }
  }
  b.put('floorAlt', box(width + WALL * 2, 0.13, 0.09), [0, -0.135, depth / 2 + 0.045]);
  b.flush(surface, 'floor');

  /** doors, fires, curtains of one wall; `at` puts things from the frame of the wall into the room */
  const equip = (wall: THREE.Group, openings: Opening[], kinds: BayKind[], span: number): void => {
    const bay = span / kinds.length;
    openings.forEach((o) => {
      const place = (name: string, z: number): void => {
        const key = sockets[name] ? `${name}${Object.keys(sockets).filter((k) => k.startsWith(name)).length}` : name;
        sockets[key] = socket(wall, `${key}Socket`, [o.x, o.kind === 'window' ? o.y : 0, z]);
      };
      if (o.kind === 'window') {
        place('window', 0.1);
        if (options.curtains ?? style === 'cottage') {
          const cloth = part(wall, 'curtains', [o.x, o.y + o.height + 0.25, 0]);
          b.inside([0, -(o.height + 0.25), 0], 0, () => curtains(b, o));
          b.flush(cloth, 'curtains');
          sway.push(cloth);
        }
      }
      if (o.kind === 'arch') place('passage', 0.5);
      if (o.kind === 'door') {
        place('door', 0.6);
        const name = rig.door ? `door${Object.keys(rig).filter((k) => k.startsWith('door')).length}` : 'door';
        const leaf = part(wall, name, [o.x - o.width / 2 + 0.012, 0.012, -0.075]);
        doorLeaf(b, o.width - 0.024, o.height - 0.02, o.arch, { boards: 'leaf', iron: 'iron' }, 5);
        b.flush(leaf, name);
        leaf.rotation.y = -1.75 * doorOpen;
        rig[name] = leaf;
      }
    });
    kinds.forEach((kind, i) => {
      if (kind !== 'hearth') return;
      const x = (i + 0.5) * bay - span / 2;
      const name = rig.fire ? `fire${Object.keys(rig).filter((k) => k.startsWith('fire')).length}` : 'fire';
      const fire = part(wall, name, [x, 0.075, 0.24]);
      rig[name] = fire;
      for (const [z, y, r, turn] of [[-0.09, 0.05, 0.052, 0.05], [0.07, 0.05, 0.056, -0.08], [-0.01, 0.135, 0.048, 0.25]]) b.put('logs', pole(0.6, r, 9), [0, y, z], [0, turn, 0]);
      b.flush(fire, name);
      const flames = part(fire, `${name}Flames`, [0, 0.09, 0.02]);
      flames.visible = burning;
      const blaze = createFlame(kit, rng, { radius: 0.13, height: 0.5, tongues: 5 }, `${name}Blaze`);
      blaze.group.scale.set(1.25, 1, 0.75);
      flames.add(blaze.group);
      fires.push(blaze);
      sockets[name] = socket(fire, `${name}Light`, [0, 0.32, 0.12]);
      sockets[name === 'fire' ? 'mantel' : `mantel${name.slice(4)}`] = socket(wall, `${name}Mantel`, [x, 1.32, 0.36]);
    });
  };

  const run = (name: string, kinds: BayKind[], span: number, at: Vec3, turn: number, mirrored = false): void => {
    const wall = part(group, name, at);
    wall.rotation.y = turn;
    rig[name] = wall;
    const order = mirrored ? [...kinds].reverse() : kinds;
    const openings = wallRun(site, order, span);
    order.forEach((kind, i) => {
      if (kind === 'hearth') b.inside([(i + 0.5) * (span / order.length) - span / 2, 0, 0], 0, () => hearth(site));
    });
    // the cut end of a side wall looks into the lens: cover it with a post
    if (name !== 'wallBack') b.put(style === 'castle' ? 'stones' : 'timber', box(0.1, height, WALL + 0.1, { grain: 'y' }), [(mirrored ? 1 : -1) * (span / 2 + 0.03), 0, -WALL / 2 + 0.04]);
    b.flush(wall, name);
    equip(wall, openings, order, span);
  };
  run('wallBack', bays, width, [0, 0, -depth / 2], 0);
  if (left) run('wallLeft', left, depth, [-width / 2, 0, 0], Math.PI / 2, true);
  if (right) run('wallRight', right, depth, [width / 2, 0, 0], -Math.PI / 2);

  if (options.ceiling ?? true) {
    const ceiling = part(group, 'ceiling', [0, height, 0]);
    rig.ceiling = ceiling;
    const rows = Math.round(depth / 0.27);
    for (let i = 0; i < rows; i++) b.put('boards', box(width + 0.1, 0.03, depth / rows - 0.006, { wobble: 0.004, rng }), [0, 0, ((i + 0.5) / rows - 0.5) * depth]);
    const joists = bays.length * 2;
    for (let i = 0; i <= joists; i++) b.put('timber', beam([(i / joists - 0.5) * width, -0.07, -depth / 2], [(i / joists - 0.5) * width, -0.07, depth / 2], 0.14, 0.13, { face: [1, 0, 0], wobble: 0.015, rng }));
    b.put('timber', beam([-width / 2, -0.24, 0.35], [width / 2, -0.24, 0.35], 0.22, 0.2, { wobble: 0.025, rng }));
    b.put('timber', beam([-width / 2 - WALL, -0.04, depth / 2 + 0.04], [width / 2 + WALL, -0.04, depth / 2 + 0.04], 0.24, 0.12, { wobble: 0.012, rng }));
    b.put('iron', tube([...arc(0, -0.42, 0.045, Math.PI * 0.5, -Math.PI * 0.9, 12).map(([x, y]): Vec3 => [x, y, 0.35])], () => 0.009, 6));
    b.flush(ceiling, 'ceiling');
    sockets.lamp = socket(ceiling, 'lampHook', [0, -0.465, 0.35]);
  }

  if (options.rug ?? style !== 'castle') {
    const carpet = part(group, 'rug', [0, 0.001, 0.45]);
    rig.rug = carpet;
    rug(b, 2.3, 1.45);
    b.flush(carpet, 'rug');
  }

  const meta = describe(
    {
      id: 'interior-room-shell',
      title: 'Room with modular walls',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'surface',
      isTileable: false,
      use: "every indoor scene; style: cottage, castle, cabin; bays: ['window', 'hearth', 'door'] from left to right (1.9 m each), left / right: list or false; hide a wall with rig.wallLeft.visible = false when the camera goes round; put hills or a street behind the windows, or glow: true",
      tags: ['room', 'interior', 'house', 'castle', 'cabin', 'window', 'fireplace'],
    },
    group,
    rig,
  );
  const moving = fires.length > 0 || sway.length > 0;
  return {
    group,
    rig,
    sockets,
    meta,
    ...(moving
      ? {
          update: (_delta: number, elapsed: number) => {
            fires.forEach((fire, i) => fire.update(elapsed + i * 2.1));
            sway.forEach((cloth, i) => {
              cloth.rotation.x = Math.sin(elapsed * 0.9 + i * 1.8) * 0.008 - 0.004;
              cloth.scale.x = 1 + Math.sin(elapsed * 1.3 + i) * 0.006;
            });
          },
        }
      : {}),
  };
}
