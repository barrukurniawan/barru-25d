import * as THREE from 'three';
import { createRng, curve, facet, fromTriangles, merge, mix, pressToGround, surfaceUv, tube, type Vec3 } from './shapes';
import type { MeshStyle, ToonKit } from './toonStyle';
import type { ColorSlot } from './types';

/**
 * Carpenter's tools for buildings, props and vehicles. Everything is made of single pieces (planks, beams, stones,
 * tiles). Each piece gets a number in its uv, and engine/world3d.js gives every number its own ink line and tone.
 */

export type Grain = 'x' | 'y' | 'z';

const PIECES = 120;

/** Numbers one piece. uv must be local (within 8 m of 0), so call it before the piece is moved to its place. */
export function piece(geometry: THREE.BufferGeometry, index: number): THREE.BufferGeometry {
  surfaceUv(geometry);
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const shift = 1024 + 16 * (((index % PIECES) + PIECES) % PIECES);
  for (let i = 0; i < uv.count; i++) uv.setX(i, Math.max(-7.9, Math.min(7.9, uv.getX(i))) + shift);
  return geometry;
}

/** Turns the grain of a piece along the given local axis. */
export function grain(geometry: THREE.BufferGeometry, axis: Grain): THREE.BufferGeometry {
  geometry.deleteAttribute('uv');
  geometry.userData.metricUv = false;
  surfaceUv(geometry);
  if (axis === 'x') return geometry;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [a, b, c] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    if (axis === 'y') uv.setXY(i, b > a && b > c ? x : y, a > c ? z : x);
    else uv.setXY(i, c > a && c > b ? x : z, a > b ? y : x);
  }
  return geometry;
}

export interface BoxStyle {
  /** metres every corner may be off, for a hand-made look */
  wobble?: number;
  rng?: () => number;
  /** size of the top compared with the bottom */
  taper?: number;
  taperZ?: number;
  grain?: Grain;
}

/** Box with its origin in the middle of the bottom face. */
export function box(width: number, height: number, depth: number, style: BoxStyle = {}): THREE.BufferGeometry {
  const { wobble = 0, rng = () => 0.5, taper = 1, taperZ = taper } = style;
  const corners: Vec3[] = [];
  const off = (): number => (rng() - 0.5) * wobble;
  for (const level of [0, 1]) {
    for (const [sx, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      corners.push([(sx * width * (level ? taper : 1)) / 2 + off(), level * height + (level ? off() : 0), (sz * depth * (level ? taperZ : 1)) / 2 + off()]);
    }
  }
  const quads = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7], [3, 2, 1, 0]];
  const geometry = facet(fromTriangles(corners, quads.flatMap(([a, b, c, d]) => [a, b, c, a, c, d])));
  return grain(geometry, style.grain ?? 'x');
}

/** Square timber from a to b. `face` is the direction its broad side looks at. */
export function beam(a: Vec3, b: Vec3, width: number, depth: number, style: BoxStyle & { face?: Vec3 } = {}): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a);
  const x = new THREE.Vector3(...b).sub(from);
  const length = x.length();
  const geometry = box(length, width, depth, { ...style, taper: 1, taperZ: 1 });
  geometry.translate(length / 2, -width / 2, 0);
  x.normalize();
  const z = new THREE.Vector3(...(style.face ?? [0, 0, 1]));
  if (Math.abs(z.dot(x)) > 0.98) z.set(1, 0, 0);
  z.addScaledVector(x, -z.dot(x)).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  return keepUv(geometry, (part) => part.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(from)));
}

function keepUv(geometry: THREE.BufferGeometry, change: (geometry: THREE.BufferGeometry) => void): THREE.BufferGeometry {
  surfaceUv(geometry);
  change(geometry);
  return geometry;
}

/** Round trunk or pole along local X, centred. */
export function pole(length: number, radius: number, sides = 10, taper = 1): THREE.BufferGeometry {
  return tube([[-length / 2, 0, 0], [0, 0, 0], [length / 2, 0, 0]], (u) => radius * mix(1, taper, u), sides);
}

/** Cylinder that stands on y = 0, with its own top and bottom radius. */
export function drum(bottom: number, top: number, height: number, sides = 24, open = false): THREE.BufferGeometry {
  const geometry = new THREE.CylinderGeometry(top, bottom, height, sides, 1, open);
  geometry.translate(0, height / 2, 0);
  geometry.deleteAttribute('uv');
  const position = geometry.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) uv.set([Math.atan2(position.getX(i), position.getZ(i)) * bottom, position.getY(i)], i * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.userData.metricUv = true;
  return geometry;
}

/** Dressed stone, centred in X and Y, back on z = 0, its rounded face looks to +Z. */
export function stone(width: number, height: number, depth: number, rng: () => number, corners = 9): THREE.BufferGeometry {
  const turn = rng() * 0.5;
  const outline = Array.from({ length: corners }, (_, i) => {
    const a = ((i + turn) / corners) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = (0.5 / Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, 0.2)) * (0.93 + rng() * 0.07);
    return [c * r * width, s * r * height] as const;
  });
  const bevel = Math.min(0.045, Math.min(width, height) * 0.16);
  const rings = [
    { x: 1 - (bevel * 2) / width, y: 1 - (bevel * 2) / height, z: depth },
    { x: 1, y: 1, z: depth - bevel * 0.8 },
    { x: 1, y: 1, z: 0 },
  ];
  const points: Vec3[] = [[0, 0, depth]];
  rings.forEach((ring) => outline.forEach(([x, y]) => points.push([x * ring.x, y * ring.y, ring.z])));
  const triangles: number[] = [];
  for (let i = 0; i < corners; i++) {
    const n = (i + 1) % corners;
    triangles.push(0, 1 + i, 1 + n);
    for (let r = 0; r < 2; r++) {
      const a = 1 + r * corners;
      const b = a + corners;
      triangles.push(a + i, b + i, a + n, a + n, b + i, b + n);
    }
  }
  return grain(facet(fromTriangles(points, triangles)), 'x');
}

/** Rows of stones in running bond. Lengths of a row always add up to `width`; the first and last stone end on the border. */
export function courses(
  width: number,
  height: number,
  rowHeight: number,
  rng: () => number,
  place: (x: number, y: number, w: number, h: number, row: number) => void,
  ratio = 1.7,
): void {
  const rows = Math.max(1, Math.round(height / rowHeight));
  const h = height / rows;
  for (let row = 0; row < rows; row++) {
    const count = Math.max(1, Math.round(width / (h * ratio)));
    const lengths = Array.from({ length: count + (row % 2) }, (_, i) => (row % 2 && (i === 0 || i === count) ? 0.5 : 1) * (0.78 + rng() * 0.44));
    const scale = width / lengths.reduce((sum, length) => sum + length, 0);
    let x = -width / 2;
    for (const length of lengths) {
      place(x + (length * scale) / 2, (row + 0.5) * h, length * scale, h, row);
      x += length * scale;
    }
  }
}

export type ArchKind = 'round' | 'pointed' | 'flat' | 'segment';

/** Outline of a door or window opening, bottom middle on [0, 0], counter-clockwise. */
export function archOutline(width: number, height: number, kind: ArchKind = 'round', steps = 10): [number, number][] {
  const w = width / 2;
  const points: [number, number][] = [[-w, 0], [w, 0]];
  if (kind === 'flat') return [...points, [w, height], [-w, height]];
  if (kind === 'segment') {
    const rise = width * 0.16;
    for (let i = 0; i <= steps; i++) {
      const u = 1 - (2 * i) / steps;
      points.push([w * u, height - rise * u * u]);
    }
    return points;
  }
  const spring = height - (kind === 'round' ? w : width * 0.8);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    if (kind === 'round') points.push([Math.cos(u * Math.PI) * w, spring + Math.sin(u * Math.PI) * w]);
    else {
      const side = u < 0.5 ? 1 : -1;
      const a = Math.min(u, 1 - u) * 2 * Math.acos(0.5) * 1.0;
      points.push([side * (Math.cos(a) * width - w), spring + Math.sin(a) * width * 0.924]);
    }
  }
  return points;
}

/** Flat shape with thickness: from z = 0 to z = depth. Holes are outlines too. */
export function plate(outline: [number, number][], depth: number, holes: [number, number][][] = []): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  holes.forEach((hole) => shape.holes.push(new THREE.Path(hole.map(([x, y]) => new THREE.Vector2(x, y)))));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Roof tile or wooden shingle: x across, y runs DOWN the slope from 0 to length, z is up. */
export function tileShape(width: number, length: number, thickness: number, round = 0.72): THREE.BufferGeometry {
  const w = width / 2;
  const outline: [number, number][] = [[-w, 0], [w, 0], [w, length * round], [w * 0.55, length], [-w * 0.55, length], [-w, length * round]];
  const points: Vec3[] = [];
  outline.forEach(([x, y]) => points.push([x, y, mix(0.25, 1, y / length) * thickness]));
  outline.forEach(([x, y]) => points.push([x, y, -thickness * 0.4]));
  const triangles = [0, 1, 2, 0, 2, 5, 2, 3, 4, 2, 4, 5];
  for (let i = 1; i < 6; i++) {
    const n = (i + 1) % 6;
    triangles.push(i, i + 6, n, n, i + 6, n + 6);
  }
  return grain(facet(fromTriangles(points, triangles)), 'y');
}

/** Collects pieces by mesh, so that a whole house ends up in a handful of draw calls. */
export class Builder {
  private readonly bins = new Map<string, { slot: ColorSlot; style: MeshStyle; parts: THREE.BufferGeometry[] }>();
  private readonly frames: THREE.Matrix4[] = [new THREE.Matrix4()];
  private readonly strokes: THREE.BufferGeometry[] = [];
  private count = 0;

  constructor(readonly kit: ToonKit, readonly rng: () => number) {}

  /** Declares a mesh. Pieces are put into it by name. */
  bin(name: string, slot: ColorSlot, style: MeshStyle = {}): this {
    this.bins.set(name, { slot, style: { hardEdges: true, inkDepth: 0.03, outline: 0.012, ...style }, parts: [] });
    return this;
  }

  /** Everything put inside `draw` is measured from this place. */
  inside(at: Vec3, turn: Vec3 | number, draw: () => void): void {
    this.frames.push(new THREE.Matrix4().multiplyMatrices(this.frame, placement(at, typeof turn === 'number' ? [0, turn, 0] : turn)));
    draw();
    this.frames.pop();
  }

  private get frame(): THREE.Matrix4 {
    return this.frames[this.frames.length - 1];
  }

  /** Adds one piece. */
  put(name: string, geometry: THREE.BufferGeometry, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]): void {
    this.set(name, geometry, placement(at, turn));
  }

  /** Adds one piece with a ready matrix. `single` = false keeps it part of the big surface it belongs to. */
  set(name: string, geometry: THREE.BufferGeometry, matrix: THREE.Matrix4, single = true): void {
    const bin = this.bins.get(name);
    if (!bin) throw new Error(`Builder: no bin "${name}"`);
    if (single) piece(geometry, this.count++);
    else surfaceUv(geometry);
    bin.parts.push(geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.frame, matrix)));
  }

  /** A plain surface without a piece number: walls, slabs. */
  fill(name: string, geometry: THREE.BufferGeometry, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]): void {
    this.set(name, geometry, placement(at, turn), false);
  }

  /** Drawn ink stroke. */
  ink(geometry: THREE.BufferGeometry, at: Vec3 = [0, 0, 0], turn: Vec3 = [0, 0, 0]): void {
    this.strokes.push(geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.frame, placement(at, turn))));
  }

  /** Turns everything collected so far into meshes of `target` and starts again with empty bins. `grounded` cuts off whatever dips below y = 0. */
  flush(target: THREE.Object3D, prefix = '', grounded = false): void {
    const title = (name: string): string => (prefix ? prefix + name[0].toUpperCase() + name.slice(1) : name);
    for (const [name, bin] of this.bins) {
      if (!bin.parts.length) continue;
      target.add(this.kit.mesh(grounded ? pressToGround(merge(bin.parts)) : merge(bin.parts), bin.slot, title(name), bin.style));
      bin.parts = [];
    }
    if (this.strokes.length) target.add(this.kit.line(merge(this.strokes.splice(0)), title('strokes')));
  }
}

export function placement(at: Vec3, turn: Vec3 = [0, 0, 0]): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn, 'YXZ')).setPosition(...at);
}

export interface GableRoof {
  /** along the ridge (X), overhang included */
  length: number;
  /** from the ridge to the eaves, measured flat (Z), overhang included */
  run: number;
  eave: number;
  ridge: number;
  /** how far the middle of the ridge hangs down */
  sag?: number;
  /** how far the slope bends inwards, 0 = straight */
  flare?: number;
}

/** Point on the slope. u = -0.5..0.5 along the ridge, v = 0 ridge .. 1 eaves, side = 1 front, -1 back. */
export function roofPoint(roof: GableRoof, u: number, v: number, side: number): THREE.Vector3 {
  const { sag = 0, flare = 0 } = roof;
  const y = mix(roof.ridge, roof.eave, v) - flare * 4 * v * (1 - v) - sag * (1 - 4 * u * u) * (1 - v * 0.7);
  return new THREE.Vector3(u * roof.length, y, side * roof.run * v);
}

/** Height of the slope over a point z metres in front of the ridge. */
export function roofHeight(roof: GableRoof, z: number, u = 0.5): number {
  return roofPoint(roof, u, Math.min(1, Math.abs(z) / roof.run), 1).y;
}

interface Slope {
  x: THREE.Vector3;
  down: THREE.Vector3;
  out: THREE.Vector3;
}

function slopeAt(roof: GableRoof, u: number, v: number, side: number): Slope {
  const e = 0.01;
  const down = roofPoint(roof, u, Math.min(1, v + e), side).sub(roofPoint(roof, u, Math.max(0, v - e), side)).normalize();
  const x = roofPoint(roof, u + e, v, side).sub(roofPoint(roof, u - e, v, side)).normalize();
  const out = new THREE.Vector3().crossVectors(x, down).normalize();
  if (out.y < 0) out.negate();
  return { x, down, out };
}

export interface RoofCover {
  /** bin of the tiles */
  tiles: string;
  /** bin of the boards under the tiles and of the ridge */
  boards: string;
  tileWidth?: number;
  courses?: number;
  thickness?: number;
  /** wooden shingles are square, tiles are round at the bottom */
  round?: number;
  /** false for a side nobody sees */
  back?: boolean;
  /** leaves tiles out, for example where a dormer or a front gable cuts through; x and z in metres */
  skip?: (x: number, z: number, y: number) => boolean;
  /** share of broken or missing tiles */
  worn?: number;
}

/** Boards, tiles, ridge and verge boards of a gable roof. The ridge runs along X. */
export function coverRoof(b: Builder, roof: GableRoof, cover: RoofCover): void {
  const { rng } = b;
  const { tileWidth = 0.36, courses: rows = 9, thickness = 0.045, round = 0.72, worn = 0 } = cover;
  const sides = cover.back === false ? [1] : [1, -1];
  const slant = Math.hypot(roof.run, roof.ridge - roof.eave);
  for (const side of [1, -1]) {
    const [nu, nv] = [6, 6];
    const points: Vec3[] = [];
    for (const layer of [0, 1]) {
      for (let i = 0; i <= nu; i++) {
        for (let j = 0; j <= nv; j++) {
          const p = roofPoint(roof, i / nu - 0.5, j / nv, side).addScaledVector(slopeAt(roof, i / nu - 0.5, j / nv, side).out, layer ? -0.13 : -0.01);
          points.push([p.x, p.y, p.z]);
        }
      }
    }
    const id = (layer: number, i: number, j: number): number => layer * (nu + 1) * (nv + 1) + i * (nv + 1) + j;
    const triangles: number[] = [];
    const quad = (a: number, c: number, d: number, e: number): void => {
      if (side > 0) triangles.push(a, c, d, a, d, e);
      else triangles.push(a, d, c, a, e, d);
    };
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        quad(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j + 1), id(0, i + 1, j));
        quad(id(1, i, j), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1));
      }
      quad(id(0, i, nv), id(1, i, nv), id(1, i + 1, nv), id(0, i + 1, nv));
    }
    for (let j = 0; j < nv; j++) {
      quad(id(0, 0, j), id(1, 0, j), id(1, 0, j + 1), id(0, 0, j + 1));
      quad(id(0, nu, j), id(0, nu, j + 1), id(1, nu, j + 1), id(1, nu, j));
    }
    b.fill(cover.boards, facet(fromTriangles(points, triangles)));
  }
  for (const side of sides) {
    const perRow = Math.max(2, Math.round(roof.length / tileWidth));
    const w = roof.length / perRow;
    const step = 1 / rows;
    for (let row = 0; row < rows; row++) {
      const shift = row % 2 ? 0.5 : 0;
      for (let i = 0; i < perRow + (shift ? 1 : 0); i++) {
        const left = Math.max(0, (i - shift) * w);
        const right = Math.min(roof.length, (i - shift + 1) * w);
        const u = (left + right) / 2 / roof.length - 0.5;
        const top = Math.max(0, row * step - step * 0.35);
        const at = roofPoint(roof, u, top, side);
        const middle = roofPoint(roof, u, (row + 0.5) * step, side);
        if (cover.skip?.(middle.x, middle.z, middle.y) || (worn && rng() < worn)) continue;
        const { x, down, out } = slopeAt(roof, u, (row + 0.4) * step, side);
        const length = slant * step * 1.42 * (0.96 + rng() * 0.1);
        const tile = tileShape((right - left) * 0.965, length, thickness * (0.8 + rng() * 0.5), round);
        if (side < 0) x.negate();
        const spin = (rng() - 0.5) * 0.05;
        const tilt = 0.035 + rng() * 0.025;
        const basis = new THREE.Matrix4().makeBasis(x, down, out);
        // makeBasis with x, down, out is left-handed on one side; mirror x there so that faces keep looking outwards
        if (basis.determinant() < 0) basis.makeBasis(x.negate(), down, out);
        basis.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, 0, spin)));
        b.set(cover.tiles, tile, basis.setPosition(at.addScaledVector(out, 0.012)));
      }
    }
  }
  // ridge: overlapping caps
  const caps = Math.max(3, Math.round(roof.length / 0.5));
  for (let i = 0; i < caps; i++) {
    const p = roofPoint(roof, (i + 0.5) / caps - 0.5, 0, 1);
    const cap = tube([[-0.29, 0, 0], [0, 0, 0], [0.29, 0, 0]], (u) => mix(0.105, 0.125, u), 8);
    b.put(cover.tiles, cap, [p.x, p.y + 0.02, 0], [0, 0, (rng() - 0.5) * 0.05]);
  }
  // verge boards along both gables
  for (const end of [-1, 1]) {
    for (const side of [1, -1]) {
      for (let j = 0; j < 3; j++) {
        const p = roofPoint(roof, end * 0.5, j / 3, side);
        const q = roofPoint(roof, end * 0.5, (j + 1) / 3, side);
        const out = slopeAt(roof, end * 0.49, (j + 0.5) / 3, side).out.multiplyScalar(-0.05);
        p.add(out).setX(p.x + end * 0.03);
        q.add(out).setX(q.x + end * 0.03);
        b.put(cover.boards, beam([p.x, p.y, p.z], [q.x, q.y, q.z], 0.2, 0.07, { face: [1, 0, 0] }));
      }
    }
  }
}

/** Wall that fills the triangle under a gable roof; it stands in the plane x = 0 of the roof's own frame, thickness to +X. */
export function gableOutline(roof: GableRoof, half: number, from: number, inset = 0.12): [number, number][] {
  const outline: [number, number][] = [[-half, from], [half, from]];
  for (let i = 0; i <= 10; i++) {
    const z = half * (1 - (2 * i) / 10);
    outline.push([z, roofHeight(roof, z) - inset]);
  }
  return outline;
}

export interface WindowStyle {
  width: number;
  height: number;
  /** panes across and up */
  columns?: number;
  rows?: number;
  arch?: ArchKind;
  /** bins */
  glow?: string;
  frame?: string;
  shutters?: string;
  /** how far the shutters stand open, radians from the wall */
  open?: number;
  /** thickness of the frame boards */
  board?: number;
  sill?: boolean;
}

/** Window on a wall: origin in the middle of its bottom edge, the wall face is z = 0, outside is +Z. */
export function windowUnit(b: Builder, style: WindowStyle): void {
  const { width: w, height: h, columns = 2, rows = 2, arch = 'flat', glow = 'glow', frame = 'trim', shutters, open = 0.3, board = 0.09, sill = true } = style;
  const { rng } = b;
  b.fill(glow, plate(archOutline(w, h, arch), 0.03), [0, 0, 0.005]);
  const ring = archOutline(w + board * 2, h + board * 2, arch).map(([x, y]) => [x, y - board] as [number, number]);
  b.put(frame, plate(ring, 0.085, [archOutline(w, h, arch)]));
  const bar = 0.035;
  for (let i = 1; i < columns; i++) b.put(frame, box(bar, h - (arch === 'flat' ? 0 : 0.02), 0.055, { grain: 'y' }), [(i / columns - 0.5) * w, 0, 0.028]);
  const top = arch === 'flat' ? h : h - w * 0.5;
  for (let j = 1; j <= rows - (arch === 'flat' ? 1 : 0); j++) b.put(frame, box(w, bar, 0.05), [0, (j / rows) * top - bar / 2, 0.026]);
  if (sill) b.put(frame, box(w + board * 4, 0.075, 0.2, { wobble: 0.012, rng }), [0, -board - 0.05, 0.08]);
  if (shutters) {
    for (const side of [-1, 1]) {
      b.inside([side * (w / 2 + board * 0.6), -0.02, 0.08], side * -open, () => {
        const boards = 3;
        const leaf = w * 0.52;
        for (let i = 0; i < boards; i++) b.put(shutters, box(leaf / boards - 0.008, h + 0.04, 0.035, { grain: 'y', wobble: 0.008, rng }), [side * ((i + 0.5) / boards) * leaf, 0, 0]);
        for (const y of [0.18, 0.78]) b.put(shutters, box(leaf * 0.94, 0.07, 0.03), [side * leaf * 0.5, y * h, 0.03]);
      });
    }
  }
}

/** Door leaf of vertical boards: hinge on x = 0, the leaf reaches to +X, bottom on y = 0, front looks to +Z. */
export function doorLeaf(b: Builder, width: number, height: number, arch: ArchKind, bins: { boards: string; iron: string }, count = 5): void {
  const { rng } = b;
  const top = (x: number): number => {
    const u = (x / width) * 2 - 1;
    if (arch === 'flat') return height;
    if (arch === 'segment') return height - width * 0.16 * u * u;
    return height - width / 2 + Math.sqrt(Math.max(0, 1 - u * u)) * (width / 2);
  };
  const w = width / count;
  for (let i = 0; i < count; i++) {
    const [l, r] = [i * w + 0.005, (i + 1) * w - 0.005];
    const outline: [number, number][] = [[l, 0], [r, 0], [r, top(r)], [(l + r) / 2, top((l + r) / 2)], [l, top(l)]];
    b.put(bins.boards, grain(plate(outline, 0.055 + rng() * 0.012), 'y'));
  }
  for (const y of [0.2, 0.68]) {
    b.put(bins.iron, box(width * 0.82, 0.065, 0.02), [width * 0.42, y * height, 0.075]);
    b.put(bins.iron, new THREE.OctahedronGeometry(0.07), [width * 0.84, y * height + 0.033, 0.075]);
  }
  b.put(bins.iron, new THREE.TorusGeometry(0.065, 0.016, 6, 14), [width * 0.86, height * 0.46, 0.1]);
}

/** Small lantern that hangs from its origin. */
export function lantern(b: Builder, size: number, bins: { iron: string; glow: string }): void {
  const s = size;
  b.put(bins.iron, new THREE.TorusGeometry(0.12 * s, 0.025 * s, 5, 12), [0, -0.1 * s, 0]);
  b.put(bins.iron, new THREE.ConeGeometry(0.3 * s, 0.22 * s, 6), [0, -0.32 * s, 0]);
  b.fill(bins.glow, new THREE.CylinderGeometry(0.2 * s, 0.15 * s, 0.44 * s, 6), [0, -0.65 * s, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    b.put(bins.iron, beam([Math.sin(a) * 0.215 * s, -0.43 * s, Math.cos(a) * 0.215 * s], [Math.sin(a) * 0.165 * s, -0.87 * s, Math.cos(a) * 0.165 * s], 0.035 * s, 0.035 * s));
  }
  b.put(bins.iron, new THREE.CylinderGeometry(0.19 * s, 0.13 * s, 0.08 * s, 6), [0, -0.9 * s, 0]);
}

/** Climbing leaves along a path on a wall; `out` is the direction away from the wall. */
export function ivy(b: Builder, bins: string[], path: Vec3[], out: Vec3, spread: number, count: number): void {
  const { rng } = b;
  const line = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
  const z = new THREE.Vector3(...out).normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  for (let i = 0; i < count; i++) {
    const u = rng();
    const p = line.getPoint(u);
    const reach = spread * (1 - u * 0.55);
    p.addScaledVector(x, (rng() + rng() - 1) * reach).y += (rng() - 0.5) * reach;
    const s = 0.1 + rng() * 0.08;
    const leaf = facet(fromTriangles([[0, 0, 0.03], [-0.55, 0.12, 0], [-0.38, -0.5, 0], [0, -1, -0.05], [0.38, -0.5, 0], [0.55, 0.12, 0], [0, 0.32, 0]], [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1]));
    leaf.scale(s, s, s);
    p.addScaledVector(z, 0.03 + rng() * 0.06);
    b.set(bins[rng() < 0.62 ? 0 : bins.length - 1], leaf, new THREE.Matrix4().makeBasis(x, new THREE.Vector3(0, 1, 0), z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.25 - rng() * 0.3, (rng() - 0.5) * 0.7, (rng() - 0.5) * 1.3))).setPosition(p));
  }
}

/** Round roof (cone) with tiles, its eaves on y = 0. */
export function coneRoof(b: Builder, radius: number, height: number, cover: { tiles: string; boards: string; courses?: number; tileWidth?: number; flare?: number }): void {
  const { rng } = b;
  const { courses: rows = 9, tileWidth = 0.5, flare = 0.12 } = cover;
  const at = (v: number): { r: number; y: number } => ({ r: radius * (v - flare * Math.sin(v * Math.PI) * 0.9), y: height * (1 - v) - flare * height * 0.25 * Math.sin(v * Math.PI) });
  const profile = Array.from({ length: 9 }, (_, i) => at(i / 8)).map(({ r, y }) => new THREE.Vector2(Math.max(0.001, r - 0.03), y - 0.02));
  const core = new THREE.LatheGeometry([...profile, new THREE.Vector2(0.001, -0.02)].reverse(), 28);
  core.deleteAttribute('uv');
  b.fill(cover.boards, core);
  const slant = Math.hypot(radius, height) / rows;
  for (let row = 0; row < rows; row++) {
    const top = at(Math.max(0, row / rows - 0.3 / rows));
    const low = at((row + 1) / rows);
    const count = Math.max(5, Math.round((low.r * Math.PI * 2) / tileWidth));
    const w = (low.r * Math.PI * 2) / count;
    for (let i = 0; i < count; i++) {
      const a = ((i + (row % 2) * 0.5) / count) * Math.PI * 2;
      const out2 = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      const down = new THREE.Vector3(out2.x * (low.r - top.r), low.y - top.y, out2.z * (low.r - top.r)).normalize();
      const x = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
      let out = new THREE.Vector3().crossVectors(x, down);
      if (out.dot(out2) < 0) {
        x.negate();
        out = new THREE.Vector3().crossVectors(x, down);
      }
      const tile = tileShape(w * 0.97, slant * 1.36 * (0.96 + rng() * 0.1), 0.05);
      const basis = new THREE.Matrix4().makeBasis(x, down, out).multiply(new THREE.Matrix4().makeRotationX(0.05 + rng() * 0.02));
      b.set(cover.tiles, tile, basis.setPosition(out2.x * top.r, top.y, out2.z * top.r));
    }
  }
}

/** Cloth flag: the pole side is x = 0, it flies to +X, top edge on y = 0. */
export function flagGeometry(length: number, height: number, tails = 0.3): THREE.BufferGeometry {
  const [nx, ny] = [12, 4];
  const points: Vec3[] = [];
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= ny; j++) {
      const cut = tails * length * (1 - Math.abs(1 - (2 * j) / ny)) * (i / nx);
      points.push([(i / nx) * length - cut, -(j / ny) * height, 0]);
    }
  }
  const triangles: number[] = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const a = i * (ny + 1) + j;
      triangles.push(a, a + 1, a + ny + 2, a, a + ny + 2, a + ny + 1);
    }
  }
  const geometry = surfaceUv(fromTriangles(points, triangles));
  geometry.userData.rest = points;
  return geometry;
}

/** Lets a flag fly. The picture depends on `elapsed` only. */
export function waveFlag(geometry: THREE.BufferGeometry, elapsed: number, strength = 1): void {
  const rest = geometry.userData.rest as Vec3[];
  const position = geometry.getAttribute('position');
  const length = rest[rest.length - 1][0] || 1;
  rest.forEach(([x, y], i) => {
    const u = x / length;
    const phase = elapsed * 5.2 - u * 5.4 + y * 0.8;
    position.setXYZ(i, x * (1 - 0.05 * strength), y - u * u * length * 0.1 + Math.sin(phase * 0.5) * 0.04 * u * length, Math.sin(phase) * u * length * 0.13 * strength);
  });
  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

/** Stones scattered over a wall in rows: `share` of them are drawn, the rest stays plain wall. */
export function drawnStones(
  b: Builder,
  bins: string[],
  width: number,
  height: number,
  rowHeight: number,
  share: number,
  place: (x: number, y: number) => THREE.Matrix4 | null,
  thickness = 0.05,
  ratio = 1.7,
): void {
  const { rng } = b;
  const patchy = createRng(Math.floor(rng() * 1e6));
  const spots = Array.from({ length: Math.max(3, Math.round((width * height) / (rowHeight * rowHeight * 26))) }, () => [(patchy() - 0.5) * width, patchy() * height, (1.2 + patchy() * 2) * rowHeight * 1.6] as const);
  courses(width, height, rowHeight, rng, (x, y, w, h) => {
    const near = share >= 1 || spots.some(([sx, sy, r]) => Math.hypot((x - sx) * 0.7, y - sy) < r * share * 2);
    const matrix = near ? place(x, y) : null;
    if (matrix) b.set(bins[rng() < 0.68 ? 0 : bins.length - 1], stone(w - 0.03, h - 0.03, thickness * (0.75 + rng() * 0.6), rng), matrix);
  }, ratio);
}

/**
 * Cloth, paper or leather along a profile in the XY plane, `width` metres across Z. `thickness` goes to the left side of
 * the profile (up, when it runs to +X). shape() may bend every point; u runs along the profile, v across.
 */
export function strip(
  profile: [number, number][],
  width: number,
  thickness: number,
  columns = 1,
  shape: (point: Vec3, u: number, v: number) => Vec3 = (point) => point,
): THREE.BufferGeometry {
  const last = profile.length - 1;
  const way = [0];
  for (let i = 1; i <= last; i++) way.push(way[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const total = way[last] || 1;
  const layer = (lift: number): Vec3[] =>
    profile.flatMap(([x, y], i) => {
      const [a, b] = [profile[Math.max(0, i - 1)], profile[Math.min(last, i + 1)]];
      const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, ny] = [-(b[1] - a[1]) / size, (b[0] - a[0]) / size];
      return Array.from({ length: columns + 1 }, (_, j): Vec3 => shape([x + nx * lift, y + ny * lift, (j / columns - 0.5) * width], way[i] / total, j / columns));
    });
  const row = columns + 1;
  const metric = (geometry: THREE.BufferGeometry, uv: number[]): THREE.BufferGeometry => {
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.userData.metricUv = true;
    return geometry;
  };
  const sheetUv = profile.flatMap((_, i) => Array.from({ length: row }, (__, j) => [way[i], (j / columns) * width]).flat());
  const face = (points: Vec3[], up: boolean): THREE.BufferGeometry => {
    const triangles: number[] = [];
    for (let i = 0; i < last; i++) {
      for (let j = 0; j < columns; j++) {
        const a = i * row + j;
        if (up) triangles.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
        else triangles.push(a, a + row + 1, a + 1, a, a + row, a + row + 1);
      }
    }
    return metric(fromTriangles(points, triangles), sheetUv);
  };
  const [top, bottom] = [layer(thickness), layer(0)];
  // closed rim, so that the sheet has an edge from every side
  const border: number[] = [];
  for (let j = 0; j < columns; j++) border.push(j);
  for (let i = 0; i < last; i++) border.push(i * row + columns);
  for (let j = columns; j > 0; j--) border.push(last * row + j);
  for (let i = last; i > 0; i--) border.push(i * row);
  const rim: Vec3[] = border.flatMap((k) => [top[k], bottom[k]]);
  const triangles: number[] = [];
  for (let k = 0; k < border.length; k++) {
    const [a, b] = [k * 2, ((k + 1) % border.length) * 2];
    triangles.push(a, a + 1, b, b, a + 1, b + 1);
  }
  return merge([face(top, true), face(bottom, false), metric(facet(fromTriangles(rim, triangles)), new Array((triangles.length || 0) * 2).fill(0.5))]);
}

/** Points of a round corner or roll in the XY plane, from angle `from` to `to` in radians. */
export function arc(x: number, y: number, radius: number, from: number, to: number, steps = 8, radiusEnd = radius): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const [a, r] = [mix(from, to, i / steps), mix(radius, radiusEnd, i / steps)];
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
}

/** Turned wood, brass, wax: profile of [radius, height], bottom to top. */
export function turned(profile: [number, number][], sides = 14): THREE.BufferGeometry {
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0005, r), y)), sides);
  geometry.deleteAttribute('uv');
  return geometry;
}

/** Stuffed cushion, origin in its middle. `square` = 2 is an egg, 4 and more a cushion with corners. Fewer `sides` for small ones. */
export function pad(width: number, height: number, depth: number, square = 4.5, sides = 40): THREE.BufferGeometry {
  const geometry = new THREE.SphereGeometry(1, sides, Math.round(sides * 0.4));
  geometry.deleteAttribute('uv');
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const flat = Math.hypot(x, z);
    const [cx, cz] = flat > 1e-6 ? [x / flat, z / flat] : [1, 0];
    const reach = flat / Math.pow(Math.abs(cx) ** square + Math.abs(cz) ** square, 1 / square);
    // thin towards the corners, like something stuffed
    const corner = 1 - 0.3 * Math.min(1, (Math.abs(cx * cz) * 2) ** 2) * flat * flat;
    position.setXYZ(i, (cx * reach * width) / 2, (Math.sign(y) * Math.pow(Math.abs(y), 0.72) * height * corner) / 2, (cz * reach * depth) / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Marks a place on an asset: where to sit, to grip, to put a lamp. */
export function socket(parent: THREE.Object3D, name: string, at: Vec3, turn: Vec3 = [0, 0, 0]): THREE.Object3D {
  const mark = new THREE.Object3D();
  mark.name = name;
  mark.position.set(...at);
  mark.rotation.set(turn[0], turn[1], turn[2], 'YXZ');
  parent.add(mark);
  return mark;
}

/** Named group that hangs at its pivot. */
export function part(parent: THREE.Object3D, name: string, at: Vec3 = [0, 0, 0]): THREE.Group {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(...at);
  parent.add(group);
  return group;
}

/**
 * Lines of handwriting or print on a page that lies in the XZ plane, read from +Z. `left`, `top` = first letter,
 * the lines run to +X, the next line is closer to +Z.
 */
export function writing(b: Builder, left: number, top: number, width: number, lines: number, gap: number, y: number | ((x: number, z: number) => number) = 0, size = 0.0022): void {
  const { rng } = b;
  const height = typeof y === 'number' ? () => y : y;
  for (let line = 0; line < lines; line++) {
    const z = top + line * gap;
    let x = left;
    const end = left + width * (line === lines - 1 ? 0.45 : 0.86 + rng() * 0.14);
    while (x < end - 0.006) {
      const word = Math.min(end - x, gap * (0.9 + rng() * 2.4));
      const steps = Math.max(3, Math.round(word / (gap * 0.2)));
      // loops of a running hand: small up and down, now and then a tall letter or one with a tail
      const tall = rng();
      const hand = Array.from({ length: steps + 1 }, (_, i): Vec3 => {
        const px = x + (word * (i + (i % 2 ? 0.3 : -0.1))) / steps;
        const long = (i * 0.37 + tall) % 1;
        return [px, 0, z + (i % 2 ? -1 : 1) * gap * (i % 2 ? (long < 0.24 ? 0.42 : 0.13) : long > 0.86 ? 0.34 : 0.1)];
      });
      const points = curve(hand, steps * 3).map(([px, , pz]): Vec3 => [px, height(px, pz) + 0.0012, pz]);
      b.ink(tube(points, () => size / 2, 3));
      x += word + gap * 0.45;
    }
  }
}

/**
 * Skin over a row of cross-sections. Every ring has the same number of points; each side of the ring becomes its own
 * smooth surface with a hard edge to the next one. `closed` joins the last point of a ring with the first.
 */
export function loft(rings: Vec3[][], style: { closed?: boolean; caps?: boolean; smooth?: boolean; grain?: Grain } = {}): THREE.BufferGeometry {
  const { closed = true, caps = closed, smooth = false } = style;
  const size = rings[0].length;
  const sides = closed ? size : size - 1;
  const parts: THREE.BufferGeometry[] = [];
  const face = (columns: number[]): THREE.BufferGeometry => {
    const points = rings.flatMap((ring) => columns.map((k) => ring[k % size]));
    const n = columns.length;
    const triangles: number[] = [];
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < n - 1; j++) {
        const a = i * n + j;
        triangles.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
      }
    }
    return fromTriangles(points, triangles);
  };
  if (smooth) parts.push(face(Array.from({ length: sides + 1 }, (_, k) => k)));
  else for (let k = 0; k < sides; k++) parts.push(face([k, k + 1]));
  if (caps) {
    for (const [ring, back] of [[rings[0], true], [rings[rings.length - 1], false]] as const) {
      const middle = ring.reduce<Vec3>((sum, p) => [sum[0] + p[0] / size, sum[1] + p[1] / size, sum[2] + p[2] / size], [0, 0, 0]);
      const triangles = ring.flatMap((_, k) => (back ? [0, 1 + k, 1 + ((k + 1) % size)] : [0, 1 + ((k + 1) % size), 1 + k]));
      parts.push(facet(fromTriangles([middle, ...ring], triangles)));
    }
  }
  return grain(merge(parts), style.grain ?? 'z');
}

/** The same shape on the other side of the plane x = 0. */
export function mirrorX(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const twin = (geometry.index ? geometry.toNonIndexed() : geometry.clone()) as THREE.BufferGeometry;
  twin.scale(-1, 1, 1);
  for (const name of Object.keys(twin.attributes)) {
    const attribute = twin.getAttribute(name) as THREE.BufferAttribute;
    const n = attribute.itemSize;
    const array = attribute.array;
    for (let i = 0; i < attribute.count; i += 3) {
      for (let c = 0; c < n; c++) {
        const [b, d] = [(i + 1) * n + c, (i + 2) * n + c];
        [array[b], array[d]] = [array[d], array[b]];
      }
    }
  }
  twin.userData = { ...geometry.userData };
  return twin;
}
