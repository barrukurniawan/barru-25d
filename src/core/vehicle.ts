import * as THREE from 'three';
import { beam, Builder, drum, grain, loft, mirrorX, plate, turned } from './build';
import { mix, type Vec3 } from './shapes';
import type { AssetInstance } from './types';

/**
 * Wheels, hulls and the movement of everything that drives or floats. All vehicles look to +Z, like people, so
 * `ry = Math.atan2(dx, dz)` turns them into their way.
 */

const circle = (radius: number, steps: number, turn = 0): [number, number][] =>
  Array.from({ length: steps }, (_, i): [number, number] => [Math.cos((i / steps) * Math.PI * 2 + turn) * radius, Math.sin((i / steps) * Math.PI * 2 + turn) * radius]);

/** Wooden wheel with an iron tyre. Its axle is the X axis through `at`; `out` = +1 or -1 is the side the hub sticks out. */
export function woodenWheel(b: Builder, at: Vec3, radius: number, width: number, out: number, bins: { wood: string; rim: string; iron: string }, spokes = 10): void {
  const flat = (geometry: THREE.BufferGeometry, x: number): void => b.put(bins.iron, geometry, [at[0] + x, at[1], at[2]], [0, Math.PI / 2, 0]);
  const inner = radius * 0.8;
  const felloes = 6;
  for (let i = 0; i < felloes; i++) {
    const [from, to] = [(i / felloes) * Math.PI * 2 + 0.012, ((i + 1) / felloes) * Math.PI * 2 - 0.012];
    const arc = (r: number, a: number, c: number): [number, number][] => Array.from({ length: 7 }, (_, k): [number, number] => [Math.cos(mix(a, c, k / 6)) * r, Math.sin(mix(a, c, k / 6)) * r]);
    b.put(bins.rim, plate([...arc(radius - 0.018, from, to), ...arc(inner, to, from)], width), [at[0] - width / 2, at[1], at[2]], [0, Math.PI / 2, 0]);
  }
  flat(plate(circle(radius, 36), width * 0.86, [circle(radius - 0.02, 36)]), (-width * 0.86) / 2);
  for (let i = 0; i < spokes; i++) {
    const a = ((i + 0.5) / spokes) * Math.PI * 2;
    const [y, z] = [Math.sin(a), Math.cos(a)];
    b.put(bins.wood, beam([at[0], at[1] + y * 0.06, at[2] + z * 0.06], [at[0], at[1] + y * (inner + 0.01), at[2] + z * (inner + 0.01)], width * 0.5, width * 0.62, { face: [1, 0, 0] }));
  }
  const hub = turned([[0, -width * 0.9], [0.055, -width * 0.9], [0.085, -width * 0.3], [0.09, width * 0.5], [0.06, width * 1.25], [0.052, width * 1.5], [0, width * 1.52]], 14);
  b.put(bins.wood, hub, at, [0, 0, (-Math.PI / 2) * out]);
  for (const x of [-0.35, 0.72]) b.put(bins.iron, drum(0.094 - x * 0.012, 0.094 - x * 0.012, width * 0.2, 14), [at[0] + x * width * out, at[1], at[2]], [0, 0, -Math.PI / 2]);
}

/** Car wheel: tyre with a rounded shoulder, rim with spokes and five nuts. */
export function carWheel(b: Builder, at: Vec3, radius: number, width: number, out: number, bins: { tyre: string; rim: string; dark: string }): void {
  const w = width / 2;
  const profile: [number, number][] = [[radius * 0.62, -w * 0.9], [radius * 0.86, -w], [radius * 0.97, -w * 0.82], [radius, -w * 0.45], [radius, w * 0.45], [radius * 0.97, w * 0.82], [radius * 0.86, w], [radius * 0.62, w * 0.9], [radius * 0.62, -w * 0.9]];
  const side = [0, 0, (-Math.PI / 2) * out] as Vec3;
  b.fill(bins.tyre, turned(profile, 36), at, side);
  b.fill(bins.dark, drum(radius * 0.63, radius * 0.63, width * 0.62, 28), [at[0] - out * w * 0.75, at[1], at[2]], side);
  b.put(bins.rim, turned([[radius * 0.52, w * 0.86], [radius * 0.63, w * 0.98], [radius * 0.655, w * 0.9], [radius * 0.63, w * 0.55], [radius * 0.52, w * 0.55], [radius * 0.52, w * 0.86]], 32), at, side);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const [y, z] = [Math.sin(a), Math.cos(a)];
    b.put(bins.rim, beam([at[0] + out * w * 0.78, at[1], at[2]], [at[0] + out * w * 0.78, at[1] + y * radius * 0.56, at[2] + z * radius * 0.56], radius * 0.17, w * 0.24, { face: [1, 0, 0] }));
    b.put(bins.dark, drum(radius * 0.035, radius * 0.035, 0.01, 6), [at[0] + out * w * 0.92, at[1] + Math.sin(a + 0.63) * radius * 0.13, at[2] + Math.cos(a + 0.63) * radius * 0.13], side);
  }
  b.put(bins.rim, turned([[0, 0], [radius * 0.2, 0], [radius * 0.19, 0.012], [radius * 0.08, 0.022], [0, 0.022]], 18), [at[0] + out * w * 0.88, at[1], at[2]], side);
}

/**
 * Turns all wheels of a cart or car for `metres` driven (backwards = negative) and steers the front wheels, in radians.
 * Wheels turn exactly as far as the ground moves, so nothing slides: z = speed * t, rollWheels(car, speed * t).
 */
export function rollWheels(asset: AssetInstance, metres: number, steer = 0): void {
  for (const wheel of Object.values(asset.rig)) {
    const { wheelRadius, steers } = wheel.userData as { wheelRadius?: number; steers?: boolean };
    if (!wheelRadius) continue;
    wheel.rotation.set(metres / wheelRadius, steers ? steer : 0, 0, 'YXZ');
  }
  // the wheel in the driver's hands turns three times as far as the wheels on the road
  if (asset.rig.steering) asset.rig.steering.rotation.z = -steer * 3;
}

export interface Waves {
  /** 0.4 = pond, 1 = river or calm sea, 2.5 = storm, the same number as for the water surface */
  swell?: number;
  /** speed of the boat in metres per second: waves meet it faster */
  speed?: number;
}

/** Lets a boat or ship lie on the waves: up and down, bow up, from side to side. Long hulls answer more slowly. */
export function rideWaves(asset: AssetInstance, elapsed: number, { swell = 1, speed = 0 }: Waves = {}): void {
  const hull = asset.rig.hull;
  if (!hull) throw new Error(`${asset.meta.id} has no rig.hull`);
  const long = Math.sqrt(asset.meta.boundingSize.depth / 3.4);
  const beat = (0.42 + Math.min(0.25, Math.abs(speed) * 0.05)) / long;
  const a = elapsed * beat * Math.PI * 2;
  hull.position.y = (Math.sin(a) * 0.032 + Math.sin(a * 0.53 + 1.3) * 0.016) * swell * long;
  hull.rotation.set((-Math.sin(a + 0.9) * 0.035 - Math.min(0.06, speed * 0.012)) * Math.sqrt(swell), 0, (Math.sin(a * 0.71 + 0.4) * 0.045 + Math.sin(a * 1.31) * 0.012) * Math.sqrt(swell), 'YXZ');
}

export interface HullShape {
  length: number;
  beam: number;
  /** y of the keel and of the upper edge in the middle of the boat */
  keel: number;
  sheer: number;
  /** how much higher the upper edge is at the bow and at the stern */
  bowRise: number;
  sternRise: number;
  /** how far the bow leans forward from keel to upper edge */
  rake: number;
  /** width of the flat stern as a share of the beam; 0 = pointed like the bow */
  transom: number;
  /** 0.4 = round belly, 1 = V shape */
  belly: number;
}

const ease = (u: number): number => u * u * (3 - 2 * u);

/** Point on the left side (x >= 0). u: 0 = stern, 1 = bow. v: 0 = keel, 1 = upper edge. */
export function hullPoint(hull: HullShape, u: number, v: number): Vec3 {
  const { length, beam: width, transom } = hull;
  const back = Math.max(0, 1 - u / 0.45);
  const front = Math.max(0, (u - 0.45) / 0.55);
  const plan = u < 0.45 ? mix(1, transom, Math.pow(back, 2.2)) : Math.pow(Math.max(0, 1 - Math.pow(front, 2.1)), 0.8);
  const sharp = Math.max(Math.pow(front, 1.4), transom ? back * 0.25 : Math.pow(back, 1.4));
  const angle = (v * Math.PI) / 2;
  const x = (width / 2) * plan * mix(Math.pow(Math.sin(angle), hull.belly), v * mix(1, 0.85, v), sharp * 0.75);
  const rise = hull.bowRise * Math.pow(front, 2) + hull.sternRise * Math.pow(back, 2);
  const lift = (hull.sheer - hull.keel) * (0.42 * ease(Math.max(0, (u - 0.72) / 0.28)) + (transom ? 0.16 : 0.3) * ease(Math.max(0, 1 - u / 0.25)));
  const low = hull.keel + lift;
  const y = mix(low, hull.sheer + rise, mix(1 - Math.cos(angle), v, 0.35 + 0.65 * sharp));
  return [x, y, (u - 0.5) * length + hull.rake * Math.pow(front, 2) * v - (transom ? hull.rake * 0.25 * back * v : 0)];
}

/** Half width of the hull at a place inside the boat: z along it, y up. */
export function hullWidth(hull: HullShape, z: number, y: number): number {
  let [u, v] = [z / hull.length + 0.5, 1];
  for (let round = 0; round < 5; round++) {
    u = Math.min(1, Math.max(0, u));
    v = 1;
    for (let i = 0; i <= 60; i++) {
      if (hullPoint(hull, u, i / 60)[1] < y) continue;
      v = i / 60;
      break;
    }
    // the bow leans forward, so the same z lies on another cross-section higher up
    u += (z - hullPoint(hull, u, v)[2]) / hull.length;
  }
  return hullPoint(hull, Math.min(1, Math.max(0, u)), v)[0];
}

/** One plank of the hull between two heights v0 < v1, lapped over the plank below. Returns the left one; mirrorX() gives its twin. */
export function strake(hull: HullShape, u0: number, u1: number, v0: number, v1: number, thickness: number, steps = 14, lap = 0.6): THREE.BufferGeometry {
  const out = (u: number, v: number): Vec3 => {
    const e = 0.004;
    const [a, c] = [hullPoint(hull, Math.min(1, u + e), v), hullPoint(hull, Math.max(0, u - e), v)];
    const [d, f] = [hullPoint(hull, u, Math.min(1, v + e)), hullPoint(hull, u, Math.max(0, v - e))];
    const n = new THREE.Vector3(d[0] - f[0], d[1] - f[1], d[2] - f[2]).cross(new THREE.Vector3(a[0] - c[0], a[1] - c[1], a[2] - c[2])).normalize();
    return [n.x, n.y, n.z];
  };
  const at = (u: number, v: number, off: number): Vec3 => {
    const p = hullPoint(hull, u, v);
    const n = out(u, v);
    return [Math.max(0, p[0] + n[0] * off), p[1] + n[1] * off, p[2] + n[2] * off];
  };
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const u = mix(u0, u1, i / steps);
    return [at(u, v0, thickness * (1 + lap)), at(u, v1, thickness), at(u, v1, 0), at(u, v0, thickness * lap * 0.4)];
  });
  return loft(rings, { grain: 'z' });
}

/** Planks both boats share: rows from keel to upper edge, cut into lengths, both sides. `slotOf` picks the bin of a row. */
export function plankHull(b: Builder, hull: HullShape, rows: number, thickness: number, slotOf: (row: number) => string, pieces = 1, from = 0): void {
  for (let row = 0; row < rows; row++) {
    const [v0, v1] = [mix(from, 1, row / rows), mix(from, 1, (row + 1) / rows)];
    const shift = pieces > 1 ? (row % 2) * 0.5 : 0;
    const cuts = [0, ...Array.from({ length: pieces }, (_, i) => (i + 1 - shift) / pieces).filter((c) => c > 0.02 && c < 0.985), 1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const geometry = strake(hull, cuts[i], cuts[i + 1], v0, v1, thickness, Math.max(5, Math.round((cuts[i + 1] - cuts[i]) * 26)));
      const middle = ((cuts[i] + cuts[i + 1]) / 2 - 0.5) * hull.length;
      geometry.translate(0, 0, -middle);
      const twin = mirrorX(geometry);
      for (const side of [grain(geometry, 'z'), grain(twin, 'z')]) b.put(slotOf(row), side, [0, 0, middle]);
    }
  }
}
