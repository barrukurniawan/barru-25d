import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export type Vec3 = [number, number, number];

/** Seeded random numbers from 0 to 1: the same seed always draws the same tree. */
export function createRng(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mix = (a: number, b: number, u: number): number => a + (b - a) * u;

export const mixPoint = (a: Vec3, b: Vec3, u: number): Vec3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];

/**
 * Gives a geometry uv coordinates in metres when it has none: u runs along the surface, v up or across. Brush marks,
 * wood grain and stone spots follow them. Parts with a grain of their own (planks, beams) bring their own uv.
 */
export function surfaceUv(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  if (geometry.getAttribute('uv') && geometry.userData.metricUv) return geometry;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [a, b, c] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    if (b > a && b > c) uv.set([x, z], i * 2);
    else if (a > c) uv.set([z, y], i * 2);
    else uv.set([x, y], i * 2);
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.userData.metricUv = true;
  return geometry;
}

/** Joins parts into one geometry with only position, normal and uv in metres, so that any mix of parts fits together. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const clean = parts.map((part) => {
    surfaceUv(part);
    const flat = part.index ? part.toNonIndexed() : part;
    const bare = new THREE.BufferGeometry();
    bare.setAttribute('position', flat.getAttribute('position'));
    bare.setAttribute('normal', flat.getAttribute('normal'));
    bare.setAttribute('uv', flat.getAttribute('uv'));
    return bare;
  });
  const merged = mergeGeometries(clean, false);
  merged.userData.metricUv = true;
  return merged;
}

/** Gives every triangle its own flat normal: hard, stone-like facets. */
export function facet(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  return flat;
}

/** Presses everything below y = 0 flat onto the ground, so that the lowest point is exactly 0. */
export function pressToGround(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) if (position.getY(i) < 0) position.setY(i, 0);
  return geometry;
}

/** Builds a geometry from corner points and triangles. */
export function fromTriangles(points: Vec3[], triangles: number[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

/** Smooth curve through the given points, sampled into `count` + 1 points. */
export function curve(points: Vec3[], count: number): Vec3[] {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return path.getPoints(count).map((p) => [p.x, p.y, p.z]);
}

/** Closed tube along a line of points. radius(u) runs from the start (u = 0) to the end (u = 1). */
export function tube(points: Vec3[], radius: (u: number) => number, sides = 7): THREE.BufferGeometry {
  const line = points.map((p) => new THREE.Vector3(...p));
  const last = line.length - 1;
  const out: Vec3[] = [];
  const triangles: number[] = [];
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3(1, 0, 0);
  const across = new THREE.Vector3();
  line.forEach((point, i) => {
    tangent.subVectors(line[Math.min(last, i + 1)], line[Math.max(0, i - 1)]).normalize();
    side.addScaledVector(tangent, -side.dot(tangent));
    if (side.lengthSq() < 1e-6) side.set(0, 0, 1).addScaledVector(tangent, -tangent.z);
    side.normalize();
    across.crossVectors(tangent, side).normalize();
    const r = Math.max(1e-4, radius(i / last));
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const c = Math.cos(a) * r;
      const s = Math.sin(a) * r;
      out.push([
        point.x + side.x * c + across.x * s,
        point.y + side.y * c + across.y * s,
        point.z + side.z * c + across.z * s,
      ]);
    }
  });
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b = i * sides + ((j + 1) % sides);
      triangles.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const start = out.push([line[0].x, line[0].y, line[0].z]) - 1;
  const end = out.push([line[last].x, line[last].y, line[last].z]) - 1;
  for (let j = 0; j < sides; j++) {
    const k = (j + 1) % sides;
    triangles.push(start, k, j, end, last * sides + j, last * sides + k);
  }
  return fromTriangles(out, triangles);
}

/** Point on the side of a standing tube at height y: bark lines, collars and holes sit exactly on the trunk. */
export function onTube(points: Vec3[], radius: (u: number) => number, angle: number, y: number): Vec3 {
  const last = points.length - 1;
  let i = 0;
  while (i < last - 1 && points[i + 1][1] < y) i++;
  const part = Math.min(1, Math.max(0, (y - points[i][1]) / (points[i + 1][1] - points[i][1])));
  const r = mix(radius(i / last), radius((i + 1) / last), part);
  const [x, , z] = mixPoint(points[i], points[i + 1], part);
  return [x + Math.cos(angle) * r, y, z + Math.sin(angle) * r];
}

/** Pen stroke in space: thin at both ends, thickest in the middle. */
export function stroke(points: Vec3[], width: number): THREE.BufferGeometry {
  return tube(points, (u) => (width / 2) * Math.pow(Math.sin(Math.PI * (0.04 + u * 0.92)), 0.7), 4);
}

/** Closed blade with a ridge: leaves, grass, palm fronds. half(u) = half width along the spine. */
export function blade(spine: Vec3[], half: (u: number) => number, up: Vec3 = [0, 1, 0], thickness = 0.18): THREE.BufferGeometry {
  const line = spine.map((p) => new THREE.Vector3(...p));
  const last = line.length - 1;
  const out: Vec3[] = [];
  const triangles: number[] = [];
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const upward = new THREE.Vector3(...up);
  line.forEach((point, i) => {
    tangent.subVectors(line[Math.min(last, i + 1)], line[Math.max(0, i - 1)]).normalize();
    side.crossVectors(tangent, upward);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize();
    normal.crossVectors(side, tangent).normalize();
    const w = Math.max(1e-4, half(i / last));
    const h = w * thickness;
    const at = (s: number, n: number): Vec3 => [
      point.x + side.x * s + normal.x * n,
      point.y + side.y * s + normal.y * n,
      point.z + side.z * s + normal.z * n,
    ];
    out.push(at(0, h), at(w, -h * 1.6), at(0, -h), at(-w, -h * 1.6));
  });
  for (let i = 0; i < last; i++) {
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j;
      const b = i * 4 + ((j + 1) % 4);
      triangles.push(a, b, a + 4, b, b + 4, a + 4);
    }
  }
  triangles.push(0, 2, 1, 0, 3, 2);
  const e = last * 4;
  triangles.push(e, e + 1, e + 2, e, e + 2, e + 3);
  return facet(fromTriangles(out, triangles));
}

export interface Lump {
  center: Vec3;
  radius: Vec3;
}

export interface LumpStyle {
  /** triangles along one edge of the ball; 4 = coarse, 7 = smooth */
  detail?: number;
  /** number of small bumps on the surface: they make the scalloped comic edge */
  bumps?: number;
  /** height of the bumps as a share of the radius */
  bumpHeight?: number;
  seed?: number;
  /** points below this height are pressed flat onto it */
  floor?: number;
}

/** Evenly spread directions on a ball. */
export function sphereDirections(count: number, rng: () => number, jitter = 0.25): THREE.Vector3[] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const a = golden * i;
    return new THREE.Vector3(
      Math.cos(a) * r + (rng() - 0.5) * jitter,
      y + (rng() - 0.5) * jitter,
      Math.sin(a) * r + (rng() - 0.5) * jitter,
    ).normalize();
  });
}

/** Distance of the bumpy surface from the middle of the ball, for a unit direction. */
function bumpyRadius({ bumps = 20, bumpHeight = 0.14, seed = 1 }: LumpStyle): (direction: THREE.Vector3) => number {
  const directions = sphereDirections(bumps, createRng(seed));
  const reach = 2.6 / Math.sqrt(bumps);
  return (v) => {
    let nearest = Infinity;
    for (const direction of directions) nearest = Math.min(nearest, v.distanceTo(direction));
    return 1 - bumpHeight + bumpHeight * 1.35 * Math.sqrt(Math.max(0, 1 - (nearest / reach) ** 2));
  };
}

/** Ball made of small round bumps: tree crowns, bushes, clouds. */
export function lumpGeometry(lump: Lump, style: LumpStyle = {}): THREE.BufferGeometry {
  const { detail = 5, floor } = style;
  const radiusAt = bumpyRadius(style);
  const bare = new THREE.IcosahedronGeometry(1, detail);
  bare.deleteAttribute('normal');
  bare.deleteAttribute('uv');
  const geometry = mergeVertices(bare, 1e-4);
  const position = geometry.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    const r = radiusAt(v);
    const y = lump.center[1] + v.y * r * lump.radius[1];
    position.setXYZ(
      i,
      lump.center[0] + v.x * r * lump.radius[0],
      floor === undefined ? y : Math.max(floor, y),
      lump.center[2] + v.z * r * lump.radius[2],
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Turns the normals of a shape towards those of one big simple ellipsoid. The light border then runs once
 * across the whole crown or cloud instead of once across every bump: calm, two-tone, drawn.
 */
export function calmNormals(geometry: THREE.BufferGeometry, center: Vec3, radius: Vec3, amount: number): THREE.BufferGeometry {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const own = new THREE.Vector3();
  const big = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    own.fromBufferAttribute(normal, i);
    big
      .set(
        (position.getX(i) - center[0]) / radius[0] ** 2,
        (position.getY(i) - center[1]) / radius[1] ** 2,
        (position.getZ(i) - center[2]) / radius[2] ** 2,
      )
      .normalize();
    own.lerp(big, amount).normalize();
    normal.setXYZ(i, own.x, own.y, own.z);
  }
  return geometry;
}

/** Points on the outside of a pile of lumps, with the direction they look to. Pass the styles the lumps were built with. */
export function scatterOnLumps(
  lumps: Lump[],
  styles: LumpStyle[],
  count: number,
  rng: () => number,
): { point: THREE.Vector3; normal: THREE.Vector3 }[] {
  const radii = styles.map(bumpyRadius);
  const found: { point: THREE.Vector3; normal: THREE.Vector3 }[] = [];
  for (let tries = 0; tries < count * 30 && found.length < count; tries++) {
    const index = Math.floor(rng() * lumps.length);
    const lump = lumps[index];
    const y = rng() * 1.7 - 0.7;
    const a = rng() * Math.PI * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const d = new THREE.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring);
    const r = radii[index](d);
    const point = new THREE.Vector3(
      lump.center[0] + d.x * r * lump.radius[0],
      lump.center[1] + d.y * r * lump.radius[1],
      lump.center[2] + d.z * r * lump.radius[2],
    );
    const buried = lumps.some(
      (other, i) =>
        i !== index &&
        ((point.x - other.center[0]) / other.radius[0]) ** 2 +
          ((point.y - other.center[1]) / other.radius[1]) ** 2 +
          ((point.z - other.center[2]) / other.radius[2]) ** 2 <
          1.12,
    );
    if (!buried) found.push({ point, normal: d });
  }
  return found;
}

/** Small ink arc lying on a surface. 'hollow' (a bowl) says "here are leaves", 'billow' (a dome) says "round and soft". */
export function leafMark(
  point: THREE.Vector3,
  normal: THREE.Vector3,
  size: number,
  width: number,
  lift = 0.02,
  bend: 'hollow' | 'billow' = 'hollow',
): THREE.BufferGeometry {
  const [from, to] = bend === 'hollow' ? [200, 345] : [150, 20];
  const side = new THREE.Vector3(0, 1, 0).cross(normal);
  if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
  side.normalize();
  const up = new THREE.Vector3().crossVectors(normal, side).normalize();
  const points: Vec3[] = [];
  for (let i = 0; i <= 6; i++) {
    const a = mix(from, to, i / 6) * (Math.PI / 180);
    const p = point
      .clone()
      .addScaledVector(side, Math.cos(a) * size)
      .addScaledVector(up, Math.sin(a) * size * 0.75)
      .addScaledVector(normal, lift);
    points.push([p.x, p.y, p.z]);
  }
  return stroke(points, width);
}

/** Smooth random line that repeats after `period` metres, values about -1 to 1. */
export function periodicNoise(period: number, seed: number, harmonics: number[] = [1, 2, 3, 5]): (x: number) => number {
  const rng = createRng(seed);
  const waves = harmonics.map((n) => ({ n, phase: rng() * Math.PI * 2, size: (0.6 + rng() * 0.4) / Math.sqrt(n) }));
  const total = waves.reduce((sum, wave) => sum + wave.size, 0);
  return (x) => waves.reduce((sum, w) => sum + w.size * Math.sin((x / period) * Math.PI * 2 * w.n + w.phase), 0) / total;
}

/** Sheet of quads: x from -width/2 to width/2, v from 0 (back) to 1 (front). shape gives the height and z of a point. */
export function sheet(width: number, columns: number, rows: number, shape: (x: number, v: number) => { y: number; z: number }): THREE.BufferGeometry {
  const points: Vec3[] = [];
  const triangles: number[] = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const x = (i / columns - 0.5) * width;
      const { y, z } = shape(x, j / rows);
      points.push([x, y, z]);
    }
  }
  const stride = columns + 1;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * stride + i;
      triangles.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }
  return fromTriangles(points, triangles);
}

/** Flat patch with a wavy or pointed border, lying at height y. */
export function patch(cx: number, cz: number, rx: number, rz: number, y: number, rng: () => number, corners = 14, rough = 0.3): THREE.BufferGeometry {
  const points: Vec3[] = [[cx, y, cz]];
  const triangles: number[] = [];
  for (let i = 0; i < corners; i++) {
    const a = (i / corners) * Math.PI * 2;
    const r = 1 - rough * rng();
    points.push([cx + Math.cos(a) * rx * r, y, cz + Math.sin(a) * rz * r]);
  }
  for (let i = 0; i < corners; i++) triangles.push(0, 1 + ((i + 1) % corners), 1 + i);
  return fromTriangles(points, triangles);
}

export interface FoliageStyle {
  /** triangles along one edge of the ball every lobe is pressed out of */
  detail?: number;
  /** leaf bunches: [size in metres, how far they stand out in metres], big ones first */
  bunches?: [number, number][];
  seed?: number;
}

/**
 * One crown of leaves out of several lobes, as one mesh. All lobes are pushed out by the same field of leaf bunches with pointed
 * ends, so the edge is ragged all round, the lobes grow into each other and no ball is left. Give it calmNormals for one shared shadow.
 */
export function foliageGeometry(lobes: Lump[], style: FoliageStyle = {}): THREE.BufferGeometry {
  const { detail = 16, bunches = [[1.1, 0.42], [0.46, 0.36]], seed = 1 } = style;
  const dice = (x: number, y: number, z: number, k: number): number => {
    const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3 + seed * 13.7) * 43758.5453;
    return h - Math.floor(h);
  };
  // 1 in the middle of a bunch, 0 in the gap between two; the bunches hang, so they are longer than wide
  const bunch = (x: number, y: number, z: number, cell: number): number => {
    const [px, py, pz] = [x / cell, (y / cell) * 0.8, z / cell];
    const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
    let near = 9;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          const [a, b, c] = [cx + i, cy + j, cz + k];
          near = Math.min(near, Math.hypot(px - a - dice(a, b, c, 1), py - b - dice(a, b, c, 2), pz - c - dice(a, b, c, 3)));
        }
    return Math.max(0, 1 - near);
  };
  const parts = lobes.map((lobe) => {
    const bare = new THREE.IcosahedronGeometry(1, detail);
    bare.deleteAttribute('normal');
    bare.deleteAttribute('uv');
    const geometry = mergeVertices(bare, 1e-4);
    const position = geometry.getAttribute('position');
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();
    const deep: boolean[] = [];
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).normalize();
      n.set(v.x / lobe.radius[0], v.y / lobe.radius[1], v.z / lobe.radius[2]).normalize();
      v.set(lobe.center[0] + v.x * lobe.radius[0], lobe.center[1] + v.y * lobe.radius[1], lobe.center[2] + v.z * lobe.radius[2]);
      deep.push(lobes.some((other) => other !== lobe && Math.hypot((v.x - other.center[0]) / other.radius[0], (v.y - other.center[1]) / other.radius[1], (v.z - other.center[2]) / other.radius[2]) < 0.72));
      let out = 0;
      for (const [cell, height] of bunches) out += height * (bunch(v.x, v.y, v.z, cell) - 0.42) * 1.5;
      // the tips look a little downwards
      position.setXYZ(i, v.x + n.x * out, v.y + n.y * out - Math.max(0, out) * 0.35, v.z + n.z * out);
    }
    // what lies deep inside another lobe is never seen
    const index = geometry.getIndex()!;
    const keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (!t.every((q) => deep[q])) keep.push(...t);
    }
    geometry.setIndex(keep);
    geometry.computeVertexNormals();
    return geometry;
  });
  return merge(parts);
}

/** Points on the outside of a mesh with the direction they look to. `inside(p)` = true drops a point. */
export function spotsOn(geometry: THREE.BufferGeometry, count: number, rng: () => number, inside: (point: THREE.Vector3) => boolean = () => false): { point: THREE.Vector3; normal: THREE.Vector3 }[] {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const found: { point: THREE.Vector3; normal: THREE.Vector3 }[] = [];
  for (let tries = 0; tries < count * 20 && found.length < count; tries++) {
    const i = Math.floor(rng() * position.count);
    const point = new THREE.Vector3().fromBufferAttribute(position, i);
    if (!inside(point)) found.push({ point, normal: new THREE.Vector3().fromBufferAttribute(normal, i) });
  }
  return found;
}

/** Pointed leaf, slightly folded along the middle. `along` = where the tip looks, `normal` = its upper side. */
export function leafBlade(point: THREE.Vector3, along: THREE.Vector3, normal: THREE.Vector3, length: number, width: number): THREE.BufferGeometry {
  const y = along.clone().normalize();
  const x = y.clone().cross(normal).normalize();
  const z = x.clone().cross(y).normalize();
  const at = (a: number, b: number, c: number): number[] => point.clone().addScaledVector(x, a * width).addScaledVector(y, b * length).addScaledVector(z, c * width).toArray();
  const geometry = new THREE.BufferGeometry();
  const rows: [number, number, number][] = [[0, 0.03, 0], [0.2, 0.34, 0.06], [0.42, 0.5, 0.1], [0.62, 0.43, 0.08], [0.82, 0.22, 0], [1, 0.0, -0.1]];
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(rows.flatMap(([b, a, c]) => [at(a, b, c - a * 0.25), at(0, b, c), at(-a, b, c - a * 0.25)]).flat(), 3));
  geometry.setIndex(rows.slice(1).flatMap((_, i) => [0, 1].flatMap((k) => { const q = i * 3 + k; return [q, q + 3, q + 1, q + 1, q + 3, q + 4]; })));
  geometry.computeVertexNormals();
  return geometry;
}
