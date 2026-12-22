import * as THREE from 'three';
import { arc, box, Builder, drum, grain, part, plate, socket, strip, turned, writing } from '../../core/build';
import { createRng, lumpGeometry, mix, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

/**
 * Grip for things that are read: the page stands in front of the chest and leans away from the reader.
 * `tilt` = 0 lies flat, PI / 2 stands upright. The page lies in the XZ plane, its text is read from +Z.
 */
function readingGrip(parent: THREE.Object3D, at: Vec3, tilt: number): THREE.Object3D {
  const grip = socket(parent, 'handGrip', at);
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const page = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, c, -s), new THREE.Vector3(0, -s, -c));
  grip.quaternion.setFromRotationMatrix(page).invert();
  grip.userData.upright = true;
  return grip;
}

/** Gold coins lying on a surface, each with its own tilt. */
function coins(b: Builder, bin: string, count: number, radius: number, place: (i: number) => { at: Vec3; turn: Vec3 }): void {
  for (let i = 0; i < count; i++) {
    const { at, turn } = place(i);
    b.put(bin, drum(radius, radius, radius * 0.24, 12), at, turn);
  }
}

// ------------------------------------------------------------------------------------------------ chest

export interface ChestOptions extends CommonOptions {
  /** 0 = shut, 1 = lid all the way back */
  open?: number;
  /** what lies inside: gold coins and jewels, or nothing */
  treasure?: boolean;
}

type ChestRig = { lid: THREE.Group; treasure: THREE.Group };

/** Wooden chest with iron bands. `rig.lid` turns round the hinge at the back: rotation.x = -1.9 is wide open. */
export function createStoryChest(options: ChestOptions = {}): AssetInstance<ChestRig> {
  const { open = 0, treasure = true } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3900);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.015, outline: 0.007 };
  b.bin('boards', 'wood', small).bin('inside', 'woodAlt', small).bin('iron', 'metal', { ...small, paint: 'plain' }).bin('ironRound', 'metal', { ...small, paint: 'plain', hardEdges: false }).bin('lock', 'gold', { ...small, paint: 'plain' })
    .bin('heap', 'gold', { ...small, paint: 'plain', hardEdges: false }).bin('coins', 'gold', { inkDepth: 0.004, outline: 0, paint: 'plain' }).bin('rubies', 'envAccent', { inkDepth: 0.006, outline: 0, paint: 'plain' }).bin('sapphires', 'waterBase', { inkDepth: 0.006, outline: 0, paint: 'plain' }).bin('pearls', 'snow', { inkDepth: 0.006, outline: 0, paint: 'plain', hardEdges: false });
  const [w, d, h, t] = [0.92, 0.56, 0.4, 0.032];
  const bands = [-w * 0.31, w * 0.31];

  // hollow body
  b.put('inside', box(w - 0.02, 0.03, d - 0.02), [0, 0.035, 0]);
  for (const [z, turn] of [[d / 2 - t / 2, 0], [-d / 2 + t / 2, 0]] as const) {
    for (let i = 0; i < 3; i++) b.put('boards', box(w, (h - 0.03) / 3 - 0.004, t, { wobble: 0.005, rng }), [0, 0.03 + (i * (h - 0.03)) / 3, z], [0, turn, 0]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.put('boards', box(t, (h - 0.03) / 3 - 0.004, d - t * 2, { grain: 'z', wobble: 0.004, rng }), [s * (w / 2 - t / 2), 0.03 + (i * (h - 0.03)) / 3, 0]);
  b.put('iron', box(w + 0.03, 0.05, d + 0.03), [0, 0, 0]);
  for (const s of [-1, 1]) {
    b.put('iron', box(w + 0.022, 0.032, 0.012), [0, h - 0.034, s * (d / 2 + 0.003)]);
    b.put('iron', box(0.012, 0.032, d + 0.012), [s * (w / 2 + 0.004), h - 0.034, 0]);
    for (const x of bands) {
      b.put('iron', box(0.055, h - 0.02, 0.012), [x, 0.02, s * (d / 2 + 0.005)]);
      for (const y of [0.1, 0.2, 0.3]) b.put('iron', new THREE.OctahedronGeometry(0.0105), [x, y, s * (d / 2 + 0.013)]);
    }
    for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) b.put('iron', box(0.052, h - 0.02, 0.014), [x, 0.02, s * (d / 2 + 0.004)]);
    for (const z of [-0.09, 0.09]) b.put('iron', box(0.02, 0.05, 0.03), [s * (w / 2 + 0.008), 0.235, z]);
    b.put('ironRound', tube(Array.from({ length: 11 }, (_, i): Vec3 => { const a = (i / 10) * Math.PI; return [s * (w / 2 + 0.024 + Math.sin(a) * 0.012), 0.25 - Math.sin(a) * 0.075, Math.cos(a) * 0.09]; }), () => 0.0095, 7));
  }
  b.put('lock', plate([[-0.055, 0.0], [0, -0.03], [0.055, 0.0], [0.055, 0.105], [-0.055, 0.105]], 0.014), [0, h - 0.13, d / 2 + 0.006]);
  b.ink(new THREE.CylinderGeometry(0.0095, 0.0095, 0.004, 10).rotateX(Math.PI / 2), [0, h - 0.075, d / 2 + 0.0205]);
  b.ink(box(0.008, 0.026, 0.004), [0, h - 0.1, d / 2 + 0.0205]);
  b.flush(group);

  // lid: eight boards on an arch
  const lid = part(group, 'lid', [0, h, -d / 2]);
  const [rz, ry] = [d / 2, 0.205];
  const middle = d / 2;
  const rib = (lift: number, steps = 16): [number, number][] => Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = Math.PI - (i / steps) * Math.PI;
    return [middle + Math.cos(a) * (rz + lift), Math.sin(a) * (ry + lift)];
  });
  const line = rib(-t, 8);
  for (let i = 0; i < 8; i++) {
    const [[z0, y0], [z1, y1]] = [line[i], line[i + 1]];
    const chord = Math.hypot(z1 - z0, y1 - y0);
    b.put('boards', box(w, t, chord + 0.007, { wobble: 0.004, rng }), [0, (y0 + y1) / 2, (z0 + z1) / 2], [-Math.atan2(y1 - y0, z1 - z0), 0, 0]);
  }
  for (const s of [-1, 1]) {
    b.put('boards', grain(plate(rib(-0.004).map(([z, y]): [number, number] => [z - middle, y]).reverse(), t), 'x'), [s > 0 ? w / 2 - t : -w / 2, 0, middle], [0, Math.PI / 2, 0]);
  }
  const hoop = (x: number, wide: number): void => b.put('iron', strip(rib(0.001), wide, 0.0115), [x, 0, 0], [0, -Math.PI / 2, 0]);
  for (const x of bands) hoop(x, 0.055);
  for (const s of [-1, 1]) hoop(s * (w / 2 - 0.02), 0.052);
  for (const x of bands) for (const u of [0.22, 0.4, 0.6, 0.78]) {
    const a = Math.PI * (1 - u);
    b.put('iron', new THREE.OctahedronGeometry(0.0105), [x, Math.sin(a) * (ry + 0.014), middle + Math.cos(a) * (rz + 0.014)]);
  }
  b.put('iron', box(w + 0.022, 0.03, 0.012), [0, 0.002, d + 0.003]);
  for (const s of [-1, 1]) b.put('iron', box(0.012, 0.03, d + 0.012), [s * (w / 2 + 0.004), 0.002, middle]);
  b.put('lock', plate([[-0.035, -0.045], [0.035, -0.045], [0.045, 0.075], [0, 0.1], [-0.045, 0.075]], 0.016), [0, 0, d + 0.011], [-0.1, 0, 0]);
  b.flush(lid, 'lid');
  lid.rotation.x = -1.9 * open;

  // a heap of gold up to the rim
  const inside = part(group, 'treasure', [0, 0.1, 0]);
  if (treasure) {
    const top = (x: number, z: number): number => 0.16 + 0.11 * Math.max(0, 1 - (x / 0.46) ** 2 - (z / 0.32) ** 2) + 0.014 * Math.sin(x * 19 + z * 11);
    b.fill('heap', lumpGeometry({ center: [0, 0.09, 0], radius: [w / 2 - 0.05, 0.165, d / 2 - 0.045] }, { detail: 5, bumps: 12, bumpHeight: 0.08, seed: 8 }));
    coins(b, 'coins', 96, 0.024, () => {
      const [x, z] = [(rng() - 0.5) * (w - 0.17), (rng() - 0.5) * (d - 0.15)];
      return { at: [x, top(x, z) - 0.02 + rng() * 0.012, z], turn: [(rng() - 0.35) * 0.9, rng() * 6, (rng() - 0.5) * 0.9 - x * 0.7] };
    });
    for (let i = 0; i < 6; i++) {
      const [x, z] = [(rng() - 0.5) * 0.62, (rng() - 0.3) * 0.32];
      b.put(i % 2 ? 'rubies' : 'sapphires', new THREE.OctahedronGeometry(0.026 + rng() * 0.012), [x, top(x, z) + 0.008, z], [rng(), rng() * 3, rng()]);
    }
    // cup and a string of pearls
    b.put('heap', turned([[0, 0], [0.042, 0], [0.044, 0.008], [0.012, 0.022], [0.01, 0.062], [0.03, 0.08], [0.052, 0.11], [0.055, 0.155], [0.049, 0.155], [0.045, 0.115], [0, 0.092]], 16), [-0.2, 0.225, -0.04], [0.15, 0, 0.28]);
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      const [x, z] = [0.06 + u * 0.24, 0.1 + Math.sin(u * 5.2) * 0.07];
      b.put('pearls', new THREE.SphereGeometry(0.0135, 10, 8), [x, top(x, z) + 0.009, z]);
    }
  }
  b.flush(inside, 'treasure');

  const sockets = { inside: socket(group, 'inside', [0, 0.32, 0]), handGrip: socket(group, 'handGrip', [w / 2 + 0.036, 0.18, 0]) };
  const rig = { lid, treasure: inside };
  const meta = describe(
    {
      id: 'story-chest',
      title: 'Treasure chest',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'find, inheritance, secret, pirate story; open: 0 ... 1 or rig.lid.rotation.x = -1.9 (hinge at the back edge); treasure: false = empty; World3.lamp on sockets.inside makes the gold shine',
      tags: ['chest', 'treasure', 'gold', 'secret', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ letter

export interface ScrollOptions extends CommonOptions {
  /** true = rolled up, tied with a ribbon and sealed */
  rolled?: boolean;
  /** number of written lines */
  lines?: number;
}

type ScrollRig = { sheet: THREE.Group; seal: THREE.Group };

/** Letter on parchment: open with curled ends and handwriting, or rolled and sealed. Lies on y = 0, is read from +Z. */
export function createStoryScrollLetter(options: ScrollOptions = {}): AssetInstance<ScrollRig> {
  const { rolled = false, lines = 9 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4000);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.005, outline: 0.002, hardEdges: false } as const;
  b.bin('sheet', 'paper', { ...small, paint: 'plaster' }).bin('wax', 'envAccent', { ...small, paint: 'plain' }).bin('ribbon', 'envAccent', { ...small, paint: 'cloth' });
  const sheet = part(group, 'sheet');
  let grip: THREE.Object3D;
  const seal = part(group, 'seal');
  const wax = (): THREE.BufferGeometry => lumpGeometry({ center: [0, 0.002, 0], radius: [0.0165, 0.0045, 0.0165] }, { detail: 3, bumps: 7, bumpHeight: 0.14, seed: 3 });
  if (rolled) {
    const r = 0.0215;
    const spiral = arc(0, r, r * 0.35, 0, Math.PI * 5.5, 66, r - 0.0016);
    b.fill('sheet', strip(spiral, 0.24, 0.0014, 1), [0, 0, 0], [0, 0, 0]);
    for (const z of [-0.012, 0, 0.012]) b.put('ribbon', new THREE.TorusGeometry(r + 0.0012, 0.0036, 5, 20), [0, r, z]);
    for (const s of [-1, 1]) b.put('ribbon', strip([[0, 0], [0.012, 0.004], [0.03, 0.0015], [0.052, 0.003]], 0.011, 0.0012), [r * 0.75, r * 1.35 - 0.02, s * 0.007], [0, s * -0.3, -0.18]);
    // turn the roll along X, the way a hand holds it
    sheet.rotation.y = Math.PI / 2;
    b.flush(sheet, 'sheet');
    b.put('wax', wax(), [0, r * 2 + 0.001, 0]);
    b.put('wax', new THREE.OctahedronGeometry(0.0065).scale(1, 0.45, 1), [0, r * 2 + 0.0065, 0]);
    b.flush(seal, 'seal');
    grip = socket(group, 'handGrip', [0, r, 0], [0, 0, Math.PI / 2]);
  } else {
    const [w, length, r] = [0.21, 0.3, 0.0125];
    const arch = (z: number): number => 0.007 * Math.cos((z / length) * Math.PI);
    const flat = Array.from({ length: 15 }, (_, i): [number, number] => { const z = mix(-length / 2, length / 2, i / 14); return [z, arch(z)]; });
    const profile = [...arc(-length / 2, r, r * 0.5, -Math.PI * 3.4, -Math.PI * 0.5, 26, r).slice(0, -1), ...flat, ...arc(length / 2, r, r, -Math.PI * 0.5, Math.PI * 2.4, 26, r * 0.5).slice(1)];
    const torn = ([x, y, z]: Vec3, u: number): Vec3 => [x, y, z + (Math.abs(z) > w * 0.45 ? Math.sin(u * 61) * 0.0016 + Math.sin(u * 23 + z * 9) * 0.0018 : 0)];
    b.fill('sheet', strip(profile, w, 0.0012, 2, torn), [0, 0, 0], [0, -Math.PI / 2, 0]);
    const over = (_x: number, z: number): number => arch(z) + 0.0014;
    writing(b, -w * 0.38, -length * 0.39, w * 0.42, 1, 0.022, over, 0.0024);
    writing(b, -w * 0.38, -length * 0.39 + 0.03, w * 0.76, lines, 0.0195, over, 0.0018);
    b.flush(sheet, 'sheet');
    b.put('wax', wax(), [w * 0.27, over(0, length * 0.38), length * 0.375]);
    b.put('wax', new THREE.OctahedronGeometry(0.0065).scale(1, 0.45, 1), [w * 0.27, over(0, length * 0.38) + 0.0055, length * 0.375]);
    for (const s of [-1, 1]) b.put('ribbon', strip([[0, 0], [0.012, 0.0008], [0.03, 0]], 0.0075, 0.0008), [w * 0.27, over(0, length * 0.4), length * 0.385], [0, -Math.PI / 2 + s * 0.3, 0]);
    b.flush(seal, 'seal');
    grip = readingGrip(group, [0, 0.004, length * 0.28], 0.95);
  }

  const rig = { sheet, seal };
  const meta = describe(
    {
      id: 'story-scroll-letter',
      title: 'Letter on parchment',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "news, order, love letter, last will; open sheet: Motion.hold(man, 'both', letter); rolled: true: Motion.hold(man, 'R', letter); on a table: y = 0.75; show readable text as a caption, the lines on the sheet are only drawn",
      tags: ['letter', 'scroll', 'paper', 'message', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets: { handGrip: grip }, meta };
}

// ------------------------------------------------------------------------------------------------ map

export interface MapOptions extends CommonOptions {
  /** how much of the red route is drawn, 0 ... 1 */
  progress?: number;
}

type MapRig = { sheet: THREE.Group; route: THREE.Group; goal: THREE.Group };

/** Old map with coast, river, mountains, forest, castle and a red route of single dashes in `rig.route`. */
export function createStoryMapSheet(options: MapOptions = {}): AssetInstance<MapRig> {
  const { progress = 1 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const flat = { inkDepth: 0.02, outline: 0, hardEdges: false, inkGroup: 'mapSheet', castShadow: false } as const;
  b.bin('sheet', 'paper', { inkDepth: 0.006, outline: 0.002, hardEdges: false, paint: 'plaster', inkGroup: 'mapSheet' }).bin('sea', 'waterLight', { ...flat, paint: 'water', paintAlt: 'waterFoam' }).bin('river', 'waterBase', { ...flat, paint: 'plain' }).bin('woods', 'foliage', { ...flat, paint: 'plain' }).bin('route', 'envAccent', { ...flat, paint: 'plain' });
  const [w, d, t] = [0.66, 0.46, 0.0014];
  // flat in the middle, corners curl up
  const high = (x: number, z: number): number => 0.045 * Math.max(0, (Math.abs(x) / (w / 2) + Math.abs(z) / (d / 2) - 1.62) / 0.38) ** 1.7;
  const over = (x: number, z: number): number => high(x, z) + t + 0.0006;
  const sheet = part(group, 'sheet');
  const profile = Array.from({ length: 33 }, (_, i): [number, number] => [(i / 32 - 0.5) * w, 0]);
  b.fill('sheet', strip(profile, d, t, 24, ([x, y, z], u, v) => {
    const [px, pz] = [
      x + (u < 0.01 || u > 0.99 ? Math.sin(v * 37) * 0.0035 + Math.sin(v * 13) * 0.004 : 0),
      z + (v < 0.01 || v > 0.99 ? Math.sin(u * 53) * 0.0035 + Math.sin(u * 17) * 0.004 : 0),
    ];
    return [px, y + high(px, pz), pz];
  }));
  const pen = (points: [number, number][], size = 0.0032, lift = 0.0008): void => b.ink(tube(points.map(([x, z]): Vec3 => [x, over(x, z) + lift, z]), (u) => (size / 2) * (0.55 + 0.45 * Math.sin(Math.PI * u)), 4));
  /** painted band, pressed flat onto the paper */
  const band = (points: [number, number][], half: (u: number) => number, lift: number): THREE.BufferGeometry => tube(points.map(([x, z]): Vec3 => [x, 0, z]), half, 5).scale(1, 0.12, 1).translate(0, t + lift, 0);
  const along = (points: [number, number][], steps: number): [number, number][] => new THREE.SplineCurve(points.map(([x, z]) => new THREE.Vector2(x, z))).getPoints(steps).map((p) => [p.x, p.y]);

  // frame
  for (const inset of [0.03, 0.04]) {
    const [x, z] = [w / 2 - inset, d / 2 - inset];
    const side = (a: [number, number], c: [number, number]): void => pen(Array.from({ length: 13 }, (_, i): [number, number] => [mix(a[0], c[0], i / 12), mix(a[1], c[1], i / 12)]), inset < 0.035 ? 0.0036 : 0.0018);
    side([-x, -z], [x, -z]);
    side([x, -z], [x, z]);
    side([x, z], [-x, z]);
    side([-x, z], [-x, -z]);
  }
  // sea in the lower left corner with waves
  const coast = along([[-0.288, -0.05], [-0.23, -0.035], [-0.2, 0.02], [-0.14, 0.035], [-0.12, 0.09], [-0.06, 0.12], [-0.035, 0.187]], 36);
  const sea: [number, number][] = [...coast, [-0.288, 0.187]];
  b.fill('sea', plate(sea.map(([x, z]): [number, number] => [x, -z]), 0.0003).rotateX(-Math.PI / 2), [0, t + 0.0004, 0]);
  pen(coast, 0.0042);
  for (const [x, z] of [[-0.255, 0.05], [-0.21, 0.09], [-0.25, 0.125], [-0.165, 0.14], [-0.21, 0.165], [-0.11, 0.165]]) pen(Array.from({ length: 9 }, (_, i): [number, number] => [x + (i / 8 - 0.5) * 0.04, z + Math.sin((i / 8) * Math.PI * 3) * 0.0035]), 0.0024);
  // river from the mountains to the sea
  const river = along([[0.05, -0.12], [0.035, -0.07], [-0.02, -0.055], [-0.035, -0.01], [-0.1, 0.005], [-0.137, 0.038]], 30);
  b.fill('river', band(river, (u) => 0.0028 + u * 0.0025, 0.0007));
  // mountains with a shaded side
  for (const [x, z, s] of [[-0.02, -0.14, 0.9], [0.04, -0.155, 1.25], [0.095, -0.135, 1], [0.0, -0.108, 0.75], [0.075, -0.1, 0.8], [0.15, -0.155, 0.85]]) {
    const [q, p] = [0.026 * s, 0.042 * s];
    pen([[x - q, z + p * 0.5], [x - q * 0.4, z - p * 0.1], [x, z - p * 0.5]], 0.0036);
    pen([[x, z - p * 0.5], [x + q * 0.45, z - p * 0.05], [x + q, z + p * 0.5]], 0.0044);
    for (const u of [0.25, 0.5, 0.75]) pen([[x + q * u * 0.9, z - p * (0.5 - u)], [x + q * u * 0.45, z - p * (0.5 - u) + p * 0.28]], 0.0024);
  }
  // forest
  for (const [x, z] of [[0.13, 0.02], [0.155, 0.005], [0.175, 0.027], [0.15, 0.04], [0.2, 0.01], [0.195, 0.045], [0.12, 0.055], [0.17, 0.063]]) {
    b.fill('woods', new THREE.CylinderGeometry(0.0105, 0.0105, 0.0004, 10), [x, over(x, z), z]);
    pen(Array.from({ length: 10 }, (_, i): [number, number] => [x + Math.cos(i * 0.65) * 0.0108, z + Math.sin(i * 0.65) * 0.0108]), 0.0022);
    pen([[x, z + 0.01], [x, z + 0.019]], 0.003);
  }
  // castle and two villages
  const castle: [number, number][] = [[-0.022, 0.018], [-0.022, -0.016], [-0.014, -0.016], [-0.014, -0.008], [-0.005, -0.008], [-0.005, -0.024], [0.005, -0.024], [0.005, -0.008], [0.014, -0.008], [0.014, -0.016], [0.022, -0.016], [0.022, 0.018], [-0.022, 0.018]];
  for (let i = 0; i < 12; i++) pen([[castle[i][0] - 0.2, castle[i][1] - 0.115], [castle[i + 1][0] - 0.2, castle[i + 1][1] - 0.115]], 0.0032);
  for (const [x, z] of [[-0.085, -0.06], [0.045, 0.06]]) for (const [ox, oz] of [[0, 0], [0.02, 0.008]]) pen([[x + ox - 0.008, z + oz + 0.007], [x + ox - 0.008, z + oz - 0.002], [x + ox, z + oz - 0.01], [x + ox + 0.008, z + oz - 0.002], [x + ox + 0.008, z + oz + 0.007], [x + ox - 0.008, z + oz + 0.007]], 0.0022);
  // compass
  const rose: [number, number] = [0.235, -0.115];
  for (let i = 0; i < 8; i++) {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? 0.02 : 0.036];
    pen([[rose[0] + Math.sin(a + 0.35) * 0.008, rose[1] - Math.cos(a + 0.35) * 0.008], [rose[0] + Math.sin(a) * r, rose[1] - Math.cos(a) * r], [rose[0] + Math.sin(a - 0.35) * 0.008, rose[1] - Math.cos(a - 0.35) * 0.008]], 0.0024);
  }
  pen(Array.from({ length: 21 }, (_, i): [number, number] => [rose[0] + Math.cos((i / 20) * Math.PI * 2) * 0.025, rose[1] + Math.sin((i / 20) * Math.PI * 2) * 0.025]), 0.0018);
  writing(b, 0.11, 0.125, 0.15, 3, 0.017, over, 0.0018);
  b.flush(sheet, 'sheet');

  // route: every dash is a mesh of its own
  const route = part(group, 'route');
  const way = new THREE.CatmullRomCurve3([[-0.2, -0.085], [-0.16, -0.055], [-0.085, -0.035], [-0.05, 0.035], [0.02, 0.085], [0.085, 0.09], [0.1, 0.03], [0.09, -0.02], [0.15, -0.06], [0.215, -0.035], [0.25, 0.03]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const dashes = 26;
  for (let i = 0; i < dashes; i++) {
    const points = [0, 0.3, 0.6].map((u): [number, number] => { const p = way.getPointAt(Math.min(1, (i + u) / dashes)); return [p.x, p.z]; });
    b.fill('route', band(points, () => 0.0034, 0.0012));
    b.flush(route, `dash${i}`);
  }
  route.children.forEach((dash, i) => { dash.visible = i < Math.round(progress * dashes); });
  const goal = part(group, 'goal', [0.255, 0, 0.055]);
  for (const s of [-1, 1]) b.fill('route', band([[-0.016, -0.016 * s], [0, 0.001], [0.016, 0.016 * s]], () => 0.0046, 0.0014));
  b.flush(goal, 'goal');
  goal.visible = progress > 0.98;

  const rig = { sheet, route, goal };
  const meta = describe(
    {
      id: 'story-map-sheet',
      title: 'Old map with a route',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "journey, war plan, treasure; lies on a table or Motion.hold(man, 'both', map); the route grows with map.rig.route.children.forEach((dash, i) => dash.visible = i < k * 26), rig.goal is the red cross",
      tags: ['map', 'journey', 'plan', 'treasure', 'paper', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets: { handGrip: readingGrip(group, [0, 0.004, d * 0.22], 0.85) }, meta };
}

// ------------------------------------------------------------------------------------------------ money bag

export interface MoneyBagOptions extends CommonOptions {
  /** coins lying in front of the bag */
  spilled?: number;
}

type MoneyBagRig = { bag: THREE.Group; coins: THREE.Group };

/** Leather bag, tied at the neck, with a few gold coins in front of it. */
export function createStoryMoneyBag(options: MoneyBagOptions = {}): AssetInstance<MoneyBagRig> {
  const { spilled = 7 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.008, outline: 0.004 };
  b.bin('leather', 'woodAlt', { ...small, hardEdges: false, paint: 'cloth' }).bin('patch', 'wood', { ...small, hardEdges: false, paint: 'cloth', outline: 0 }).bin('rope', 'cloth', { ...small, hardEdges: false, paint: 'plain' }).bin('coins', 'gold', { ...small, inkDepth: 0.004, outline: 0.002, paint: 'plain' });
  const bag = part(group, 'bag');
  const profile: [number, number][] = [[0.0, 0.0], [0.07, 0.002], [0.102, 0.022], [0.116, 0.058], [0.112, 0.096], [0.088, 0.134], [0.052, 0.163], [0.031, 0.181], [0.034, 0.194], [0.056, 0.218], [0.071, 0.236], [0.06, 0.232], [0.03, 0.204], [0, 0.2]];
  const smooth = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(34).map((p): [number, number] => [Math.max(0, p.x), Math.max(0, p.y)]);
  const sack = turned(smooth, 48);
  const position = sack.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const a = Math.atan2(x, z);
    const neck = Math.min(1, Math.max(0, (y - 0.07) / 0.1));
    const k = 1 + Math.sin(a * 9 + 1) * 0.11 * neck + Math.sin(a * 2 + 0.6) * 0.05 * (1 - neck);
    position.setXYZ(i, x * k, y + (y > 0.2 ? Math.sin(a * 5) * 0.007 : 0), z * k);
  }
  sack.computeVertexNormals();
  b.fill('leather', sack);
  for (const y of [0.178, 0.187]) b.put('rope', new THREE.TorusGeometry(0.035, 0.0058, 6, 20).rotateX(Math.PI / 2), [0, y, 0], [0.05, 0, 0.04]);
  b.put('rope', tube([[0.005, 0.182, 0.038], [0.022, 0.176, 0.06], [0.035, 0.14, 0.092], [0.032, 0.105, 0.114]], () => 0.0045, 6));
  b.put('rope', tube([[-0.005, 0.182, 0.038], [-0.014, 0.18, 0.062], [-0.03, 0.155, 0.083], [-0.036, 0.13, 0.1]], () => 0.0045, 6));
  b.put('rope', new THREE.SphereGeometry(0.0115, 8, 6), [0, 0.182, 0.043]);
  // pleats below the neck and a sewn patch
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    b.ink(tube([[Math.sin(a) * 0.04, 0.171, Math.cos(a) * 0.04], [Math.sin(a) * 0.073, 0.148, Math.cos(a) * 0.073], [Math.sin(a) * 0.1, 0.116, Math.cos(a) * 0.1]], (u) => 0.0021 * (1 - u) + 0.0004, 4));
  }
  b.flush(bag);

  const loose = part(group, 'coins');
  const spots: Vec3[] = [[-0.09, 0, 0.17], [-0.045, 0, 0.2], [0.03, 0, 0.175], [0.082, 0, 0.2], [0.135, 0, 0.13], [-0.15, 0, 0.105], [0.01, 0, 0.245], [0.17, 0, 0.19], [-0.12, 0, 0.225], [0.09, 0, 0.26]];
  coins(b, 'coins', Math.min(spots.length, spilled), 0.021, (i) => ({ at: spots[i], turn: [0, rng() * 6, 0] }));
  if (spilled > 2) coins(b, 'coins', 2, 0.021, (i) => ({ at: [spots[0][0] + 0.004 + i * 0.006, 0.0052 * (i + 1), spots[0][2] - 0.003], turn: [0, rng() * 6, 0] }));
  b.flush(loose);

  const grip = socket(bag, 'handGrip', [0, 0.187, 0]);
  grip.userData.upright = true;
  const rig = { bag, coins: loose };
  const meta = describe(
    {
      id: 'story-money-bag',
      title: 'Money bag',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "pay, bribe, theft, gift, saving; spilled: number of coins in front; in the hand: createStoryMoneyBag({ spilled: 0 }) with Motion.hold(man, 'R', bag)",
      tags: ['money', 'gold', 'coins', 'trade', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets: { handGrip: grip }, meta };
}

// ------------------------------------------------------------------------------------------------ book

export interface OpenBookOptions extends CommonOptions {
  /** 0 = the loose page lies right, 1 = it lies left */
  turn?: number;
}

type OpenBookRig = { book: THREE.Group; page: THREE.Group };

/** Thick open book with a leather cover, written pages and one page that turns: rig.page.rotation.z = 0 ... PI. */
export function createStoryOpenBook(options: OpenBookOptions = {}): AssetInstance<OpenBookRig> {
  const { turn = 0.3 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.006, outline: 0.003 };
  b.bin('cover', 'envSecondary', { ...small, paint: 'cloth' }).bin('corners', 'gold', { ...small, paint: 'plain' }).bin('pages', 'paper', { ...small, hardEdges: false, paint: 'plaster' }).bin('ribbon', 'envAccent', { ...small, hardEdges: false, outline: 0 }).bin('initial', 'envAccent', { ...small, paint: 'plain', outline: 0, inkGroup: 'none', castShadow: false });
  const book = part(group, 'book');
  const [w, d] = [0.19, 0.27];
  b.put('cover', box(0.04, 0.007, d + 0.016), [0, 0, 0]);
  const top = (x: number): number => {
    const u = Math.min(1, Math.abs(x) / w);
    return 0.011 + 0.03 * Math.pow(1 - u, 0.55) * Math.min(1, u / 0.09 + 0.35) + 0.009;
  };
  for (const s of [-1, 1]) {
    b.put('cover', box(w - 0.002, 0.007, d + 0.016, { wobble: 0.001, rng }), [s * (w / 2 + 0.011), 0, 0]);
    for (const z of [-1, 1]) b.put('corners', box(0.028, 0.0085, 0.028), [s * (w - 0.003), 0, z * (d / 2 - 0.006)]);
    const ridge = Array.from({ length: 15 }, (_, i): [number, number] => { const x = 0.0015 + (1 - i / 14) * (w - 0.0045); return [s * x, top(x)]; });
    const outline: [number, number][] = [[s * 0.0015, 0.007], [s * (w - 0.004), 0.007], ...ridge];
    b.fill('pages', plate(s > 0 ? outline : [...outline].reverse(), d), [0, 0, -d / 2]);
    // edges of the many pages
    for (const u of [0.3, 0.55, 0.8]) {
      b.ink(tube(ridge.map(([x, y]): Vec3 => [x, mix(0.007, y, u), d / 2 + 0.0006]), () => 0.0007, 3));
      b.ink(tube([[s * (w - 0.0035), mix(0.007, top(w - 0.003), u), -d / 2 + 0.004], [s * (w - 0.0035), mix(0.007, top(w - 0.003), u), d / 2 - 0.004]], () => 0.0007, 3));
    }
  }
  const over = (x: number): number => top(x) + 0.0006;
  writing(b, -w * 0.9, -d * 0.39, w * 0.72, 12, 0.0178, over, 0.0016);
  writing(b, w * 0.2, -d * 0.39 + 0.04, w * 0.7, 9, 0.0178, over, 0.0016);
  b.put('initial', box(0.03, 0.001, 0.03), [w * 0.29, over(w * 0.29) - 0.001, -d * 0.36], [0, 0, -0.1]);
  b.put('ribbon', strip([[0, 0], [0.02, -0.001], [0.045, -0.016], [0.06, -0.034], [0.09, -0.037]], 0.009, 0.0008), [0.004, 0.0385, d / 2 - 0.018], [0, -Math.PI / 2, 0]);
  b.flush(book);

  const page = part(book, 'page', [0, 0.036, 0]);
  const curl = (x: number): number => 0.011 * Math.sin((x / w) * Math.PI) - 0.012 * (x / w) ** 2;
  b.fill('pages', strip(Array.from({ length: 13 }, (_, i): [number, number] => [(i / 12) * (w - 0.007), curl((i / 12) * w)]), d - 0.006, 0.0007, 1));
  writing(b, w * 0.18, -d * 0.39, w * 0.7, 12, 0.0178, (x) => curl(x) + 0.0008, 0.0016);
  b.flush(page, 'page');
  page.rotation.z = turn * Math.PI;

  const rig = { book, page };
  const meta = describe(
    {
      id: 'story-open-book',
      title: 'Open book',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "study, prayer, spell, chronicle, opening of a tale; Motion.hold(man, 'both', book) or on a table; rig.page.rotation.z from 0 to PI turns a page",
      tags: ['book', 'study', 'knowledge', 'tale', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets: { handGrip: readingGrip(group, [0, 0.01, d * 0.16], 0.7) }, meta };
}
