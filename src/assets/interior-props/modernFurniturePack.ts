import * as THREE from 'three';
import { box, Builder, drum, pad, part, plate, socket, turned } from '../../core/build';
import { rect, roundRect, SMALL, withColors } from '../../core/modern';
import { createRng, sheet, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { SEAT_HEIGHT } from './furnitureChairsPack';

const MID = { inkDepth: 0.02, outline: 0.009 };

// ------------------------------------------------------------------------------------------------ desk and chair of an office

/** Steel desk with two sets of drawers. The one who works sits at -Z and looks to +Z. */
export function createDeskOffice(options: CommonOptions & { width?: number; papers?: boolean } = {}): AssetInstance<{ desk: THREE.Group; clutter: THREE.Group }> {
  const { width: W = 1.6, papers = true } = options;
  const kit = new ToonKit(withColors(options, { wood: '#7D5A4C', metal: '#5F6885', paper: '#EDE8DA', rubber: '#2B2E3D', envAccent: '#B4474A', gold: '#C9A25A' }));
  const rng = createRng((options.seed ?? 1) + 8100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('top', 'wood', MID).bin('steel', 'metal', { ...MID, paint: 'plain' }).bin('knob', 'gold', SMALL).bin('paper', 'paper', { ...SMALL, inkDepth: 0.003 }).bin('dark', 'rubber', { ...SMALL, hardEdges: false }).bin('folder', 'envAccent', { ...SMALL, inkDepth: 0.004 });
  const D = 0.75;
  const H = 0.75;
  const desk = part(group, 'desk');
  b.put('top', box(W, 0.04, D, { wobble: 0.004, rng }), [0, H - 0.04, 0]);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.24);
    b.fill('steel', box(0.4, H - 0.1, D - 0.1), [x, 0.06, 0]);
    b.put('dark', box(0.36, 0.06, D - 0.18), [x, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const y = 0.09 + i * 0.205;
      b.put('steel', box(0.37, 0.19, 0.018, { wobble: 0.002, rng }), [x, y, -D / 2 + 0.045]);
      b.put('knob', box(0.11, 0.014, 0.022), [x, y + 0.13, -D / 2 + 0.028]);
    }
  }
  b.fill('steel', box(W - 0.8, 0.45, 0.02), [0, H - 0.5, D / 2 - 0.1]);
  b.flush(desk, 'desk');
  const clutter = part(group, 'clutter', [0, H, 0]);
  if (papers) {
    for (let i = 0; i < 6; i++) b.put('paper', box(0.21, 0.0016, 0.29), [-W * 0.3 + (rng() - 0.5) * 0.05, 0.0018 * i, -0.02 + (rng() - 0.5) * 0.05], [0, (rng() - 0.5) * 0.3, 0]);
    b.put('folder', box(0.24, 0.012, 0.32, { wobble: 0.003, rng }), [W * 0.33, 0, 0.1], [0, 0.18, 0]);
    b.put('folder', box(0.24, 0.012, 0.32, { wobble: 0.003, rng }), [W * 0.33, 0.012, 0.09], [0, -0.06, 0]);
    // cup with pens
    b.put('dark', drum(0.036, 0.038, 0.1, 18), [W * 0.17, 0, 0.24]);
    for (let i = 0; i < 4; i++) b.put(i % 2 ? 'folder' : 'paper', tube([[0, 0.02, 0], [0.012 * (i - 1.5), 0.17, 0.008 * (i % 3)]], () => 0.0035, 6), [W * 0.17 + 0.006 * i - 0.01, 0, 0.24]);
  }
  b.flush(clutter, 'clutter');
  const rig = { desk, clutter };
  const sockets = { surfaceTop: socket(group, 'surfaceTop', [0, H, 0]), lamp: socket(group, 'lampPlace', [-W * 0.4, H, 0.16]), seatBack: socket(group, 'seatBack', [0, 0, -D / 2 - 0.42]) };
  const meta = describe({ id: 'desk-office', title: 'Office desk with drawers', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'police office, teacher, night work; the worker sits at -Z; sockets surfaceTop, lamp, seatBack; papers: false = empty', tags: ['desk', 'office', 'police', 'furniture'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Swivel chair with a padded back. `rig.top` turns. */
export function createChairOffice(options: CommonOptions = {}): AssetInstance<{ base: THREE.Group; top: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { envAccent: '#33384E', metal: '#6B738E', rubber: '#1F212D' }));
  const rng = createRng((options.seed ?? 1) + 8200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('pad', 'envAccent', { ...SMALL, hardEdges: false }).bin('metal', 'metal', { ...SMALL, hardEdges: false }).bin('dark', 'rubber', { ...SMALL, hardEdges: false });
  const base = part(group, 'base');
  const H = SEAT_HEIGHT;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3 + rng() * 0.05;
    b.put('metal', tube([[0, 0.12, 0], [Math.sin(a) * 0.14, 0.105, Math.cos(a) * 0.14], [Math.sin(a) * 0.29, 0.065, Math.cos(a) * 0.29]], (u) => 0.02 - 0.006 * u, 8));
    b.put('dark', drum(0.026, 0.026, 0.024, 12), [Math.sin(a) * 0.29 - 0.012, 0.026, Math.cos(a) * 0.29], [0, 0, -Math.PI / 2]);
  }
  b.put('metal', drum(0.024, 0.024, H - 0.2, 14), [0, 0.1, 0]);
  b.flush(base, 'base', true);
  const top = part(group, 'top', [0, H, 0]);
  b.put('dark', box(0.3, 0.03, 0.26), [0, -0.105, 0]);
  b.put('pad', pad(0.5, 0.1, 0.48, 6, 36), [0, -0.05, 0]);
  b.put('metal', tube([[0, -0.09, -0.1], [0, -0.07, -0.27], [0, 0.12, -0.285]], () => 0.018, 8));
  b.put('pad', pad(0.46, 0.09, 0.52, 5, 36), [0, 0.35, -0.25], [Math.PI / 2 - 0.1, 0, 0]);
  for (const s of [-1, 1]) {
    b.put('metal', tube([[s * 0.2, -0.09, 0], [s * 0.285, -0.06, -0.02], [s * 0.285, 0.16, -0.03]], () => 0.012, 8));
    b.put('dark', pad(0.055, 0.035, 0.26, 4, 18), [s * 0.285, 0.18, 0]);
  }
  b.flush(top, 'top');
  const rig = { base, top };
  const sockets = { seatAnchor: socket(top, 'seatAnchor', [0, 0, 0]) };
  const meta = describe({ id: 'chair-office', title: 'Swivel chair', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'office, police, computer desk; rig.top.rotation.y turns it; Motion.seat(chair)', tags: ['chair', 'seat', 'office', 'police', 'furniture'] }, group, rig);
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ board with notes

/** Cork board with sheets, photos of blank figures and red thread. Hangs on a wall: origin in the middle of its back. */
export function createBoardNotice(options: CommonOptions & { width?: number; height?: number } = {}): AssetInstance<{ board: THREE.Group; notes: THREE.Group }> {
  const { width: W = 1.9, height: H = 1.05 } = options;
  const kit = new ToonKit(withColors(options, { wood: '#6A5148', envPrimary: '#B58A66', paper: '#E8E4D8', glass: '#7E93B8', envAccent: '#C8383E', rubber: '#3A3F55' }));
  const rng = createRng((options.seed ?? 1) + 8300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('cork', 'envPrimary', SMALL).bin('frame', 'wood', SMALL).bin('paper', 'paper', { ...SMALL, inkDepth: 0.002 }).bin('photo', 'glass', { ...SMALL, inkDepth: 0.002 }).bin('figure', 'rubber', { ...SMALL, inkDepth: 0.002 }).bin('pin', 'envAccent', { ...SMALL, hardEdges: false, inkDepth: 0.003 });
  const board = part(group, 'board');
  b.fill('cork', plate(rect(-W / 2, -H / 2, W / 2, H / 2), 0.018));
  for (const s of [-1, 1]) { b.put('frame', box(W + 0.08, 0.045, 0.035, { wobble: 0.003, rng }), [0, s * (H / 2) - 0.022, 0.017]); b.put('frame', box(0.045, H, 0.035, { grain: 'y' }), [s * (W / 2 + 0.015), -H / 2, 0.017]); }
  b.flush(board, 'board');
  const notes = part(group, 'notes', [0, 0, 0.0185]);
  const pins: Vec3[] = [];
  const cells: [number, number][] = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) cells.push([(i + 0.5) / 6 - 0.5, (j + 0.5) / 2 - 0.5]);
  cells.forEach(([u, v], i) => {
    if (i === 7) return;
    const [x, y] = [u * (W - 0.1) + (rng() - 0.5) * 0.05, v * (H - 0.08) + (rng() - 0.5) * 0.06];
    const photo = i % 3 === 1;
    const [w, h] = photo ? [0.17, 0.21] : [0.19 + rng() * 0.04, 0.24 + rng() * 0.08];
    b.inside([x, y, 0.001 + (i % 3) * 0.0012], [0, 0, (rng() - 0.5) * 0.24], () => {
      b.put('paper', plate(rect(-w / 2, -h / 2, w / 2, h / 2), 0.0014));
      if (photo) {
        b.put('photo', plate(rect(-w / 2 + 0.012, -h / 2 + 0.036, w / 2 - 0.012, h / 2 - 0.012), 0.0012), [0, 0, 0.0012]);
        b.put('figure', plate(Array.from({ length: 14 }, (_, k): [number, number] => [Math.cos((k / 14) * Math.PI * 2) * 0.03, 0.04 + Math.sin((k / 14) * Math.PI * 2) * 0.037]), 0.0012), [0, -0.005, 0.0022]);
        b.put('figure', plate([[-0.062, -h / 2 + 0.037], [0.062, -h / 2 + 0.037], [0.05, -0.02], [0.018, -0.002], [-0.018, -0.002], [-0.05, -0.02]], 0.0012), [0, 0, 0.0022]);
      } else for (let k = 0; k < 6; k++) b.ink(stroke([[-w / 2 + 0.02, h / 2 - 0.05 - k * 0.03, 0.0022], [0, h / 2 - 0.049 - k * 0.03, 0.0022], [w * (0.18 + rng() * 0.24), h / 2 - 0.05 - k * 0.03, 0.0022]], 0.0042));
    });
    const pin: Vec3 = [x, y + h / 2 - 0.018, 0.009];
    pins.push(pin);
    b.put('pin', new THREE.SphereGeometry(0.0075, 9, 7), pin);
  });
  for (const [from, to] of [[1, 4], [4, 6], [6, 9], [1, 6]]) {
    const [p, q] = [pins[from], pins[to]];
    if (p && q) b.put('pin', tube([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.02, 0.01], q], () => 0.0018, 5));
  }
  b.flush(notes, 'notes');
  const rig = { board, notes };
  const meta = describe({ id: 'board-notice', title: 'Cork board with notes and photos', category: 'interior-props', zDepthZone: 'stage', groundContact: 'free', isTileable: false, use: 'police, detective, school; origin = middle of its back, hang it on a wall at y 1.6; the photos show blank figures only', tags: ['board', 'police', 'detective', 'office', 'prop'] }, group, rig);
  return { group, rig, meta };
}

// ------------------------------------------------------------------------------------------------ living room

/** Soft two-seat sofa, looks to +Z. */
export function createSofaTwoSeat(options: CommonOptions & { width?: number } = {}): AssetInstance<{ body: THREE.Group; cushions: THREE.Group }> {
  const W = options.width ?? 1.75;
  const kit = new ToonKit(withColors(options, { envAccent: '#4D7A78', cloth: '#E0A04E', wood: '#5A3A34' }));
  const rng = createRng((options.seed ?? 1) + 8400);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('body', 'envAccent', { ...MID, hardEdges: false }).bin('pillow', 'cloth', { ...SMALL, hardEdges: false, paint: 'cloth' }).bin('foot', 'wood', SMALL);
  const H = 0.44;
  const body = part(group, 'body');
  for (const x of [-1, 1]) for (const z of [-0.32, 0.3]) b.put('foot', box(0.05, 0.1, 0.05, { taper: 1.3 }), [x * (W / 2 - 0.1), 0, z]);
  b.put('body', pad(W - 0.1, 0.24, 0.84, 9, 48), [0, 0.2, 0]);
  b.put('body', pad(W - 0.16, 0.62, 0.24, 7, 48), [0, 0.6, -0.36], [-0.12, 0, 0]);
  for (const s of [-1, 1]) b.put('body', pad(0.22, 0.52, 0.88, 6, 40), [s * (W / 2 - 0.08), 0.36, 0.01]);
  b.flush(body, 'body');
  const cushions = part(group, 'cushions');
  for (const s of [-1, 1]) b.put('body', pad((W - 0.38) / 2, 0.17, 0.68, 7, 44), [s * (W - 0.38) * 0.252, H - 0.085, 0.07]);
  b.put('pillow', pad(0.4, 0.14, 0.38, 4, 34), [-W * 0.3, 0.6, -0.15], [1.25, 0.3 + (rng() - 0.5) * 0.2, 0.12]);
  b.flush(cushions, 'cushions');
  const rig = { body, cushions };
  const sockets = { seatAnchor: socket(cushions, 'seatAnchor', [W * 0.16, H, 0.05]), seatLeft: socket(cushions, 'seatLeft', [-W * 0.2, H, 0.05]), seatRight: socket(cushions, 'seatRight', [W * 0.2, H, 0.05]) };
  const meta = describe({ id: 'sofa-two-seat', title: 'Two-seat sofa', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'living room, friends, waiting; sockets seatLeft, seatRight for Motion.seat(sofa, name); width in metres', tags: ['sofa', 'seat', 'living room', 'furniture'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Low cabinet for a television, with open shelf, two doors and a few things. */
export function createCabinetTv(options: CommonOptions & { width?: number } = {}): AssetInstance<{ cabinet: THREE.Group; things: THREE.Group }> {
  const W = options.width ?? 1.9;
  const kit = new ToonKit(withColors(options, { wood: '#8E5A44', woodAlt: '#5B3833', envAccent: '#3F7F88', paper: '#EADFC8', rubber: '#2E303E' }));
  const rng = createRng((options.seed ?? 1) + 8500);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('boards', 'wood', MID).bin('inner', 'woodAlt', MID).bin('knob', 'rubber', { ...SMALL, hardEdges: false }).bin('book', 'envAccent', SMALL).bin('bookAlt', 'paper', SMALL);
  const [H, D] = [0.5, 0.42];
  const cabinet = part(group, 'cabinet');
  b.put('boards', box(W, 0.035, D, { wobble: 0.004, rng }), [0, H - 0.035, 0]);
  b.put('boards', box(W, 0.035, D), [0, 0.09, 0]);
  for (const x of [-W / 2 + 0.018, -W * 0.18, W * 0.18, W / 2 - 0.018]) b.put('boards', box(0.035, H - 0.15, D - 0.01, { grain: 'y' }), [x, 0.12, 0]);
  b.fill('inner', box(W - 0.05, H - 0.14, 0.015), [0, 0.12, -D / 2 + 0.02]);
  for (const s of [-1, 1]) {
    b.put('boards', box(W * 0.31, H - 0.16, 0.022, { wobble: 0.003, rng }), [s * W * 0.34, 0.125, D / 2 - 0.012]);
    b.put('knob', new THREE.SphereGeometry(0.013, 10, 8), [s * W * 0.215, 0.29, D / 2 + 0.008]);
    for (const z of [-0.14, 0.14]) b.put('inner', box(0.045, 0.09, 0.045, { taper: 1.3 }), [s * (W / 2 - 0.1), 0, z]);
  }
  b.put('inner', box(W * 0.34, 0.022, D - 0.05), [0, 0.28, 0]);
  b.flush(cabinet, 'cabinet');
  const things = part(group, 'things');
  let x = -W * 0.15;
  for (let i = 0; i < 9; i++) { const w = 0.018 + rng() * 0.022; b.put(i % 3 === 1 ? 'bookAlt' : 'book', box(w, 0.11 + rng() * 0.04, 0.12, { grain: 'y' }), [x + w / 2, 0.125, 0.05], [0, 0, i === 8 ? -0.16 : 0]); x += w + 0.003; }
  b.put('knob', box(0.26, 0.05, 0.2, { wobble: 0.002, rng }), [0.02, 0.302, 0.04]);
  b.flush(things, 'things');
  const rig = { cabinet, things };
  const sockets = { surfaceTop: socket(group, 'surfaceTop', [0, H, 0]) };
  const meta = describe({ id: 'cabinet-tv', title: 'Low television cabinet', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'under screen-flat-tv: World3.add(tv, { y: 0.5 }); living room', tags: ['cabinet', 'tv', 'living room', 'furniture'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** House plant with long leaves in a pot. */
export function createPlantPot(options: CommonOptions & { height?: number } = {}): AssetInstance<{ leaves: THREE.Group }> {
  const H = options.height ?? 1.1;
  const kit = new ToonKit(withColors(options, { envAccent: '#C26A48', soil: '#5A3F38', foliage: '#4F8F62', foliageAlt: '#78B06A' }));
  const rng = createRng((options.seed ?? 1) + 8600);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('pot', 'envAccent', { ...SMALL, hardEdges: false }).bin('earth', 'soil', SMALL).bin('leaf', 'foliage', { ...SMALL, hardEdges: false, side: 'double' }).bin('leafAlt', 'foliageAlt', { ...SMALL, hardEdges: false, side: 'double' });
  b.put('pot', turned([[0, 0], [0.11, 0], [0.15, 0.22], [0.165, 0.225], [0.165, 0.26], [0.145, 0.26], [0.14, 0.23]], 24));
  b.put('earth', drum(0.142, 0.142, 0.01, 20), [0, 0.225, 0]);
  b.flush(group, 'pot');
  const leaves = part(group, 'leaves', [0, 0.23, 0]);
  for (let i = 0; i < 15; i++) {
    const [a, L, out] = [i * 2.4 + rng() * 0.5, (H - 0.25) * (0.6 + rng() * 0.42), 0.16 + rng() * 0.3];
    const half = (u: number): number => 0.035 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.92)), 0.7);
    const g = sheet(1, 2, 9, (_x, v) => ({ y: v, z: 0 }));
    const p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const [s, v] = [p.getX(k) * 2, p.getY(k)];
      const r = 0.02 + out * v * v;
      const y = L * (v - 0.22 * v * v * v) + Math.abs(s) * 0.012;
      const w = s * half(v) * 1.25;
      p.setXYZ(k, Math.sin(a) * r + Math.cos(a) * w, y, Math.cos(a) * r - Math.sin(a) * w);
    }
    g.computeVertexNormals();
    b.put(i % 3 ? 'leaf' : 'leafAlt', g);
  }
  b.flush(leaves, 'leaves');
  const rig = { leaves };
  const meta = describe({ id: 'plant-pot', title: 'House plant in a pot', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'corner of a living room or office; height in metres; colors.envAccent = pot', tags: ['plant', 'pot', 'living room', 'prop'] }, group, rig);
  return { group, rig, meta };
}

// ------------------------------------------------------------------------------------------------ prison cell

/** Iron bed with a thin mattress. `sockets.edge` is made for sitting on its long side (+Z), `lie` for lying with the head at -X. */
export function createBedIron(options: CommonOptions & { length?: number } = {}): AssetInstance<{ frame: THREE.Group; bedding: THREE.Group }> {
  const L = options.length ?? 2.0;
  const kit = new ToonKit(withColors(options, { metal: '#5C6780', cloth: '#C7CEDC', envAccent: '#8795B4' }));
  const rng = createRng((options.seed ?? 1) + 8700);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('iron', 'metal', { ...SMALL, hardEdges: false }).bin('mattress', 'cloth', { ...MID, hardEdges: false, paint: 'cloth' }).bin('blanket', 'envAccent', { ...SMALL, hardEdges: false, paint: 'cloth' });
  const [W, H] = [0.84, 0.46];
  const frame = part(group, 'frame');
  for (const x of [-L / 2, L / 2]) {
    const top = x < 0 ? 0.86 : 0.68;
    for (const z of [-W / 2, W / 2]) b.put('iron', drum(0.018, 0.018, top, 12), [x, 0, z]);
    b.put('iron', tube([[x, top, -W / 2], [x, top + 0.03, 0], [x, top, W / 2]], () => 0.018, 10));
    b.put('iron', tube([[x, 0.3, -W / 2], [x, 0.3, 0], [x, 0.3, W / 2]], () => 0.013, 8));
    for (let i = 1; i < 5; i++) b.put('iron', drum(0.0085, 0.0085, top - 0.29, 8), [x, 0.3, -W / 2 + (i * W) / 5]);
  }
  for (const z of [-W / 2, W / 2]) b.put('iron', tube([[-L / 2, 0.32, z], [0, 0.315, z], [L / 2, 0.32, z]], () => 0.017, 10));
  for (let i = 1; i < 9; i++) b.put('iron', tube([[-L / 2 + (i * L) / 9, 0.325, -W / 2], [-L / 2 + (i * L) / 9, 0.32, W / 2]], () => 0.006, 6));
  b.flush(frame, 'frame');
  const bedding = part(group, 'bedding');
  b.put('mattress', pad(L - 0.07, 0.12, W - 0.03, 10, 56), [0, H - 0.06, 0]);
  b.put('mattress', pad(0.34, 0.11, 0.54, 5, 34), [-L / 2 + 0.25, H + 0.045, 0], [0, (rng() - 0.5) * 0.12, 0]);
  b.put('blanket', pad(0.36, 0.13, W - 0.14, 6, 36), [L / 2 - 0.26, H + 0.05, 0]);
  for (let i = 0; i < 2; i++) b.ink(stroke([[L / 2 - 0.435, H + 0.03 + i * 0.03, -W * 0.34], [L / 2 - 0.445, H + 0.032 + i * 0.03, 0], [L / 2 - 0.435, H + 0.03 + i * 0.03, W * 0.34]], 0.007));
  b.flush(bedding, 'bedding');
  const rig = { frame, bedding };
  const sockets = { edge: socket(group, 'edge', [0.05, H, W / 2 - 0.12]), lie: socket(group, 'lie', [0.06, H, 0], [0, Math.PI / 2, 0]), pillowTop: socket(group, 'pillowTop', [-L / 2 + 0.25, H + 0.1, 0]) };
  const meta = describe({ id: 'bed-iron', title: 'Iron bed with a thin mattress', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: "prison, barracks, hospital; Motion.play(man, 'sit-elbows-knees', t, Motion.seat(bed, 'edge'))", tags: ['bed', 'prison', 'barracks', 'furniture'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Rough concrete block, a stand for a television or a seat. */
export function createConcreteBlock(options: CommonOptions & { width?: number; height?: number; depth?: number } = {}): AssetInstance<{ block: THREE.Group }> {
  const { width: W = 0.62, height: H = 0.6, depth: D = 0.5 } = options;
  const kit = new ToonKit(withColors(options, { stone: '#8C9BB4' }));
  const rng = createRng((options.seed ?? 1) + 8800);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('block', 'stone', MID);
  const block = part(group, 'block');
  b.put('block', box(W, H, D, { wobble: 0.016, taper: 0.97, rng }));
  for (let i = 0; i < 9; i++) { const [x, y] = [(rng() - 0.5) * W * 0.8, 0.06 + rng() * (H - 0.12)]; b.ink(new THREE.CircleGeometry(0.004 + rng() * 0.005, 6), [x, y, D / 2 + 0.002 - (y / H) * D * 0.012]); }
  b.ink(stroke([[W * 0.12, H * 0.98, D / 2 - 0.004], [W * 0.17, H * 0.8, D / 2 + 0.0015], [W * 0.13, H * 0.66, D / 2 + 0.003]], 0.008));
  b.flush(block, 'block', true);
  const rig = { block };
  const sockets = { surfaceTop: socket(group, 'surfaceTop', [0, H, 0]) };
  const meta = describe({ id: 'concrete-block', title: 'Concrete block', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'cell, cellar, building site: stand for screen-crt-tv; width, height, depth in metres', tags: ['concrete', 'block', 'prison', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}

/** Front of a cell: strong bars with cross rails and a sliding door. Stands on y = 0, `rig.door` slides to -X. */
export function createPrisonBars(options: CommonOptions & { width?: number; height?: number; open?: number } = {}): AssetInstance<{ bars: THREE.Group; door: THREE.Group }> & { slide: (k: number) => void } {
  const { width: W = 3.4, height: H = 2.7, open = 0 } = options;
  const kit = new ToonKit(withColors(options, { metal: '#4C5872', rubber: '#2A3044' }));
  const rng = createRng((options.seed ?? 1) + 8900);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('iron', 'metal', { ...MID, hardEdges: false, paint: 'plain' }).bin('rail', 'metal', { ...MID, paint: 'plain' }).bin('lock', 'rubber', SMALL);
  const doorWidth = 0.96;
  const x0 = W / 2 - 0.35 - doorWidth;
  const step = 0.125;
  const bars = part(group, 'bars');
  for (let x = -W / 2 + step / 2; x < W / 2; x += step) if (x < x0 || x > x0 + doorWidth) b.put('iron', drum(0.0155, 0.0155, H, 12), [x + (rng() - 0.5) * 0.003, 0, 0]);
  for (const y of [0.0, 0.92, H - 0.62, H - 0.07]) {
    b.put('rail', box(x0 + W / 2, 0.07, 0.045), [(x0 - W / 2) / 2, y, 0]);
    b.put('rail', box(W / 2 - x0 - doorWidth, 0.07, 0.045), [(W / 2 + x0 + doorWidth) / 2, y, 0]);
  }
  b.put('rail', box(doorWidth + 0.02, 0.11, 0.09), [x0 + doorWidth / 2, H - 0.11, 0]);
  b.flush(bars, 'bars');
  const door = part(group, 'door', [x0 + doorWidth / 2, 0, 0.055]);
  for (let i = 0; i < 7; i++) b.put('iron', drum(0.0155, 0.0155, H - 0.2, 12), [((i + 0.5) / 7 - 0.5) * (doorWidth - 0.06), 0.03, 0]);
  for (const y of [0.02, 0.92, H - 0.62, H - 0.21]) b.put('rail', box(doorWidth, 0.065, 0.04), [0, y, 0]);
  for (const s of [-1, 1]) b.put('rail', box(0.05, H - 0.17, 0.04, { grain: 'y' }), [s * (doorWidth / 2 - 0.01), 0.02, 0]);
  b.put('lock', box(0.15, 0.24, 0.075), [doorWidth / 2 - 0.09, 0.93, 0]);
  b.put('rail', plate(roundRect(0.05, 0.08, 0.02), 0.01), [doorWidth / 2 - 0.09, 1.05, 0.038]);
  b.flush(door, 'door');
  const rig = { bars, door };
  const slide = (k: number): void => { door.position.x = x0 + doorWidth / 2 - Math.min(1, Math.max(0, k)) * (doorWidth - 0.05); };
  const sockets = { handle: socket(door, 'handle', [doorWidth / 2 - 0.09, 1.05, 0.06]) };
  const meta = describe({ id: 'prison-bars', title: 'Front of a prison cell', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'closes the open side of room-modern (cell); bars.slide(k): 0 shut, 1 open; the camera may look through it, bars close to the lens get out of focus', tags: ['prison', 'bars', 'door', 'gate', 'prop'] }, group, rig);
  slide(open);
  return { group, rig, sockets, meta, slide };
}

