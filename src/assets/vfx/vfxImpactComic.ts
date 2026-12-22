import * as THREE from 'three';
import { part } from '../../core/build';
import { createRng, fromTriangles, mix, type Vec3 } from '../../core/shapes';
import { textCard } from '../../core/text';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';
import { faces, popIn, ramp, sinceStart } from '../../core/vfx';

export interface VfxImpactOptions extends CommonOptions {
  /** radius of the star in metres; 0 = only speed lines */
  size?: number;
  /** star points */
  spikes?: number;
  /** speed lines from the edge of the picture to the hit: dark, light or none */
  lines?: 'ink' | 'light' | 'none';
  /** word on the star, for example 'BRAK!'. Needs a browser */
  word?: string;
  /** seconds from the hit until everything is gone */
  hold?: number;
  /** second of the film at which it hits; without it it hits again every 1.5 s */
  start?: number | null;
}

export type ImpactComic = AssetInstance<{ star: THREE.Group; speedLines: THREE.Group }> & { start: number | null };

const LOOP = 1.5;
/** speed lines are drawn anew twelve times per second, like in a hand-drawn film */
const REDRAW = 12;

/** Star outline: long and short points, none like the other. */
function starOutline(spikes: number, rng: () => number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2 + (rng() - 0.5) * (1.6 / spikes);
    const long = i % 2 ? mix(0.7, 0.84, rng()) : mix(0.9, 1.08, rng());
    const between = ((i + 0.5) / spikes) * Math.PI * 2;
    const inner = mix(0.5, 0.6, rng());
    out.push([Math.cos(a) * long, Math.sin(a) * long], [Math.cos(between) * inner, Math.sin(between) * inner]);
  }
  return out;
}

/** Flat sheet from an outline that can be seen whole from its middle. back = turned round, for the ink behind it. */
function sheet(outline: [number, number][], back = false): THREE.BufferGeometry {
  const points: Vec3[] = [[0, 0, 0], ...outline.map(([x, y]): Vec3 => [x, y, 0])];
  const index: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const [p, q] = [1 + i, 1 + ((i + 1) % outline.length)];
    index.push(0, back ? q : p, back ? p : q);
  }
  return fromTriangles(points, index);
}

/** Comic hit: a three-coloured star that pops up at the origin, and speed lines that run to it from the edge of the picture. */
export function createVfxImpactComic(options: VfxImpactOptions = {}): ImpactComic {
  const { seed = 1, size = 0.75, spikes = 13, lines = 'ink', hold = 0.5 } = options;
  const rng = createRng(seed * 41 + 7);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const rig = { star: faces(part(group, 'star'), 'full'), speedLines: faces(part(group, 'speedLines'), 'lens') };
  const burst = part(rig.star, 'burst');

  if (size > 0) {
    const outline = starOutline(spikes, rng);
    const layers: { slot: ColorSlot; scale: number; turn: number }[] = [
      { slot: 'fireEdge', scale: 1, turn: 0 },
      { slot: 'fireCore', scale: 0.76, turn: 0.1 },
      { slot: 'bubble', scale: 0.46, turn: 0.25 },
    ];
    layers.forEach(({ slot, scale, turn }, i) => {
      const shape = outline.map(([x, y]): [number, number] => [x * scale * size, y * scale * size]);
      const mesh = kit.mesh(sheet(shape), slot, `star${i}`, { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, fog: false, inkGroup: `star${i}`, inkDepth: 1, onTop: 20 + i * 2 });
      mesh.rotation.z = turn;
      mesh.position.z = i * 0.012;
      burst.add(mesh);
      if (i === 0 && ToonKit.hulls && options.ink !== false) burst.add(kit.backing(sheet(shape.map(([x, y]): [number, number] => [x * 1.07, y * 1.07]), true), 'starOutline', false, 19));
    });
    if (options.word && typeof document !== 'undefined') {
      const long = Math.max(4, options.word.length);
      const word = textCard([options.word], { size: (size * 2.05) / long, color: '#FFF6D8', border: '#141414', borderWidth: 0.13, font: '900 100px "Arial Black", Futura, sans-serif', onTop: 30 });
      word.position.z = 0.06;
      word.rotation.z = 0.12;
      burst.add(word);
    }
  }

  // three drawings of the same lines, shown in turn
  const drawings: THREE.Mesh[] = [];
  if (lines !== 'none') {
    for (let k = 0; k < 3; k++) {
      const points: Vec3[] = [];
      const index: number[] = [];
      const count = 46;
      for (let i = 0; i < count; i++) {
        const a = ((i + rng() * 0.8) / count) * Math.PI * 2;
        const [from, half] = [mix(0.62, 1.05, rng() ** 1.4), mix(0.006, 0.03, rng() ** 2)];
        const far = 3.2;
        const n = points.length;
        points.push([Math.cos(a) * from, Math.sin(a) * from, 0], [Math.cos(a - half) * far, Math.sin(a - half) * far, 0], [Math.cos(a + half) * far, Math.sin(a + half) * far, 0]);
        index.push(n, n + 1, n + 2);
      }
      const shape = fromTriangles(points, index);
      const mesh = lines === 'ink' ? kit.line(shape, `speedLines${k}`, false, 10) : kit.mesh(shape, 'bubble', `speedLines${k}`, { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, fog: false, inkGroup: 'none', onTop: 10 });
      mesh.frustumCulled = false;
      mesh.userData.isScreen = true;
      rig.speedLines.add(mesh);
      drawings.push(mesh);
    }
  }

  const asset = {
    group,
    rig,
    start: options.start ?? null,
    update(_delta: number, elapsed: number): void {
      const q = sinceStart(asset.start, elapsed, LOOP);
      const on = q >= 0 && q < hold;
      const leave = 1 - ramp(hold - 0.12, hold, q);
      burst.visible = on;
      burst.scale.setScalar(on ? Math.max(1e-3, (0.35 + 0.65 * popIn(q + 0.03, 0.15)) * leave) : 1e-3);
      burst.rotation.z = on ? 0.1 * Math.exp(-q * 9) : 0;
      const drawing = Math.floor(q * REDRAW);
      drawings.forEach((mesh, k) => {
        mesh.visible = on && q < hold * 0.8 && drawing % 3 === k;
        // the lines shoot in from outside and withdraw again
        mesh.scale.setScalar(1 + 0.5 * Math.exp(-Math.max(0, q) * 22) + 1.4 * ramp(hold * 0.45, hold * 0.8, q));
      });
    },
  };
  // measured while it is fully open
  asset.update(0, (asset.start ?? 0) + 0.17);
  const meta = describe(
    {
      id: 'vfx-impact-comic',
      title: 'Comic hit',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'free',
      isTileable: false,
      loop: LOOP,
      use: 'at the point where a fist, a hammer or a fall hits: start = second of the hit; word = BRAK!, DUAR!; lines: light for dark pictures. Drawn over everything that stands in front of it',
      tags: ['impact', 'hit', 'punch', 'pukulan', 'benturan', 'star', 'speed lines', 'garis fokus', 'comic', 'komik'],
    },
    group,
    rig,
  );
  return Object.assign(asset, { meta });
}
