import * as THREE from 'three';
import { arc, box, Builder, drum, pad, part, placement, plate, socket, turned } from '../../core/build';
import { rect, roundRect, SMALL, withColors } from '../../core/modern';
import { createRng, fromTriangles, mix, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { strengths } from '../../core/vfx';
import { SEAT_HEIGHT } from './furnitureChairsPack';

// ------------------------------------------------------------------------------------------------ folding chair

/** Metal folding chair. `sockets.seatAnchor` is made for the movements sit-chair and sit-*. */
export function createChairFolding(options: CommonOptions = {}): AssetInstance<{ seat: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { metal: '#6E7488', envAccent: '#454B63', rubber: '#20222E' }));
  const rng = createRng((options.seed ?? 1) + 7600);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('tube', 'metal', { ...SMALL, hardEdges: false }).bin('sheet', 'envAccent', { ...SMALL, hardEdges: false }).bin('feet', 'rubber', SMALL);
  const seat = part(group, 'seat');
  const H = SEAT_HEIGHT;
  const x = 0.215;
  const e = (rng() - 0.5) * 0.012;
  for (const s of [-1, 1]) {
    b.put('tube', tube([[s * x, 0.012, 0.235], [s * x, H * 0.55, 0.075], [s * x, H + 0.02, -0.12], [s * x, 0.66, -0.2], [s * (x - 0.004), 0.83 + e, -0.245]], () => 0.0125, 10));
    b.put('tube', tube([[s * (x - 0.03), 0.012, -0.24], [s * (x - 0.03), H * 0.5, -0.03], [s * (x - 0.03), H - 0.03, 0.16]], () => 0.0115, 10));
    b.put('feet', box(0.034, 0.024, 0.036), [s * x, 0, 0.238]);
    b.put('feet', box(0.032, 0.024, 0.036), [s * (x - 0.03), 0, -0.242]);
  }
  for (const [y, z, w] of [[0.13, 0.194, x], [0.13, -0.188, x - 0.03], [H - 0.035, 0.165, x - 0.03]]) b.put('tube', tube([[-w, y, z], [0, y, z], [w, y, z]], () => 0.009, 8));
  b.put('tube', tube([[-x + 0.004, 0.83 + e, -0.245], [-x + 0.03, 0.865 + e, -0.252], [0, 0.87 + e, -0.254], [x - 0.03, 0.865 + e, -0.252], [x - 0.004, 0.83 + e, -0.245]], () => 0.0125, 10));
  b.put('sheet', pad(0.4, 0.03, 0.4, 7, 36), [0, H - 0.015, 0.005]);
  b.put('sheet', pad(0.41, 0.03, 0.2, 6, 32), [0, 0.74, -0.215], [Math.PI / 2 - 0.2, 0, 0]);
  b.flush(seat);
  const sockets = { seatAnchor: socket(seat, 'seatAnchor', [0, H, -0.01]) };
  const rig = { seat };
  const meta = describe({ id: 'chair-folding', title: 'Metal folding chair', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: "garage, hall, questioning; Motion.play(man, 'sit-chair', t, Motion.seat(chair)); lying on the side: rotate the group by 1.57 round Z", tags: ['chair', 'seat', 'metal', 'garage', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ film camera on three legs

/** Film camera on a tripod, 1.55 m high, the lens looks to +Z. `rig.head` turns and tilts. */
export function createCameraTripod(options: CommonOptions & { height?: number; recording?: boolean } = {}): AssetInstance<{ legs: THREE.Group; head: THREE.Group; light: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { rubber: '#33364A', metal: '#8089A4', glass: '#4F78B8', fire: '#FF4A3A' }));
  const rng = createRng((options.seed ?? 1) + 7700);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('dark', 'rubber', SMALL).bin('round', 'rubber', { ...SMALL, hardEdges: false }).bin('metal', 'metal', { ...SMALL, hardEdges: false }).bin('glass', 'glass', { ...SMALL, hardEdges: false });
  const H = (options.height ?? 1.45) - 0.12;
  const legs = part(group, 'legs');
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI + (rng() - 0.5) * 0.12;
    const at = (r: number, y: number): Vec3 => [Math.sin(a) * r, y, Math.cos(a) * r];
    b.put('metal', tube([at(0.45, 0.014), at(0.24, H * 0.48)], () => 0.0105, 8));
    b.put('round', tube([at(0.25, H * 0.46), at(0.045, H - 0.03)], () => 0.0165, 9));
    b.put('dark', box(0.045, 0.05, 0.045), at(0.245, H * 0.45), [0, a, 0]);
    b.put('round', drum(0.022, 0.014, 0.028, 10), at(0.45, 0));
    b.put('metal', tube([at(0.2, H * 0.56), [0, H * 0.5, 0]], () => 0.006, 6));
  }
  b.put('metal', drum(0.014, 0.014, H * 0.52, 10), [0, H * 0.48, 0]);
  b.put('round', drum(0.055, 0.045, 0.06, 16), [0, H - 0.05, 0]);
  b.flush(legs, 'legs');
  const head = part(group, 'head', [0, H, 0]);
  b.put('dark', box(0.09, 0.03, 0.13), [0, 0.01, 0]);
  b.put('metal', tube([[-0.03, 0.02, -0.05], [-0.09, -0.02, -0.2], [-0.11, -0.08, -0.36]], () => 0.0075, 7));
  b.put('round', tube([[-0.104, -0.06, -0.31], [-0.112, -0.085, -0.375]], () => 0.013, 8));
  b.put('dark', box(0.13, 0.155, 0.27, { wobble: 0.004, rng }), [0, 0.04, -0.01]);
  b.put('dark', box(0.035, 0.09, 0.16), [0.08, 0.07, -0.02]);
  b.put('round', turned([[0, 0], [0.05, 0], [0.05, 0.07], [0.058, 0.075], [0.058, 0.13], [0.066, 0.14], [0.066, 0.165], [0.056, 0.165], [0.05, 0.14]], 24), [0, 0.12, 0.12], [Math.PI / 2, 0, 0]);
  b.put('glass', new THREE.SphereGeometry(0.05, 20, 10).scale(1, 1, 0.32), [0, 0.12, 0.262]);
  b.put('dark', box(0.052, 0.045, 0.16), [-0.03, 0.2, -0.13]);
  b.put('round', drum(0.026, 0.032, 0.03, 14), [-0.03, 0.222, -0.21], [-Math.PI / 2, 0, 0]);
  b.put('metal', tube([[0.03, 0.195, 0.09], [0.03, 0.245, 0.06], [0.03, 0.25, -0.04], [0.03, 0.195, -0.09]], () => 0.009, 9));
  b.put('metal', box(0.002, 0.07, 0.1), [0.0665, 0.08, -0.02]);
  b.flush(head, 'head');
  const light = part(head, 'light', [0.045, 0.178, 0.127]);
  b.bin('lamp', options.recording === false ? 'rubber' : 'fire', { ...SMALL, hardEdges: false, castShadow: false });
  b.put('lamp', new THREE.SphereGeometry(0.0085, 10, 8));
  b.flush(light, 'record');
  const sockets = { lens: socket(head, 'lens', [0, 0.12, 0.285]), eye: socket(head, 'eye', [-0.03, 0.222, -0.25], [0, Math.PI, 0]) };
  const rig = { legs, head, light };
  const meta = describe({ id: 'camera-tripod', title: 'Film camera on a tripod', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'film set, evidence, interview; lens looks to +Z; rig.head turns, rig.light.visible blinks the red lamp, recording: false = off', tags: ['camera', 'tripod', 'film', 'evidence', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ board with tools

/** Perforated board with hand tools, hangs on a wall: origin in the middle of its back, it looks to +Z. */
export function createPegboardTools(options: CommonOptions & { width?: number; height?: number } = {}): AssetInstance<{ board: THREE.Group; tools: THREE.Group }> {
  const { width: W = 1.7, height: H = 0.95 } = options;
  const kit = new ToonKit(withColors(options, { envPrimary: '#6D79A6', metal: '#39405A', wood: '#7A4B3C', envAccent: '#8E3B44', rubber: '#272A3A' }));
  const rng = createRng((options.seed ?? 1) + 7800);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('board', 'envPrimary', SMALL).bin('steel', 'metal', SMALL).bin('round', 'metal', { ...SMALL, hardEdges: false }).bin('wood', 'wood', SMALL).bin('grip', 'envAccent', { ...SMALL, hardEdges: false }).bin('dark', 'rubber', SMALL);
  const board = part(group, 'board');
  b.fill('board', plate(rect(-W / 2, -H / 2, W / 2, H / 2), 0.018));
  for (const s of [-1, 1]) {
    b.put('dark', box(W + 0.03, 0.026, 0.032), [0, s * (H / 2) - 0.013, 0.016]);
    b.put('dark', box(0.026, H, 0.032, { grain: 'y' }), [s * (W / 2), -H / 2, 0.016]);
  }
  const step = 0.085;
  for (let i = 1; i < W / step - 0.5; i++) for (let j = 1; j < H / step - 0.5; j++) b.ink(new THREE.CircleGeometry(0.0062, 6), [-W / 2 + i * step, -H / 2 + j * step, 0.0188]);
  b.flush(board, 'board');
  const tools = part(group, 'tools', [0, 0, 0.026]);
  const sway = (): number => (rng() - 0.5) * 0.09;
  const hook = (): void => b.put('round', tube([[0, 0, -0.012], [0, 0, 0.022], [0, 0.014, 0.026]], () => 0.0035, 6));
  // saw, hammer, spanners, screwdrivers, pliers, spirit level, coil of cable
  b.inside([-W * 0.33, H * 0.2, 0], [0, 0, sway()], () => {
    b.put('steel', plate([[-0.2, -0.03], [0.17, -0.055], [0.17, 0.055], [-0.2, 0.012]], 0.004));
    b.put('wood', plate(roundRect(0.13, 0.13, 0.03, 0.22, 0), 0.022, [roundRect(0.055, 0.065, 0.02, 0.225, 0)]), [0, 0, -0.008]);
    for (let i = 0; i < 16; i++) b.ink(stroke([[-0.18 + i * 0.021, -0.034 - i * 0.0014, 0.0046], [-0.175 + i * 0.021, -0.024 - i * 0.0014, 0.0046]], 0.003));
  });
  b.inside([-W * 0.04, H * 0.27, 0], [0, 0, sway()], () => { hook(); b.put('wood', box(0.026, 0.3, 0.02, { taper: 0.85, grain: 'y' }), [0, -0.31, 0.004]); b.put('steel', box(0.13, 0.036, 0.034, { taper: 0.94 }), [0.008, -0.026, 0.004]); b.put('steel', plate([[-0.06, 0], [-0.12, -0.028], [-0.112, -0.034], [-0.055, -0.026]], 0.016), [0, 0.008, -0.002]); });
  for (let i = 0; i < 5; i++) {
    const L = 0.2 - i * 0.024;
    b.inside([W * 0.09 + i * 0.062, H * 0.33, 0], [0, 0, sway() * 0.5], () => { hook(); b.put('steel', plate([[-0.0085, -L], [0.0085, -L], [0.0065, -0.02], [-0.0065, -0.02]], 0.006)); b.put('steel', plate(arc(0, 0.0, 0.019, -0.9, Math.PI + 0.9, 12).concat(arc(0, 0.004, 0.0095, Math.PI + 0.6, -0.6, 10)), 0.007)); b.put('steel', plate(arc(0, -L, 0.018, 0, Math.PI * 2 - 0.4, 14), 0.007, [arc(0, -L, 0.009, 0, Math.PI * 2 - 0.5, 8)])); });
  }
  for (let i = 0; i < 4; i++) b.inside([W * 0.08 + i * 0.07, -H * 0.12, 0.006], [0, 0, sway() * 0.4], () => { b.put('grip', drum(0.012, 0.0145, 0.085, 10), [0, -0.02, 0]); b.put('round', drum(0.0038, 0.0045, 0.115 - i * 0.012, 7), [0, -0.135 + i * 0.012, 0]); });
  b.inside([-W * 0.2, -H * 0.12, 0], [0, 0, sway()], () => { hook(); for (const s of [-1, 1]) { b.put('grip', tube([[s * 0.008, 0.0, 0.004], [s * 0.034, -0.07, 0.004], [s * 0.026, -0.155, 0.004]], () => 0.0085, 8)); b.put('steel', plate([[s * 0.002, 0], [s * 0.017, 0.0], [s * 0.011, 0.058], [s * 0.001, 0.066]], 0.01), [0, 0, 0]); } b.put('round', drum(0.0125, 0.0125, 0.014, 12), [0, 0, 0.002], [Math.PI / 2, 0, 0]); });
  b.inside([-W * 0.35, -H * 0.24, 0.004], [0, 0, sway() * 1.5], () => { for (let i = 0; i < 4; i++) b.put('dark', new THREE.TorusGeometry(0.085 - i * 0.004, 0.0085, 7, 30), [i * 0.004, i * 0.005, i * 0.006]); });
  b.put('grip', box(0.42, 0.045, 0.02, { wobble: 0.004, rng }), [W * 0.26, -H * 0.38, 0]);
  b.put('dark', box(0.04, 0.03, 0.022), [W * 0.26, -H * 0.38 + 0.008, 0.001]);
  b.flush(tools, 'tools');
  const rig = { board, tools };
  const meta = describe({ id: 'pegboard-tools', title: 'Board with hand tools', category: 'interior-props', zDepthZone: 'stage', groundContact: 'free', isTileable: false, use: 'wall of a garage, workshop, shed; origin = middle of its back, hang it on a wall at y 1.6; width, height in metres', tags: ['tools', 'wall', 'garage', 'workshop', 'prop'] }, group, rig);
  return { group, rig, meta };
}

// ------------------------------------------------------------------------------------------------ plastic sheet

export interface PlasticSheetAsset extends AssetInstance<{ sheet: THREE.Group; roll: THREE.Group }> {
  /** 0 = a roll at the back edge, 1 = spread out */
  unroll: (k: number) => void;
}

/** Big plastic sheet on the floor, taped at its edges, with creases. The roll opens from -Z to +Z. */
export function createPlasticSheet(options: CommonOptions & { width?: number; depth?: number; open?: number } = {}): PlasticSheetAsset {
  const { width: W = 2.8, depth: D = 3.2, open = 1 } = options;
  const kit = new ToonKit(withColors(options, { cloth: '#A8628F', cloudLight: '#D79BC0', metal: '#B9BFCE' }));
  const rng = createRng((options.seed ?? 1) + 7900);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('sheet', 'cloth', { ...SMALL, inkDepth: 0.01, castShadow: false }).bin('shine', 'cloudLight', { ...SMALL, castShadow: false, inkGroup: 'none' }).bin('tape', 'metal', { ...SMALL, castShadow: false }).bin('roll', 'cloth', { ...SMALL, hardEdges: false });
  const sheet = part(group, 'sheet', [0, 0, -D / 2]);
  const edge = (n: number, from: Vec3, to: Vec3, side: Vec3): Vec3[] => Array.from({ length: n }, (_, i): Vec3 => { const u = i / n; const o = (rng() - 0.5) * 0.05; return [mix(from[0], to[0], u) + side[0] * o, 0, mix(from[2], to[2], u) + side[2] * o]; });
  const line = [...edge(14, [-W / 2, 0, 0], [-W / 2, 0, D], [1, 0, 0]), ...edge(12, [-W / 2, 0, D], [W / 2, 0, D], [0, 0, 1]), ...edge(14, [W / 2, 0, D], [W / 2, 0, 0], [1, 0, 0]), ...edge(12, [W / 2, 0, 0], [-W / 2, 0, 0], [0, 0, 1])];
  b.put('sheet', plate(line.map(([x, , z]): [number, number] => [x, -z]).reverse(), 0.006), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  // creases: long thin ridges with a light flank
  for (let i = 0; i < 30; i++) {
    const [x, z, a, L] = [(rng() - 0.5) * W * 0.86, D * (0.06 + rng() * 0.88), rng() * Math.PI, 0.16 + rng() * 0.46];
    const [c, s] = [Math.cos(a) * L, Math.sin(a) * L];
    const at = (u: number, off: number): Vec3 => [Math.max(-W / 2 + 0.05, Math.min(W / 2 - 0.05, x + c * u - s * off * 0.12 + Math.sin(u * 5 + i) * 0.03)), 0.0068, Math.max(0.05, Math.min(D - 0.05, z + s * u + c * off * 0.12))];
    const n = 7;
    const points: Vec3[] = Array.from({ length: n + 1 }, (_, j) => at(j / n - 0.5, 0));
    b.ink(stroke(points, 0.0085));
    if (i % 2) {
      const wide = points.map((_, j): Vec3 => { const q = at(j / n - 0.5, 0.55 * Math.sin((Math.PI * j) / n)); return [q[0], 0.0066, q[2]]; });
      const triangles: number[] = [];
      for (let j = 0; j < n; j++) triangles.push(j, n + 1 + j, j + 1, j + 1, n + 1 + j, n + 2 + j, j, j + 1, n + 1 + j, j + 1, n + 2 + j, n + 1 + j);
      b.fill('shine', fromTriangles([...points.map((p): Vec3 => [p[0], 0.0066, p[2]]), ...wide], triangles));
    }
  }
  for (const [x, z, turn] of [[-W / 2, D * 0.12, 0.1], [-W / 2, D * 0.62, -0.08], [W / 2, D * 0.3, 0.06], [W / 2, D * 0.84, -0.1], [-W * 0.24, D, 1.5], [W * 0.27, D, 1.62], [0.1, 0, 1.55]]) b.put('tape', box(0.24, 0.0085, 0.055, { wobble: 0.006, rng: () => 0.5 }), [x, 0, z], [0, turn, 0]);
  b.flush(sheet, 'sheet', true);
  const roll = part(group, 'roll', [0, 0, -D / 2]);
  b.put('roll', drum(1, 1, W * 0.99, 20), [-W * 0.495, 0, 0], [0, 0, -Math.PI / 2]);
  b.flush(roll, 'roll');
  const rig = { sheet, roll };
  const asset = { group, rig } as unknown as PlasticSheetAsset;
  asset.unroll = (k: number): void => {
    const u = Math.min(1, Math.max(0, k));
    const r = 0.012 + 0.085 * Math.sqrt(1 - u);
    sheet.scale.z = Math.max(0.004, u);
    roll.visible = u < 0.995;
    roll.scale.set(1, r, r);
    roll.position.set(0, r, -D / 2 + D * u);
    roll.rotation.x = -(u * D) / 0.06;
  };
  asset.unroll(open);
  const meta = describe({ id: 'plastic-sheet', title: 'Plastic sheet on the floor', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'garage, painter, crime scene; asset.unroll(k): 0 = roll at the back edge, 1 = spread out; vfx-floor-scratches lies on top of it', tags: ['plastic', 'floor', 'sheet', 'garage', 'prop'] }, group, rig);
  asset.meta = meta;
  return asset;
}

// ------------------------------------------------------------------------------------------------ rolling door

export interface GarageShutterAsset extends AssetInstance<{ curtain: THREE.Group; bar: THREE.Group; spill: THREE.Group }> {
  /** 0 = shut, 1 = all the way up */
  lift: (k: number) => void;
}

/** Rolling metal door for an opening. Stands on y = 0, looks to +Z. lift(k) rolls it up into the box above the opening. */
export function createGarageShutter(options: CommonOptions & { width?: number; height?: number; open?: number; spill?: boolean } = {}): GarageShutterAsset {
  const { width: W = 2.9, height: H = 2.25, open = 0, spill: light = true } = options;
  const kit = new ToonKit(withColors(options, { metal: '#6C82B4', rubber: '#2B3046', lightRay: '#9CC4FF', envSecondary: '#4A5784' }));
  const rng = createRng((options.seed ?? 1) + 8000);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('frame', 'envSecondary', { ...SMALL, outline: 0.01 }).bin('dark', 'rubber', SMALL).bin('grip', 'metal', { ...SMALL, hardEdges: false });
  for (const s of [-1, 1]) b.put('frame', box(0.1, H + 0.02, 0.12, { grain: 'y', wobble: 0.004, rng }), [s * (W / 2 + 0.03), 0, 0]);
  b.put('frame', box(W + 0.24, 0.32, 0.36), [0, H, -0.06]);
  for (const s of [-1, 1]) b.ink(box(0.004, 0.3, 0.004), [s * (W / 2 - 0.4), H + 0.01, 0.121]);
  b.flush(group, 'frame');
  const step = 0.094;
  const count = Math.ceil(H / step) + 1;
  // one slat: a shallow bow with a lip, so that every one gets its own line and its own shadow side
  const bow: [number, number][] = [[0, 0], [0.012, 0.012], [0.02, 0.036], [0.018, 0.064], [0.006, 0.086], [0, step]];
  const slat = new THREE.ExtrudeGeometry(new THREE.Shape([...bow.map(([z, y]) => new THREE.Vector2(z, y)), new THREE.Vector2(-0.012, step), new THREE.Vector2(-0.012, 0)]), { depth: W, bevelEnabled: false });
  slat.deleteAttribute('uv');
  slat.applyMatrix4(placement([W / 2, 0, 0], [0, -Math.PI / 2, 0]));
  const curtain = part(group, 'curtain');
  const mesh = kit.instances(slat, 'metal', 'slats', Array.from({ length: count }, () => new THREE.Matrix4()), { ...SMALL, outline: 0.006, hardEdges: true, castShadow: true });
  mesh.frustumCulled = false;
  curtain.add(mesh);
  const bar = part(group, 'bar');
  b.put('dark', box(W, 0.06, 0.05, { wobble: 0.003, rng }), [0, 0, 0]);
  b.put('grip', tube([[-0.1, 0.03, 0.025], [-0.1, 0.03, 0.06], [0.1, 0.03, 0.06], [0.1, 0.03, 0.025]], () => 0.008, 8));
  b.flush(bar, 'bar');
  // light that comes in under the door
  const spill = part(group, 'spill');
  if (light) {
    const reach = 1.9;
    const flat = new THREE.PlaneGeometry(1, 1, 24, 14).toNonIndexed();
    const position = flat.getAttribute('position');
    for (let i = 0; i < position.count; i++) { const [u, v] = [position.getX(i), position.getY(i) + 0.5]; position.setXYZ(i, u * (W + v * 0.7), 0.012, 0.04 + v * reach); }
    strengths(flat, (x, _y, z) => { const v = (z - 0.04) / reach; return 0.75 * Math.pow(Math.max(0, 1 - v), 1.8) * Math.min(1, Math.max(0, (W / 2 + v * 0.35 - Math.abs(x)) / 0.3)); });
    spill.add(kit.light(flat, 'lightRay', 'spillLight', 0));
  }
  const rig = { curtain, bar, spill };
  const asset = { group, rig } as unknown as GarageShutterAsset;
  const matrix = new THREE.Matrix4();
  asset.lift = (k: number): void => {
    const up = Math.min(1, Math.max(0, k)) * (H - 0.04);
    bar.position.y = up;
    for (let i = 0; i < count; i++) {
      const y = 0.05 + i * step + up;
      const show = y < H + 0.06;
      mesh.setMatrixAt(i, show ? matrix.makeTranslation(0, y, 0) : matrix.makeScale(1e-4, 1e-4, 1e-4).setPosition(0, H + 0.1, -0.05));
    }
    mesh.instanceMatrix.needsUpdate = true;
    spill.visible = up > 0.01;
    spill.scale.z = Math.min(1.7, 0.35 + up * 2.2);
  };
  asset.lift(0);
  spill.visible = false;
  const meta = describe({ id: 'garage-shutter', title: 'Rolling door of a garage', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'fits the opening `shutter` of room-modern (garage) and building-garage-front; asset.lift(k): 0 shut, 0.12 a gap to crawl through, 1 open; light falls in on the side of +Z; colors.lightRay = colour of that light', tags: ['door', 'shutter', 'garage', 'gate', 'prop'] }, group, rig);
  asset.lift(open);
  asset.meta = meta;
  asset.sockets = { gap: socket(bar, 'gap', [0, 0, 0]), grip: socket(bar, 'gripPoint', [0, 0.03, 0.06]) };
  return asset;
}
