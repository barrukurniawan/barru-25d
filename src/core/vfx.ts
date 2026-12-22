import * as THREE from 'three';
import type { Vec3 } from './shapes';

/**
 * Tools for effects. Everything is a pure function of the time, because frames are rendered out of order:
 * no particle remembers where it was, it works out where it has to be.
 */

/** Always the same number from 0 to 1 for the same n and seed. */
export function chance(n: number, seed = 0): number {
  const value = Math.sin(n * 127.1 + seed * 311.7 + 17.3) * 43758.5453;
  return value - Math.floor(value);
}

export const fract = (value: number): number => value - Math.floor(value);
export const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** 0 at `a`, 1 at `b`, soft in between. */
export function ramp(a: number, b: number, value: number): number {
  const u = clamp01((value - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/** Seconds since the effect began. Before it began the result is negative; without a start it repeats every `period` seconds. */
export function sinceStart(start: number | null | undefined, elapsed: number, period: number): number {
  return start === null || start === undefined ? fract(elapsed / period) * period : elapsed - start;
}

/** Angular speed close to `perSecond` turns that fits a whole number of times into the loop, so that the end meets the beginning. */
export function beat(perSecond: number, loop: number): number {
  return (Math.max(1, Math.round(perSecond * loop)) * Math.PI * 2) / loop;
}

/** Puts a value into the range of `width` round `middle`: things that leave the box on one side come back on the other. */
export function wrapRound(value: number, middle: number, width: number): number {
  return middle + (fract((value - middle) / width + 0.5) - 0.5) * width;
}

/** Size of something that jumps into the picture, is a little too big for a moment and then rests at 1. */
export function popIn(q: number, seconds = 0.16): number {
  const u = q / seconds;
  if (u <= 0) return 0;
  if (u < 0.55) return 1.16 * Math.sin((u / 0.55) * (Math.PI / 2));
  return 1 + 0.16 * (1 - ramp(0.55, 1, u));
}

/**
 * How a flat part looks at the camera:
 *   upright = turns round its foot only, like a tree (fire, bolt)
 *   full    = always parallel to the picture (balloon, star)
 *   axis    = turns round its own Y axis, whichever way that points (light rays)
 *   lens    = fills the picture; 1 unit = half of the picture height, 0 = where the effect is seen (speed lines)
 */
export type Facing = 'upright' | 'full' | 'axis' | 'lens';

/** Marks a part as flat. `faceCamera` turns it, engine/world3d.js calls that by itself. */
export function faces<T extends THREE.Object3D>(part: T, how: Facing): T {
  part.userData.faces = how;
  return part;
}

const eye = new THREE.Vector3();
const spot = new THREE.Vector3();
const forward = new THREE.Vector3();
const turn = new THREE.Quaternion();
const parentTurn = new THREE.Quaternion();
const wanted = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);

/** Turns every flat part inside `object` to the camera. Outside this engine: call it once per frame, before rendering. `focus` = distance at which lens parts stand. */
export function faceCamera(object: THREE.Object3D, camera: THREE.PerspectiveCamera, focus = 5): void {
  camera.updateMatrixWorld();
  eye.setFromMatrixPosition(camera.matrixWorld);
  object.updateWorldMatrix(true, true);
  object.traverse((part) => {
    const how = part.userData.faces as Facing | undefined;
    if (!how || !part.parent) return;
    if (how === 'lens') {
      camera.getWorldDirection(forward);
      const half = Math.tan((camera.fov * Math.PI) / 360) * focus;
      spot.setFromMatrixPosition(part.parent.matrixWorld).sub(eye);
      const depth = spot.dot(forward);
      if (depth > 0.05) spot.multiplyScalar(focus / depth).add(eye);
      else spot.copy(eye).addScaledVector(forward, focus);
      wanted.compose(spot, camera.quaternion, new THREE.Vector3(half, half, half));
      wanted.premultiply(new THREE.Matrix4().copy(part.parent.matrixWorld).invert());
      wanted.decompose(part.position, part.quaternion, part.scale);
    } else if (how === 'axis') {
      part.rotation.set(0, 0, 0);
      part.updateMatrixWorld(true);
      part.worldToLocal(spot.copy(eye));
      part.rotation.y = Math.atan2(spot.x * part.scale.x, spot.z * part.scale.z);
    } else {
      spot.setFromMatrixPosition(part.matrixWorld);
      if (how === 'full') camera.getWorldQuaternion(turn);
      else turn.setFromAxisAngle(UP, Math.atan2(eye.x - spot.x, eye.z - spot.z));
      part.parent.getWorldQuaternion(parentTurn);
      part.quaternion.copy(parentTurn.invert().multiply(turn));
    }
    part.updateMatrixWorld(true);
  });
}

/** Flat bands that change their shape in every frame: flames, arrows. All bands of one sheet are one mesh in the plane z = 0. */
export class Ribbons {
  readonly geometry = new THREE.BufferGeometry();
  private readonly points: THREE.BufferAttribute;

  constructor(readonly count: number, readonly rings: number, back = false) {
    const vertices = count * (rings + 1) * 2;
    this.points = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
    this.geometry.setAttribute('position', this.points);
    this.geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(vertices * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertices * 2), 2));
    this.geometry.userData.metricUv = true;
    const index: number[] = [];
    for (let band = 0; band < count; band++) {
      for (let ring = 0; ring < rings; ring++) {
        const a = (band * (rings + 1) + ring) * 2;
        const [first, second] = back ? [a + 2, a + 1] : [a + 1, a + 2];
        index.push(a, first, second, back ? a + 2 : a + 1, back ? a + 3 : a + 3, back ? a + 1 : a + 2);
      }
    }
    this.geometry.setIndex(index);
  }

  /** Left and right border of a band at one of its rings, 0 = foot. */
  set(band: number, ring: number, left: Vec3, right: Vec3): void {
    const at = (band * (this.rings + 1) + ring) * 2;
    this.points.setXYZ(at, ...left);
    this.points.setXYZ(at + 1, ...right);
  }

  commit(): void {
    this.points.needsUpdate = true;
    this.geometry.boundingBox = null;
    this.geometry.boundingSphere = null;
  }
}

/** Gives every corner of a light a strength from 0 to 1 (see ToonKit.light). */
export function strengths(geometry: THREE.BufferGeometry, at: (x: number, y: number, z: number, index: number) => number): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) colors.fill(clamp01(at(position.getX(i), position.getY(i), position.getZ(i), i)), i * 3, i * 3 + 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.deleteAttribute('uv');
  return geometry;
}
