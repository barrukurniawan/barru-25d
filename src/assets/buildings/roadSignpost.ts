import * as THREE from 'three';
import { beam, box, Builder, grain, lantern, plate, pole } from '../../core/build';
import { blade, createRng, lumpGeometry, mix, pressToGround, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface SignpostOptions extends CommonOptions {
  /** number of arrow boards, 1 to 4 */
  boards?: number;
  /** strength of the wind, 0 = still */
  wind?: number;
}

type SignpostRig = { boards: THREE.Group; lantern: THREE.Group };

/** Crooked wooden post with arrow boards. The boards are blank: put text cards on sockets.board0, board1 ... */
export function createRoadSignpost(options: SignpostOptions = {}): AssetInstance<SignpostRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2900);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('post', 'woodAlt', { hardEdges: false })
    .bin('board', 'wood', { inkDepth: 0.015 })
    .bin('ends', 'cloth', { paint: 'wood' })
    .bin('iron', 'metal', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('rope', 'cloth', { paint: 'cloth', hardEdges: false })
    .bin('stones', 'stone', { hardEdges: false })
    .bin('stonesDark', 'stoneAlt', { hardEdges: false })
    .bin('grassy', 'foliage', { hardEdges: false });
  const count = Math.max(1, Math.min(4, Math.round(options.boards ?? 3)));
  const height = 1.55 + count * 0.42;
  const lean = 0.05;
  const line = Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin((i / 8) * 2.6) * 0.03 + (i / 8) * lean, (i / 8) * height, 0]);
  const post = tube(line, (u) => mix(0.095, 0.075, u) * (1 + Math.sin(u * 17) * 0.05), 9);
  b.put('post', grain(post, 'y'));
  b.put('ends', new THREE.CylinderGeometry(0.066, 0.066, 0.02, 9), [lean, height + 0.004, 0]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng() * 0.3;
    const s = 0.12 + rng() * 0.09;
    const r = 0.2 + rng() * 0.13;
    b.put(rng() < 0.6 ? 'stones' : 'stonesDark', pressToGround(lumpGeometry({ center: [0, s * 0.45, 0], radius: [s * 1.15, s * 0.8, s] }, { detail: 2, bumps: 7, bumpHeight: 0.2, seed: i + 3 })), [Math.cos(a) * r, 0, Math.sin(a) * r * 0.8]);
  }
  for (let i = 0; i < 13; i++) {
    const a = rng() * Math.PI * 2;
    const [x, z] = [Math.cos(a) * 0.36, Math.sin(a) * 0.3];
    const h = 0.16 + rng() * 0.2;
    b.put('grassy', blade([[0, 0, 0], [x * 0.12, h * 0.6, z * 0.1], [x * 0.42, h, z * 0.32]], (u) => 0.02 * (1 - u) + 0.001), [x, 0, z]);
  }
  for (const [y, a] of [[0.9, 0.3], [1.02, -0.4]] as [number, number][]) b.ink(stroke([[Math.sin(a) * 0.09, y, Math.cos(a) * 0.09], [Math.sin(a) * 0.093, y + 0.16, Math.cos(a) * 0.09], [Math.sin(a + 0.1) * 0.09, y + 0.3, Math.cos(a + 0.1) * 0.088]], 0.011));
  // rope round the post
  for (let k = 0; k < 4; k++) b.put('rope', new THREE.TorusGeometry(0.096, 0.017, 6, 18).rotateX(Math.PI / 2 + 0.08), [lean * 0.42, 1.12 + k * 0.03, 0]);
  b.flush(group, '', true);

  const boards = new THREE.Group();
  boards.name = 'boards';
  const sockets: Record<string, THREE.Object3D> = {};
  const swing: { group: THREE.Group; rest: number; phase: number }[] = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1;
    const holder = new THREE.Group();
    holder.name = `board${i}`;
    const [w, h] = [1.15 + rng() * 0.25, 0.3];
    const j = (): number => (rng() - 0.5) * 0.03;
    // arrow: tip on +X or -X, notched tail
    const shape: [number, number][] = [[-0.3, -h / 2 + j()], [w - 0.48, -h / 2 + j()], [w - 0.24, j()], [w - 0.48, h / 2 + j()], [-0.3, h / 2 + j()], [-0.22 + j(), 0.02]];
    const outline = side > 0 ? shape : shape.map(([x, y]) => [-x, y] as [number, number]).reverse();
    b.put('board', plate(outline, 0.05), [0, 0, 0.085]);
    for (const [x, y] of [[-0.05, 0.08], [0.05, -0.08], [side * 0.5, 0.1], [side * 0.5, -0.1]]) b.put('iron', new THREE.SphereGeometry(0.014, 6, 5), [x, y, 0.137]);
    // grain and a split
    for (let k = 0; k < 3; k++) {
      const [x, y] = [side * mix(-0.1, w - 0.75, rng()), mix(-0.1, 0.1, rng())];
      b.ink(stroke([[x, y, 0.137], [x + side * 0.1, y + 0.006, 0.137], [x + side * 0.24, y - 0.004, 0.137]], 0.007));
    }
    b.flush(holder, `board${i}`);
    const y = height - 0.26 - i * 0.42;
    holder.position.set(lean * (y / height) + Math.sin((y / height) * 2.6) * 0.03, y, 0);
    holder.rotation.set(0, side * -(0.12 + rng() * 0.3), (rng() - 0.5) * 0.12);
    const mark = new THREE.Object3D();
    mark.name = `board${i}Socket`;
    mark.position.set(side * (w / 2 - 0.42), 0, 0.142);
    holder.add(mark);
    sockets[`board${i}`] = mark;
    swing.push({ group: holder, rest: holder.rotation.z, phase: rng() * 6 });
    boards.add(holder);
  }
  group.add(boards);

  // small lantern on an iron hook
  const lamp = new THREE.Group();
  lamp.name = 'lantern';
  const hookY = height - 0.3 - count * 0.42;
  b.put('iron', beam([0.03, hookY + 0.1, 0.02], [0.36, hookY + 0.1, 0.1], 0.028, 0.028));
  b.put('iron', beam([0.03, hookY - 0.08, 0.02], [0.24, hookY + 0.09, 0.07], 0.02, 0.02));
  b.put('post', pole(0.05, 0.02, 6), [0.36, hookY + 0.1, 0.1]);
  b.flush(group, 'hook');
  lantern(b, 0.36, { iron: 'iron', glow: 'glow' });
  b.flush(lamp, 'lantern');
  lamp.position.set(0.35, hookY + 0.09, 0.098);
  group.add(lamp);
  b.put('board', box(0.34, 0.04, 0.3, { wobble: 0.02, rng }), [lean, height + 0.012, 0], [0, 0, -0.04]);
  b.flush(group, 'cap');

  const rig = { boards, lantern: lamp };
  const meta = describe(
    {
      id: 'road-signpost',
      title: 'Wooden signpost with arrow boards',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'crossroads, a choice, the name of a place; boards 1 to 4, text cards go on sockets.board0 ...',
      tags: ['sign', 'road', 'direction', 'choice', 'wood'],
    },
    group,
    rig,
  );
  const wind = options.wind ?? 1;
  return {
    group,
    rig,
    sockets,
    meta,
    update: (_delta, elapsed) => {
      swing.forEach(({ group: board, rest, phase }) => {
        board.rotation.z = rest + Math.sin(elapsed * 2.1 + phase) * 0.012 * wind;
      });
      lamp.rotation.z = (Math.sin(elapsed * 2.2) * 0.1 + Math.sin(elapsed * 3.7) * 0.03) * wind;
      lamp.rotation.x = Math.sin(elapsed * 1.6) * 0.06 * wind;
    },
  };
}
