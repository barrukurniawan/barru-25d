import * as THREE from 'three';
import { beam, box, Builder, doorLeaf, drum, flagGeometry, grain, lantern, part, plate, pole, socket, turned, waveFlag, windowUnit } from '../../core/build';
import { createRng, curve, fromTriangles, merge, mix, mixPoint, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { hullPoint, hullWidth, plankHull, type HullShape } from '../../core/vehicle';

export interface SailingShipOptions extends CommonOptions {
  /** galleon = three masts with square sails; pinisi = Bugis schooner with two masts and seven sails */
  kind?: 'galleon' | 'pinisi';
  /** false = sails rolled up: harbour, calm, wreck */
  sailsSet?: boolean;
  /** hatches for cannons along the side (galleon) */
  ports?: boolean;
}

type ShipRig = { hull: THREE.Group; sails: THREE.Group; flag: THREE.Group; helm: THREE.Group };

const GALLEON: HullShape = { length: 18, beam: 5.4, keel: -1.5, sheer: 2.0, bowRise: 1.25, sternRise: 2.1, rake: 1.7, transom: 0.7, belly: 0.42 };
const PINISI: HullShape = { length: 20, beam: 4.7, keel: -1.3, sheer: 1.7, bowRise: 1.75, sternRise: 0.95, rake: 2.6, transom: 0.52, belly: 0.5 };

/** Cloth between four corners (top left, top right, bottom right, bottom left) that the wind pushes out by `belly`. */
function sailGeometry(corners: [Vec3, Vec3, Vec3, Vec3], belly: Vec3, thickness = 0.035): THREE.BufferGeometry {
  const [nu, nv] = [12, 12];
  const at = (u: number, v: number): Vec3 => sailPoint(corners, belly, u, v);
  const normalAt = (u: number, v: number): THREE.Vector3 => {
    const e = 0.02;
    const [a, c, d, f] = [at(Math.min(1, u + e), v), at(Math.max(0, u - e), v), at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e))];
    const n = new THREE.Vector3(a[0] - c[0], a[1] - c[1], a[2] - c[2]).cross(new THREE.Vector3(d[0] - f[0], d[1] - f[1], d[2] - f[2]));
    return n.lengthSq() > 1e-9 ? n.normalize() : new THREE.Vector3(...belly).normalize();
  };
  const layer = (lift: number, flip: boolean): THREE.BufferGeometry => {
    const points: Vec3[] = [];
    const triangles: number[] = [];
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = at(i / nu, j / nv);
        const n = normalAt(i / nu, j / nv);
        points.push([p[0] + n.x * lift, p[1] + n.y * lift, p[2] + n.z * lift]);
        if (i === nu || j === nv) continue;
        const a = j * (nu + 1) + i;
        if (flip) triangles.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
        else triangles.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
      }
    }
    return fromTriangles(points, triangles);
  };
  return merge([layer(thickness / 2, false), layer(-thickness / 2, true)]);
}

function sailPoint([tl, tr, br, bl]: [Vec3, Vec3, Vec3, Vec3], belly: Vec3, u: number, v: number): Vec3 {
  const p = mixPoint(mixPoint(tl, tr, u), mixPoint(bl, br, u), v);
  // fullest a little below the middle; the lower edge is cut in a curve
  const full = Math.pow(Math.sin(Math.PI * mix(0.04, 0.96, u)), 0.7) * Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8) * 0.9 + 0.08), 0.8);
  const cut = Math.sin(Math.PI * u) * Math.pow(v, 4) * 0.05 * Math.abs(tl[1] - bl[1]);
  return [p[0] + belly[0] * full, p[1] + belly[1] * full + cut, p[2] + belly[2] * full];
}

/** Sailing ship, bow to +Z, y = 0 is the water. Everything hangs in rig.hull, so rideWaves(ship, t) rocks all of it. */
export function createVehicleSailingShip(options: SailingShipOptions = {}): AssetInstance<ShipRig> {
  const { kind = 'galleon', sailsSet = true } = options;
  const galleon = kind === 'galleon';
  const shape = galleon ? GALLEON : PINISI;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const solid = { inkDepth: 0.05, outline: 0.022 };
  const round = { ...solid, hardEdges: false };
  b.bin('planks', 'wood', solid).bin('keel', 'woodAlt', solid).bin('stripe', galleon ? 'envAccent' : 'cloth', { ...solid, paint: 'wood' }).bin('deck', 'wood', solid).bin('trim', galleon ? 'gold' : 'woodAlt', { ...round, paint: 'plain' }).bin('timber', 'woodAlt', solid).bin('round', 'woodAlt', round);
  b.bin('rope', 'mortar', { ...round, paint: 'plain', outline: 0, inkDepth: 0.4, castShadow: true }).bin('iron', 'metal', { ...round, paint: 'plain' }).bin('glow', 'windowGlow', { ...solid, paint: 'plain' }).bin('dark', 'rubber', { ...solid, paint: 'plain' }).bin('sail', 'cloth', { ...round, paint: 'cloth', rim: false }).bin('sailMark', 'envAccent', { ...round, paint: 'cloth', rim: false }).bin('roof', 'roof', solid);
  const hull = part(group, 'hull');
  const L = shape.length;
  const uOf = (z: number): number => Math.min(1, Math.max(0, z / L + 0.5));

  const rows = 11;
  plankHull(b, shape, rows, 0.045, (row) => (row < 4 ? 'keel' : row >= rows - (galleon ? 2 : 3) ? 'stripe' : 'planks'), 3);
  const sideAt = (u: number, v: number, off = 0): Vec3 => {
    const p = hullPoint(shape, u, v);
    return [Math.max(0, p[0] + off), p[1], p[2]];
  };
  const widthAt = (z: number, y: number): number => hullWidth(shape, z, y);

  // keel with stem and stern post, rails and wales
  const keel = Array.from({ length: 31 }, (_, i): Vec3 => { const p = hullPoint(shape, i / 30, 0); return [0, p[1] - 0.05, p[2]]; });
  const stem = Array.from({ length: 14 }, (_, i): Vec3 => { const p = hullPoint(shape, 1, i / 13); return [0, p[1] + (i / 13) * 0.35, p[2] + 0.07]; });
  b.put('keel', tube([...keel, ...stem.slice(1)], () => 0.13, 6));
  for (const [v, r, bin] of [[1, 0.095, 'round'], [(rows - (galleon ? 2 : 3)) / rows, 0.06, 'trim'], [0.52, 0.055, 'round']] as const) {
    for (const s of [-1, 1]) b.put(bin, tube(Array.from({ length: 37 }, (_, i): Vec3 => { const p = sideAt(i / 36, v, 0.07); return [s * p[0], p[1] + (v === 1 ? 0.04 : 0), p[2]]; }), () => r, 7));
  }

  // decks: middle, high stern, raised bow
  const mid = shape.sheer - 0.85;
  const poop = galleon ? mid + 1.75 : mid + 0.55;
  const fore = mid + (galleon ? 0.95 : 0.7);
  const [poopEnd, foreStart] = [galleon ? -3.9 : -5.4, galleon ? 5.3 : 6.4];
  const deck = (from: number, to: number, y: number): void => {
    const board = 0.3;
    for (let i = -10; i <= 10; i++) {
      const x = i * board;
      let [a, c] = [Infinity, -Infinity];
      for (let k = 0; k <= 60; k++) {
        const z = mix(from, to, k / 60);
        if (widthAt(z, y - 0.08) > Math.abs(x) + board * 0.5 + 0.03) [a, c] = [Math.min(a, z), Math.max(c, z)];
      }
      if (c - a > 0.3) b.put('deck', box(board - 0.015, 0.08, c - a, { grain: 'z' }), [x, y - 0.08, (a + c) / 2]);
    }
  };
  deck(-L / 2 + 0.1, L / 2 + shape.rake * 0.6, mid);
  deck(-L / 2 - 0.2, poopEnd, poop);
  deck(foreStart, L / 2 + shape.rake * 0.8, fore);

  // walls under the raised decks
  const wall = (z: number, low: number, high: number, face: number): void => {
    const steps = 6;
    const left = Array.from({ length: steps + 1 }, (_, i): [number, number] => [widthAt(z, mix(low, high, i / steps)) - 0.02, mix(low, high, i / steps)]);
    b.put('timber', grain(plate([...left, ...left.slice().reverse().map(([x, y]): [number, number] => [-x, y])], 0.09), 'y'), [0, 0, z - 0.045]);
    const w = widthAt(z, high) * 2;
    b.put('trim', box(w, 0.1, 0.16), [0, high - 0.1, z + face * 0.06]);
  };
  wall(poopEnd, mid, poop, 1);
  wall(foreStart, mid, fore, -1);
  if (galleon) {
    b.inside([0, mid, poopEnd + 0.06], 0, () => {
      b.inside([-0.42, 0, 0], 0, () => doorLeaf(b, 0.84, 1.5, 'round', { boards: 'planks', iron: 'iron' }, 4));
      for (const s of [-1, 1]) b.inside([s * 1.35, 0.62, 0], 0, () => windowUnit(b, { width: 0.62, height: 0.62, frame: 'trim', board: 0.06, sill: false }));
    });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.put('deck', box(0.6, 0.06, 0.28), [s * 2.05, mid + (i + 1) * (1.75 / 7) - 0.06, poopEnd + 1.75 - i * 0.29]);
  } else {
    // low cabin with a tin roof on the high stern
    b.inside([0, poop, -7.0], 0, () => {
      b.fill('stripe', box(2.5, 1.55, 2.6));
      for (const s of [-1, 1]) for (const z of [-0.65, 0.55]) b.inside([s * 1.25, 0.72, z], (s * Math.PI) / 2, () => windowUnit(b, { width: 0.6, height: 0.5, frame: 'timber', board: 0.06, sill: false }));
      b.inside([-0.38, 0, 1.31], 0, () => doorLeaf(b, 0.76, 1.42, 'flat', { boards: 'planks', iron: 'iron' }, 4));
      b.put('roof', box(3.0, 0.09, 3.2, { wobble: 0.02, rng }), [0, 1.55, 0.1]);
      b.put('timber', box(2.7, 0.06, 2.9), [0, 1.5, 0.1]);
    });
  }

  // flat stern: planks, windows, lantern
  const edge = Array.from({ length: 15 }, (_, i) => hullPoint(shape, 0, i / 14));
  const stern = edge[7][2];
  const lean = Math.atan2(edge[2][2] - edge[14][2], edge[14][1] - edge[2][1]);
  const upper = edge[14][1];
  const transom: [number, number][] = [...edge.map(([x, y]): [number, number] => [x + 0.03, y]), [edge[14][0] * 0.6, upper + (galleon ? 0.42 : 0.2)], [0, upper + (galleon ? 0.58 : 0.28)], [-edge[14][0] * 0.6, upper + (galleon ? 0.42 : 0.2)], ...edge.slice(1).reverse().map(([x, y]): [number, number] => [-x - 0.03, y])];
  b.inside([0, 0, stern], [-lean, 0, 0], () => {
    const lift = -Math.tan(lean) * 0;
    b.put('planks', grain(plate(transom, 0.12), 'x'), [0, lift, -0.12]);
    const beamAt = (y: number, bin: string, h = 0.12): void => {
      const w = widthAt(-L / 2, y) + 0.1;
      b.put(bin, box(w * 2, h, 0.22), [0, y, -0.18]);
    };
    if (galleon) {
      beamAt(1.62, 'trim');
      beamAt(2.95, 'trim');
      for (let i = 0; i < 4; i++) b.inside([(i - 1.5) * 0.82, 1.92, -0.14], Math.PI, () => windowUnit(b, { width: 0.56, height: 0.82, arch: 'round', frame: 'trim', board: 0.06, sill: false }));
      b.put('sailMark', plate(star(0.42, 0.2, 8), 0.06), [0, 3.65, -0.24]);
      b.put('trim', new THREE.TorusGeometry(0.5, 0.06, 8, 28), [0, 3.65, -0.2]);
    } else {
      beamAt(1.15, 'timber');
      b.put('trim', plate(star(0.3, 0.14, 8), 0.06), [0, 1.75, -0.2]);
    }
    // rudder
    b.put('timber', grain(plate([[-0.62, shape.keel + 0.35], [0, shape.keel + 0.35], [0, 0.75], [-0.42, 0.7]], 0.14), 'y'), [0.07, 0, -0.14], [0, Math.PI / 2, 0]);
  });
  b.put('iron', tube([[0, upper + 0.4, stern - 0.35], [0, upper + 0.95, stern - 0.55], [0, upper + 1.15, stern - 0.75]], () => 0.035, 7));
  b.inside([0, upper + 2.0, stern - 0.75], 0, () => lantern(b, 0.95, { iron: 'iron', glow: 'glow' }));

  // cannon hatches
  if (galleon && options.ports !== false) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const u = 0.2 + i * 0.105;
        const p = sideAt(u, 0.66, 0.05);
        const q = sideAt(u + 0.02, 0.66, 0.05);
        const turn = Math.atan2(s * (p[0] - q[0]), q[2] - p[2]);
        b.inside([s * p[0], p[1] - 0.24, p[2]], s * (Math.PI / 2) + turn, () => {
          b.fill('dark', plate([[-0.24, 0], [0.24, 0], [0.24, 0.48], [-0.24, 0.48]], 0.05), [0, 0, 0.0]);
          b.put('trim', plate([[-0.31, -0.07], [0.31, -0.07], [0.31, 0.55], [-0.31, 0.55]], 0.07, [[[-0.24, 0], [0.24, 0], [0.24, 0.48], [-0.24, 0.48]]]), [0, 0, 0]);
          b.put('stripe', box(0.52, 0.5, 0.05), [0, 0.5, 0.1], [1.15, 0, 0]);
          b.put('iron', turned([[0, 0], [0.12, 0], [0.105, 0.3], [0.12, 0.34], [0.085, 0.36], [0.085, 0.3]], 12), [0, 0.22, 0.02], [Math.PI / 2, 0, 0]);
        });
      }
    }
  }
  // anchor on the bow, both sides
  for (const s of [-1, 1]) {
    const p = sideAt(0.86, 0.8, 0.12);
    b.inside([s * p[0], p[1] - 0.6, p[2]], [0, s * 0.5, s * 0.12], () => {
      b.put('iron', tube([[0, 0, 0], [0, 0.6, 0], [0, 1.25, 0]], () => 0.05, 7));
      b.put('iron', tube(curve([[0, 0.42, -0.42], [0, 0.1, -0.3], [0, 0, 0], [0, 0.1, 0.3], [0, 0.42, 0.42]], 14), (k) => 0.035 + 0.03 * Math.sin(Math.PI * k), 7));
      b.put('timber', beam([0, 1.12, -0.4], [0, 1.12, 0.4], 0.1, 0.1, { face: [1, 0, 0] }));
      b.put('iron', new THREE.TorusGeometry(0.1, 0.025, 6, 14), [0, 1.35, 0]);
    });
  }
  // things on deck: hatch, barrels, crates
  b.put('timber', box(1.5, 0.22, 1.5), [0, mid, 2.6]);
  for (let i = -2; i <= 2; i++) b.put('deck', box(0.09, 0.05, 1.3), [i * 0.26, mid + 0.22, 2.6]);
  for (const [x, z] of [[-1.5, 3.9], [-1.0, 4.4], [1.55, 4.2]]) {
    b.put('round', turned([[0.24, 0], [0.31, 0.32], [0.31, 0.5], [0.24, 0.82], [0, 0.82]], 14), [x, mid, z]);
    for (const y of [0.18, 0.62]) b.put('iron', drum(0.292, 0.292, 0.06, 16, true), [x, mid + y, z]);
  }

  b.flush(hull, '');

  // ------------------------------- masts, yards, sails, ropes -------------------------------
  const sails = new THREE.Group();
  const rope = (a: Vec3, c: Vec3, r = 0.022, sag = 0): void => b.put('rope', tube([a, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - sag, (a[2] + c[2]) / 2], c], () => r, 4));
  const seams = (corners: [Vec3, Vec3, Vec3, Vec3], belly: Vec3, out: Vec3): void => {
    for (const side of [1, -1]) {
      for (let i = 1; i < 5; i++) {
        b.ink(stroke(Array.from({ length: 11 }, (_, k): Vec3 => { const p = sailPoint(corners, belly, i / 5, k / 10); return [p[0] + out[0] * side * 0.028, p[1], p[2] + out[2] * side * 0.028]; }), 0.022));
      }
    }
  };
  const stitched: { target: THREE.Group; prefix: string }[] = [];
  const mastOf = (name: string, z: number): THREE.Group => {
    const g = part(sails, name, [0, 0, z]);
    stitched.push({ target: g, prefix: name });
    return g;
  };
  const mast = (z: number, foot: number, height: number, r: number): void => {
    b.put('round', tube([[0, foot, z], [0, mix(foot, height, 0.5), z - 0.05], [0, height, z - 0.12]], (k) => r * (1 - k * 0.55), 12));
    for (const k of [0.3, 0.62]) b.put('iron', drum(r * 1.05, r * 1.05, 0.12, 14), [0, mix(foot, height, k), z - 0.05 * k * 2]);
  };
  const shrouds = (z: number, y: number, deckY: number, spread: number): void => {
    for (const s of [-1, 1]) {
      const low = Array.from({ length: 4 }, (_, i): Vec3 => { const zz = z - 0.15 - i * spread; const p = sideAt(uOf(zz), 1, 0.12); return [s * p[0], Math.max(deckY, p[1]), zz]; });
      const high: Vec3 = [s * 0.08, y, z - 0.08];
      low.forEach((p) => {
        rope(p, high);
        b.put('timber', drum(0.07, 0.07, 0.12, 8), [p[0], p[1] + 0.05, p[2]]);
      });
      for (let k = 1; k < 13; k++) b.put('rope', tube(low.map((p) => mixPoint(p, high, k / 14)), () => 0.013, 3));
    }
  };

  if (galleon) {
    const square = (z: number, yards: [number, number][], mark = -1): void => {
      yards.forEach(([y, half], i) => {
        b.put('round', pole(half * 2 + 0.7, 0.085, 9, 0.75), [0, y, z + 0.2]);
        b.put('iron', drum(0.13, 0.13, 0.16, 10), [0, y - 0.08, z + 0.12]);
        if (i === yards.length - 1) return;
        const [ly, lh] = yards[i + 1];
        const corners: [Vec3, Vec3, Vec3, Vec3] = [[-half, y - 0.1, 0.24], [half, y - 0.1, 0.24], [lh * 0.98, ly + 0.16, 0.26], [-lh * 0.98, ly + 0.16, 0.26]];
        const belly: Vec3 = [0, 0, (y - ly) * 0.34];
        if (sailsSet) {
          b.fill('sail', sailGeometry(corners, belly));
          seams(corners, belly, [0, 0, 1]);
          if (i === mark) emblem(b, corners, belly);
          for (const s of [-1, 1]) rope([s * lh * 0.98, ly + 0.16, z + 0.26], [s * (lh + 0.25), ly + 0.02, z + 0.2], 0.018);
        } else {
          b.fill('sail', tube(Array.from({ length: 13 }, (_, k): Vec3 => [mix(-half, half, k / 12), y - 0.17 - 0.04 * Math.sin((k / 12) * Math.PI * 4) ** 2, 0.24]), (k) => 0.11 + 0.05 * Math.sin(Math.PI * k), 9));
          for (let k = 0; k < 7; k++) b.put('rope', new THREE.TorusGeometry(0.17, 0.018, 5, 12), [mix(-half, half, (k + 0.5) / 7), y - 0.16, z + 0.24], [0, Math.PI / 2, 0]);
        }
      });
    };
    const plan: [string, number, number, number, number, [number, number][], number][] = [
      ['mainSails', 0.9, mid, 16.2, 0.24, [[14.2, 1.7], [10.7, 2.7], [6.4, 3.5], [3.1, 3.3]], 1],
      ['foreSails', 5.9, mid, 14.0, 0.2, [[12.3, 1.45], [9.3, 2.3], [5.6, 2.9], [3.5, 2.6]], -1],
      ['backSails', -5.6, poop, 12.6, 0.18, [[11.3, 1.2], [8.6, 1.9], [5.4, 2.1]], -1],
    ];
    for (const [name, z, foot, height, r, yards, mark] of plan) {
      const g = mastOf(name, z);
      square(z, yards, mark);
      // cloth and seams go into the sail group, wood and ropes stay on the ship
      flushSails(b, hull, g, name);
      mast(z, foot, height, r);
      shrouds(z, yards[1][0] - 0.3, foot, 0.42);
    }
    // lookout
    b.inside([0, 10.95, 0.85], 0, () => {
      b.put('round', turned([[0.12, 0], [0.62, 0.22], [0.7, 0.28], [0.7, 0.34], [0, 0.34]], 18));
      for (let i = 0; i < 14; i++) b.put('planks', box(0.27, 0.72, 0.05, { grain: 'y', wobble: 0.02, rng }), [Math.sin((i / 14) * Math.PI * 2) * 0.68, 0.3, Math.cos((i / 14) * Math.PI * 2) * 0.68], [0, (i / 14) * Math.PI * 2, 0]);
      b.put('round', new THREE.TorusGeometry(0.7, 0.045, 7, 26), [0, 1.03, 0], [Math.PI / 2, 0, 0]);
    });
  } else {
    // pinisi: gaff sails lie along the ship and belly to the side; tops and jibs are triangles
    const alongShip = (corners: [Vec3, Vec3, Vec3, Vec3], push: number): void => {
      const belly: Vec3 = [push, 0, 0];
      if (!sailsSet) return;
      b.fill('sail', sailGeometry(corners, belly));
      seams(corners, belly, [1, 0, 0]);
    };
    const plan: [string, number, number, number, number, number][] = [['mainSails', 2.6, mid, 15.6, 0.22, 5.4], ['backSails', -4.1, poop, 13.0, 0.19, 4.6]];
    for (const [name, z, foot, height, r, boom] of plan) {
      const g = mastOf(name, z);
      const [low, gaff] = [foot + 1.5, foot + (height - foot) * 0.62];
      const peak: Vec3 = [0, gaff + boom * 0.42, -boom * 0.78];
      alongShip([[0, gaff, -0.22], peak, [0, low + 0.25, -boom], [0, low, -0.22]], 0.75);
      alongShip([[0, height - 0.5, -0.12], [0, height - 0.55, -0.16], [peak[0], peak[1] + 0.12, peak[2] + 0.1], [0, gaff + 0.2, -0.22]], 0.35);
      if (!sailsSet) b.fill('sail', tube(Array.from({ length: 11 }, (_, k): Vec3 => [0, low + 0.2, mix(-0.3, -boom + 0.2, k / 10)]), (k) => 0.12 + 0.1 * Math.sin(Math.PI * k), 9));
      flushSails(b, hull, g, name);
      b.put('round', tube([[0, low - 0.12, z - 0.1], [0, low, z - boom * 0.5], [0, low + 0.13, z - boom - 0.35]], () => 0.085, 9));
      b.put('round', tube([[0, gaff + 0.02, z - 0.1], [0, (gaff + peak[1]) / 2, z - boom * 0.4], [0, peak[1] + 0.12, z + peak[2] - 0.3]], () => 0.075, 9));
      mast(z, foot, height, r);
      shrouds(z, gaff + 0.9, foot, 0.36);
      rope([0, height - 0.7, z], [0, peak[1] + 0.1, z + peak[2]]);
    }
  }

  // bowsprit and triangular head sails
  const tip = hullPoint(shape, 1, 1);
  const far: Vec3 = galleon ? [0, tip[1] + 1.5, tip[2] + 3.6] : [0, tip[1] + 1.3, tip[2] + 5.4];
  b.put('round', tube([[0, fore + 0.15, tip[2] - 2.6], [0, mix(fore, far[1], 0.5) + 0.1, mix(tip[2] - 2.6, far[2], 0.5)], far], (k) => 0.17 * (1 - k * 0.55), 10));
  const [frontMast, headY] = galleon ? [5.9, 11.6] : [2.6, 13.8];
  const jibs = galleon ? [[1, 1]] : [[1, 1], [0.66, 0.86], [0.34, 0.7]];
  const jibGroup = mastOf('jibs', 0);
  for (const [reach, high] of jibs) {
    const tack: Vec3 = [0, mix(tip[1] + 0.35, far[1], reach) - 0.02, mix(tip[2] - 0.4, far[2] - 0.15, reach)];
    const head: Vec3 = [0, headY * high, frontMast + 0.2 + (1 - high) * 0.4];
    rope(tack, head);
    const clew: Vec3 = [0, Math.max(fore, tack[1] - 0.4) + 1.1, mix(tack[2], frontMast + 0.9, galleon ? 0.72 : 0.6)];
    const topEnd = mixPoint(tack, head, galleon ? 0.86 : 0.92);
    const corners: [Vec3, Vec3, Vec3, Vec3] = [topEnd, mixPoint(topEnd, tack, 0.02), mixPoint(tack, head, 0.04), clew];
    if (sailsSet) {
      b.fill('sail', sailGeometry([corners[0], corners[1], corners[2], corners[3]], [0.55, 0, 0]));
      seams(corners, [0.55, 0, 0], [1, 0, 0]);
    }
    rope(clew, [0.5, fore + 0.2, frontMast + 0.4], 0.018);
  }
  flushSails(b, hull, jibGroup, 'jibs');
  // ropes from mast to mast
  if (galleon) {
    rope([0, 15.8, 0.8], [0, 13.7, 5.8]);
    rope([0, 12.3, -5.7], [0, 13.6, 0.8]);
    rope([0, 12.3, -5.7], [0, upper + 0.3, stern - 0.2]);
  } else {
    rope([0, 12.7, -4.2], [0, 15.2, 2.5]);
    rope([0, 12.7, -4.2], [0, upper + 0.3, stern - 0.2]);
  }
  b.flush(hull, 'rigging');
  sails.name = 'sails';
  hull.add(sails);

  // flag on the highest mast; the wind comes from behind, so it flies to the bow
  const [flagZ, flagY] = galleon ? [0.78, 16.1] : [2.48, 15.5];
  const flag = part(hull, 'flag', [0, flagY, flagZ]);
  b.put('round', pole(1.5, 0.04, 8), [0, 0.6, 0], [0, 0, Math.PI / 2]);
  b.put('trim', new THREE.SphereGeometry(0.09, 10, 8), [0, 1.38, 0]);
  b.flush(flag, 'flagPole');
  const cloth = flagGeometry(2.3, 1.05, 0.28);
  const flagMesh = kit.mesh(cloth, 'envAccent', 'flagCloth', { paint: 'cloth', side: 'double', rim: false, hardEdges: false });
  flagMesh.position.set(0, 1.3, 0.04);
  flagMesh.rotation.y = -Math.PI / 2;
  flag.add(flagMesh);

  // steering wheel on the high deck
  const helm = part(hull, 'helm', [0, poop + 1.05, galleon ? -5.0 + 0.95 - 1.1 : -5.62]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.put('round', tube([[0, 0, 0], [Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0], [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0]], (k) => (k > 0.6 ? 0.032 : 0.024), 7));
  }
  b.put('round', new THREE.TorusGeometry(0.43, 0.045, 8, 28));
  b.put('trim', drum(0.1, 0.1, 0.14, 12), [0, 0, -0.07], [Math.PI / 2, 0, 0]);
  b.flush(helm, 'helm');
  b.put('timber', box(0.34, 1.0, 0.2, { taper: 0.7, grain: 'y' }), [0, poop, helm.position.z + 0.2]);
  b.flush(hull, 'helmStand');

  const helmZ = helm.position.z - 0.55;
  const sockets = {
    helm: socket(hull, 'helmPlace', [0, poop, helmZ]),
    deck: socket(hull, 'deck', [0, mid, 1.2]),
    bow: socket(hull, 'bow', [0, fore, L / 2 - 1.6]),
    stern: socket(hull, 'stern', [0, poop, -L / 2 + 1.2]),
    lookout: socket(hull, 'lookout', galleon ? [0, 11.3, 1.1] : [0, mid, 1.6]),
    lamp: socket(hull, 'lamp', [0, upper + 1.35, stern - 0.75]),
  };
  const rig = { hull, sails, flag, helm };
  const meta = describe(
    {
      id: 'vehicle-sailing-ship',
      title: 'Sailing ship',
      category: 'crowd-vehicles',
      zDepthZone: 'mid-bg',
      groundContact: 'waterline',
      isTileable: false,
      use: 'bow to +Z, y = 0 is the water; kind: galleon (three masts, square sails) or pinisi (two masts, seven sails); sailsSet false = rolled up; people stand on sockets.deck, helm, bow, stern, lookout; Pack3.rideWaves(ship, t, { swell, speed }) rocks everything',
      tags: ['ship', 'galleon', 'pinisi', 'kapal', 'sea', 'pirate', 'explorer', 'trade', 'voyage', 'vehicle'],
    },
    group,
    rig,
  );
  const update = (_delta: number, elapsed: number): void => {
    waveFlag(cloth, elapsed, 1.1);
    flag.rotation.y = Math.sin(elapsed * 0.9) * 0.12;
    // the wind breathes in the sails: square sails to the bow, gaff sails and jibs to the side
    stitched.forEach(({ target, prefix }, i) => {
      const breath = 1 + 0.07 * Math.sin(elapsed * 1.15 + i * 1.3) + 0.025 * Math.sin(elapsed * 2.7 + i);
      if (galleon && prefix !== 'jibs') target.scale.z = breath;
      else target.scale.x = breath;
    });
  };
  return { group, rig, sockets, update, meta };
}

/** Star with n points for flags and carvings. */
function star(outer: number, inner: number, n: number): [number, number][] {
  return Array.from({ length: n * 2 }, (_, i): [number, number] => {
    const [a, r] = [(i / (n * 2)) * Math.PI * 2 + Math.PI / 2, i % 2 ? inner : outer];
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

/** Painted sign in the middle of a sail: a sun with rays, on the side the wind blows it to and on the back. */
function emblem(b: Builder, corners: [Vec3, Vec3, Vec3, Vec3], belly: Vec3): void {
  const size = 0.27;
  const tall = Math.abs(corners[0][1] - corners[3][1]);
  const wide = Math.abs(corners[1][0] - corners[0][0]);
  const outline = star(size, size * 0.68, 12).map(([x, y]) => [0.5 + (x * tall) / wide, 0.5 - y] as const);
  for (const side of [1, -1]) {
    const on = (u: number, v: number): Vec3 => { const p = sailPoint(corners, belly, u, v); return [p[0], p[1], p[2] + side * 0.034]; };
    const rings = 5;
    const points: Vec3[] = [on(0.5, 0.5)];
    for (let r = 1; r <= rings; r++) outline.forEach(([u, v]) => points.push(on(mix(0.5, u, r / rings), mix(0.5, v, r / rings))));
    const n = outline.length;
    const triangles: number[] = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      triangles.push(0, 1 + i, 1 + j);
      for (let r = 0; r < rings - 1; r++) {
        const a = 1 + r * n;
        triangles.push(a + i, a + n + i, a + j, a + j, a + n + i, a + n + j);
      }
    }
    if (side < 0) for (let i = 0; i < triangles.length; i += 3) [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2], triangles[i + 1]];
    b.fill('sailMark', fromTriangles(points, triangles));
  }
}

/** Cloth and seams collected so far go into the group of their mast, wood and ropes into the hull. */
function flushSails(b: Builder, hull: THREE.Group, target: THREE.Group, prefix: string): void {
  const holder = new THREE.Group();
  b.flush(holder, prefix);
  for (const child of [...holder.children]) {
    const cloth = /Sail|SailMark|Strokes/.test(child.name.slice(prefix.length));
    (cloth ? target : hull).add(child);
  }
}
