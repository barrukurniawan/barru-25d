import * as THREE from 'three';
import { beam, box, Builder, grain, lantern, pole } from '../../core/build';
import { createRng, facet, fromTriangles, lumpGeometry, mix, pressToGround, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export type CampModule = 'tent' | 'smallTent' | 'awning' | 'fire' | 'benches';

export interface TentCampOptions extends CommonOptions {
  /** parts of the camp that are built; default: all of them */
  modules?: CampModule[];
  /** 0 = closed, 1 = both flaps of the big tent rolled back */
  flapOpen?: number;
  /** false = cold ashes */
  burning?: boolean;
}

type CampRig = { flap: THREE.Group; fire: THREE.Group; pot: THREE.Group };

interface TentShape {
  width: number;
  length: number;
  height: number;
  /** how far the cloth hangs between the poles */
  sag: number;
}

/** Point of the tent cloth. u = -0.5 back .. 0.5 front, v = 0 ridge .. 1 hem. */
function clothPoint({ width, length, height, sag }: TentShape, u: number, v: number, side: number): Vec3 {
  const droop = sag * (1 - 4 * u * u);
  const x = (width / 2) * (v - 0.1 * Math.sin(v * Math.PI) * (1 + droop));
  return [side * x, height * (1 - v) - droop * (1 - v) * height * 0.55 - 0.05 * height * Math.sin(v * Math.PI), u * length];
}

/** Camp with a big ridge tent, a small one, an awning over supplies, a fire with a pot and log seats. */
export function createTentCampModular(options: TentCampOptions = {}): AssetInstance<CampRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 2500);
  const group = new THREE.Group();
  const modules = new Set<CampModule>(options.modules ?? ['tent', 'smallTent', 'awning', 'fire', 'benches']);
  const b = new Builder(kit, rng);
  b.bin('cloth', 'cloth', { side: 'double', hardEdges: false, inkDepth: 0.05, outline: 0.012 })
    .bin('stripe', 'envAccent', { side: 'double', hardEdges: false, inkDepth: 0.05, outline: 0.012 })
    .bin('poles', 'woodAlt', { hardEdges: false })
    .bin('ends', 'cloth', { paint: 'wood' })
    .bin('logs', 'bark', { paint: 'bark', hardEdges: false })
    .bin('crates', 'wood')
    .bin('rope', 'cloth', { paint: 'cloth', hardEdges: false, outline: 0.004 })
    .bin('iron', 'metal', { paint: 'plain' })
    .bin('kettle', 'metal', { paint: 'plain', hardEdges: false })
    .bin('stones', 'stone', { hardEdges: false })
    .bin('stonesDark', 'stoneAlt', { hardEdges: false })
    .bin('ash', 'mortar', { paint: 'earth', hardEdges: false })
    .bin('glow', 'windowGlow', { paint: 'plain', hardEdges: false, castShadow: false })
    .bin('sacks', 'cloth', { hardEdges: false });

  const rope = (from: Vec3, to: Vec3): void => {
    const middle: Vec3 = [mix(from[0], to[0], 0.5), mix(from[1], to[1], 0.5) - 0.05, mix(from[2], to[2], 0.5)];
    b.put('rope', tube([from, middle, to], () => 0.013, 5));
    b.put('poles', pole(0.34, 0.028, 6), [to[0], 0.12, to[2]], [0, Math.atan2(-(to[2] - from[2]), to[0] - from[0]), Math.PI / 2 - 0.35]);
  };
  const tent = (shape: TentShape, stripes: boolean): void => {
    const [nu, nv] = [12, 8];
    const panel = (side: number, from: number, to: number, bin: string): void => {
      const points: Vec3[] = [];
      for (let i = from; i <= to; i++) for (let j = 0; j <= nv; j++) points.push(clothPoint(shape, i / nu - 0.5, j / nv, side));
      const triangles: number[] = [];
      for (let i = 0; i < to - from; i++) {
        for (let j = 0; j < nv; j++) {
          const a = i * (nv + 1) + j;
          if (side > 0) triangles.push(a, a + nv + 1, a + nv + 2, a, a + nv + 2, a + 1);
          else triangles.push(a, a + nv + 2, a + nv + 1, a, a + 1, a + nv + 2);
        }
      }
      b.put(bin, fromTriangles(points, triangles));
    };
    const bands = 6;
    for (const side of [1, -1]) {
      for (let i = 0; i < bands; i++) panel(side, (i * nu) / bands, ((i + 1) * nu) / bands, stripes && i % 2 ? 'stripe' : 'cloth');
      // seams and folds
      for (let i = 1; i < 4; i++) {
        const u = i / 4 - 0.5;
        const fold = [0.55, 0.75, 0.96].map((v): Vec3 => {
          const [x, y, z] = clothPoint(shape, u + (1 - v) * 0.06, v, side);
          return [x + side * 0.018, y + 0.012, z];
        });
        b.ink(stroke(fold, 0.016));
      }
    }
    // back wall
    const back: Vec3[] = [];
    for (let j = 0; j <= nv; j++) back.push(clothPoint(shape, -0.49, j / nv, 1));
    for (let j = nv; j >= 0; j--) back.push(clothPoint(shape, -0.49, j / nv, -1));
    const fan: number[] = [];
    for (let i = 1; i < back.length - 1; i++) fan.push(0, i + 1, i);
    b.put('cloth', facet(fromTriangles(back, fan)));
    // poles
    const l = shape.length / 2;
    for (const z of [l, -l]) {
      for (const side of [1, -1]) {
        const foot = clothPoint(shape, z > 0 ? 0.5 : -0.5, 1, side);
        const lift = 1.17;
        b.put('poles', beamRound([foot[0] * 1.02, 0, z * 1.01], [foot[0] * (1 - lift), shape.height * lift, z * 1.01], 0.045));
      }
    }
    b.put('poles', pole(shape.length + 0.55, 0.045, 7), [0, shape.height + 0.02, 0], [0, Math.PI / 2, 0]);
    for (const side of [1, -1]) {
      for (const u of [-0.36, 0.36]) {
        const from = clothPoint(shape, u, 0.72, side);
        rope(from, [side * (shape.width / 2 + 0.75), 0.18, u * shape.length * 1.18]);
      }
    }
  };
  const beamRound = (from: Vec3, to: Vec3, radius: number): THREE.BufferGeometry => tube([from, [mix(from[0], to[0], 0.5), mix(from[1], to[1], 0.5), mix(from[2], to[2], 0.5)], to], () => radius, 7);

  // big tent, opening to +Z
  const big: TentShape = { width: 3.5, length: 3.8, height: 2.35, sag: 0.16 };
  const flap = new THREE.Group();
  flap.name = 'flap';
  const place: Vec3 = [-1.7, 0, -1.6];
  const turn = 0.22;
  if (modules.has('tent')) {
    b.inside(place, turn, () => {
      tent(big, false);
      // bedroll, blanket and a lamp inside
      b.put('stripe', new THREE.CylinderGeometry(0.2, 0.2, 1.0, 14).rotateZ(Math.PI / 2), [0.62, 0.21, -0.2], [0, 1.3, 0]);
      b.put('cloth', box(0.95, 0.1, 1.9, { wobble: 0.06, rng }), [-0.62, 0.02, -0.55]);
      b.put('stripe', box(1.0, 0.09, 1.15, { wobble: 0.06, rng }), [-0.62, 0.09, -0.75]);
      b.inside([0, big.height - 0.3, 0.6], 0, () => lantern(b, 0.42, { iron: 'iron', glow: 'glow' }));
    });
    b.flush(group, 'tent', true);
    // two door flaps: triangles that hang on the front poles
    const open = options.flapOpen ?? 0.75;
    for (const side of [1, -1]) {
      const leaf = new THREE.Group();
      leaf.name = side > 0 ? 'flapRight' : 'flapLeft';
      const [n, m] = [6, 6];
      const points: Vec3[] = [];
      for (let j = 0; j <= n; j++) {
        const [edge, y] = clothPoint(big, 0.5, j / n, side);
        for (let i = 0; i <= m; i++) {
          const u = i / m;
          const x = edge * (1 - u);
          const gather = mix(1, 0.24, open * Math.min(1, (j / n) * 1.5));
          const px = edge - (edge - x) * gather;
          points.push([px, y + 0.01, 0.03 + Math.sin(u * Math.PI * (2 + open * 3)) * 0.05 * (j / n) * (0.4 + open)]);
        }
      }
      const triangles: number[] = [];
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < m; i++) {
          const a = j * (m + 1) + i;
          if (side > 0) triangles.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1);
          else triangles.push(a, a + m + 2, a + 1, a, a + m + 1, a + m + 2);
        }
      }
      b.put('cloth', fromTriangles(points, triangles));
      b.flush(leaf, side > 0 ? 'flapRight' : 'flapLeft', true);
      flap.add(leaf);
    }
    const front = new THREE.Vector3(0, 0, big.length / 2 + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
    flap.position.set(place[0] + front.x, 0, place[2] + front.z);
    flap.rotation.y = turn;
  }
  group.add(flap);

  if (modules.has('smallTent')) {
    b.inside([2.6, 0, -2.6], -0.5, () => tent({ width: 2.5, length: 2.7, height: 1.65, sag: 0.18 }, true));
    b.flush(group, 'smallTent', true);
  }

  if (modules.has('awning')) {
    b.inside([-4.9, 0, -0.5], 0.45, () => {
      const [w, d] = [2.5, 2.1];
      const high = (x: number, z: number): number => 1.98 - z * 0.13 - 0.24 * (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2) - 0.05 * Math.abs(x);
      const [nx, nz] = [10, 8];
      const points: Vec3[] = [];
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
        const [x, z] = [(i / nx - 0.5) * w, (j / nz - 0.5) * d];
        points.push([x * (1 - 0.05 * Math.cos((z / d) * Math.PI)), high(x, z), z * (1 - 0.05 * Math.cos((x / w) * Math.PI))]);
      }
      const triangles: number[] = [];
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const a = i * (nz + 1) + j;
        triangles.push(a, a + 1, a + nz + 2, a, a + nz + 2, a + nz + 1);
      }
      b.put('stripe', fromTriangles(points, triangles));
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const top: Vec3 = [(x * w) / 2, high((x * w) / 2, (z * d) / 2) + 0.12, (z * d) / 2];
        b.put('poles', beamRound([top[0] * 1.03, 0, top[2] * 1.03], top, 0.04));
        rope([top[0], top[1] - 0.12, top[2]], [top[0] + x * 0.75, 0.18, top[2] + z * 0.5]);
      }
      // crates, barrel, sacks
      const crate = (x: number, y: number, z: number, s: number, ry: number): void => b.inside([x, y, z], ry, () => {
        b.fill('crates', box(s * 0.94, s * 0.94, s * 0.94), [0, 0.01, 0]);
        for (const t of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.inside([0, 0, 0], t, () => {
          for (let k = 0; k < 4; k++) b.put('crates', box(s * 0.98, s * 0.235, 0.03, { wobble: 0.008, rng }), [0, k * s * 0.25 + 0.005, s * 0.48]);
          for (const q of [-1, 1]) b.put('crates', box(s * 0.13, s, 0.03, { grain: 'y' }), [q * s * 0.44, 0, s * 0.505]);
        });
        for (let k = 0; k < 4; k++) b.put('crates', box(s * 0.98, 0.03, s * 0.235, { wobble: 0.008, rng }), [0, s * 0.96, (k - 1.5) * s * 0.25]);
      });
      crate(-0.6, 0, -0.35, 0.68, 0.15);
      crate(-0.52, 0.68, -0.38, 0.5, -0.25);
      crate(0.12, 0, -0.55, 0.55, -0.1);
      const staves = 14;
      for (let i = 0; i < staves; i++) {
        const a = (i / staves) * Math.PI * 2;
        const stave = tube([[0, 0, 0], [0, 0.2, 0.035], [0, 0.4, 0.05], [0, 0.6, 0.035], [0, 0.8, 0]], () => 0.062, 4);
        b.put('crates', grain(stave, 'y'), [0.78 + Math.sin(a) * 0.24, 0.01, -0.15 + Math.cos(a) * 0.24], [0, a, 0]);
      }
      for (const [y, r] of [[0.14, 0.335], [0.66, 0.335], [0.4, 0.36]]) b.put('iron', new THREE.TorusGeometry(r, 0.016, 5, 24).rotateX(Math.PI / 2), [0.78, y, -0.15]);
      b.put('crates', new THREE.CylinderGeometry(0.25, 0.25, 0.03, 16), [0.78, 0.79, -0.15]);
      for (const [x, z, s, tilt] of [[-0.15, 0.42, 0.3, 0.12], [0.36, 0.5, 0.26, -0.15]]) {
        b.put('sacks', pressToGround(lumpGeometry({ center: [0, s * 0.95, 0], radius: [s, s * 1.05, s * 0.8] }, { detail: 4, bumps: 9, bumpHeight: 0.12, seed: Math.floor(rng() * 50) })), [x, 0, z], [0, tilt * 4, 0]);
        b.put('sacks', new THREE.ConeGeometry(s * 0.42, s * 0.55, 9).rotateX(Math.PI), [x, s * 2.12, z], [tilt, 0, tilt]);
        b.put('rope', new THREE.TorusGeometry(s * 0.2, 0.022, 5, 12).rotateX(Math.PI / 2), [x, s * 1.93, z]);
      }
    });
    b.flush(group, 'awning', true);
  }

  // fire place
  const fire = new THREE.Group();
  fire.name = 'fire';
  const pot = new THREE.Group();
  pot.name = 'pot';
  const hearth: Vec3 = [1.05, 0, 1.0];
  const flames: { mesh: THREE.Group; phase: number; size: number }[] = [];
  if (modules.has('fire')) {
    b.inside(hearth, 0, () => {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const s = 0.13 + rng() * 0.04;
        b.put(rng() < 0.5 ? 'stones' : 'stonesDark', pressToGround(lumpGeometry({ center: [0, s * 0.55, 0], radius: [s * 1.1, s * 0.85, s] }, { detail: 2, bumps: 7, bumpHeight: 0.18, seed: i + 2 })), [Math.sin(a) * 0.52, 0, Math.cos(a) * 0.52]);
      }
      b.put('ash', pressToGround(lumpGeometry({ center: [0, 0, 0], radius: [0.46, 0.07, 0.46] }, { detail: 3, bumps: 9, bumpHeight: 0.2, seed: 3 })));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        b.put('logs', beamRound([Math.sin(a) * 0.37, 0.05, Math.cos(a) * 0.37], [Math.sin(a) * 0.03, 0.4, Math.cos(a) * 0.03], 0.05));
      }
      // tripod
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        b.put('poles', beamRound([Math.sin(a) * 0.82, 0, Math.cos(a) * 0.82], [-Math.sin(a) * 0.09, 1.78, -Math.cos(a) * 0.09], 0.03));
      }
      for (const y of [1.55, 1.59, 1.63]) b.put('rope', new THREE.TorusGeometry(0.075, 0.018, 5, 12).rotateX(Math.PI / 2), [0, y, 0]);
    });
    b.flush(group, 'hearth', true);
    b.put('iron', box(0.018, 0.62, 0.018), [0, -0.62, 0]);
    const wall = [[0.02, -1.04], [0.17, -1.02], [0.235, -0.9], [0.23, -0.77], [0.2, -0.71], [0.225, -0.69], [0.19, -0.69]].map(([x, y]) => new THREE.Vector2(x, y));
    b.put('kettle', new THREE.LatheGeometry(wall, 18));
    b.put('iron', new THREE.TorusGeometry(0.2, 0.013, 5, 16, Math.PI), [0, -0.72, 0]);
    b.flush(pot, 'pot');
    pot.position.set(hearth[0], 1.56, hearth[2]);
    if (options.burning ?? true) {
      const tongue = (x: number, z: number, r: number, h: number, slot: 'fire' | 'fireCore', index: number): void => {
        const profile = Array.from({ length: 10 }, (_, i) => {
          const u = i / 9;
          return new THREE.Vector2(Math.max(0.002, r * Math.pow(Math.sin(Math.PI * Math.pow(0.1 + u * 0.9, 0.62)), 0.9)), u * h);
        });
        const shape = new THREE.LatheGeometry(profile, 9);
        const position = shape.getAttribute('position');
        for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + Math.sin((position.getY(i) / h) * 4 + index) * r * 0.35 * (position.getY(i) / h));
        shape.computeVertexNormals();
        shape.deleteAttribute('uv');
        const holder = new THREE.Group();
        holder.name = `flame${index}`;
        holder.add(kit.mesh(shape, slot, `flameBody${index}`, { paint: 'plain', castShadow: false, outline: slot === 'fire' ? 0.012 : 0, inkGroup: 'flames', inkDepth: 0.4 }));
        holder.position.set(x, 0.1, z);
        fire.add(holder);
        flames.push({ mesh: holder, phase: rng() * 6, size: 1 });
      };
      tongue(0, 0, 0.21, 0.74, 'fire', 0);
      tongue(-0.14, 0.05, 0.13, 0.46, 'fire', 1);
      tongue(0.15, 0.03, 0.13, 0.52, 'fire', 2);
      tongue(0.02, 0.14, 0.14, 0.42, 'fireCore', 3);
      tongue(-0.07, 0.17, 0.08, 0.25, 'fireCore', 4);
    }
  }
  fire.position.set(...hearth);
  group.add(fire, pot);

  if (modules.has('benches')) {
    const seat = (x: number, z: number, length: number, angle: number): void => b.inside([x, 0, z], angle, () => {
      b.put('logs', pole(length, 0.19, 11), [0, 0.27, 0]);
      for (const side of [-1, 1]) {
        b.put('ends', new THREE.CylinderGeometry(0.165, 0.165, 0.02, 14).rotateZ(Math.PI / 2), [side * (length / 2 + 0.004), 0.27, 0]);
        b.put('logs', pole(0.5, 0.09, 8), [side * length * 0.32, 0.09, 0], [0, Math.PI / 2, 0]);
        b.ink(tube(Array.from({ length: 12 }, (_, i): Vec3 => [side * (length / 2 + 0.018), 0.27 + Math.cos(i * 0.55) * 0.09, Math.sin(i * 0.55) * 0.09]), () => 0.006, 4));
      }
    });
    seat(2.75, 1.35, 1.5, 1.25);
    seat(1.0, 2.45, 1.55, 0.06);
    b.put('logs', pole(0.36, 0.2, 11), [-0.55, 0.18, 1.75], [0, 0, Math.PI / 2]);
    b.put('ends', new THREE.CylinderGeometry(0.175, 0.175, 0.02, 14), [-0.55, 0.366, 1.75]);
    b.put('crates', beam([-0.72, 0.4, 1.72], [-0.2, 0.86, 1.86], 0.035, 0.035));
    b.put('iron', box(0.05, 0.16, 0.24, { taperZ: 0.7 }), [-0.68, 0.36, 1.73], [0, 0.2, 0.72]);
    b.flush(group, 'benches', true);
  }

  const socket = (name: string, at: Vec3): THREE.Object3D => {
    const mark = new THREE.Object3D();
    mark.name = name;
    mark.position.set(...at);
    group.add(mark);
    return mark;
  };
  const sockets = { fire: socket('fireSocket', [hearth[0], 0.35, hearth[2]]), seat: socket('seatSocket', [1.0, 0.46, 2.45]), tentDoor: socket('tentDoorSocket', [place[0] + 0.45, 0, 0.75]) };
  const rig = { flap, fire, pot };
  const meta = describe(
    {
      id: 'tent-camp-modular',
      title: 'Tent camp with fire',
      category: 'buildings',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'expedition, army, survival, night talk at the fire; modules picks the parts, flapOpen and burning set the state',
      tags: ['tent', 'camp', 'fire', 'survival', 'army', 'expedition'],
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
      flames.forEach(({ mesh, phase }, i) => {
        const beat = Math.sin(elapsed * (9 + i * 1.7) + phase) * 0.6 + Math.sin(elapsed * (15.3 + i) + phase * 2) * 0.4;
        mesh.scale.set(1 - beat * 0.07, 1 + beat * 0.17, 1 - beat * 0.07);
        mesh.rotation.z = Math.sin(elapsed * 5.1 + phase) * 0.09;
      });
      pot.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
      pot.rotation.x = Math.sin(elapsed * 1.2 + 1) * 0.03;
      flap.children.forEach((leaf, i) => {
        leaf.rotation.y = Math.sin(elapsed * 1.5 + i * 2.2) * 0.035;
      });
    },
  };
}
