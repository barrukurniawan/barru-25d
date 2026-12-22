import * as THREE from 'three';
import { part, socket } from '../../core/build';
import { createRng, mix, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';
import { beat, clamp01, faces, fract, Ribbons } from '../../core/vfx';

export interface VfxFireLoopOptions extends CommonOptions {
  /** metres from side to side; from about 2 m on it looks like a burning wall */
  width?: number;
  /** metres to the highest tip */
  height?: number;
  /** pointed flames next to each other, default by width */
  tongues?: number;
  /** small flames that tear off and fly up */
  licks?: number;
}

type FireRig = { flames: THREE.Group; layerEdge: THREE.Group; layerBody: THREE.Group; layerCore: THREE.Group };

const LOOP = 4;
const RINGS = 16;

interface Tongue {
  x: number;
  half: number;
  height: number;
  lean: number;
  phase: number;
  turns: number;
  /** where the round foot begins, metres above the ground */
  foot: number;
}

/** Half width of a flame from foot (0) to tip (1): round foot, full belly, pointed end. */
const belly = (u: number): number => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.5))), 0.72) * (1 - 0.18 * u);
/** Rings lie close together at the foot, so that it looks round. */
const ringAt = (ring: number): number => (ring / RINGS) ** 1.7;

/**
 * Drawn fire from three flat layers that lie in each other like paper: red border, orange body, yellow core. It turns
 * round its foot to the camera. For a small flame that is looked at from above (candle, torch) use createFlame of src/core/flame.ts.
 */
export function createVfxFireLoop(options: VfxFireLoopOptions = {}): AssetInstance<FireRig> {
  const { seed = 1, width = 1.3, height = 1.7 } = options;
  const count = options.tongues ?? Math.max(4, Math.round(width / 0.26));
  const licks = options.licks ?? Math.max(3, Math.round(count * 0.8));
  const rng = createRng(seed * 71 + 5);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const flames = faces(part(group, 'flames'), 'upright');

  const step = width / count;
  const tongues: Tongue[] = Array.from({ length: count }, (_, i) => {
    const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    // a camp fire is a pointed heap, a long fire has several tops
    const heap = mix(Math.cos(side * 1.25), 0.62 + 0.38 * Math.abs(Math.sin(i * 1.9 + seed)), clamp01((width / height - 0.9) / 1.4));
    return {
      x: side * (width / 2 - step * 0.55) + (rng() - 0.5) * step * 0.3,
      half: step * mix(0.86, 1.16, rng()) * (0.7 + 0.3 * heap),
      foot: height * 0.07 * side * side * rng() + (i % 2 ? 0.018 * height : 0),
      height: height * heap * mix(0.72, 0.86, rng()),
      lean: -side * 0.16 * Math.min(1, height / width),
      phase: rng() * Math.PI * 2,
      turns: mix(1.4, 2.1, rng()),
    };
  });
  // one of them stands exactly on the ground
  tongues.reduce((low, tongue) => (tongue.foot < low.foot ? tongue : low)).foot = 0;
  const flying = Array.from({ length: licks }, (_, i) => ({ from: tongues[Math.floor(rng() * count)], phase: (i + rng() * 0.6) / licks, turns: 3 + Math.floor(rng() * 3), size: mix(0.6, 1.1, rng()), side: rng() - 0.5 }));

  const layers: { slot: ColorSlot; name: 'layerEdge' | 'layerBody' | 'layerCore'; wide: number; high: number; foot: number; z: number }[] = [
    { slot: 'fireEdge', name: 'layerEdge', wide: 1, high: 1, foot: 0, z: 0 },
    { slot: 'fire', name: 'layerBody', wide: 0.8, high: 0.86, foot: 0.022, z: 0.02 },
    { slot: 'fireCore', name: 'layerCore', wide: 0.48, high: 0.56, foot: 0.06, z: 0.04 },
  ];
  const rig = { flames } as FireRig;
  const sheets = layers.map((layer) => {
    const holder = part(flames, layer.name, [0, 0, layer.z]);
    rig[layer.name] = holder;
    const front = new Ribbons(count + licks, RINGS);
    const mesh = kit.mesh(front.geometry, layer.slot, `${layer.name}Sheet`, { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, inkGroup: 'fireLoop', inkDepth: 1.5 });
    mesh.frustumCulled = false;
    holder.add(mesh);
    let back: Ribbons | null = null;
    if (layer.name === 'layerEdge' && ToonKit.hulls && options.ink !== false) {
      back = new Ribbons(count + licks, RINGS, true);
      const ink = kit.backing(back.geometry, 'layerEdgeOutline');
      ink.position.z = -0.01;
      holder.add(ink);
    }
    return { ...layer, front, back };
  });

  const line = Math.max(0.008, height * 0.008);
  const swing = [beat(1.15, LOOP), beat(1.9, LOOP), beat(2.6, LOOP)];
  /** Middle of a flame at height u, shared by all layers, so that they stay inside each other. */
  const spine = (tongue: Tongue, u: number, t: number): number =>
    tongue.x + tongue.lean * tongue.height * u + tongue.half * 0.85 * Math.pow(u, 1.25) * (Math.sin(u * 5.2 - t * beat(tongue.turns, LOOP) + tongue.phase) + 0.35 * Math.sin(u * 9.5 - t * swing[2] + tongue.phase * 2));

  const update = (_delta: number, elapsed: number): void => {
    for (const { front, back, wide, high, foot } of sheets) {
      const put = (band: number, ring: number, x: number, y: number, half: number, top: boolean): void => {
        front.set(band, ring, [x - half, y, 0], [x + half, y, 0]);
        if (back) {
          const grow = half + line;
          const lift = top ? y + line * 2.4 : ring === 0 ? Math.max(0, y - line * 1.5) : y;
          back.set(band, ring, [x - grow, lift, 0], [x + grow, lift, 0]);
        }
      };
      tongues.forEach((tongue, band) => {
        const pulse = 1 + 0.13 * Math.sin(elapsed * swing[0] + tongue.phase) + 0.09 * Math.sin(elapsed * swing[1] + tongue.phase * 2.3);
        const reach = tongue.height * pulse;
        for (let ring = 0; ring <= RINGS; ring++) {
          const u = ringAt(ring);
          const wobble = 1 + 0.16 * Math.sin(u * 8.5 - elapsed * swing[2] + tongue.phase * 1.7) * u;
          const y = tongue.foot + height * foot + u * reach * high * (high < 0.6 ? 0.82 + 0.3 * Math.sin(tongue.phase * 5) : 1);
          put(band, ring, spine(tongue, clamp01(y / reach), elapsed), y, tongue.half * wide * belly(u) * wobble, ring === RINGS);
        }
      });
      flying.forEach((lick, i) => {
        const life = fract((elapsed * lick.turns) / LOOP + lick.phase);
        const grown = Math.pow(Math.sin(Math.PI * life), 0.8) * lick.size;
        const base = lick.from.height * mix(0.72, 1.35, life);
        const long = height * 0.17 * grown * high;
        const x = lick.from.x + lick.from.lean * base + lick.side * step * 1.6 * (0.4 + life) + step * 0.35 * Math.sin(life * 7 + lick.phase * 9);
        for (let ring = 0; ring <= RINGS; ring++) {
          const u = ringAt(ring);
          put(count + i, ring, x + step * 0.22 * u * u * Math.sin(life * 9 + i), base + long * (u - 0.5), step * 0.3 * grown * wide * (life > 0.72 && high < 0.6 ? 0 : 1) * belly(u), ring === RINGS);
        }
      });
      front.commit();
      back?.commit();
    }
    rig.layerCore.scale.y = 1 + 0.04 * Math.sin(elapsed * swing[2]);
    rig.layerBody.scale.y = 1 + 0.02 * Math.sin(elapsed * swing[1] + 1);
  };
  update(0, 0);
  const foot: Vec3 = [0, height * 0.42, 0.25];
  const sockets = { light: socket(group, 'light', foot), tip: socket(group, 'tip', [0, height, 0]) };
  const meta = describe(
    {
      id: 'vfx-fire-loop',
      title: 'Fire',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      loop: LOOP,
      use: 'camp fire, burning roof, wall of fire (width 4 and more); three flat layers that always face the camera. Put a lamp on sockets.light and vfxSmokeDust above sockets.tip',
      tags: ['fire', 'flame', 'api', 'kebakaran', 'camp fire', 'api unggun', 'burning', 'loop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, update, meta };
}
