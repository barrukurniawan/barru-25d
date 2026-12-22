import * as THREE from 'three';
import { beam, box, Builder, grain, pad, part, plate, socket, turned } from '../../core/build';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

/** Height of every seat: the movement `sit-chair` sits at exactly this height. */
export const SEAT_HEIGHT = 0.46;

export interface ChairOptions extends CommonOptions {
  /** chair with a back, three-legged stool, or a bench for two or three */
  kind?: 'chair' | 'stool' | 'bench';
  /** length of the bench in metres */
  length?: number;
  /** thin pillow on the chair */
  cushion?: boolean;
}

type ChairRig = { seat: THREE.Group };

/** Plain wooden seat. `sockets.seatAnchor` lies on the seat and looks to +Z, where the knees go. */
export function createFurnitureChairWooden(options: ChairOptions = {}): AssetInstance<ChairRig> {
  const { kind = 'chair', length = 1.4 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.015, outline: 0.006 };
  b.bin('boards', 'wood', small).bin('legs', 'woodAlt', { ...small, hardEdges: false }).bin('frame', 'woodAlt', small).bin('cushion', 'envAccent', { ...small, hardEdges: false });
  const seat = part(group, 'seat');
  const H = SEAT_HEIGHT;
  const leg = (from: Vec3, to: Vec3, r0: number, r1: number): void => b.put('legs', tube([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], to], (u) => r0 + (r1 - r0) * u, 10));

  if (kind === 'stool') {
    b.put('boards', turned([[0, 0], [0.15, 0], [0.175, 0.012], [0.178, 0.034], [0.168, 0.045], [0, 0.041]], 30), [0, H - 0.045, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 3;
      leg([Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19], [Math.sin(a) * 0.1, H - 0.03, Math.cos(a) * 0.1], 0.017, 0.023);
      const c = a + (Math.PI * 2) / 3;
      leg([Math.sin(a) * 0.162, 0.15, Math.cos(a) * 0.162], [Math.sin(c) * 0.162, 0.15, Math.cos(c) * 0.162], 0.011, 0.011);
    }
  }

  if (kind === 'bench') {
    for (const z of [-0.082, 0.082]) b.put('boards', box(length, 0.045, 0.155, { wobble: 0.012, rng }), [0, H - 0.0475, z]);
    for (const x of [-length / 2 + 0.17, length / 2 - 0.17]) {
      const outline: [number, number][] = [[-0.16, 0], [-0.075, 0], [-0.05, 0.075], [0.05, 0.075], [0.075, 0], [0.16, 0], [0.13, H - 0.05], [-0.13, H - 0.05]];
      b.put('frame', grain(plate(outline, 0.04), 'y'), [x - 0.02, 0, 0], [0, Math.PI / 2, 0]);
    }
    b.put('frame', beam([-length / 2 + 0.12, 0.2, 0], [length / 2 - 0.12, 0.2, 0], 0.065, 0.03));
  }

  if (kind === 'chair') {
    const [w, d] = [0.44, 0.42];
    for (let i = 0; i < 4; i++) b.put('boards', box(w / 4 - 0.003, 0.03, d, { grain: 'z', taperZ: 0.99 }), [((i + 0.5) / 4 - 0.5) * w, H - 0.03, 0]);
    const [x, z] = [w / 2 - 0.03, d / 2 - 0.03];
    for (const s of [-1, 1]) {
      b.put('frame', box(0.034, H - 0.03, 0.036, { taper: 1.25, grain: 'y' }), [s * x, 0, z]);
      b.put('frame', beam([s * (x + 0.004), 0, -z - 0.025], [s * x, H, -z], 0.036, 0.036, { face: [1, 0, 0] }));
      b.put('frame', beam([s * x, H - 0.01, -z], [s * (x - 0.012), 0.98, -z - 0.1], 0.036, 0.036, { face: [1, 0, 0] }));
      b.put('frame', beam([s * x, 0.17, -z], [s * x, 0.17, z], 0.028, 0.02, { face: [1, 0, 0] }));
      b.put('frame', beam([s * x, H - 0.055, -z], [s * x, H - 0.055, z], 0.05, 0.02, { face: [1, 0, 0] }));
    }
    b.put('frame', beam([-x, H - 0.055, z], [x, H - 0.055, z], 0.05, 0.02));
    b.put('frame', beam([-x, 0.21, 0], [x, 0.21, 0], 0.028, 0.02));
    // slats of the back follow the lean of the posts
    const back = (y: number): number => -z - ((y - H) / (0.98 - H)) * 0.1;
    for (const [y, high] of [[0.6, 0.05], [0.74, 0.05]]) b.put('boards', box(x * 2, high, 0.018, { wobble: 0.004, rng }), [0, y, back(y + high / 2)], [-0.19, 0, 0]);
    const crest: [number, number][] = [[-x - 0.03, 0.01], [x + 0.03, 0.01], [x + 0.035, 0.07], [x * 0.55, 0.095], [0, 0.115], [-x * 0.55, 0.095], [-x - 0.035, 0.07]];
    b.put('boards', grain(plate(crest, 0.024), 'x'), [0, 0.87, back(0.9) - 0.012], [-0.19, 0, 0]);
    if (options.cushion) b.fill('cushion', pad(0.4, 0.06, 0.38), [0, H + 0.012, 0.005]);
  }
  b.flush(seat, '', true);

  const sockets: Record<string, THREE.Object3D> = { seatAnchor: socket(seat, 'seatAnchor', [0, H, kind === 'chair' ? -0.03 : 0]) };
  if (kind === 'bench') {
    sockets.seatLeft = socket(seat, 'seatLeft', [-length * 0.27, H, 0]);
    sockets.seatRight = socket(seat, 'seatRight', [length * 0.27, H, 0]);
  }
  const rig = { seat };
  const meta = describe(
    {
      id: 'furniture-chair-wooden',
      title: 'Wooden chair, stool, bench',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "seat 0.46 m high, front to +Z; kind: chair, stool, bench; a character sits with Motion.play(man, 'sit-chair', t, Motion.seat(chair)); rotate rig.seat to knock it over",
      tags: ['chair', 'stool', 'bench', 'seat', 'interior', 'furniture'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}

export interface ThroneOptions extends CommonOptions {
  /** false = without the step, seat at 0.46 m */
  step?: boolean;
}

type ThroneRig = { seat: THREE.Group; crest: THREE.Group };

/** Throne with a high pointed back, gold frame, red upholstery and a step for the feet. */
export function createFurnitureThroneOrnate(options: ThroneOptions = {}): AssetInstance<ThroneRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.02, outline: 0.009 };
  const round = { ...small, hardEdges: false };
  b.bin('stone', 'stone', small).bin('body', 'woodAlt', small).bin('gold', 'gold', { ...small, paint: 'plain' }).bin('goldRound', 'gold', { ...round, paint: 'plain' }).bin('velvet', 'envAccent', round).bin('buttons', 'gold', { ...round, paint: 'plain', outline: 0.004 }).bin('gem', 'waterLight', { ...small, paint: 'plain', outline: 0.004 }).bin('carpet', 'envAccent', small);
  const lift = options.step === false ? 0 : 0.16;
  const seat = part(group, 'seat');
  const [w, d] = [0.78, 0.66];
  if (lift) {
    b.put('stone', box(1.36, lift, 1.5, { wobble: 0.012, rng }), [0, 0, 0.22]);
    for (const x of [-0.5, 0, 0.5]) b.put('stone', box(0.49, lift * 0.55, 0.3, { wobble: 0.012, rng }), [x, 0, 1.1]);
    b.put('carpet', box(0.62, 0.012, 0.92), [0, lift, 0.5]);
    b.put('gold', box(0.62, 0.014, 0.035), [0, lift, 0.93]);
  }
  const H = lift + SEAT_HEIGHT;

  // box of the seat with panels
  b.put('body', box(w, SEAT_HEIGHT - 0.1, d, { grain: 'y' }), [0, lift, 0]);
  b.put('gold', box(w + 0.07, 0.055, d + 0.07), [0, lift, 0]);
  b.put('gold', box(w + 0.05, 0.05, d + 0.05), [0, H - 0.13, 0]);
  for (const x of [-0.2, 0.2]) {
    b.put('gold', plate([[-0.15, 0], [0.15, 0], [0.15, 0.2], [-0.15, 0.2]], 0.014, [[[-0.12, 0.03], [0.12, 0.03], [0.12, 0.17], [-0.12, 0.17]]]), [x, lift + 0.085, d / 2]);
    b.put('gem', new THREE.OctahedronGeometry(0.035), [x, lift + 0.185, d / 2 + 0.006]);
  }
  b.fill('velvet', pad(w - 0.03, 0.16, d + 0.03), [0, H - 0.075, 0.012]);

  // back: gold frame with a pointed head, velvet inside
  const outline = (inset: number): [number, number][] => {
    const [a, top] = [w / 2 + 0.02 - inset, 1.52 - inset * 1.5];
    return [[-a, inset], [a, inset], [a + 0.03, 1.0], [a * 0.72, 1.16], [a * 0.5, 1.34], [0, top], [-a * 0.5, 1.34], [-a * 0.72, 1.16], [-a - 0.03, 1.0]];
  };
  const lean = -0.07;
  b.inside([0, H - 0.1, -d / 2 + 0.03], [lean, 0, 0], () => {
    b.put('body', grain(plate(outline(0.03), 0.05), 'y'), [0, 0, -0.06]);
    b.put('gold', plate(outline(0), 0.075, [outline(0.085)]), [0, 0, -0.045]);
    b.fill('velvet', plate(outline(0.08), 0.045), [0, 0, -0.03]);
    for (let row = 0; row < 5; row++) {
      const count = row % 2 ? 2 : 3;
      for (let i = 0; i < count; i++) b.put('buttons', new THREE.SphereGeometry(0.014, 8, 6), [(i - (count - 1) / 2) * 0.19, 0.26 + row * 0.18, 0.018]);
    }
    for (let row = 0; row < 4; row++) {
      for (const s of [-1, 1]) b.ink(tube([[s * 0.19 * (row % 2 ? 0.5 : 1), 0.26 + row * 0.18, 0.0155], [s * 0.19 * (row % 2 ? 1 : 0.5), 0.44 + row * 0.18, 0.0155]], () => 0.003, 4));
    }
    // posts with balls
    for (const s of [-1, 1]) {
      b.put('goldRound', turned([[0.045, 0], [0.034, 0.1], [0.034, 0.5], [0.044, 0.55], [0.03, 0.6], [0.032, 1.02], [0.05, 1.06], [0.02, 1.09], [0.052, 1.14], [0.056, 1.18], [0.034, 1.225], [0.006, 1.29]], 12), [s * (w / 2 + 0.06), 0, 0]);
    }
  });

  // arms: post, curved rest, ball in front
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + 0.02);
    b.put('goldRound', turned([[0.045, 0], [0.028, 0.05], [0.042, 0.12], [0.03, 0.2], [0.04, 0.27]], 12), [x, H - 0.1, d / 2 - 0.05]);
    b.put('body', beam([x, H + 0.19, -d / 2 + 0.02], [x, H + 0.175, d / 2 - 0.02], 0.055, 0.09, { face: [1, 0, 0] }));
    b.fill('velvet', pad(0.082, 0.05, d - 0.16, 6), [x, H + 0.214, -0.02]);
    b.put('goldRound', new THREE.SphereGeometry(0.062, 14, 10), [x, H + 0.185, d / 2 + 0.015]);
    b.put('gold', new THREE.OctahedronGeometry(0.03), [x, H + 0.185, d / 2 + 0.075]);
  }
  b.flush(seat, '', true);

  // crest: sun with rays on the tip of the back
  const crest = part(seat, 'crest', [0, H - 0.1 + 1.5 * Math.cos(lean), -d / 2 + 0.03 + 1.5 * Math.sin(lean)]);
  const star: [number, number][] = Array.from({ length: 24 }, (_, i): [number, number] => {
    const r = i % 2 ? 0.105 : i % 4 ? 0.165 : 0.21;
    return [Math.sin((i / 24) * Math.PI * 2) * r, Math.cos((i / 24) * Math.PI * 2) * r + 0.13];
  }).reverse();
  b.put('gold', plate(star, 0.035), [0, 0, -0.02]);
  b.put('goldRound', new THREE.SphereGeometry(0.085, 16, 12).scale(1, 1, 0.55), [0, 0.13, 0.015]);
  b.put('gem', new THREE.OctahedronGeometry(0.045), [0, 0.13, 0.055]);
  b.flush(crest, 'crest');

  const sockets = { seatAnchor: socket(seat, 'seatAnchor', [0, H, -0.02]), feet: socket(seat, 'feet', [0, lift, d / 2 + 0.1]), crown: socket(crest, 'crownSocket', [0, 0.36, 0]) };
  const rig = { seat, crest };
  const meta = describe(
    {
      id: 'furniture-throne-ornate',
      title: 'Ornate throne',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "king, judge, villain, empty throne; Motion.play(man, 'sit-chair', t, Motion.seat(throne)) puts the feet on the step (sockets.feet)",
      tags: ['throne', 'king', 'palace', 'power', 'seat', 'furniture'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}
