import * as THREE from 'three';
import { beam, box, Builder, drum, part, plate, socket } from '../../core/build';
import { rect, SMALL, withColors } from '../../core/modern';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

const WALLS = { inkDepth: 0.05, outline: 0.016 };

export interface GarageFrontOptions extends CommonOptions {
  /** false = no light behind the little window of the door */
  lit?: boolean;
  doorOpen?: number;
}

/**
 * Street side of a garage: wall, opening for `garage-shutter`, side door with a small window. The wall face is z = 0 and looks to +Z.
 * It fits the room `room-modern` kind garage: World3.add(room, { z: -3.26, ry: 0 }) stands exactly behind it.
 */
export function createBuildingGarageFront(options: GarageFrontOptions = {}): AssetInstance<{ wall: THREE.Group; roof: THREE.Group; door: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { envPrimary: '#C98AA6', envSecondary: '#6C5F92', envAccent: '#4766A8', metal: '#5D6B95', windowGlow: '#FFB257', rubber: '#2F3550', roof: '#4B4F78' }));
  const rng = createRng((options.seed ?? 1) + 5200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('wall', 'envPrimary', WALLS).bin('low', 'envSecondary', { ...WALLS, inkDepth: 0.012 }).bin('trim', 'metal', { ...WALLS, inkDepth: 0.02 }).bin('leaf', 'envAccent', { ...WALLS, inkDepth: 0.02 }).bin('glow', options.lit === false ? 'glass' : 'windowGlow', { ...SMALL, castShadow: false }).bin('dark', 'rubber', SMALL).bin('pipe', 'metal', { ...WALLS, hardEdges: false, inkDepth: 0.02 }).bin('roof', 'roof', WALLS);
  const [W, H, D] = [7.2, 3.3, 0.24];
  // the opening lies where the room has it: x = -0.7 seen from inside is +0.7 seen from the street
  const gate: [number, number] = [0.7 - 1.45, 0.7 + 1.45];
  const [doorX, doorW, doorH] = [2.75, 0.92, 2.08];
  const wall = part(group, 'wall');
  b.fill('wall', plate(rect(-W / 2, 0, W / 2, H), D, [rect(gate[0], 0.001, gate[1], 2.25), rect(doorX - doorW / 2, 0.001, doorX + doorW / 2, doorH)]), [0, 0, -D]);
  let from = -W / 2;
  for (const [a, c] of [gate, [doorX - doorW / 2 - 0.08, doorX + doorW / 2 + 0.08], [W / 2, W / 2]]) { if (a - from > 0.02) b.fill('low', box(a - from, 0.62, 0.03), [(from + a) / 2, 0, 0.014]); from = c; }
  for (const s of [-1, 1]) b.put('trim', box(0.1, 2.3, 0.1, { grain: 'y' }), [0.7 + s * 1.5, 0, 0.02]);
  b.put('trim', box(3.2, 0.14, 0.14), [0.7, 2.25, 0.03]);
  // bricks shine through where the plaster fell off
  for (const [x, y, rows] of [[-2.35, 0.86, 4], [-1.35, 2.62, 3], [2.0, 2.66, 3], [3.35, 0.9, 5], [-3.1, 2.3, 3]]) {
    const n = 3 + Math.floor(rng() * 2);
    for (let j = 0; j < rows; j++) {
      const skip = Math.abs(j - (rows - 1) / 2) > (rows - 2) / 2 ? 1 : 0;
      for (let i = skip; i < n; i++) if (rng() < 0.93) b.put('low', box(0.192, 0.064, 0.012, { wobble: 0.008, rng }), [Math.min(W / 2 - 0.1, x + (i - n / 2) * 0.202 + (j % 2) * 0.1), y + j * 0.072, 0.003]);
    }
  }
  b.put('trim', box(2.92, 0.022, D + 0.06), [0.7, 0, -D / 2]);
  b.put('pipe', drum(0.035, 0.035, H - 0.1, 12), [-W / 2 + 0.3, 0, 0.06]);
  for (const y of [0.5, 1.6, 2.7]) b.put('trim', box(0.12, 0.05, 0.05), [-W / 2 + 0.3, y, 0.05]);
  b.put('dark', box(0.42, 0.56, 0.16, { wobble: 0.006, rng }), [-W / 2 + 1.05, 1.1, 0.08]);
  b.put('pipe', tube([[-W / 2 + 1.05, 1.66, 0.08], [-W / 2 + 1.05, 2.4, 0.06], [-W / 2 + 1.05, H, 0.06]], () => 0.016, 8));
  b.flush(wall, 'wall');
  const roof = part(group, 'roof', [0, H, 0]);
  b.put('roof', box(W + 0.24, 0.2, D + 0.36, { wobble: 0.012, rng }), [0, 0, -D / 2 + 0.05]);
  b.put('trim', box(W + 0.3, 0.05, D + 0.42), [0, 0.2, -D / 2 + 0.05]);
  b.flush(roof, 'roof');
  const door = part(group, 'door', [doorX - doorW / 2 + 0.01, 0, -0.07]);
  const w = doorW - 0.02;
  b.put('leaf', plate(rect(0, 0.008, w, doorH - 0.01), 0.045, [rect(w / 2 - 0.17, 1.28, w / 2 + 0.17, 1.74)]), [0, 0, -0.022]);
  b.fill('glow', plate(rect(w / 2 - 0.17, 1.28, w / 2 + 0.17, 1.74), 0.012), [0, 0, -0.008]);
  b.put('dark', box(0.018, 0.46, 0.02), [w / 2, 1.28, 0.012]);
  b.put('dark', box(0.34, 0.018, 0.02), [w / 2, 1.5, 0.012]);
  b.put('leaf', plate(rect(0.13, 0.18, w - 0.13, 1.1), 0.012), [0, 0, 0.02]);
  b.put('pipe', new THREE.SphereGeometry(0.032, 14, 10), [w - 0.08, 1.02, 0.068]);
  b.flush(door, 'door');
  door.rotation.y = -(options.doorOpen ?? 0) * 1.9;
  b.put('trim', box(0.08, doorH + 0.08, 0.1, { grain: 'y' }), [doorX - doorW / 2 - 0.04, 0, 0.01]);
  b.put('trim', box(0.08, doorH + 0.08, 0.1, { grain: 'y' }), [doorX + doorW / 2 + 0.04, 0, 0.01]);
  b.put('trim', box(doorW, 0.08, 0.1), [doorX, doorH, 0.01]);
  b.flush(wall, 'doorFrame');
  const rig = { wall, roof, door };
  const sockets = { shutter: socket(group, 'shutterPoint', [0.7, 0, -0.1]), doorStep: socket(group, 'doorStep', [doorX, 0, 0.5], [0, Math.PI, 0]), window: socket(door, 'windowPoint', [w / 2, 1.5, 0.03]) };
  const meta = describe({ id: 'building-garage-front', title: 'Garage seen from the street', category: 'buildings', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'thriller, workshop, suburb at night; garage-shutter stands at sockets.shutter (x 0.7, z -0.1); side door at x 2.75; colors.envPrimary = wall, windowGlow = light of the little window', tags: ['garage', 'house', 'street', 'suburb', 'wall', 'building'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Wooden pole with two arms, insulators, transformer and hanging cables to both sides. */
export function createStreetUtilityPole(options: CommonOptions & { height?: number; cables?: number } = {}): AssetInstance<{ pole: THREE.Group; cables: THREE.Group }> {
  const { height: H = 7.4, cables = 13 } = options;
  const kit = new ToonKit(withColors(options, { wood: '#6E5568', metal: '#66749A', rubber: '#23283E' }));
  const rng = createRng((options.seed ?? 1) + 5300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('wood', 'wood', { ...WALLS, hardEdges: false }).bin('beam', 'wood', { ...WALLS, inkDepth: 0.02 }).bin('metal', 'metal', { ...WALLS, hardEdges: false, inkDepth: 0.02 }).bin('wire', 'rubber', { ...SMALL, hardEdges: false });
  const pole = part(group, 'pole');
  const lean = (rng() - 0.5) * 0.12;
  b.put('wood', drum(0.17, 0.115, H, 16), [0, 0, 0]);
  const tops: Vec3[] = [];
  for (const [i, y] of [H - 0.45, H - 1.25].entries()) {
    const w = i ? 1.7 : 2.1;
    b.put('beam', box(w, 0.13, 0.11, { wobble: 0.012, rng }), [lean * 0.2, y, 0.13]);
    for (const s of [-1, 1]) {
      b.put('metal', beam([s * 0.05, y - 0.32, 0.12], [s * w * 0.32, y, 0.12], 0.028, 0.02));
      for (const u of [0.92, 0.5]) { const x = (s * u * w) / 2; b.put('metal', drum(0.036, 0.024, 0.13, 10), [x, y + 0.13, 0.13]); b.put('metal', drum(0.045, 0.045, 0.03, 10), [x, y + 0.18, 0.13]); tops.push([x, y + 0.24, 0.13]); }
    }
  }
  b.put('metal', drum(0.24, 0.24, 0.72, 18), [0.36, H - 2.6, 0.02]);
  b.put('metal', drum(0.26, 0.1, 0.09, 18), [0.36, H - 1.88, 0.02]);
  for (const y of [H - 2.45, H - 2.0]) b.put('beam', box(0.3, 0.05, 0.06), [0.14, y, 0.02]);
  for (let i = 0; i < 9; i++) { const y = 0.7 + i * 0.62; b.put('metal', box(0.16, 0.02, 0.02), [(i % 2 ? 1 : -1) * 0.17, y, 0]); }
  b.flush(pole, 'pole');
  const wires = part(group, 'cables');
  if (cables > 0) for (const [i, [x, y, z]] of tops.entries()) for (const s of [-1, 1]) {
    const sag = 0.55 + rng() * 0.4;
    const n = 9;
    b.put('wire', tube(Array.from({ length: n + 1 }, (_, k): Vec3 => { const u = k / n; return [x + s * cables * u, y - sag * 4 * u * (1 - u) * 0.9 - 0.1 * u, z + i * 0.02 * u]; }), () => 0.0105, 5));
  }
  b.flush(wires, 'cables');
  const rig = { pole, cables: wires };
  const meta = describe({ id: 'street-utility-pole', title: 'Wooden utility pole', category: 'buildings', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'suburb, village, road; cables = metres of hanging cable to both sides, 0 = none; height in metres', tags: ['pole', 'cable', 'street', 'suburb', 'electric'] }, group, rig);
  return { group, rig, meta };
}

/** Street lamp with a curved arm to +X. `on: false` switches the bulb off. */
export function createStreetLamp(options: CommonOptions & { height?: number; on?: boolean } = {}): AssetInstance<{ post: THREE.Group; head: THREE.Group }> {
  const { height: H = 5.2, on = true } = options;
  const kit = new ToonKit(withColors(options, { metal: '#56658F', windowGlow: '#DDEBFF', rubber: '#2B3148' }));
  const rng = createRng((options.seed ?? 1) + 5400);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('metal', 'metal', { ...WALLS, hardEdges: false, inkDepth: 0.02 }).bin('dark', 'rubber', SMALL).bin('bulb', on ? 'windowGlow' : 'glass', { ...SMALL, castShadow: false });
  const post = part(group, 'post');
  const reach = 1.25 + rng() * 0.04;
  b.put('metal', drum(0.13, 0.11, 0.5, 16));
  b.put('metal', drum(0.07, 0.05, H - 1.0, 14), [0, 0.45, 0]);
  b.put('metal', tube([[0, H - 0.6, 0], [0.04, H - 0.18, 0], [0.32, H + 0.08, 0], [reach * 0.7, H + 0.13, 0], [reach, H + 0.1, 0]], () => 0.036, 10));
  b.put('dark', box(0.1, 0.26, 0.02), [0, 0.12, 0.118]);
  b.flush(post, 'post');
  const head = part(group, 'head', [reach + 0.18, H + 0.08, 0]);
  b.put('metal', box(0.58, 0.1, 0.24, { taper: 0.72, wobble: 0.006, rng }), [0, -0.02, 0]);
  b.fill('bulb', box(0.44, 0.03, 0.17), [0.02, -0.05, 0]);
  b.flush(head, 'head');
  const rig = { post, head };
  const sockets = { light: socket(head, 'light', [0.02, -0.1, 0]) };
  const meta = describe({ id: 'street-lamp', title: 'Street lamp', category: 'buildings', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'road at night: World3.lampAt(i, lamp.sockets.light, 7, t, color), or hero of the mood garage-night-street; on: false', tags: ['lamp', 'street', 'night', 'city', 'suburb'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Small suburban house with a gable roof, for the other side of the street. Windows may be lit. */
export function createHouseSuburb(options: CommonOptions & { lit?: number; width?: number } = {}): AssetInstance<{ house: THREE.Group; roof: THREE.Group }> {
  const { lit = 0.4, width: W = 6.4 } = options;
  const kit = new ToonKit(withColors(options, { envPrimary: '#8C93C4', envSecondary: '#5B628F', roof: '#4A4C78', windowGlow: '#FFC070', glass: '#4E5F92', wood: '#565C88' }));
  const rng = createRng((options.seed ?? 1) + 5500);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('wall', 'envPrimary', WALLS).bin('trim', 'envSecondary', { ...WALLS, inkDepth: 0.02 }).bin('roof', 'roof', WALLS).bin('glow', 'windowGlow', { ...SMALL, castShadow: false }).bin('blind', 'glass', SMALL).bin('door', 'wood', { ...WALLS, inkDepth: 0.02 });
  const [H, D, rise] = [2.9, 5.2, 1.7 + rng() * 0.3];
  const house = part(group, 'house');
  b.fill('wall', box(W, H, D), [0, 0, 0]);
  for (const s of [-1, 1]) b.fill('wall', plate([[-D / 2, H], [D / 2, H], [0, H + rise]], 0.05), [s * (W / 2 - 0.025) - 0.025, 0, 0], [0, Math.PI / 2, 0]);
  for (let i = 1; i < 10; i++) b.ink(box(W, 0.012, 0.004), [0, i * 0.29, D / 2 + 0.001]);
  const doorX = (rng() < 0.5 ? -1 : 1) * W * 0.12;
  b.put('door', box(0.92, 2.05, 0.06), [doorX, 0.12, D / 2 + 0.02]);
  b.put('trim', box(1.3, 0.12, 0.8), [doorX, 0, D / 2 + 0.4]);
  for (const x of [-W * 0.33, W * 0.33]) {
    const bright = rng() < lit;
    b.fill(bright ? 'glow' : 'blind', box(1.15, 1.1, 0.02), [x, 0.95, D / 2 + 0.005]);
    for (const s of [-1, 1]) { b.put('trim', box(0.08, 1.26, 0.08), [x + s * 0.61, 0.87, D / 2 + 0.03]); b.put('trim', box(1.3, 0.08, s < 0 ? 0.16 : 0.08), [x, s < 0 ? 0.86 : 2.05, D / 2 + 0.03]); }
    b.put('trim', box(0.045, 1.1, 0.04), [x, 0.95, D / 2 + 0.02]);
    b.put('trim', box(1.15, 0.04, 0.04), [x, 1.55, D / 2 + 0.02]);
  }
  b.flush(house, 'house');
  const roof = part(group, 'roof', [0, H, 0]);
  for (const s of [-1, 1]) {
    const run = D / 2 + 0.4;
    const length = Math.hypot(run, rise * (run / (D / 2)));
    const tilt = Math.atan2(rise, D / 2);
    b.fill('roof', box(W + 0.6, 0.12, length), [0, rise - (Math.sin(tilt) * length) / 2, (s * Math.cos(tilt) * length) / 2], [s * tilt, 0, 0]);
    for (let i = 1; i < 7; i++) b.ink(box(W + 0.6, 0.004, 0.018), [0, rise + 0.118 / Math.cos(tilt) - Math.sin(tilt) * length * (i / 7), s * Math.cos(tilt) * length * (i / 7)], [s * tilt, 0, 0]);
  }
  b.put('trim', box(0.5, 1.1, 0.5), [W * 0.24, rise - 0.55, -D * 0.12]);
  b.flush(roof, 'roof');
  const rig = { house, roof };
  const meta = describe({ id: 'house-suburb', title: 'Small suburban house', category: 'buildings', zDepthZone: 'mid-bg', groundContact: 'base', isTileable: false, use: 'other side of the street, neighbours; lit = share of windows with light, 0 to 1; seed changes door, roof and windows', tags: ['house', 'suburb', 'street', 'neighbour', 'building'] }, group, rig);
  return { group, rig, meta };
}

