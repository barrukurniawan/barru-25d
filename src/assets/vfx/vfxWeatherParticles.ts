import * as THREE from 'three';
import { part } from '../../core/build';
import { createRng, fromTriangles, merge, mix, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { beat, chance, fract, ramp, wrapRound } from '../../core/vfx';

export interface VfxWeatherOptions extends CommonOptions {
  kind?: 'rain' | 'snow' | 'embers';
  /** filled box in metres: width, height, depth. It stays round the camera by itself in World3 */
  size?: [number, number, number];
  /** 0.4 = light, 1 = normal, 2 = heavy */
  strength?: number;
  /** metres per second sideways, + = to the right */
  wind?: number;
  /** rain: little crowns where the drops hit the ground at y = 0 */
  splash?: boolean;
}

export type Weather = AssetInstance<{ falling: THREE.Group; ground: THREE.Group }> & { center: [number, number] };

const LOOP = 6;
const TINY = 1e-4;

/** Long thin crystal along Y: a drop in flight. */
function streak(length: number, radius: number): THREE.BufferGeometry {
  const points: Vec3[] = [[0, length / 2, 0], [0, -length / 2, 0]];
  const faces: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    points.push([Math.cos(a) * radius, -length * 0.22, Math.sin(a) * radius]);
    faces.push(0, 2 + ((i + 1) % 4), 2 + i, 1, 2 + i, 2 + ((i + 1) % 4));
  }
  return fromTriangles(points, faces);
}

/** Flat bit with a few uneven corners, radius 1: glowing ash. */
function flake(rng: () => number, corners: number, thick: number): THREE.BufferGeometry {
  const points: Vec3[] = [[0, 0, thick], [0, 0, -thick]];
  const faces: number[] = [];
  for (let i = 0; i < corners; i++) {
    const a = ((i + rng() * 0.5) / corners) * Math.PI * 2;
    const r = mix(0.72, 1, rng());
    points.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
    const [p, q] = [2 + i, 2 + ((i + 1) % corners)];
    faces.push(0, p, q, 1, q, p);
  }
  return fromTriangles(points, faces);
}

/** Little uneven ball that looks round from every side, radius 1. */
function crystal(rng: () => number): THREE.BufferGeometry {
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const position = ball.getAttribute('position');
  const stretch = [mix(0.8, 1.1, rng()), mix(0.7, 0.95, rng()), mix(0.8, 1.1, rng())];
  for (let i = 0; i < position.count; i++) position.setXYZ(i, position.getX(i) * stretch[0], position.getY(i) * stretch[1], position.getZ(i) * stretch[2]);
  ball.deleteAttribute('uv');
  return ball;
}

/** Rain, snow or glowing ash that fills the air. Every drop has its own fixed way, so any second can be drawn alone. */
export function createVfxWeatherParticles(options: VfxWeatherOptions = {}): Weather {
  const { seed = 1, kind = 'rain', strength = 1 } = options;
  const [width, height, depth] = options.size ?? (kind === 'embers' ? [8, 5, 8] : kind === 'snow' ? [13, 7, 13] : [14, 8, 14]);
  const wind = options.wind ?? (kind === 'rain' ? 1.6 : kind === 'snow' ? 0.5 : 0.7);
  const rng = createRng(seed * 53 + 3);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const rig = { falling: part(group, 'falling'), ground: part(group, 'ground') };
  const volume = (width * height * depth) / 1000;
  const plain = { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, inkGroup: 'none' } as const;
  const blank = (n: number): THREE.Matrix4[] => Array.from({ length: n }, () => new THREE.Matrix4());

  const swarm = (geometry: THREE.BufferGeometry, slot: 'drops' | 'fire' | 'fireCore', name: string, count: number, holder: THREE.Group): THREE.InstancedMesh => {
    const mesh = kit.instances(geometry, slot, name, blank(count), plain);
    mesh.frustumCulled = false;
    holder.add(mesh);
    return mesh;
  };
  const sets: { mesh: THREE.InstancedMesh; offset: number }[] = [];
  let splashes: THREE.InstancedMesh | null = null;
  if (kind === 'rain') {
    // three drops that fall together count as one, that keeps the list short
    const trio = merge([0, 1, 2].map((i) => streak(mix(0.42, 0.72, rng()), 0.0048).translate((rng() - 0.5) * 0.9, (i - 1) * 0.6 + rng() * 0.3, (rng() - 0.5) * 0.9)));
    sets.push({ mesh: swarm(trio, 'drops', 'rainDrops', Math.round(430 * volume * strength), rig.falling), offset: 0 });
    if (options.splash ?? true) {
      const crown = merge([
        new THREE.RingGeometry(0.68, 1, 12).rotateX(-Math.PI / 2).translate(0, 0.02, 0),
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2 + rng();
          return streak(mix(0.7, 1.1, rng()), 0.13).rotateZ(-0.5).rotateY(-a).translate(Math.cos(a) * 0.95, 0.5, Math.sin(a) * 0.95);
        }),
      ]);
      splashes = swarm(crown, 'drops', 'rainSplashes', Math.round(0.75 * width * depth * strength), rig.ground);
    }
  } else if (kind === 'snow') {
    sets.push({ mesh: swarm(crystal(rng), 'drops', 'snowFlakes', Math.round(1500 * volume * strength), rig.falling), offset: 0 });
  } else {
    const count = Math.round(900 * volume * strength);
    sets.push({ mesh: swarm(flake(rng, 5, 0.4), 'fire', 'embersOrange', Math.round(count * 0.6), rig.falling), offset: 0 });
    sets.push({ mesh: swarm(flake(rng, 4, 0.4), 'fireCore', 'embersYellow', Math.round(count * 0.4), rig.falling), offset: 5000 });
  }

  const matrix = new THREE.Matrix4();
  const place = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const spin = new THREE.Euler();
  const slant = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.atan2(wind, 9.5)));
  const asset = {
    group,
    rig,
    center: [0, kind === 'embers' ? 0 : -1] as [number, number],
    eye: undefined as [number, number, number] | undefined,
    /** Nothing may hang right in front of the lens: a drop there would be as big as a tree. */
    clear(near: number): number {
      if (!asset.eye) return 1;
      return ramp(near * 0.6, near, Math.hypot(place.x - asset.eye[0], place.y - asset.eye[1], place.z - asset.eye[2]));
    },
    update(_delta: number, elapsed: number): void {
      const [cx, cz] = asset.center;
      for (const { mesh, offset } of sets) {
        for (let i = 0; i < mesh.count; i++) {
          const n = i + offset;
          const pace = kind === 'rain' ? mix(8.6, 10.4, chance(n, seed)) : kind === 'snow' ? mix(0.75, 1.5, chance(n, seed)) : mix(0.7, 1.7, chance(n, seed));
          // whole number of falls in the loop; every fall starts at another place
          const falls = Math.max(1, Math.round((pace * LOOP) / height));
          const way = (elapsed * falls) / LOOP + chance(n, seed + 1);
          const u = fract(way);
          const run = ((Math.floor(way) % falls) + falls) % falls;
          const age = (u * LOOP) / falls;
          const [x, z] = [(chance(n, seed + 2 + run * 9) - 0.5) * width, (chance(n, seed + 3 + run * 9) - 0.5) * depth];
          let size = 1;
          if (kind === 'rain') {
            place.set(wrapRound(x + wind * age, cx, width), height * (1 - u), wrapRound(z, cz, depth));
            size = asset.clear(2.6);
            turn.copy(slant);
          } else if (kind === 'snow') {
            const sway = 0.22 * Math.sin(age * mix(1.1, 2.2, chance(n, 7)) + n);
            place.set(wrapRound(x + wind * age + sway, cx, width), height * (1 - u), wrapRound(z + 0.14 * Math.cos(age * 1.3 + n), cz, depth));
            size = mix(0.013, 0.042, chance(n, 8) ** 2) * ramp(0, 0.05, u) * (1 - ramp(0.985, 1, u)) * asset.clear(2.2);
            turn.setFromEuler(spin.set(age * 1.4 + n, age * 0.9 + n * 2, n));
          } else {
            const gust = 0.3 * Math.sin(age * mix(1.6, 3.2, chance(n, 7)) + n) + 0.09 * Math.sin(age * 7 + n * 3);
            place.set(wrapRound(x + wind * age * (0.5 + u) + gust, cx, width), height * u, wrapRound(z + 0.2 * Math.sin(age * 1.7 + n * 2), cz, depth));
            size = mix(0.008, 0.024, chance(n, 8) ** 2) * ramp(0, 0.06, u) * (1 - 0.85 * u) * (0.75 + 0.35 * Math.sin(age * 13 + n)) * asset.clear(2);
            turn.setFromEuler(spin.set(age * 3 + n, age * 2.3 + n * 2, n));
          }
          mesh.setMatrixAt(i, matrix.compose(place, turn, scale.setScalar(Math.max(TINY, size))));
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
      if (splashes) {
        turn.identity();
        for (let i = 0; i < splashes.count; i++) {
          const falls = 12 + Math.floor(chance(i, seed + 20) * 7);
          const way = (elapsed * falls) / LOOP + chance(i, seed + 21);
          const run = ((Math.floor(way) % falls) + falls) % falls;
          const u = (fract(way) * LOOP) / falls / 0.2;
          place.set(wrapRound((chance(i, seed + 22 + run * 5) - 0.5) * width, cx, width), 0, wrapRound((chance(i, seed + 23 + run * 5) - 0.5) * depth, cz, depth));
          const r = u >= 1 ? TINY : mix(0.022, 0.075, ramp(0, 1, u)) * asset.clear(1.2);
          matrix.compose(place, turn, scale.set(Math.max(TINY, r), Math.max(TINY, u >= 1 ? 0 : 0.075 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.85))), Math.max(TINY, r)));
          splashes.setMatrixAt(i, matrix);
        }
        splashes.instanceMatrix.needsUpdate = true;
      }
      rig.falling.position.y = 0.01 * Math.sin(elapsed * beat(0.5, LOOP));
    },
  };
  asset.update(0, 0);
  const meta = describe(
    {
      id: 'vfx-weather-particles',
      title: 'Rain, snow, embers',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'free',
      isTileable: false,
      loop: LOOP,
      use: 'air full of rain with splashes, snow or glowing ash (kind); stays round the camera by itself in World3. With rain: dark clouds, vfxLightningBolt and the sound "rain"',
      tags: ['rain', 'snow', 'embers', 'hujan', 'salju', 'bara', 'weather', 'cuaca', 'storm', 'badai', 'loop'],
    },
    group,
    rig,
  );
  return Object.assign(asset, { meta });
}
