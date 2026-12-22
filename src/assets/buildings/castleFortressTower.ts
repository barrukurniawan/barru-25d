import * as THREE from 'three';
import {
  archOutline,
  beam,
  box,
  Builder,
  coneRoof,
  drawnStones,
  drum,
  flagGeometry,
  ivy,
  lantern,
  placement,
  plate,
  pole,
  stone,
  waveFlag,
  windowUnit,
} from '../../core/build';
import { createRng, lumpGeometry, mix, pressToGround, stroke, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface CastleOptions extends CommonOptions {
  /** 0 = portcullis down, 1 = pulled up into the gatehouse */
  gateOpen?: number;
  /** strength of the wind in the flag, 0 = hangs almost still */
  wind?: number;
}

type CastleRig = { gate: THREE.Group; flag: THREE.Group };

const GATE = { width: 2.7, height: 3.7 };

/** Castle gatehouse with two round towers, a keep behind it, a portcullis that slides and a flag that flies. */
export function createCastleFortressTower(options: CastleOptions = {}): AssetInstance<CastleRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('walls', 'stone', { outline: 0.04 })
    .bin('round', 'stone', { hardEdges: false, outline: 0.04 })
    .bin('stones', 'stone', { outline: 0 })
    .bin('stonesDark', 'stoneAlt', { outline: 0 })
    .bin('ledge', 'stoneAlt', { outline: 0.03 })
    .bin('dark', 'mortar', { paint: 'stone' })
    .bin('tiles', 'roofAlt', { inkDepth: 0.02, outline: 0 })
    .bin('boards', 'woodAlt', { outline: 0.03 })
    .bin('trim', 'stoneAlt', { outline: 0 })
    .bin('timber', 'wood', { outline: 0 })
    .bin('iron', 'metal', { paint: 'plain', outline: 0 })
    .bin('banner', 'envAccent', { side: 'double', hardEdges: false })
    .bin('emblem', 'cloth', { paint: 'plain' })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('leaves', 'foliage', { hardEdges: false, outline: 0 })
    .bin('leavesDark', 'foliageDark', { hardEdges: false, outline: 0 })
    .bin('rocks', 'rock', { hardEdges: false });
  const rows = ['stones', 'stonesDark'];
  const merlons = (length: number, at: Vec3, turn: number, size = 0.62): void => {
    b.inside(at, turn, () => {
      const count = Math.max(2, Math.round(length / (size * 1.75)));
      for (let i = 0; i < count; i++) {
        const x = (i / (count - 1) - 0.5) * (length - size);
        b.put('stones', box(size, 0.78, 0.42, { wobble: 0.05, rng }), [x, 0.42, 0]);
        b.put('ledge', box(size + 0.1, 0.12, 0.54, { wobble: 0.03, rng }), [x, 1.2, 0]);
      }
      b.fill('walls', box(length, 0.45, 0.36), [0, 0, 0]);
    });
  };

  // gatehouse: one block with a real tunnel
  const gh = { width: 5.2, height: 8.2, front: 2.3, depth: 4.4 };
  const arch = archOutline(GATE.width, GATE.height, 'round', 14);
  const opening = [arch[0], ...arch.slice(1).reverse()];
  b.fill('walls', plate([[-gh.width / 2, 0], ...opening, [gh.width / 2, 0], [gh.width / 2, gh.height], [-gh.width / 2, gh.height]], gh.depth), [0, 0, gh.front - gh.depth]);
  const inGate = (x: number, y: number, extra: number): boolean => Math.abs(x) < GATE.width / 2 + extra && y < GATE.height + extra && (y < GATE.height - GATE.width / 2 || Math.hypot(x, y - GATE.height + GATE.width / 2) < GATE.width / 2 + extra);
  b.inside([0, 0, gh.front], 0, () => {
    drawnStones(b, rows, gh.width - 1.6, gh.height - 0.4, 0.36, 0.5, (x, y) => (inGate(x, y, 0.62) || (Math.abs(x) < 1.5 && y > 4.9 && y < 7) ? null : placement([x, y, -0.02])), 0.09);
    const count = 13;
    for (let i = 0; i < count; i++) {
      const a = mix(0.02, 0.98, i / (count - 1)) * Math.PI;
      const r = GATE.width / 2 + 0.24;
      b.set(i % 2 ? 'stones' : 'stonesDark', stone(0.44, 0.5, 0.26, rng), placement([Math.cos(a) * r, GATE.height - GATE.width / 2 + Math.sin(a) * r, -0.04], [0, 0, a - Math.PI / 2]));
    }
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) b.put(i % 2 ? 'stones' : 'stonesDark', stone(i % 2 ? 0.62 : 0.48, 0.39, 0.26, rng), [side * (GATE.width / 2 + (i % 2 ? 0.3 : 0.23)), 0.2 + i * 0.4, -0.04]);
    b.fill('ledge', box(gh.width - 0.2, 0.2, 0.3, { wobble: 0.02, rng }), [0, 4.62, 0.05]);
    for (const x of [-1.05, 1.05]) b.inside([x, 5.3, 0], 0, () => windowUnit(b, { width: 0.58, height: 1.3, columns: 1, rows: 2, arch: 'pointed', board: 0.13, frame: 'trim' }));
  });
  // machicolation: a parapet on corbels
  for (let i = 0; i < 9; i++) b.put('stonesDark', box(0.24, 0.42, 0.5, { taper: 1, taperZ: 1.25 }), [mix(-gh.width / 2 + 0.5, gh.width / 2 - 0.5, i / 8), gh.height - 0.5, gh.front + 0.12]);
  b.fill('ledge', box(gh.width + 0.1, 0.24, gh.depth + 0.8), [0, gh.height - 0.08, gh.front - gh.depth / 2]);
  merlons(gh.width - 0.3, [0, gh.height + 0.16, gh.front + 0.2], 0);

  // round towers with their own little roofs
  const towers = [
    { x: -3.75, z: 1.0, r: 1.72, height: 10.4 },
    { x: 3.75, z: 1.0, r: 1.72, height: 9.5 },
  ];
  towers.forEach(({ x, z, r, height }, index) => {
    const at = (y: number): number => mix(r * 1.12, r, Math.min(1, y / 3)) - 0.006 * y;
    b.inside([x, 0, z], 0, () => {
      b.fill('round', drum(r * 1.12, r, 3, 30, true));
      b.fill('round', drum(r, at(height), height - 3, 30, true), [0, 3, 0]);
      b.inside([0, 0, 0], 0, () => drawnStones(b, rows, Math.PI * 2 * r, height - 0.6, 0.37, 0.52, (sx, y) => {
        const a = sx / r;
        if (Math.abs(a - (index ? 0.12 : -0.12)) < 0.42 && y > 2.6) return null;
        return new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * (at(y) - 0.03), y, Math.cos(a) * (at(y) - 0.03));
      }, 0.1));
      // slits, banner
      const face = index ? 0.12 : -0.12;
      for (const [a, y] of [[face, height - 2.1], [face + 1.35, height * 0.45], [face - 1.35, height * 0.62], [face + 1.2, height - 2.2]] as [number, number][]) {
        const rr = at(y) - 0.02;
        b.inside([Math.sin(a) * rr, y, Math.cos(a) * rr], a, () => windowUnit(b, { width: 0.3, height: 1.05, columns: 1, rows: 1, arch: 'round', board: 0.12, frame: 'trim', sill: false }));
      }
      const rr = r + 0.1;
      b.inside([Math.sin(face) * rr, height - 2.7, Math.cos(face) * rr], face, () => {
        b.put('timber', pole(1.25, 0.045, 7), [0, 0.02, 0.06]);
        const cloth: [number, number][] = [[-0.5, 0], [-0.5, -3.1], [0, -3.75], [0.5, -3.1], [0.5, 0]];
        b.fill('banner', plate(cloth, 0.03), [0, 0, 0.05]);
        b.put('emblem', plate([[0, -2.0], [0.27, -1.5], [0, -0.95], [-0.27, -1.5]], 0.02), [0, 0, 0.085]);
        b.put('emblem', plate([[-0.5, -2.75], [0, -3.35], [0.5, -2.75], [0.5, -2.62], [0, -3.2], [-0.5, -2.62]], 0.015), [0, 0, 0.085]);
      });
      // corbels, parapet, inner drum, roof
      const top = height;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        b.put('stonesDark', box(0.22, 0.42, 0.4, { taper: 1, taperZ: 1.3 }), [Math.sin(a) * (r + 0.06), top - 0.5, Math.cos(a) * (r + 0.06)], [0, a, 0]);
      }
      b.fill('ledge', drum(r + 0.3, r + 0.34, 0.24, 30), [0, top - 0.1, 0]);
      b.fill('round', drum(r + 0.26, r + 0.26, 0.5, 30), [0, top + 0.12, 0]);
      for (let i = 0; i < 11; i++) {
        const a = ((i + 0.5) / 11) * Math.PI * 2;
        b.put(i % 3 ? 'stones' : 'stonesDark', box(0.62, 0.62, 0.36, { wobble: 0.05, rng }), [Math.sin(a) * (r + 0.1), top + 0.6, Math.cos(a) * (r + 0.1)], [0, a, 0]);
      }
      b.fill('round', drum(r * 0.86, r * 0.84, 2.0, 26, true), [0, top + 0.1, 0]);
      for (const a of [face, face + 1.1, face - 1.1]) b.inside([Math.sin(a) * r * 0.84, top + 1.08, Math.cos(a) * r * 0.84], a, () => windowUnit(b, { width: 0.26, height: 0.55, columns: 1, rows: 1, arch: 'round', board: 0.08, frame: 'trim', sill: false }));
      b.inside([0, top + 1.98, 0], 0, () => coneRoof(b, r + 0.28, 3.7, { tiles: 'tiles', boards: 'boards', courses: 9, tileWidth: 0.46 }));
      b.put('iron', new THREE.SphereGeometry(0.13, 10, 8), [0, top + 5.72, 0]);
      b.put('iron', new THREE.ConeGeometry(0.05, 0.7, 6), [0, top + 6.1, 0]);
    });
  });

  // keep behind the gate
  const keep = { x: 0.5, z: -3.4, size: 4.3, height: 14.6 };
  b.inside([keep.x, 0, keep.z], 0, () => {
    b.fill('walls', box(keep.size + 0.5, 3, keep.size + 0.5, { taper: 0.9 }));
    b.fill('walls', box(keep.size, keep.height - 3, keep.size), [0, 3, 0]);
    for (const turn of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      b.inside([0, 0, 0], turn, () => {
        const z = keep.size / 2;
        drawnStones(b, rows, keep.size - 1.1, keep.height - 3.6, 0.38, 0.5, (x, y) => (Math.abs(x) < 0.75 && y > 7.2 && y < 9.4 ? null : placement([x, y + 3, z - 0.02])), 0.09);
        for (let i = 0; i < 27; i++) for (const side of [-1, 1]) {
          const long = (i + (side > 0 ? 0 : 1)) % 2;
          b.put(i % 3 ? 'stones' : 'stonesDark', stone(long ? 0.62 : 0.4, 0.4, 0.09, rng), [side * (z - (long ? 0.31 : 0.2)), 3.25 + i * 0.42, z - 0.01]);
        }
        b.inside([0, 10.4, z], 0, () => windowUnit(b, { width: 0.72, height: 1.7, columns: 2, rows: 3, arch: 'pointed', board: 0.15, frame: 'trim' }));
        for (let i = 0; i < 7; i++) b.put('stonesDark', box(0.26, 0.45, 0.5, { taper: 1, taperZ: 1.25 }), [mix(-1.8, 1.8, i / 6), keep.height - 0.52, z + 0.1]);
        merlons(keep.size + 0.5, [0, keep.height + 0.16, z + 0.12], 0, 0.6);
      });
    }
    b.fill('ledge', box(keep.size + 0.76, 0.24, keep.size + 0.76), [0, keep.height - 0.08, 0]);
    // corner turret with a roof carries the flag
    b.inside([-0.9, keep.height, -0.7], 0, () => {
      b.fill('round', drum(1.12, 1.08, 2.7, 24));
      for (const a of [0, 1.2, -1.2]) b.inside([Math.sin(a) * 1.08, 1.35, Math.cos(a) * 1.08], a, () => windowUnit(b, { width: 0.26, height: 0.62, columns: 1, rows: 1, arch: 'round', board: 0.08, frame: 'trim', sill: false }));
      b.inside([0, 2.65, 0], 0, () => coneRoof(b, 1.4, 2.7, { tiles: 'tiles', boards: 'boards', courses: 7, tileWidth: 0.42 }));
    });
  });
  const poleFoot: Vec3 = [keep.x - 0.9, keep.height + 5.1, keep.z - 0.7];
  b.put('timber', pole(2.9, 0.055, 7), [poleFoot[0], poleFoot[1] + 1.35, poleFoot[2]], [0, 0, Math.PI / 2]);
  b.put('iron', new THREE.SphereGeometry(0.11, 10, 8), [poleFoot[0], poleFoot[1] + 2.85, poleFoot[2]]);

  // wing walls lead out to both sides
  for (const side of [-1, 1]) {
    b.inside([side * 6.35, 0, 0.6], 0, () => {
      b.fill('walls', box(3.0, 4.6, 1.3));
      drawnStones(b, rows, 2.6, 4.2, 0.37, 0.55, (x, y) => placement([x, y, 0.63]), 0.09);
      b.fill('ledge', box(3.05, 0.2, 1.7), [0, 4.55, 0]);
      merlons(2.9, [0, 4.7, 0.62], 0, 0.56);
    });
  }

  // boulders and plants hide the foot of the walls, a stone path leads in
  for (const [x, z, s] of [[-5.6, 1.7, 0.7], [-2.2, 2.9, 0.42], [2.35, 2.95, 0.46], [5.5, 1.9, 0.62], [6.9, 1.6, 0.8], [-7, 1.6, 0.55], [4.7, 2.7, 0.36], [-4.9, 2.9, 0.34]]) {
    b.put('rocks', pressToGround(lumpGeometry({ center: [0, 0.2 * s, 0], radius: [s, s * 0.72, s * 0.8] }, { detail: 3, bumps: 7, bumpHeight: 0.2, seed: Math.floor(rng() * 99) })), [x, 0, z]);
  }
  for (let i = 0; i < 6; i++) {
    const n = 4;
    for (let k = 0; k < n; k++) b.put(rng() < 0.6 ? 'stones' : 'stonesDark', box(GATE.width / n - 0.05, 0.05, 0.52, { wobble: 0.05, rng }), [mix(-GATE.width / 2, GATE.width / 2, (k + 0.5) / n), 0, gh.front + 0.35 + i * 0.57]);
  }
  ivy(b, ['leaves', 'leavesDark'], [[4.75, 0.2, 2.35], [4.4, 1.8, 2.55], [4.9, 3.4, 2.25], [4.5, 5, 2.4]], [0.35, 0, 1], 0.55, 150);
  ivy(b, ['leaves', 'leavesDark'], [[-7.2, 0.2, 1.33], [-6.9, 1.6, 1.33], [-7.3, 3, 1.33]], [0, 0, 1], 0.6, 90);
  for (const [x, y] of [[-1.9, 4.2], [1.75, 7.4], [0.2, 4.45]] as [number, number][]) {
    const z = gh.front + 0.015;
    b.ink(stroke([[x, y, z], [x + 0.12, y - 0.2, z], [x + 0.03, y - 0.38, z], [x + 0.2, y - 0.6, z]], 0.028));
  }
  // lamps beside the gate
  for (const side of [-1, 1]) {
    b.put('iron', beam([side * 1.98, 3.42, gh.front], [side * 1.98, 3.42, gh.front + 0.5], 0.06, 0.06));
    b.inside([side * 1.98, 3.42, gh.front + 0.48], 0, () => lantern(b, 0.7, { iron: 'iron', glow: 'glow' }));
  }
  b.flush(group, '', true);

  // portcullis: slides in its own plane behind the arch
  const gate = new THREE.Group();
  gate.name = 'gate';
  const bars = 7;
  for (let i = 0; i < bars; i++) {
    const x = mix(-GATE.width / 2 + 0.05, GATE.width / 2 - 0.05, i / (bars - 1));
    b.put('timber', box(0.13, GATE.height + 0.15, 0.12, { grain: 'y', wobble: 0.015, rng }), [x, 0.2, 0]);
    b.put('iron', new THREE.ConeGeometry(0.085, 0.24, 4).rotateX(Math.PI), [x, 0.12, 0]);
  }
  for (let j = 0; j < 6; j++) b.put('timber', box(GATE.width + 0.1, 0.13, 0.09, { wobble: 0.015, rng }), [0, 0.45 + j * 0.6, 0.075]);
  for (let i = 0; i < bars; i++) for (let j = 0; j < 6; j++) b.put('iron', new THREE.SphereGeometry(0.038, 6, 5), [mix(-GATE.width / 2 + 0.05, GATE.width / 2 - 0.05, i / (bars - 1)), 0.515 + j * 0.6, 0.13]);
  b.flush(gate, 'gate');
  gate.position.set(0, (options.gateOpen ?? 0) * (GATE.height - 0.2), gh.front - 0.75);
  group.add(gate);

  const flag = new THREE.Group();
  flag.name = 'flag';
  const cloth = flagGeometry(3.0, 1.35, 0.26);
  const banner = kit.mesh(cloth, 'envAccent', 'flagCloth', { side: 'double', paint: 'cloth', inkDepth: 0.12, outline: 0 });
  flag.add(banner);
  flag.position.set(poleFoot[0], poleFoot[1] + 2.68, poleFoot[2]);
  group.add(flag);
  const wind = options.wind ?? 1;
  waveFlag(cloth, 0.4, 0.4 + wind * 0.6);

  const socket = (name: string, at: Vec3): THREE.Object3D => {
    const mark = new THREE.Object3D();
    mark.name = name;
    mark.position.set(...at);
    group.add(mark);
    return mark;
  };
  const sockets = { gateway: socket('gatewaySocket', [0, 0, gh.front + 1]), battlement: socket('battlementSocket', [0, gh.height + 0.16, gh.front - 0.7]), towerTop: socket('towerTopSocket', [keep.x + 1.1, keep.height + 0.16, keep.z + 1]) };
  const rig = { gate, flag };
  const meta = describe(
    {
      id: 'castle-fortress-tower',
      title: 'Castle gatehouse with towers',
      category: 'buildings',
      zDepthZone: 'mid-bg',
      groundContact: 'base',
      isTileable: false,
      use: 'kingdom, siege, epic arrival; rig.gate.position.y 0 to 3.5 opens the portcullis, people walk through the tunnel; also fits on the stage at z = -8',
      tags: ['castle', 'fortress', 'tower', 'gate', 'kingdom', 'medieval'],
    },
    group,
    rig,
  );
  return {
    group,
    rig,
    sockets,
    meta,
    update: (_delta, elapsed) => {
      waveFlag(cloth, elapsed, 0.4 + wind * 0.6);
      flag.rotation.y = Math.sin(elapsed * 0.7) * 0.16 * (0.3 + wind * 0.7) + 0.12;
    },
  };
}
