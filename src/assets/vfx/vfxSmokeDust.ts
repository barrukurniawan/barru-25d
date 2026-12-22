import * as THREE from 'three';
import { part } from '../../core/build';
import { createRng, lumpGeometry, mix, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';
import { fract, ramp } from '../../core/vfx';

export interface VfxSmokeDustOptions extends CommonOptions {
  /** smoke = column that rises, dust = low cloud over the ground */
  kind?: 'smoke' | 'dust';
  /** small = camp fire, foot step; medium = chimney, cart wheel; large = burning house, falling wall */
  size?: 'small' | 'medium' | 'large';
  /** metres per second sideways, + = to the right */
  wind?: number;
  /** number of puffs, default by size */
  puffs?: number;
  /** second at which ONE cloud bursts out and settles; without it the cloud never ends */
  start?: number | null;
  /** place of the source at every second, in metres from the asset: the cloud stays behind a wheel or a running foot */
  path?: (seconds: number) => Vec3;
}

export interface SmokeDust extends AssetInstance<{ puffsDark: THREE.Group; puffsLight: THREE.Group }> {
  start: number | null;
  path?: (seconds: number) => Vec3;
}

const LOOP = 8;
/** puff = radius of a grown puff, rise = height of the column, spread = radius of the source, life = seconds */
const SIZES = {
  smoke: {
    small: { puff: 0.17, rise: 1.5, spread: 0.07, life: 2.67, count: 26 },
    medium: { puff: 0.46, rise: 4.2, spread: 0.2, life: 4, count: 38 },
    large: { puff: 1.35, rise: 11, spread: 1.5, life: 8, count: 64 },
  },
  dust: {
    small: { puff: 0.075, rise: 0.13, spread: 0.24, life: 0.8, count: 22 },
    medium: { puff: 0.17, rise: 0.4, spread: 0.6, life: 1.34, count: 44 },
    large: { puff: 0.5, rise: 1.9, spread: 3.2, life: 2.67, count: 90 },
  },
};

/** Thick comic smoke or dust out of round, inked puffs. They are born small, swell, and shrink away instead of turning transparent. */
export function createVfxSmokeDust(options: VfxSmokeDustOptions = {}): SmokeDust {
  const { seed = 1, kind = 'smoke', size = 'medium', wind = 0.35 } = options;
  const look = SIZES[kind][size];
  const count = options.puffs ?? look.count;
  const rng = createRng(seed * 37 + 11);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const rig = { puffsDark: part(group, 'puffsDark'), puffsLight: part(group, 'puffsLight') };
  // whole number of lives in the loop, so that the end meets the beginning
  const lives = Math.round(LOOP / look.life);
  const life = LOOP / lives;

  const puffs = Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996 + rng() * 0.8;
    return {
      phase: (i + rng() * 0.7) / count,
      out: [Math.cos(angle), Math.sin(angle)] as [number, number],
      away: Math.sqrt(rng()),
      size: mix(kind === 'smoke' ? 0.55 : 0.42, 1.15, rng()),
      high: mix(0.55, 1, rng()),
      turn: rng() * 6.28,
      spin: (rng() - 0.5) * 1.4,
      curl: rng() * 6.28,
    };
  });
  const slots: [ColorSlot, ColorSlot] = kind === 'smoke' ? ['cloudStorm', 'cloudFlat'] : ['dust', 'dust'];
  const holders = [rig.puffsDark, rig.puffsLight];
  // two shapes, so that neighbours do not look like twins; every third puff is the lighter one
  const sets = [0, 1].map((k) => {
    const members = puffs.filter((_, i) => (i % 3 === 0 ? 1 : 0) === k);
    const shape = lumpGeometry({ center: [0, 0, 0], radius: [1, 0.9, 1] }, { detail: count > 40 ? 5 : 6, bumps: kind === 'smoke' ? 17 : 12, bumpHeight: 0.42, seed: seed * 7 + k * 3 + 1 });
    const mesh = kit.instances(shape, slots[k], k ? 'puffLight' : 'puffDark', members.map(() => new THREE.Matrix4()), {
      paint: 'plain',
      castShadow: kind === 'smoke' && size !== 'small',
      receiveShadow: false,
      inkGroup: 'puffs',
      oneBody: true,
      // smoke is drawn puff by puff where one stands clearly in front of the other, dust only round the whole cloud
      inkDepth: look.puff * (kind === 'smoke' ? 0.55 : 2.6),
      shadeFrom: kind === 'smoke' ? 0 : -0.42,
      rim: kind === 'smoke',
      outline: Math.max(0.03, 0.006 / look.puff),
    });
    mesh.frustumCulled = false;
    mesh.children.forEach((child) => { child.frustumCulled = false; });
    holders[k].add(mesh);
    return { mesh, members };
  });

  const matrix = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const spin = new THREE.Euler();
  const asset = {
    group,
    rig,
    start: options.start ?? null,
    path: options.path,
    update(_delta: number, elapsed: number): void {
      const { start, path } = asset;
      for (const { mesh, members } of sets) {
        members.forEach((puff, i) => {
          const once = start !== null;
          const age = once ? elapsed - start - puff.phase * 0.12 * life : fract(elapsed / life + puff.phase) * life;
          const u = age / life;
          if (u <= 0 || u >= 1) {
            mesh.setMatrixAt(i, matrix.makeScale(1e-4, 1e-4, 1e-4));
            return;
          }
          const origin = path ? path(elapsed - age) : [0, 0, 0];
          const swell = kind === 'smoke' ? 0.3 + 0.7 * Math.pow(u, 0.6) : 0.45 + 0.55 * Math.pow(u, 0.4);
          const r = look.puff * puff.size * swell * ramp(0, 0.09, u) * (1 - ramp(kind === 'smoke' ? 0.72 : 0.5, 1, u));
          if (kind === 'smoke') {
            const y = look.rise * puff.high * Math.pow(u, 0.86);
            const wide = look.spread * (0.6 + 2.2 * u) * puff.away;
            const curl = look.puff * 0.35 * Math.sin(u * 7 + puff.curl) * u;
            place.set(puff.out[0] * wide + curl + wind * age * u, y + r * 0.6, puff.out[1] * wide * 0.7);
          } else {
            // pushed out fast, braked by the air, then it hangs
            const far = look.spread * (0.25 + 0.75 * puff.away) * (1 - Math.exp(-u * 4.5)) * (once ? 1.35 : 1);
            const y = look.rise * puff.high * (1 - Math.exp(-u * 3)) * (0.35 + 0.65 * (1 - puff.away));
            place.set(puff.out[0] * far + wind * age * u * 0.6, y + r * 0.55, puff.out[1] * far);
          }
          place.x += origin[0];
          place.y += origin[1];
          place.z += origin[2];
          turn.setFromEuler(spin.set(puff.turn + puff.spin * u, puff.turn * 2, puff.spin * u * 2));
          mesh.setMatrixAt(i, matrix.compose(place, turn, scale.setScalar(Math.max(1e-4, r))));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
  asset.update(0, asset.start === null ? 0 : asset.start + life * 0.3);
  const meta = describe(
    {
      id: 'vfx-smoke-dust',
      title: 'Smoke and dust',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'free',
      isTileable: false,
      loop: LOOP,
      use: 'smoke: small over a camp fire, medium over a chimney, large over a burning house; dust: small under a foot, medium behind a wheel (path), large when a wall falls (start)',
      tags: ['smoke', 'dust', 'asap', 'debu', 'cloud', 'chimney', 'cerobong', 'burst', 'loop'],
    },
    group,
    rig,
  );
  return Object.assign(asset, { meta });
}
