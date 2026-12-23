import * as THREE from 'three';
import { box, Builder, drum, part, plate, socket } from '../../core/build';
import { rect, SMALL, withColors } from '../../core/modern';
import { createRng, sheet, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';

export type ModernRoomKind = 'garage' | 'office' | 'living' | 'cell';
export type WallSide = 'back' | 'left' | 'right' | 'front';

/** Hole in a wall. x = metres from the middle of the wall, to the right when you look at it from inside. */
export interface WallHole {
  kind: 'door' | 'window' | 'shutter';
  x: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface ModernRoomOptions extends CommonOptions {
  /** garage = old plaster and concrete, office = blinds and a dark lower wall, living = warm wall with a big window, cell = concrete with a barred window */
  kind?: ModernRoomKind;
  width?: number;
  depth?: number;
  height?: number;
  /** holes of every wall; without it every kind has its usual ones */
  holes?: Partial<Record<WallSide, WallHole[]>>;
  /** walls that are left out. Default: front, except in a garage */
  open?: WallSide[];
  ceiling?: boolean;
  /** steel beams under the ceiling of a garage (default 4). 0 = a plain dark ceiling */
  beams?: number;
  /** 0 = shut, 1 = wide open */
  doorOpen?: number;
}

type RoomRig = { surface: THREE.Group; wallBack: THREE.Group; wallLeft: THREE.Group; wallRight: THREE.Group; wallFront: THREE.Group; ceiling: THREE.Group; door: THREE.Group };

interface Look {
  size: [number, number, number];
  colors: Partial<Record<ColorSlot, string>>;
  holes: Partial<Record<WallSide, WallHole[]>>;
}

const LOOKS: Record<ModernRoomKind, Look> = {
  garage: {
    size: [5.6, 6.2, 2.8],
    colors: { envPrimary: '#8698B8', envSecondary: '#506A9A', envAccent: '#3F5F9E', mortar: '#8D8AAE', metal: '#6E7A9C', wood: '#6B5D74', windowGlow: '#F2A24C', skylineFar: '#6072A8', skylineNear: '#46568A', rubber: '#343B58' },
    holes: { front: [{ kind: 'shutter', x: -0.7 }], right: [{ kind: 'door', x: -1.3 }] },
  },
  office: {
    size: [5.0, 4.6, 2.75],
    colors: { envPrimary: '#9AA8C6', envSecondary: '#5C5670', envAccent: '#6E5548', mortar: '#8F93AC', metal: '#77819E', wood: '#6E5548', windowGlow: '#9FC0F2', skylineFar: '#6E83B8', skylineNear: '#4A5B8E', rubber: '#343B58' },
    holes: { back: [{ kind: 'window', x: 1.15, width: 1.5, height: 1.3, y: 1.0 }], left: [{ kind: 'door', x: 0.9 }] },
  },
  living: {
    size: [5.2, 4.6, 2.75],
    colors: { envPrimary: '#E5A278', envSecondary: '#F3D3A6', envAccent: '#D8713F', mortar: '#A9694E', metal: '#8A7A86', wood: '#9A5E48', windowGlow: '#FFB45C', skylineFar: '#D9764A', skylineNear: '#8E4A4C', rubber: '#5A3A3E' },
    holes: { back: [{ kind: 'window', x: 0, width: 2.3, height: 1.55, y: 0.8 }] },
  },
  cell: {
    size: [3.4, 3.2, 2.75],
    colors: { envPrimary: '#9DB0CC', envSecondary: '#8395B6', envAccent: '#5D6B88', mortar: '#8D9FBC', metal: '#4C5872', wood: '#5D6B88', windowGlow: '#CFE4FF', skylineFar: '#B4CDF0', skylineNear: '#8FA9D2', rubber: '#343B58' },
    holes: { back: [{ kind: 'window', x: 0.55, width: 0.72, height: 0.62, y: 1.75 }] },
  },
};

const WALL = 0.16;
const HOLE = { door: { y: 0, width: 0.92, height: 2.08 }, window: { y: 1.0, width: 1.2, height: 1.2 }, shutter: { y: 0, width: 2.9, height: 2.25 } };

/** Modern room. Origin = middle of the floor; the back wall stands at -Z, the front wall at +Z. Every wall is an own part, so the film can hide the one behind the lens. */
export function createRoomModern(options: ModernRoomOptions = {}): AssetInstance<RoomRig> {
  const kind = options.kind ?? 'garage';
  const look = LOOKS[kind];
  const [W, D, H] = [options.width ?? look.size[0], options.depth ?? look.size[1], options.height ?? look.size[2]];
  const kit = new ToonKit(withColors(options, look.colors));
  const rng = createRng((options.seed ?? 1) + 9000);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const far = { inkDepth: 0.04, outline: 0.012, rim: false };
  b.bin('wall', 'envPrimary', far).bin('patch', 'envSecondary', { ...far, inkDepth: 0.01, inkGroup: 'none', castShadow: false }).bin('low', 'envSecondary', far).bin('trim', kind === 'living' ? 'envSecondary' : 'metal', { ...far, inkDepth: 0.02 }).bin('leaf', 'envAccent', { ...far, inkDepth: 0.02 }).bin('floor', kind === 'living' ? 'wood' : 'mortar', { ...far, inkDepth: 0.004, paint: kind === 'living' ? 'wood' : 'stone' })
    .bin('glow', 'windowGlow', { ...far, castShadow: false, paint: 'plain' }).bin('cityFar', 'skylineFar', { ...far, castShadow: false, paint: 'plain', inkGroup: 'none' }).bin('cityNear', 'skylineNear', { ...far, castShadow: false, paint: 'plain', inkGroup: 'none' }).bin('iron', 'metal', { ...far, hardEdges: false, inkDepth: 0.02 }).bin('slat', 'paper', { ...SMALL, castShadow: true }).bin('cloth', 'envAccent', { ...far, hardEdges: false, side: 'double', paint: 'cloth', inkDepth: 0.03 }).bin('dark', 'rubber', SMALL);
  const sockets: Record<string, THREE.Object3D> = {};
  const door = part(group, 'door');

  // floor
  const surface = part(group, 'surface');
  if (kind === 'living') {
    const rows = Math.round(D / 0.16);
    for (let i = 0; i < rows; i++) {
      const joint = (rng() * 0.6 - 0.3) * W;
      for (const [a, c] of [[-W / 2, joint], [joint, W / 2]]) b.put('floor', box(c - a - 0.004, 0.05, D / rows - 0.004), [(a + c) / 2, -0.05, -D / 2 + ((i + 0.5) * D) / rows]);
    }
  } else {
    b.fill('floor', box(W + WALL * 2, 0.1, D + WALL * 2), [0, -0.1, 0]);
    const step = kind === 'office' ? 0.6 : kind === 'garage' ? 2.05 : 1.6;
    for (let x = -W / 2 + step * 0.5; x < W / 2; x += step) b.ink(box(kind === 'office' ? 0.006 : 0.011, 0.002, D), [x, 0, 0]);
    for (let z = -D / 2 + step * 0.5; z < D / 2; z += step) b.ink(box(W, 0.002, kind === 'office' ? 0.006 : 0.011), [0, 0, z]);
    if (kind !== 'office') for (let i = 0; i < 7; i++) {
      const [x, z] = [(rng() - 0.5) * W * 0.8, (rng() - 0.5) * D * 0.8];
      const points: Vec3[] = [[x, 0.001, z]];
      for (let k = 0; k < 4; k++) points.push([points[k][0] + (rng() - 0.5) * 0.4, 0.001, points[k][2] + (rng() - 0.3) * 0.3]);
      b.ink(stroke(points, 0.009));
    }
  }
  b.flush(surface, 'floor');

  const wallAt = (side: WallSide, width: number): THREE.Group => {
    const name = `wall${side[0].toUpperCase()}${side.slice(1)}`;
    const wall = part(group, name);
    const turn = { back: 0, left: Math.PI / 2, right: -Math.PI / 2, front: Math.PI }[side];
    const at: Vec3 = { back: [0, 0, -D / 2], left: [-W / 2, 0, 0], right: [W / 2, 0, 0], front: [0, 0, D / 2] }[side] as Vec3;
    const holes = (options.holes ?? look.holes)[side]?.map((hole) => ({ ...HOLE[hole.kind], ...hole })) ?? [];
    const skip = options.open ? options.open.includes(side) : side === 'front' && kind !== 'garage';
    if (skip) return wall;
    const free = (x: number, y: number, rim: number): boolean => !holes.some((o) => Math.abs(x - o.x) < o.width / 2 + rim && y > o.y - rim && y < o.y + o.height + rim);
    b.inside(at, turn, () => {
      b.fill('wall', plate(rect(-width / 2 - (side === 'back' || side === 'front' ? WALL : 0), 0, width / 2 + (side === 'back' || side === 'front' ? WALL : 0), H), WALL, holes.map((o) => rect(o.x - o.width / 2, o.y || 0.001, o.x + o.width / 2, o.y + o.height))), [0, 0, -WALL]);
      if (kind === 'garage') plaster(width, free);
      if (kind === 'cell') concrete(width, free);
      if (kind === 'office' || kind === 'living') {
        const top = kind === 'office' ? 0.92 : 0.12;
        let from = -width / 2;
        for (const o of [...holes.filter((o) => o.y < 0.5).sort((p, q) => p.x - q.x), null]) {
          const to = o ? o.x - o.width / 2 - 0.07 : width / 2;
          if (kind === 'office') { b.fill('low', box(to - from, top, 0.02), [(from + to) / 2, 0, 0.01]); b.put('trim', box(to - from, 0.05, 0.04), [(from + to) / 2, top, 0.018]); }
          b.put('trim', box(to - from, 0.1, 0.035), [(from + to) / 2, 0, 0.018]);
          if (o) from = o.x + o.width / 2 + 0.07;
        }
        b.put('trim', box(width, 0.07, 0.05), [0, H - 0.07, 0.025]);
        if (kind === 'living') for (let i = 0; i < 9; i++) { const [x, y] = [(rng() - 0.5) * width * 0.9, 0.4 + rng() * (H - 0.8)]; if (free(x, y, 0.3)) b.ink(stroke([[x, y, 0.002], [x + 0.05, y + 0.012, 0.002], [x + 0.11, y + 0.004, 0.002]], 0.007)); }
      }
      for (const o of holes) b.inside([o.x, o.y, 0], 0, () => (o.kind === 'window' ? window(o.width, o.height) : frame(o.width, o.height, o.kind)));
    });
    b.flush(wall, name);
    // points for the film, in the frame of the room
    for (const o of holes) {
      const key = o.kind;
      const mark = socket(wall, `${key}Point`, [0, 0, 0]);
      const m = new THREE.Matrix4().makeRotationY(turn).setPosition(...at);
      mark.position.set(o.x, o.kind === 'window' ? o.y + o.height / 2 : 0, o.kind === 'shutter' ? -WALL / 2 : 0).applyMatrix4(m);
      mark.rotation.set(0, turn, 0);
      sockets[key] ??= mark;
      if (o.kind === 'door') {
        door.position.set(o.x - o.width / 2 + 0.0015, 0, -WALL / 2).applyMatrix4(m);
        door.rotation.y = turn;
        doorLeaf(o.width - 0.003, o.height - 0.008);
        door.userData.turn = turn;
      }
    }
    return wall;
  };

  /** old plaster: darker lower band, fallen patches with an ink edge, cracks and a pipe */
  const plaster = (width: number, free: (x: number, y: number, rim: number) => boolean): void => {
    for (let i = 0; i < Math.round(width * 2.6); i++) {
      const [x, y] = [(rng() - 0.5) * (width - 0.5), i % 3 ? 0.1 + rng() * 0.7 : 1.2 + rng() * (H - 1.5)];
      const [rx, ry] = [0.09 + rng() * 0.24, 0.06 + rng() * 0.16];
      if (!free(x, y, Math.max(rx, ry) + 0.04) || y - ry < 0.03) continue;
      const n = 11 + Math.floor(rng() * 5);
      const line = Array.from({ length: n }, (_, k): [number, number] => { const a = (k / n) * Math.PI * 2; const r = 0.62 + rng() * 0.42; return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; });
      b.fill('patch', plate(line, 0.0015), [0, 0, 0.0005]);
      for (let k = 0; k < n; k += 1) if (rng() < 0.72) { const [p, q] = [line[k], line[(k + 1) % n]]; b.ink(stroke([[p[0], p[1], 0.0028], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.0028], [q[0], q[1], 0.0028]], 0.0075)); }
      if (rng() < 0.6) { let [px, py] = line[Math.floor(rng() * n)]; const points: Vec3[] = [[px, py, 0.0028]]; for (let k = 0; k < 3; k++) { px += (rng() - 0.5) * 0.16; py += (rng() - 0.35) * 0.15; points.push([px, py, 0.0028]); } if (points.every(([u, v]) => free(u, v, 0.03) && v < H - 0.05 && v > 0.05)) b.ink(stroke(points, 0.0075)); }
    }
    b.put('iron', tube([[-width / 2, H - 0.22, 0.05], [0, H - 0.215, 0.05], [width / 2, H - 0.22, 0.05]], () => 0.022, 10));
    for (let x = -width / 2 + 0.5; x < width / 2; x += 1.3) b.put('iron', drum(0.031, 0.031, 0.035, 12), [x, H - 0.218, 0.05], [0, 0, Math.PI / 2]);
  };

  /** concrete cast in panels: joints, the round marks of the form ties, water stains */
  const concrete = (width: number, free: (x: number, y: number, rim: number) => boolean): void => {
    const step = width / Math.round(width / 0.95);
    for (let x = -width / 2 + step; x < width / 2 - 0.1; x += step) for (const [y0, y1] of [[0, H]]) { const parts = 12; for (let k = 0; k < parts; k++) { const [u, v] = [y0 + ((y1 - y0) * k) / parts, y0 + ((y1 - y0) * (k + 1)) / parts]; if (free(x, (u + v) / 2, 0.04)) b.ink(box(0.0075, v - u, 0.002), [x, u, 0.001]); } }
    for (const y of [H * 0.36, H * 0.72]) { const parts = 16; for (let k = 0; k < parts; k++) { const x = -width / 2 + ((k + 0.5) * width) / parts; if (free(x, y, 0.06)) b.ink(box(width / parts, 0.0065, 0.002), [x, y, 0.001]); } }
    for (let x = -width / 2 + step / 2; x < width / 2; x += step) for (const y of [H * 0.18, H * 0.54, H * 0.86]) for (const s of [-0.25, 0.25]) if (free(x + s, y, 0.08)) b.ink(new THREE.CircleGeometry(0.0165, 12), [x + s, y, 0.002]);
    for (let i = 0; i < 6; i++) { const [x, y, L] = [(rng() - 0.5) * width * 0.9, H * (0.5 + rng() * 0.45), 0.25 + rng() * 0.5]; if (free(x, y - L / 2, 0.25)) b.fill('patch', plate([[x - 0.05, y], [x + 0.06, y + 0.01], [x + 0.035, y - L * 0.5], [x + 0.012, y - L], [x - 0.02, y - L * 0.6]], 0.0012), [0, 0, 0.0004]); }
  };

  const frame = (w: number, h: number, what: 'door' | 'shutter'): void => {
    b.put('trim', box(w + 0.02, 0.018, WALL + 0.04), [0, 0, -WALL / 2]);
    if (what === 'shutter') return;
    for (const s of [-1, 1]) b.put('trim', box(0.07, h + 0.07, WALL + 0.05, { grain: 'y' }), [s * (w / 2 + 0.035), 0, -WALL / 2]);
    b.put('trim', box(w, 0.07, WALL + 0.05), [0, h, -WALL / 2]);
  };

  /** leaf with hinge on x = 0; it opens into the room */
  const doorLeaf = (w: number, h: number): void => {
    b.put('leaf', box(w, h, 0.042, { grain: 'y', wobble: 0.003, rng }), [w / 2, 0.006, 0]);
    for (const [y0, y1] of [[0.14, 0.92], [1.06, h - 0.14]]) for (const z of [0.0225, -0.0225]) b.put('leaf', plate(rect(0.11, y0, w - 0.11, y1), 0.008), [0, 0, z - 0.004]);
    for (const s of [-1, 1]) { b.put('iron', new THREE.SphereGeometry(0.03, 14, 10), [w - 0.07, 1.0, s * 0.062]); b.put('iron', drum(0.011, 0.011, 0.04, 8), [w - 0.07, 1.0, s * 0.02], [(s * Math.PI) / 2, 0, 0]); }
    b.put('dark', box(0.05, 0.13, 0.05), [w - 0.07, 0.93, 0]);
    b.flush(door, 'door');
    door.rotation.y += -(options.doorOpen ?? 0) * 1.9;
    sockets.handle = socket(door, 'handle', [w - 0.07, 1.0, 0.075]);
  };

  const window = (w: number, h: number): void => {
    b.fill('glow', box(w, h, 0.012), [0, 0, -WALL - 0.05]);
    if (kind === 'living' || kind === 'office') {
      for (const [bin, z, low, high, n] of [['cityFar', -WALL - 0.036, 0.2, 0.52, 9], ['cityNear', -WALL - 0.024, 0.08, 0.36, 7]] as const) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w; b.fill(bin, box((w / n) * (0.72 + rng() * 0.28), h * (low + rng() * (high - low)), 0.004), [x, 0, z]); }
    }
    const bar = 0.045;
    for (const s of [-1, 1]) { b.put('trim', box(bar + 0.02, h + 0.1, WALL + 0.06, { grain: 'y' }), [s * (w / 2 + 0.02), -0.05, -WALL / 2]); b.put('trim', box(w + 0.1, bar + 0.02, WALL + 0.06), [0, s > 0 ? h - 0.01 : -0.055, -WALL / 2]); }
    if (kind === 'cell') { for (let i = 0; i < 5; i++) b.put('iron', drum(0.014, 0.014, h, 10), [((i + 0.5) / 5 - 0.5) * w, 0, -WALL * 0.6]); return; }
    for (const x of kind === 'living' ? [-w / 6, w / 6] : [0]) b.put('trim', box(0.035, h, 0.04, { grain: 'y' }), [x, 0, -WALL * 0.62]);
    b.put('trim', box(w, 0.032, 0.036), [0, h * 0.66, -WALL * 0.62]);
    if (kind === 'office') {
      // blinds, a little open, one side hangs lower
      const n = Math.round(h / 0.052);
      b.put('trim', box(w - 0.02, 0.045, 0.05), [0, h - 0.045, -0.035]);
      for (let i = 0; i < n; i++) b.put('slat', box(w - 0.05, 0.0035, 0.042, { wobble: 0.002, rng }), [0, 0.02 + i * 0.05, -0.035], [0.62, 0, (rng() - 0.5) * 0.004]);
      for (const x of [-w * 0.36, w * 0.36]) b.ink(box(0.004, h - 0.03, 0.004), [x, 0.01, -0.012]);
    }
    if (kind === 'living') {
      b.put('iron', tube([[-w / 2 - 0.45, h + 0.17, 0.09], [0, h + 0.17, 0.09], [w / 2 + 0.45, h + 0.17, 0.09]], () => 0.014, 8));
      for (const s of [-1, 1]) b.put('cloth', sheet(0.52, 26, 9, (x, v) => ({ y: -0.62 + (h + 0.77) * (1 - v), z: 0.09 + 0.032 * Math.sin(x * 62 + v * 1.4) * (0.7 + 0.3 * v) })), [s * (w / 2 + 0.17), 0, 0]);
    }
  };

  const wallBack = wallAt('back', W);
  const wallLeft = wallAt('left', D);
  const wallRight = wallAt('right', D);
  const wallFront = wallAt('front', W);
  const ceiling = part(group, 'ceiling');
  if (options.ceiling ?? true) {
    const beams = kind === 'garage' ? options.beams ?? 4 : 0;
    b.fill(options.beams === 0 ? 'low' : 'wall', box(W + WALL * 2, 0.1, D + WALL * 2), [0, H, 0]);
    for (let i = 0; i < beams; i++) b.put('leaf', box(W, 0.14, 0.09, { wobble: 0.006, rng }), [0, H - 0.14, -D / 2 + ((i + 0.5) * D) / beams]);
    b.flush(ceiling, 'ceiling');
  }
  sockets.lamp = socket(group, 'lampPoint', [0, H, 0]);
  const rig: RoomRig = { surface, wallBack, wallLeft, wallRight, wallFront, ceiling, door };
  const meta = describe({ id: 'room-modern', title: 'Modern room: garage, office, living room or cell', category: 'interior-props', zDepthZone: 'stage', groundContact: 'surface', isTileable: false, use: "kind: 'garage' | 'office' | 'living' | 'cell'; origin = middle of the floor, walls at +-width/2 and +-depth/2; rig.wallFront.visible = false when the lens stands behind it; holes: { back: [{ kind: 'window', x, y, width, height }] }; sockets door, window, shutter, handle, lamp; Noir.place(name) furnishes it", tags: ['room', 'garage', 'office', 'police', 'living room', 'prison', 'interior'] }, group, rig);
  return { group, rig, sockets, meta };
}
