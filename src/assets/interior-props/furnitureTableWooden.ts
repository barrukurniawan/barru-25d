import * as THREE from 'three';
import { arc, beam, box, Builder, grain, part, plate, socket, strip, turned } from '../../core/build';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, AssetRig, CommonOptions } from '../../core/types';

export interface TableOptions extends CommonOptions {
  /** farm = long table on four legs, round = one turned foot, desk = writing desk with drawers */
  shape?: 'farm' | 'round' | 'desk';
  /** metres along X */
  width?: number;
  /** metres along Z */
  depth?: number;
  /** height of the table top */
  height?: number;
  /** cloth runner over the top */
  runner?: boolean;
  /** desk only: 0 = shut, 1 = the middle drawer stands open */
  drawerOpen?: number;
}

/** Wooden table with a top of single boards. `sockets.surfaceTop` is the middle of the top, `rig.drawer` exists on the desk. */
export function createFurnitureTableWooden(options: TableOptions = {}): AssetInstance<AssetRig> {
  const { shape = 'farm' } = options;
  const width = options.width ?? { farm: 1.7, round: 1.1, desk: 1.45 }[shape];
  const depth = options.depth ?? { farm: 0.85, round: 1.1, desk: 0.72 }[shape];
  const height = options.height ?? 0.75;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.02, outline: 0.007 };
  b.bin('boards', 'wood', small).bin('frame', 'woodAlt', small).bin('front', 'wood', small).bin('inside', 'mortar', { ...small, paint: 'wood' }).bin('knobs', 'gold', { ...small, hardEdges: false, paint: 'plain' }).bin('runner', 'envAccent', { ...small, hardEdges: false }).bin('runnerEdge', 'cloth', { ...small, hardEdges: false });
  const thick = shape === 'desk' ? 0.045 : 0.055;
  const under = height - thick;
  const rig: AssetRig = {};
  const top = part(group, 'top');
  rig.top = top;

  // top: boards along X, their ends are not quite in line
  const boards = shape === 'round' ? 7 : Math.max(4, Math.round(depth / 0.17));
  const edge = (z: number): number => (shape === 'round' ? Math.sqrt(Math.max(0, 1 - ((z * 2) / depth) ** 2)) * (width / 2) : width / 2);
  for (let i = 0; i < boards; i++) {
    const [z0, z1] = [((i / boards) - 0.5) * depth + 0.002, ((i + 1) / boards - 0.5) * depth - 0.002];
    const off = shape === 'farm' ? () => (rng() - 0.5) * 0.03 : () => 0;
    const [l, r] = [off(), off()];
    const steps = shape === 'round' ? 6 : 1;
    const outline: [number, number][] = [];
    for (let k = 0; k <= steps; k++) outline.push([edge(z0 + ((z1 - z0) * k) / steps) + r, z0 + ((z1 - z0) * k) / steps]);
    for (let k = steps; k >= 0; k--) outline.push([-edge(z0 + ((z1 - z0) * k) / steps) + l, z0 + ((z1 - z0) * k) / steps]);
    // plate lies in XY, turn it down onto the frame: y becomes z
    const board = plate(outline.map(([x, z]) => [x, -z] as [number, number]).reverse(), thick).rotateX(-Math.PI / 2);
    b.put('boards', grain(board, 'x'), [0, under, 0]);
  }

  if (shape === 'round') {
    b.put('frame', turned([[0.3, 0], [0.3, 0.05], [0.13, 0.085], [0.075, 0.16], [0.115, 0.26], [0.13, 0.33], [0.085, 0.43], [0.06, 0.52], [0.11, 0.6], [0.24, under - 0.02], [0.24, under]], 30), [0, 0.045, 0], [0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      b.put('frame', beam([0, 0.055, 0], [Math.sin(a) * 0.4, 0.045, Math.cos(a) * 0.4], 0.09, 0.09, { face: [0, 1, 0] }));
    }
    b.put('frame', box(0.7, 0.04, 0.08), [0, under - 0.04, 0]);
  }

  if (shape === 'farm') {
    const [lx, lz] = [width / 2 - 0.13, depth / 2 - 0.1];
    for (const x of [-lx, lx]) for (const z of [-lz, lz]) b.put('frame', box(0.075, under, 0.075, { taper: 1.35, grain: 'y', wobble: 0.008, rng }), [x, 0, z]);
    for (const z of [-lz, lz]) b.put('frame', beam([-lx, under - 0.06, z], [lx, under - 0.06, z], 0.11, 0.035, { wobble: 0.006, rng }));
    for (const x of [-lx, lx]) {
      b.put('frame', beam([x, under - 0.06, -lz], [x, under - 0.06, lz], 0.11, 0.035, { face: [1, 0, 0] }));
      b.put('frame', beam([x, 0.14, -lz], [x, 0.14, lz], 0.06, 0.04, { face: [1, 0, 0] }));
    }
    b.put('frame', beam([-lx - 0.05, 0.145, 0], [lx + 0.05, 0.145, 0], 0.06, 0.045));
  }

  if (shape === 'desk') {
    const side = 0.4;
    const deep = depth - 0.08;
    for (const s of [-1, 1]) {
      const x = s * (width / 2 - 0.04 - side / 2);
      b.put('frame', box(side, under - 0.06, deep, { grain: 'y' }), [x, 0.06, -0.01]);
      b.put('frame', box(side + 0.03, 0.07, deep + 0.03), [x, 0, -0.01]);
      for (let i = 0; i < 3; i++) {
        const h = (under - 0.13) / 3;
        b.put('front', box(side - 0.05, h - 0.025, 0.02), [x, 0.09 + i * h, deep / 2 - 0.01]);
        b.put('knobs', new THREE.SphereGeometry(0.017, 9, 7), [x, 0.09 + (i + 0.45) * h, deep / 2 + 0.024]);
      }
    }
    const gap = width - 0.08 - side * 2;
    b.put('frame', box(gap, 0.32, 0.025, { grain: 'x' }), [0, under - 0.32, -deep / 2 + 0.02]);
    for (const y of [under - 0.14, under - 0.012]) b.put('frame', box(gap, 0.012, deep - 0.03), [0, y, -0.01]);
    // open space behind the middle drawer
    b.fill('inside', box(gap - 0.01, 0.112, 0.01), [0, under - 0.127, -deep / 2 + 0.045]);
    const drawer = part(top, 'drawer', [0, under - 0.126, deep / 2 - 0.012 + (options.drawerOpen ?? 0) * 0.34]);
    rig.drawer = drawer;
    b.flush(top);
    b.put('front', box(gap - 0.012, 0.11, 0.022), [0, 0, 0]);
    b.put('knobs', new THREE.SphereGeometry(0.018, 9, 7), [0, 0.055, 0.026]);
    b.put('front', box(gap - 0.04, 0.008, 0.46), [0, 0.006, -0.235]);
    for (const s of [-1, 1]) b.put('front', box(0.01, 0.075, 0.46, { grain: 'z' }), [s * (gap / 2 - 0.024), 0.012, -0.235]);
    b.put('front', box(gap - 0.04, 0.075, 0.01), [0, 0.012, -0.46]);
    b.flush(drawer, 'drawer');
  }

  if (options.runner) {
    const [w, hang] = [depth * 0.42, 0.24];
    const reach = width / 2 + 0.012;
    const profile: [number, number][] = [[-reach - 0.02, height - hang], [-reach - 0.012, height - hang * 0.5], ...arc(-reach + 0.012, height - 0.012, 0.022, Math.PI, Math.PI / 2, 4), ...arc(reach - 0.012, height - 0.012, 0.022, Math.PI / 2, 0, 4), [reach + 0.012, height - hang * 0.5], [reach + 0.02, height - hang]];
    const wave = ([x, y, z]: Vec3): Vec3 => [x + Math.sign(x) * Math.max(0, height - y - 0.03) * Math.sin(z * 26) * 0.05, y, z];
    b.fill('runner', strip(profile, w, 0.005, 14, wave));
    for (const s of [-1, 1]) b.fill('runnerEdge', strip(profile.map(([x, y]) => [x * 1.0008, y + 0.001] as [number, number]), 0.022, 0.0065, 1), [0, 0, s * (w / 2 - 0.035)]);
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) b.put('runnerEdge', tube([[0, 0, 0], [0.004 * s, -0.022, 0.003], [0, -0.05, (rng() - 0.5) * 0.012]], (u) => 0.0065 * (0.6 + u * 0.7), 5), [s * (reach + 0.022), height - hang + 0.004, ((i + 0.5) / 15 - 0.5) * w]);
  }
  b.flush(top);

  const sockets: Record<string, THREE.Object3D> = {
    surfaceTop: socket(group, 'surfaceTop', [0, height, 0]),
    seatFront: socket(group, 'seatFront', [0, 0, depth / 2 + 0.38], [0, Math.PI, 0]),
    seatBack: socket(group, 'seatBack', [0, 0, -depth / 2 - 0.38]),
  };
  if (rig.drawer) sockets.drawer = socket(rig.drawer, 'drawerSocket', [0, 0.02, -0.2]);
  const meta = describe(
    {
      id: 'furniture-table-wooden',
      title: 'Wooden table',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'eating, planning, writing a letter; shape: farm, round, desk (rig.drawer slides along +Z); put things on sockets.surfaceTop, a chair on sockets.seatFront or seatBack',
      tags: ['table', 'desk', 'wood', 'interior', 'furniture'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}
