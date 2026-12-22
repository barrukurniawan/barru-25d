import * as THREE from 'three';
import { part, turned } from '../../core/build';
import { createRng, curve, merge, mix, pressToGround, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';

export const CROWD_TILE = 8;

export interface CrowdSilhouetteOptions extends CommonOptions {
  /** warga = townspeople who watch, massa = angry crowd with torches and forks, pasukan = soldiers in line */
  variant?: 'warga' | 'massa' | 'pasukan';
  /** true = one dark colour, for people against a bright sky or right in front of the lens */
  silhouette?: boolean;
  /** 0.5 = half empty, 1 = packed */
  density?: number;
  /** where they look: 0 = to the camera (+Z), Math.PI = away from it, Math.PI / 2 = to the right */
  turn?: number;
}

type CrowdRig = { rowBack: THREE.Group; rowMiddle: THREE.Group; rowFront: THREE.Group; mass: THREE.Group };
type Piece = [ColorSlot, THREE.BufferGeometry];

/** One person as a handful of simple shapes, 1.5 to 1.75 m, looking to +Z. */
interface Look {
  /** colour slot of the upper and lower clothes */
  top: ColorSlot;
  low: ColorSlot;
  dress?: boolean;
  head: 'hair' | 'scarf' | 'cap' | 'straw' | 'helmet' | 'long';
  /** bends of the arms: shoulder, elbow, hand; the left arm is at +X */
  left: [Vec3, Vec3];
  right: [Vec3, Vec3];
  hold?: 'torch' | 'fork' | 'stick' | 'spear';
  shield?: boolean;
  /** open mouth and slanting brows */
  angry?: boolean;
  size: number;
}

const DOWN: { left: [Vec3, Vec3]; right: [Vec3, Vec3] } = { left: [[0.29, 1.08, 0], [0.27, 0.82, 0.07]], right: [[-0.29, 1.08, 0], [-0.27, 0.82, 0.07]] };
const LOOKS: Record<'warga' | 'massa' | 'pasukan', Look[]> = {
  warga: [
    { ...DOWN, top: 'cloth', low: 'envSecondary', head: 'hair', size: 1 },
    { left: [[0.29, 1.1, 0.02], [0.08, 1.02, 0.2]], right: [[-0.29, 1.1, 0.02], [-0.08, 0.98, 0.21]], top: 'cloth', low: 'roofAlt', dress: true, head: 'scarf', size: 0.95 },
    { left: [[0.29, 1.12, 0.05], [0.12, 1.34, 0.2]], right: DOWN.right, top: 'cloth', low: 'rubber', head: 'cap', size: 1.02 },
    { ...DOWN, top: 'paper', low: 'woodAlt', head: 'straw', size: 0.98 },
    { left: DOWN.left, right: [[-0.3, 1.14, 0.06], [-0.34, 1.42, 0.2]], top: 'cloth', low: 'skylineNear', head: 'long', size: 0.72 },
  ],
  massa: [
    { left: [[0.36, 1.5, 0.05], [0.33, 1.84, 0.1]], right: [[-0.3, 1.08, 0.08], [-0.24, 0.98, 0.28]], top: 'cloth', low: 'envSecondary', head: 'hair', angry: true, size: 1 },
    { left: [[0.3, 1.06, 0.1], [0.26, 1.12, 0.34]], right: [[-0.37, 1.44, 0.08], [-0.36, 1.72, 0.16]], top: 'cloth', low: 'woodAlt', head: 'hair', hold: 'torch', angry: true, size: 1.02 },
    { left: [[0.32, 1.1, 0.04], [0.28, 1.16, 0.28]], right: [[-0.33, 1.12, 0.06], [-0.3, 1.24, 0.3]], top: 'paper', low: 'rubber', head: 'straw', hold: 'fork', angry: true, size: 1 },
    { left: [[0.36, 1.46, 0.06], [0.28, 1.74, 0.16]], right: [[-0.36, 1.46, 0.06], [-0.33, 1.78, 0.12]], top: 'cloth', low: 'roofAlt', dress: true, head: 'scarf', angry: true, size: 0.96 },
    { left: DOWN.left, right: [[-0.38, 1.46, 0.04], [-0.36, 1.76, 0.12]], top: 'cloth', low: 'envSecondary', head: 'cap', hold: 'stick', angry: true, size: 1.01 },
  ],
  pasukan: [
    { left: [[0.3, 1.1, 0.06], [0.2, 1.06, 0.27]], right: [[-0.32, 1.12, 0.03], [-0.36, 1.16, 0.26]], top: 'envAccent', low: 'woodAlt', head: 'helmet', hold: 'spear', shield: true, size: 1 },
    { left: [[0.3, 1.08, 0.02], [0.28, 0.83, 0.08]], right: [[-0.32, 1.12, 0.03], [-0.36, 1.18, 0.26]], top: 'envAccent', low: 'woodAlt', head: 'helmet', hold: 'spear', size: 1.02 },
  ],
};

const ball = (center: Vec3, radius: Vec3, sides = 8, rings = 6): THREE.BufferGeometry => new THREE.SphereGeometry(1, sides, rings).scale(...radius).translate(...center);

function person(look: Look): Piece[] {
  const pieces: Piece[] = [];
  const add = (slot: ColorSlot, ...shapes: THREE.BufferGeometry[]): void => { shapes.forEach((shape) => pieces.push([slot, shape])); };
  // legs and shoes, or a long skirt
  if (look.dress) add(look.low, turned([[0.27, 0.03], [0.275, 0.08], [0.21, 0.55], [0.165, 0.95], [0, 0.96]], 12).scale(1, 1, 0.82));
  for (const s of [-1, 1]) {
    if (!look.dress) add(look.low, tube([[s * 0.115, 0.05, 0], [s * 0.11, 0.46, 0.015], [s * 0.095, 0.9, 0]], (u) => mix(0.07, 0.09, u), 7));
    add('rubber', pressToGround(ball([s * 0.115, 0.035, 0.05], [0.07, 0.055, 0.14], 8, 5)));
  }
  // upper body; soldiers wear a skirt of leather strips under an iron chest
  add(look.top, turned(look.hold === 'spear' ? [[0.23, 0.68], [0.2, 0.9], [0.19, 1.0], [0.225, 1.28], [0.17, 1.42], [0.07, 1.46], [0, 1.46]] : [[0.205, 0.8], [0.195, 0.95], [0.205, 1.15], [0.215, 1.3], [0.165, 1.42], [0.07, 1.46], [0, 1.46]], 12).scale(1, 1, 0.72));
  if (look.hold === 'spear') add('metal', turned([[0.215, 0.98], [0.225, 1.02], [0.245, 1.26], [0.19, 1.4], [0.1, 1.43]], 12).scale(1, 1, 0.76));
  for (const [s, bend] of [[1, look.left], [-1, look.right]] as const) {
    const shoulder: Vec3 = [s * 0.19, 1.36, 0];
    const long = look.dress || look.head === 'cap' || look.hold === 'spear';
    add(look.top, tube(curve([shoulder, bend[0], long ? bend[1] : [mix(bend[0][0], bend[1][0], 0.25), mix(bend[0][1], bend[1][1], 0.25), mix(bend[0][2], bend[1][2], 0.25)]], 4), (u) => mix(0.075, 0.052, u), 6));
    if (!long) add('skin', tube([[mix(bend[0][0], bend[1][0], 0.2), mix(bend[0][1], bend[1][1], 0.2), mix(bend[0][2], bend[1][2], 0.2)], bend[1]], () => 0.038, 6));
    add('skin', ball(bend[1], [0.055, 0.06, 0.055], 8, 6));
  }
  // head
  const top = 1.62;
  add('skin', tube([[0, 1.4, 0], [0, 1.52, 0.01]], () => 0.058, 7), ball([0, top, 0.01], [0.128, 0.155, 0.138], 12, 8), ball([0, top - 0.02, 0.15], [0.02, 0.03, 0.022], 6, 5));
  if (look.head !== 'scarf' && look.head !== 'helmet') add('skin', ball([0.128, top - 0.01, 0], [0.022, 0.036, 0.03], 6, 5), ball([-0.128, top - 0.01, 0], [0.022, 0.036, 0.03], 6, 5));
  const shell = (from: number, scale: number, back = 0.42): THREE.BufferGeometry => new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, from).rotateX(-back).scale(0.128 * scale, 0.155 * scale, 0.138 * scale).translate(0, top, 0.004);
  if (look.head === 'hair' || look.head === 'cap' || look.head === 'straw') add('rubber', shell(1.62, 1.1));
  if (look.head === 'long') add('rubber', shell(1.75, 1.13), tube([[0, top + 0.02, -0.1], [0, top - 0.16, -0.12], [0, top - 0.3, -0.1]], (u) => mix(0.115, 0.06, u), 8));
  if (look.head === 'scarf') add(look.top, shell(2.2, 1.16, 1.0), turned([[0.222, 1.2], [0.205, 1.3], [0.135, 1.44], [0.122, 1.5]], 14).scale(1, 1, 0.92));
  if (look.head === 'cap') add('rubber', turned([[0.136, top + 0.045], [0.132, top + 0.165], [0.11, top + 0.175], [0, top + 0.17]], 12));
  if (look.head === 'straw') add('gold', turned([[0.3, top + 0.02], [0.29, top + 0.035], [0.12, top + 0.165], [0, top + 0.245]], 14));
  if (look.head === 'helmet') add('metal', shell(1.62, 1.17), turned([[0.19, top], [0.185, top + 0.022], [0.145, top + 0.04]], 14), tube([[0, top + 0.1, 0.155], [0, top - 0.015, 0.178]], () => 0.014, 5));
  // face
  for (const s of [-1, 1]) {
    add('ink', ball([s * 0.047, top + 0.015, 0.138], [0.013, 0.021, 0.009], 5, 4));
    const tilt = look.angry || look.hold === 'spear' ? 0.02 : -0.004;
    add('ink', stroke([[s * 0.022, top + 0.05 - tilt, 0.147], [s * 0.05, top + 0.058, 0.142], [s * 0.076, top + 0.05 + tilt * 0.6, 0.128]], 0.011));
  }
  add('ink', look.angry ? ball([0, top - 0.078, 0.127], [0.032, 0.026, 0.012], 8, 6) : stroke([[-0.028, top - 0.077, 0.128], [0, top - 0.083, 0.133], [0.028, top - 0.077, 0.128]], 0.01));
  // things in the hands
  const hand = look.right[1];
  if (look.hold === 'torch') {
    add('wood', tube([[hand[0], hand[1] - 0.2, hand[2] - 0.03], [hand[0], hand[1] + 0.34, hand[2] + 0.03]], () => 0.022, 6));
    add('rubber', ball([hand[0], hand[1] + 0.36, hand[2] + 0.03], [0.05, 0.075, 0.05], 8, 6));
    add('fire', turned([[0.03, 0], [0.085, 0.07], [0.075, 0.16], [0.03, 0.29], [0, 0.38]], 8).translate(hand[0], hand[1] + 0.36, hand[2] + 0.03));
    add('fireCore', turned([[0.02, 0], [0.05, 0.05], [0.04, 0.12], [0, 0.22]], 7).translate(hand[0], hand[1] + 0.385, hand[2] + 0.085));
  }
  if (look.hold === 'stick') add('wood', tube([[hand[0] - 0.02, hand[1] - 0.16, hand[2]], [hand[0] + 0.05, hand[1] + 0.62, hand[2] + 0.06]], (u) => mix(0.022, 0.034, u), 6));
  if (look.hold === 'fork') {
    const [x, , z] = hand;
    add('wood', tube([[x, 0.3, z - 0.02], [x, 1.98, z + 0.03]], () => 0.018, 6));
    for (const d of [-0.085, 0, 0.085]) add('metal', tube(curve([[x, 1.97, z + 0.03], [x + d, 2.05, z + 0.03], [x + d * 1.05, 2.32, z + 0.05]], 5), (u) => mix(0.013, 0.006, u), 5));
  }
  if (look.hold === 'spear') {
    const [x, , z] = hand;
    add('wood', tube([[x, 0.04, z], [x, 2.35, z]], () => 0.018, 6));
    add('metal', turned([[0.012, 0], [0.042, 0.07], [0.022, 0.18], [0, 0.3]], 6).scale(1, 1, 0.5).translate(x, 2.32, z));
  }
  if (look.shield) {
    const face = new THREE.CylinderGeometry(0.3, 0.3, 0.045, 20).rotateX(Math.PI / 2);
    face.deleteAttribute('uv');
    add('wood', face.translate(0.24, 1.02, 0.34));
    add('metal', new THREE.TorusGeometry(0.3, 0.022, 5, 20).translate(0.24, 1.02, 0.35), ball([0.24, 1.02, 0.37], [0.07, 0.07, 0.045], 10, 6));
  }
  return pieces;
}

/** Soft dyes: they multiply the colour slot, so a theme still changes everything. */
const DYES = ['#FFFFFF', '#E9A08C', '#8FB0C8', '#B9C98F', '#F0CE7E', '#C9A7C4', '#9FC4B4', '#D9C3A8'];

/** Three rows of simple people that repeat every 8 m. For people close to the camera use crowd3d of the engine. */
export function createCrowdSilhouetteStrip(options: CrowdSilhouetteOptions = {}): AssetInstance<CrowdRig> {
  const { variant = 'warga', silhouette = false, density = 1, turn = 0 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4500);
  const group = new THREE.Group();
  const looks = LOOKS[variant];
  const even = variant === 'pasukan';
  const shapes = looks.map((look) => {
    const bySlot = new Map<ColorSlot, THREE.BufferGeometry[]>();
    for (const [slot, geometry] of person(look)) {
      const dark: ColorSlot = slot === 'fire' || slot === 'fireCore' ? slot : 'rubber';
      if (silhouette && slot === 'ink') continue;
      const key = silhouette ? dark : slot === 'ink' ? 'rubber' : slot;
      bySlot.set(key, [...(bySlot.get(key) ?? []), geometry]);
    }
    return [...bySlot].map(([slot, list]): Piece => [slot, merge(list)]);
  });

  interface Person { look: number; x: number; z: number; ry: number; size: number; phase: number; speed: number; dye: THREE.Color }
  const live: { mesh: THREE.InstancedMesh; people: Person[] }[] = [];
  const across = Math.max(4, Math.round((variant === 'warga' ? 12 : variant === 'massa' ? 11 : 10) * density));
  const gap = CROWD_TILE / across;
  const row = (name: 'rowBack' | 'rowMiddle' | 'rowFront', z: number, shift: number): THREE.Group => {
    const target = part(group, name, [0, 0, z]);
    const people: Person[] = [];
    let last = -1;
    for (let i = 0; i < across; i++) {
      const free = even ? 0 : 1;
      // neighbours never look the same
      let look = even ? Math.floor(rng() * looks.length) : Math.floor(rng() * (looks.length - 1));
      if (!even && look >= last && last >= 0) look++;
      last = look;
      people.push({
        look,
        x: -CROWD_TILE / 2 + (i + 0.5 + shift + free * (rng() - 0.5) * 0.5) * gap,
        z: free * (rng() - 0.5) * 0.45,
        ry: turn + free * (rng() - 0.5) * 0.7,
        size: looks[look].size * (1 + (rng() - 0.5) * (even ? 0.04 : 0.11)),
        phase: rng() * Math.PI * 2,
        speed: 0.8 + rng() * 0.5,
        dye: new THREE.Color(DYES[Math.floor(rng() * DYES.length)]),
      });
    }
    shapes.forEach((pieces, look) => {
      const chosen = people.filter((p) => p.look === look);
      if (!chosen.length) return;
      for (const [slot, geometry] of pieces) {
        const mesh = kit.instances(geometry, slot, `${name}${look}${slot}`, chosen.map((p) => place(p, 0, variant)), { castShadow: true, hardEdges: false, inkDepth: 0.03, outline: 0.012, paint: 'plain' });
        if (!silhouette && !even && slot === looks[look].top) chosen.forEach((p, i) => mesh.setColorAt(i, p.dye));
        target.add(mesh);
        live.push({ mesh, people: chosen });
      }
    });
    return target;
  };

  const rowBack = row('rowBack', -1.05, 0);
  const rowMiddle = row('rowMiddle', -0.1, 0.5);
  const rowFront = row('rowFront', 0.95, 0.12);

  // the people behind them are one dark outline of heads and shoulders; it repeats after a tile
  const mass = part(group, 'mass', [0, 0, -1.75]);
  const many = Math.round(CROWD_TILE / (even ? 0.66 : 0.52));
  const heads = Array.from({ length: many }, (_, i) => ({ x: ((i + (even ? 0.5 : rng())) / many - 0.5) * CROWD_TILE, y: even ? 1.72 : 1.52 + rng() * 0.26 }));
  const height = (x: number): number => {
    let y = 1.12;
    for (const head of heads) {
      const d = Math.abs(((((x - head.x) % CROWD_TILE) + CROWD_TILE * 1.5) % CROWD_TILE) - CROWD_TILE / 2);
      if (d < 0.13) y = Math.max(y, head.y - 0.15 + Math.sqrt(1 - (d / 0.13) ** 2) * 0.15);
      if (d < 0.3) y = Math.max(y, head.y - 0.3 - 0.14 * (d / 0.3) ** 2);
    }
    return y;
  };
  const columns = 260;
  const points: Vec3[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= columns; i++) {
    const x = (i / columns - 0.5) * CROWD_TILE;
    points.push([x, 0, 0], [x, height(i === columns ? -CROWD_TILE / 2 : x), 0]);
    if (i < columns) faces.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const wall = new THREE.BufferGeometry();
  wall.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  wall.setIndex(faces);
  wall.computeVertexNormals();
  mass.add(kit.mesh(wall, 'rubber', 'massOutline', { side: 'double', paint: 'plain', castShadow: false, hardEdges: false, inkDepth: 0.05, outline: 0.012, rim: false }));

  const rig = { rowBack, rowMiddle, rowFront, mass };
  const meta = describe(
    {
      id: 'crowd-silhouette-strip',
      title: 'Crowd strip',
      category: 'crowd-vehicles',
      zDepthZone: 'mid-bg',
      groundContact: 'base',
      isTileable: true,
      tileWidth: CROWD_TILE,
      use: 'people far behind the story or dark right in front of the lens; variant: warga, massa (torches, forks), pasukan (spears, shields); silhouette: true = one dark colour; turn = where they look; tileAlongX makes a street full. Near the camera use crowd3d of the engine instead',
      tags: ['crowd', 'people', 'kerumunan', 'warga', 'massa', 'mob', 'army', 'pasukan', 'audience', 'tile'],
    },
    group,
    rig,
  );
  const rows = [rowBack, rowMiddle, rowFront];
  const update = (_delta: number, elapsed: number): void => {
    for (const { mesh, people } of live) {
      people.forEach((p, i) => mesh.setMatrixAt(i, place(p, elapsed, variant)));
      mesh.instanceMatrix.needsUpdate = true;
    }
    rows.forEach((target, i) => { target.position.x = even ? 0 : Math.sin(elapsed * 0.7 + i * 2.1) * 0.03; });
    if (even) rows.forEach((target) => { target.position.y = 0.006 * (1 + Math.sin(elapsed * 1.6)); });
    mass.position.x = Math.sin(elapsed * 0.6 + 1) * 0.02;
  };
  return { group, rig, update, meta };

  /** Where a person stands at a time: watching people sway, an angry crowd hops and leans in, soldiers only breathe. */
  function place(p: Person, elapsed: number, kind: 'warga' | 'massa' | 'pasukan'): THREE.Matrix4 {
    const w = elapsed * p.speed;
    const moving = elapsed === 0 ? 0 : 1;
    const beat = Math.abs(Math.sin(w * 3.4 + p.phase));
    const hop = kind === 'massa' ? 0.055 * beat * moving : 0;
    const lean = kind === 'massa' ? 0.05 + 0.07 * Math.sin(w * 3.4 + p.phase) : kind === 'warga' ? 0.012 * Math.sin(w * 0.9 + p.phase) : 0;
    const roll = kind === 'pasukan' ? 0 : 0.028 * Math.sin(w * (kind === 'massa' ? 2.2 : 1.1) + p.phase * 1.7);
    const look = p.ry + (kind === 'pasukan' ? 0 : 0.12 * Math.sin(w * 0.5 + p.phase));
    const turnTo = new THREE.Quaternion().setFromEuler(new THREE.Euler(lean * moving, look, roll * moving, 'YXZ'));
    return new THREE.Matrix4().compose(new THREE.Vector3(p.x, hop, p.z), turnTo, new THREE.Vector3(p.size, p.size, p.size));
  }
}
