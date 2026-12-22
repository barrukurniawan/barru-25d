import * as THREE from 'three';
import { box, Builder, drawnStones, ivy, lantern, placement, plate, stone } from '../../core/build';
import { createRng, lumpGeometry, mix, pressToGround, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface BridgeOptions extends CommonOptions {
  /** metres from ramp to ramp */
  length?: number;
  /** highest point of the walking surface, metres above the ground */
  rise?: number;
  /** lamps on the end pillars */
  lamps?: boolean;
}

type BridgeRig = { parapetFront: THREE.Group; parapetBack: THREE.Group; lamps: THREE.Group };

const WIDTH = 3.4;

/** Height of the walking surface at x, so that a figure can cross: y = bridgeDeckHeight(x). */
export function bridgeDeckHeight(x: number, options: BridgeOptions = {}): number {
  const { length = 13, rise = 2.15 } = options;
  const u = Math.min(1, Math.abs(x) / (length / 2));
  return rise * Math.cos((u * Math.PI) / 2) ** 2;
}

/** Humpback bridge with one arch. It runs along X; the water flows under it along Z. */
export function createBridgeStoneArch(options: BridgeOptions = {}): AssetInstance<BridgeRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2600);
  const group = new THREE.Group();
  const { length = 13, rise = 2.15, lamps = true } = options;
  const deck = (x: number): number => bridgeDeckHeight(x, options);
  const slope = (x: number): number => Math.atan2(deck(x + 0.02) - deck(x - 0.02), 0.04);
  const b = new Builder(kit, rng);
  b.bin('body', 'stone', { outline: 0.02 })
    .bin('road', 'mortar', { paint: 'stone' })
    .bin('stones', 'stone')
    .bin('stonesDark', 'stoneAlt')
    .bin('caps', 'stoneAlt')
    .bin('iron', 'metal', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('leaves', 'foliage', { hardEdges: false })
    .bin('leavesDark', 'foliageDark', { hardEdges: false })
    .bin('moss', 'moss', { paint: 'leaf', hardEdges: false })
    .bin('rocks', 'rock', { hardEdges: false });
  const bins = ['stones', 'stonesDark'];

  // body: outline of the hump with the arch cut out
  const span = length * 0.42;
  const crown = rise - 0.52;
  const arch = (u: number): [number, number] => [Math.cos(u * Math.PI) * (span / 2), Math.pow(Math.sin(u * Math.PI), 0.86) * crown];
  const outline: [number, number][] = [[-length / 2, 0]];
  for (let i = 0; i <= 18; i++) outline.push(arch(1 - i / 18));
  outline.push([length / 2, 0]);
  for (let i = 1; i < 40; i++) {
    const x = mix(length / 2, -length / 2, i / 40);
    outline.push([x, deck(x) - 0.03]);
  }
  b.fill('body', plate(outline, WIDTH), [0, 0, -WIDTH / 2]);

  // ring stones and scattered wall stones on both faces
  for (const side of [1, -1]) {
    b.inside([0, 0, side * (WIDTH / 2)], side > 0 ? 0 : Math.PI, () => {
      const count = 17;
      for (let i = 0; i < count; i++) {
        const [x, y] = arch((i + 0.5) / count);
        const [x2, y2] = arch((i + 0.6) / count);
        const a = Math.atan2(y2 - y, x2 - x) + Math.PI;
        const key = i === (count - 1) / 2;
        b.set(key ? 'caps' : bins[i % 2], stone((Math.PI * span * 0.5 * 1.02) / count, key ? 0.62 : 0.46, key ? 0.19 : 0.13, rng), placement([x - Math.sin(a) * 0.2, y + Math.cos(a) * 0.2, -0.03], [0, 0, a]));
      }
      drawnStones(b, bins, length - 0.7, rise, 0.27, 0.75, (x, y) => {
        const u = Math.min(1, Math.abs(x) / (span / 2 + 0.44));
        const inside = Math.abs(x) < span / 2 + 0.5 && y < Math.pow(Math.max(0, 1 - u * u), 0.46) * (crown + 0.42) + 0.12;
        return inside || y > deck(x) - 0.2 || y > deck(x - 0.25) - 0.16 || y > deck(x + 0.25) - 0.16 ? null : placement([x, y, -0.02]);
      }, 0.07);
    });
  }

  // paving that follows the hump
  const rows = Math.round(length / 0.42);
  for (let i = 0; i < rows; i++) {
    const x = mix(-length / 2 + 0.2, length / 2 - 0.2, (i + 0.5) / rows);
    const lengths = Array.from({ length: 5 + (i % 2) }, (_, k) => (i % 2 && (k === 0 || k === 5) ? 0.5 : 1) * (0.85 + rng() * 0.3));
    const total = lengths.reduce((sum, value) => sum + value, 0);
    let z = -WIDTH / 2 + 0.32;
    for (const value of lengths) {
      const w = (value / total) * (WIDTH - 0.64);
      const slab = stone(0.4, w - 0.03, 0.05, rng).rotateX(-Math.PI / 2);
      b.put(bins[rng() < 0.7 ? 0 : 1], slab, [x, deck(x) - 0.035, z + w / 2], [0, 0, slope(x)]);
      z += w;
    }
  }
  const roadLine: [number, number][] = [];
  for (let i = 0; i <= 40; i++) roadLine.push([mix(length / 2, -length / 2, i / 40), Math.max(0.004, deck(mix(length / 2, -length / 2, i / 40)) - 0.012)]);
  const under = roadLine.map(([x, y]) => [x, Math.max(0, y - 0.16)] as [number, number]).reverse();
  b.fill('road', plate([...under, ...roadLine], WIDTH - 0.5).translate(0, 0, -(WIDTH - 0.5) / 2));

  // pillars at the four corners
  const ends: [number, number][] = [[-length / 2 + 0.35, 1], [length / 2 - 0.35, 1], [-length / 2 + 0.35, -1], [length / 2 - 0.35, -1]];
  const PILLAR = 1.35;
  for (const [x, side] of ends) {
    b.inside([x, 0, side * (WIDTH / 2 - 0.18)], 0, () => {
      b.fill('road', box(0.54, PILLAR, 0.54));
      for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        b.inside([0, 0, 0], turn, () => {
          for (let k = 0; k < 5; k++) {
            const split = k % 2 ? 0.36 : 0.62;
            for (const [u, w] of [[(split - 1) / 2, split], [split / 2, 1 - split]]) b.put(bins[rng() < 0.6 ? 0 : 1], stone(w * 0.58 - 0.02, PILLAR / 5 - 0.02, 0.06, rng), [u * 0.58, ((k + 0.5) * PILLAR) / 5, 0.25]);
          }
        });
      }
      b.put('caps', box(0.82, 0.16, 0.82, { wobble: 0.03, rng }), [0, PILLAR, 0]);
      b.put('caps', box(0.62, 0.22, 0.62, { taper: 0.35 }), [0, PILLAR + 0.16, 0]);
    });
  }

  // boulders and plants at the foot
  for (const [x, z, s] of [[-span / 2 - 0.35, 1.9, 0.42], [span / 2 + 0.45, 1.95, 0.5], [-span / 2 - 1.1, 2.05, 0.3], [span / 2 + 0.2, -1.95, 0.45], [-span / 2 - 0.3, -1.9, 0.4]]) {
    b.put('rocks', pressToGround(lumpGeometry({ center: [0, s * 0.3, 0], radius: [s, s * 0.75, s * 0.8] }, { detail: 3, bumps: 7, bumpHeight: 0.2, seed: Math.floor(rng() * 99) })), [x, 0, z]);
  }
  const wall = WIDTH / 2 + 0.07;
  ivy(b, ['leaves', 'leavesDark'], [[span / 2 + 1.7, 0.05, wall], [span / 2 + 1.2, 0.7, wall], [span / 2 + 0.7, 1.2, wall], [span / 2 + 0.2, 1.9, wall + 0.1]], [0, 0, 1], 0.42, 110);
  for (let i = 0; i < 7; i++) {
    const x = mix(-length * 0.4, length * 0.4, (i + rng() * 0.6) / 7);
    if (Math.abs(x) > span / 2 + 0.5) b.put('moss', lumpGeometry({ center: [0, 0, 0], radius: [0.24, 0.12, 0.06] }, { detail: 3, bumps: 12, bumpHeight: 0.3, seed: i + 2 }), [x, deck(x) * 0.5, wall - 0.02]);
  }
  b.flush(group, '', true);

  // parapets: own groups, so that a low camera can look over the front one
  const parapet = (name: 'parapetFront' | 'parapetBack', side: number): THREE.Group => {
    const holder = new THREE.Group();
    holder.name = name;
    const from = -length / 2 + 0.64;
    const at = (x: number, draw: () => void): void => b.inside([x, deck(x) - 0.06, side * (WIDTH / 2 - 0.18)], [0, 0, slope(x)], draw);
    const core = 26;
    for (let i = 0; i < core; i++) at(from + ((i + 0.5) / core) * -from * 2, () => b.fill('road', box((-from * 2.1) / core, 0.66, 0.26)));
    for (const face of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        const lengths = Array.from({ length: 19 + (k % 2) }, (_, i) => (k % 2 && (i === 0 || i === 19) ? 0.5 : 1) * (0.75 + rng() * 0.5));
        const scale = (-from * 2) / lengths.reduce((sum, value) => sum + value, 0);
        let x = from;
        for (const value of lengths) {
          const w = value * scale;
          at(x + w / 2, () => b.put(bins[rng() < 0.62 ? 0 : 1], stone(w - 0.025, 0.2, 0.06, rng), [0, 0.12 + k * 0.215, face * 0.11], [0, face > 0 ? 0 : Math.PI, 0]));
          x += w;
        }
      }
    }
    const caps = 15;
    for (let i = 0; i < caps; i++) at(from + ((i + 0.5) / caps) * -from * 2, () => b.put('caps', box((-from * 2.02) / caps - 0.012, 0.12, 0.46, { wobble: 0.025, rng }), [0, 0.65, 0]));
    b.flush(holder, name, true);
    group.add(holder);
    return holder;
  };
  const parapetFront = parapet('parapetFront', 1);
  const parapetBack = parapet('parapetBack', -1);

  const lampGroup = new THREE.Group();
  lampGroup.name = 'lamps';
  const swinging: THREE.Group[] = [];
  if (lamps) {
    ends.forEach(([x, side], i) => {
      const inward = x < 0 ? 1 : -1;
      b.inside([x, PILLAR + 0.36, side * (WIDTH / 2 - 0.18)], 0, () => {
        b.put('iron', box(0.055, 0.86, 0.055), [0, 0, 0]);
        b.put('iron', box(0.42, 0.045, 0.045), [inward * 0.17, 0.8, 0]);
        b.put('iron', box(0.24, 0.035, 0.035), [inward * 0.1, 0.62, 0], [0, 0, inward * 0.85]);
      });
      b.flush(lampGroup, `lampPost${i}`);
      const lamp = new THREE.Group();
      lamp.name = `lamp${i}`;
      lantern(b, 0.44, { iron: 'iron', glow: 'glow' });
      b.flush(lamp, `lamp${i}`);
      lamp.position.set(x + inward * 0.35, PILLAR + 1.16, side * (WIDTH / 2 - 0.18));
      lampGroup.add(lamp);
      swinging.push(lamp);
    });
  }
  group.add(lampGroup);

  const socket = (name: string, at: Vec3): THREE.Object3D => {
    const mark = new THREE.Object3D();
    mark.name = name;
    mark.position.set(...at);
    group.add(mark);
    return mark;
  };
  const sockets = { deckLeft: socket('deckLeftSocket', [-length / 2, 0, 0]), deckTop: socket('deckTopSocket', [0, rise, 0]), deckRight: socket('deckRightSocket', [length / 2, 0, 0]) };
  const rig = { parapetFront, parapetBack, lamps: lampGroup };
  const meta = describe(
    {
      id: 'bridge-stone-arch',
      title: 'Humpback stone bridge',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'river crossing, meeting point, journey; walk with y = bridgeDeckHeight(x), hide rig.parapetFront for a low camera, lay a water strip lowered by 0.14 under it',
      tags: ['bridge', 'river', 'stone', 'arch', 'journey'],
    },
    group,
    rig,
  );
  return {
    group,
    rig,
    sockets,
    meta,
    ...(lamps
      ? {
          update: (_delta: number, elapsed: number): void => {
            swinging.forEach((lamp, i) => {
              lamp.rotation.z = Math.sin(elapsed * 1.8 + i * 1.3) * 0.07;
              lamp.rotation.x = Math.sin(elapsed * 1.4 + i * 2.1) * 0.05;
            });
          },
        }
      : {}),
  };
}
