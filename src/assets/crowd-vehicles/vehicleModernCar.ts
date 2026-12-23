import * as THREE from 'three';
import { beam, box, Builder, drum, loft, mirrorX, pad, part, plate, socket } from '../../core/build';
import { createRng, curve, fromTriangles, mix, stroke, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { carWheel } from '../../core/vehicle';

export interface ModernCarOptions extends CommonOptions {
  /** mpv = family car with three rows of windows, sedan = low with a boot, pickup = open bed at the back, coupe = low two-door sports car with a wing */
  kind?: 'mpv' | 'sedan' | 'pickup' | 'coupe';
  /** true = dark windows, nobody can be seen inside. Default: clear, with seats and steering wheel */
  tinted?: boolean;
  /** what is on the roof */
  roof?: 'none' | 'taxi' | 'rack' | 'siren';
  /** true = real hole behind the driver's door, for scenes where someone gets in or out. Default: the body stays closed behind the door */
  doorway?: boolean;
}

type CarRig = {
  body: THREE.Group;
  wheelFrontLeft: THREE.Group;
  wheelFrontRight: THREE.Group;
  wheelBackLeft: THREE.Group;
  wheelBackRight: THREE.Group;
  doorLeft: THREE.Group;
  steering: THREE.Group;
};

interface CarShape {
  /** half length and half width */
  l: number;
  w: number;
  wheel: number;
  /** z of the axles */
  axleFront: number;
  axleBack: number;
  /** top line of the lower body from the back bumper to the front bumper: [z, y] */
  line: [number, number][];
  /** cabin: foot of the front pillar, front and back of the roof, foot of the back pillar, height of the roof */
  cowl: number;
  roofFront: number;
  roofBack: number;
  tail: number;
  roof: number;
  /** posts between the side windows */
  posts: number[];
  belt: number;
}

const SHAPES: Record<'mpv' | 'sedan' | 'pickup' | 'coupe', CarShape> = {
  mpv: { l: 2.12, w: 0.87, wheel: 0.34, axleFront: 1.32, axleBack: -1.3, line: [[-2.12, 0.62], [-2.09, 0.98], [-1.98, 1.06], [0.98, 1.06], [1.3, 1.03], [1.78, 0.93], [2.0, 0.82], [2.1, 0.66], [2.12, 0.55]], cowl: 1.02, roofFront: 0.28, roofBack: -1.72, tail: -2.0, roof: 1.76, posts: [-0.12, -1.08], belt: 1.06 },
  sedan: { l: 2.2, w: 0.87, wheel: 0.33, axleFront: 1.36, axleBack: -1.34, line: [[-2.2, 0.62], [-2.17, 0.92], [-2.05, 1.01], [-1.36, 1.04], [0.92, 1.0], [1.3, 0.97], [1.86, 0.86], [2.08, 0.75], [2.18, 0.62], [2.2, 0.52]], cowl: 0.98, roofFront: 0.16, roofBack: -0.86, tail: -1.5, roof: 1.62, posts: [-0.28], belt: 1.02 },
  pickup: { l: 2.4, w: 0.89, wheel: 0.38, axleFront: 1.5, axleBack: -1.42, line: [[-2.4, 0.72], [-2.39, 1.08], [-2.36, 1.12], [1.1, 1.12], [1.4, 1.1], [1.96, 1.02], [2.24, 0.9], [2.36, 0.76], [2.4, 0.62]], cowl: 1.14, roofFront: 0.46, roofBack: -0.42, tail: -0.56, roof: 1.84, posts: [], belt: 1.12 },
  coupe: { l: 2.2, w: 0.9, wheel: 0.33, axleFront: 1.38, axleBack: -1.32, line: [[-2.2, 0.62], [-2.18, 0.88], [-2.08, 0.95], [-1.4, 0.96], [0.86, 0.92], [1.3, 0.87], [1.82, 0.75], [2.06, 0.66], [2.17, 0.56], [2.2, 0.48]], cowl: 0.9, roofFront: 0.1, roofBack: -0.66, tail: -1.62, roof: 1.5, posts: [-0.56], belt: 0.94 },
};

/**
 * Car, front to +Z. Four wheels in the rig (pivot = axle, rollWheels(car, metres, steer) turns and steers them), the
 * driver sits left. Headlights use the slot windowGlow and shine when the theme does.
 */
export function createVehicleModernCar(options: ModernCarOptions = {}): AssetInstance<CarRig> {
  const { kind = 'mpv', tinted = false, roof = 'none', doorway = false } = options;
  const car = SHAPES[kind];
  const low = kind === 'sedan' || kind === 'coupe';
  const twoDoors = kind === 'pickup' || kind === 'coupe';
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 4400);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const solid = { inkDepth: 0.03, outline: 0.012 };
  const round = { ...solid, hardEdges: false };
  b.bin('paint', 'envAccent', { ...round, paint: 'plain', inkDepth: 0.05 }).bin('panel', 'envAccent', { ...solid, paint: 'plain' }).bin('dark', 'rubber', { ...solid, paint: 'plain' }).bin('darkRound', 'rubber', { ...round, paint: 'plain' }).bin('chrome', 'metal', { ...round, paint: 'plain', outline: 0.006 }).bin('tyre', 'rubber', { ...round, paint: 'plain' }).bin('rim', 'cloudFlat', { ...solid, paint: 'plain', outline: 0.006 });
  b.bin('lamp', 'windowGlow', { ...round, paint: 'plain', outline: 0.006 }).bin('tail', 'fire', { ...round, paint: 'plain', outline: 0.006 }).bin('glass', 'glass', { ...round, paint: 'plain' }).bin('shine', 'cloudLight', { ...solid, paint: 'plain', outline: 0, castShadow: false }).bin('seat', 'envSecondary', { ...round, paint: 'cloth' }).bin('plateBin', 'paper', { ...solid, paint: 'plain', outline: 0.005 }).bin('case', 'envSecondary', { ...solid, paint: 'cloth' });
  const body = part(group, 'body');
  const sill = 0.27;
  const { l, w } = car;

  // --------------------------------- shape of the lower body ---------------------------------
  const topAt = (z: number): number => {
    const { line } = car;
    if (z <= line[0][0]) return line[0][1];
    for (let i = 0; i < line.length - 1; i++) {
      const [[z0, y0], [z1, y1]] = [line[i], line[i + 1]];
      if (z > z1) continue;
      return mix(y0, y1, (z - z0) / Math.max(1e-6, z1 - z0));
    }
    return line[line.length - 1][1];
  };
  /** seen from above: ends are narrower and round */
  const planAt = (z: number): number => {
    const u = Math.abs(z) / l;
    return w * (1 - 0.1 * Math.pow(u, 4) - 0.16 * Math.pow(Math.max(0, (u - 0.86) / 0.14), 2.4));
  };
  /** side bulges at the door handle and tucks in at the sill */
  const sideAt = (y: number): number => 1 - 0.075 * Math.pow(Math.max(0, (0.62 - y) / 0.4), 2) - 0.055 * Math.pow(Math.max(0, (y - 0.62) / 0.5), 2);
  const archR = car.wheel + 0.085;
  const doorFrom = car.posts[0] ?? car.tail + 0.16;
  const doorTo = car.axleFront - archR - 0.05;
  const floorAt = (z: number): number => {
    let y = sill;
    for (const axle of [car.axleFront, car.axleBack]) {
      const d = Math.abs(z - axle);
      if (d < archR) y = Math.max(y, car.wheel + Math.sqrt(archR * archR - d * d));
    }
    return y;
  };
  const zs = (() => {
    const list = new Set<number>();
    for (let i = 0; i <= 84; i++) list.add(mix(-l, l, i / 84));
    for (const axle of [car.axleFront, car.axleBack]) for (let i = 0; i <= 18; i++) list.add(axle - Math.cos((i / 18) * Math.PI) * archR);
    for (const [z] of car.line) list.add(z);
    list.add(car.cowl);
    list.add(car.tail);
    if (doorway) { list.add(doorFrom); list.add(doorTo); }
    return [...list].sort((a, c) => a - c).filter((z, i, all) => i === 0 || z - all[i - 1] > 0.004);
  })();
  const rows = 12;
  const shoulder = 0.055;
  const sidePoint = (z: number, k: number): Vec3 => {
    const [low, high] = [floorAt(z), topAt(z) - shoulder];
    const y = mix(low, Math.max(low + 0.01, high), k / rows);
    return [planAt(z) * sideAt(y), y, z];
  };
  // left side as one skin, the other one is its mirror image
  const skin = (from: number, to: number, lift = 0): THREE.BufferGeometry => {
    const list = zs.filter((z) => z >= from - 1e-6 && z <= to + 1e-6);
    const rings = list.map((z) => {
      const ring = Array.from({ length: rows + 1 }, (_, k) => sidePoint(z, k));
      const top = topAt(z);
      const x = ring[rows][0];
      ring.push([x - shoulder * 0.28, top - shoulder * 0.32, z], [x - shoulder, top, z]);
      return ring.map(([px, py, pz]): Vec3 => [px + lift, py, pz]);
    });
    return loft(rings.reverse(), { closed: false, caps: false, smooth: true });
  };
  const both = (bin: string, geometry: THREE.BufferGeometry): void => {
    const twin = mirrorX(geometry);
    b.fill(bin, geometry);
    b.fill(bin, twin);
  };
  const doorLow = 0.4;
  if (!doorway) both('paint', skin(-l, l));
  else {
    b.fill('paint', mirrorX(skin(-l, l)));
    b.fill('paint', skin(-l, doorFrom));
    b.fill('paint', skin(doorTo, l));
    const step = zs.filter((z) => z >= doorFrom - 1e-6 && z <= doorTo + 1e-6);
    b.fill('paint', loft(step.map((z): Vec3[] => [sill, mix(sill, doorLow, 0.5), doorLow].map((y): Vec3 => [planAt(z) * sideAt(y), y, z])).reverse(), { closed: false, caps: false, smooth: true }));
    b.fill('dark', loft(step.map((z): Vec3[] => [[planAt(z) * sideAt(doorLow), doorLow, z], [w - 0.2, doorLow - 0.03, z]]).reverse(), { closed: false, caps: false, smooth: true }));
    for (const [z, turn] of [[doorFrom, 1], [doorTo, -1]] as const) {
      const jamb = Array.from({ length: 9 }, (_, i): Vec3[] => { const y = mix(doorLow, topAt(z) - 0.02, i / 8); const x = planAt(z) * sideAt(y); return [[x, y, z], [x - 0.13, y, z]]; });
      b.fill('dark', loft(turn > 0 ? jamb : jamb.slice().reverse(), { closed: false, caps: false, smooth: true }));
    }
  }

  // bonnet, boot lid, front and back: strips across the car
  const across = (from: number, to: number, crown: number): THREE.BufferGeometry => {
    const list = zs.filter((z) => z >= from - 1e-6 && z <= to + 1e-6);
    const n = 12;
    const points: Vec3[] = [];
    const triangles: number[] = [];
    list.forEach((z, i) => {
      const half = planAt(z) * sideAt(topAt(z) - shoulder) - shoulder;
      for (let j = 0; j <= n; j++) {
        const u = (j / n) * 2 - 1;
        points.push([u * half, topAt(z) + crown * (1 - u ** 4), z]);
        if (i === list.length - 1 || j === n) continue;
        const a = i * (n + 1) + j;
        triangles.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      }
    });
    return fromTriangles(points, triangles);
  };
  b.fill('paint', across(car.cowl, l, 0.02));
  if (low) b.fill('paint', across(-l, car.tail, 0.015));
  else if (kind === 'mpv') b.fill('paint', across(-l, car.tail, 0));
  // end walls: from the lowest point of the line to the bumper
  for (const s of [1, -1]) {
    const high = s > 0 ? car.line[car.line.length - 1][1] : car.line[0][1];
    const half = planAt(l);
    const wall = Array.from({ length: 13 }, (_, j): Vec3[] => {
      const u = (j / 12) * 2 - 1;
      const bow = 0.05 * (1 - u * u);
      return [[u * half * 0.97, sill + 0.02, s * (l - 0.04 + bow)], [u * half, sill + 0.14, s * (l + bow)], [u * half, high, s * (l + bow * 0.6)], [u * (half - shoulder * 0.4), high + 0.03, s * (l - 0.01)]];
    });
    b.fill('paint', loft(s > 0 ? wall : wall.slice().reverse(), { closed: false, caps: false, smooth: true }));
  }
  // under the car, wheel houses
  b.fill('dark', box(w * 1.72, 0.05, l * 1.9), [0, sill - 0.01, 0]);
  for (const axle of [car.axleFront, car.axleBack]) {
    for (const s of [-1, 1]) {
      const arch = Array.from({ length: 15 }, (_, i): Vec3[] => {
        const a = (i / 14) * Math.PI;
        const [z, y] = [axle - Math.cos(a) * archR, Math.max(sill, car.wheel + Math.sin(a) * archR)];
        return [[s * planAt(z) * sideAt(y), y, z], [s * (w - 0.36), y, z]];
      });
      b.fill('dark', loft(s > 0 ? arch : arch.slice().reverse(), { closed: false, caps: false, smooth: true }));
      const low = Math.asin(Math.min(1, (car.wheel - sill) / archR));
      b.fill('dark', plate(Array.from({ length: 19 }, (_, i): [number, number] => { const a = mix(-low, Math.PI + low, i / 18); return [Math.cos(a) * archR, car.wheel + Math.sin(a) * archR]; }), 0.02), [s * (w - 0.36), 0, axle], [0, Math.PI / 2, 0]);
      // lip round the wheel
      const lip = Array.from({ length: 17 }, (_, i): Vec3 => { const a = (i / 16) * Math.PI; const [z, y] = [axle - Math.cos(a) * (archR + 0.012), Math.max(sill, car.wheel + Math.sin(a) * (archR + 0.012))]; return [s * (planAt(z) * sideAt(y) + 0.004), y, z]; });
      b.fill('darkRound', tube(lip, () => 0.017, 6));
    }
  }
  // bumpers and side strip
  for (const s of [1, -1]) {
    const bumper = Array.from({ length: 15 }, (_, i): Vec3 => { const u = (i / 14) * 2 - 1; const z = l * (1 - 0.075 * Math.pow(Math.abs(u), 5)); return [u * planAt(l * 0.975) * 1.0, 0.4, s * (z + 0.035 * (1 - u * u) + 0.035)]; });
    b.fill('darkRound', tube(bumper, () => 0.062, 9));
  }
  for (const s of [-1, 1]) {
    const from = car.axleBack + archR + 0.03;
    const to = car.axleFront - archR - 0.03;
    b.fill('darkRound', tube(Array.from({ length: 12 }, (_, i): Vec3 => { const z = mix(from, to, i / 11); return [s * (planAt(z) * sideAt(0.33) + 0.004), 0.32, z]; }), () => 0.04, 7));
  }

  // --------------------------------- cabin ---------------------------------
  const belt = car.belt - 0.012;
  const base = (z: number): number => planAt(z) * sideAt(belt - shoulder) - shoulder * 0.62;
  const lean = 0.19;
  const roofHalf = base(0) - lean * (car.roof - belt) * 1.12;
  // edge line of the roof over z, falling a little to both ends
  const roofY = (z: number): number => car.roof - 0.045 * Math.pow(Math.abs(z - (car.roofFront + car.roofBack) / 2) / ((car.roofFront - car.roofBack) / 2), 2.5);
  const frontFoot = (s: number): Vec3 => [s * base(car.cowl), belt, car.cowl];
  const frontHead = (s: number): Vec3 => [s * roofHalf, roofY(car.roofFront), car.roofFront];
  const backFoot = (s: number): Vec3 => [s * base(car.tail), belt, car.tail];
  const backHead = (s: number): Vec3 => [s * roofHalf, roofY(car.roofBack), car.roofBack];
  const roofRows = 12;
  const roofSkin = (lift: number): Vec3[][] => Array.from({ length: roofRows + 1 }, (_, i) => {
    const z = mix(car.roofBack, car.roofFront, i / roofRows);
    return Array.from({ length: 13 }, (__, j): Vec3 => { const u = (j / 12) * 2 - 1; return [-u * (roofHalf + 0.025), roofY(z) + 0.05 * (1 - Math.pow(Math.abs(u), 3)) + lift, z]; });
  });
  b.fill('paint', loft(roofSkin(0.012).map((ring) => ring.slice().reverse()), { closed: false, caps: false, smooth: true }));
  b.fill('seat', loft(roofSkin(-0.025), { closed: false, caps: false, smooth: true }));
  const pillar = (bin: string, a: Vec3, c: Vec3, r: number, bend = 0): void => b.fill(bin, tube(curve([a, [mix(a[0], c[0], 0.5) + Math.sign(a[0]) * bend, mix(a[1], c[1], 0.5) + 0.02, mix(a[2], c[2], 0.5)], c], 8), () => r, 8));
  for (const s of [-1, 1]) {
    pillar('paint', frontFoot(s), frontHead(s), 0.034, 0.015);
    pillar('paint', backFoot(s), backHead(s), kind === 'pickup' ? 0.05 : 0.045, 0.015);
    // roof edge and window sill
    b.fill('paint', tube(Array.from({ length: 13 }, (_, i): Vec3 => { const z = mix(car.roofBack - 0.01, car.roofFront + 0.01, i / 12); return [s * (roofHalf + 0.012), roofY(z) + 0.004, z]; }), () => 0.036, 8));
    b.fill('dark', tube(Array.from({ length: 13 }, (_, i): Vec3 => { const z = mix(car.tail, doorway && s > 0 ? doorFrom : car.cowl, i / 12); return [s * (base(z) + 0.012), belt + 0.006, z]; }), () => 0.019, 6));
    const head = (z: number): number => {
      // height of the window at z: under the roof, or under the slanting pillars
      if (z > car.roofFront) return mix(roofY(car.roofFront), belt, (z - car.roofFront) / (car.cowl - car.roofFront));
      if (z < car.roofBack) return mix(roofY(car.roofBack), belt, (car.roofBack - z) / (car.roofBack - car.tail));
      return roofY(z);
    };
    for (const z of car.posts) {
      const y = head(z);
      pillar('dark', [s * (base(z) + 0.004), belt, z], [s * (roofHalf + 0.004), y, z - 0.03], 0.032);
    }
    if (tinted) {
      const list = Array.from({ length: 25 }, (_, i) => mix(car.tail + 0.02, car.cowl - 0.02, i / 24));
      const rings = list.map((z): Vec3[] => { const y = Math.max(belt + 0.004, head(z) - 0.01); const k = (y - belt) / (car.roof - belt); return [[s * (base(z) - 0.012), belt, z], [s * mix(base(z) - 0.012, roofHalf - 0.008, Math.min(1, k)), y, z]]; });
      b.fill('glass', loft(s > 0 ? rings.slice().reverse() : rings, { closed: false, caps: false, smooth: true }));
    }
  }
  // cross pieces over and under the front and back window
  for (const [head, foot] of [[frontHead, frontFoot], [backHead, backFoot]] as const) {
    b.fill('paint', tube(curve([head(-1), [0, head(1)[1] + 0.04, head(1)[2] + (head === frontHead ? 0.035 : -0.03)], head(1)], 10), () => 0.034, 8));
    b.fill('dark', tube(curve([foot(-1), [0, foot(1)[1] + 0.02, foot(1)[2] + (foot === frontFoot ? 0.05 : -0.03)], foot(1)], 10), () => 0.024, 7));
  }
  const pane = (foot: (s: number) => Vec3, head: (s: number) => Vec3, bow: number): ((u: number, v: number) => Vec3) => (u, v) => {
    const [a, c] = [foot(-1), foot(1)];
    const [d, e] = [head(-1), head(1)];
    const x = mix(mix(a[0], c[0], u), mix(d[0], e[0], u), v);
    const arch = 1 - (u * 2 - 1) ** 2;
    return [x, mix(a[1], d[1], v) + arch * 0.03 * v, mix(a[2], d[2], v) + arch * bow];
  };
  const front = pane(frontFoot, frontHead, 0.045);
  const rear = pane(backFoot, backHead, -0.035);
  const sheetOf = (at: (u: number, v: number) => Vec3, flip: boolean): THREE.BufferGeometry => {
    const rings = Array.from({ length: 11 }, (_, i) => Array.from({ length: 5 }, (__, j) => at(i / 10, j / 4)));
    return loft(flip ? rings.slice().reverse() : rings, { closed: false, caps: false, smooth: true });
  };
  if (tinted) {
    b.fill('glass', sheetOf(front, false));
    b.fill('glass', sheetOf(rear, true));
  }
  // light streaks tell "glass" without hiding who sits behind it
  const streak = (at: (u: number, v: number) => Vec3, u0: number, wide: number, z: number): void => {
    const p = (u: number, v: number): Vec3 => { const q = at(u, v); return [q[0], q[1], q[2] + z]; };
    const quad = [p(u0, 0.5), p(u0 + wide, 0.5), p(u0 + wide + 0.09, 0.93), p(u0 + 0.09, 0.93)];
    b.fill('shine', fromTriangles(quad, z > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]));
  };
  streak(front, 0.05, 0.03, 0.012);
  streak(front, 0.105, 0.012, 0.012);
  streak(rear, 0.05, 0.03, -0.012);

  // --------------------------------- inside ---------------------------------
  const seatY = kind === 'coupe' ? 0.45 : kind === 'sedan' ? 0.56 : kind === 'pickup' ? 0.74 : 0.66;
  const inner = w - 0.13;
  const cabinBack = kind === 'pickup' ? car.tail + 0.02 : low ? car.tail + 0.05 : -l + 0.12;
  b.fill('dark', box(inner * 2, 0.04, car.cowl + 0.2 - cabinBack), [0, 0.32, (car.cowl + 0.2 + cabinBack) / 2]);
  const liningTo = (end: number): Vec3[][] => Array.from({ length: 15 }, (_, i): Vec3[] => { const z = mix(cabinBack, end, i / 14); const x = planAt(z) * 0.93 - 0.03; return [[x, 0.33, z], [x, belt - 0.02, z]]; });
  if (!doorway) both('seat', loft(liningTo(car.cowl), { closed: false, caps: false, smooth: true }));
  else {
    b.fill('seat', loft(liningTo(doorFrom), { closed: false, caps: false, smooth: true }));
    b.fill('seat', mirrorX(loft(liningTo(car.cowl), { closed: false, caps: false, smooth: true })));
  }
  b.fill('dark', plate([[-inner, 0.33], [inner, 0.33], [inner, belt], [-inner, belt]], 0.03), [0, 0, cabinBack - 0.03]);
  // dashboard
  b.fill('darkRound', pad(inner * 1.96, 0.3, 0.42, 5, 32), [0, belt - 0.12, car.cowl - 0.1]);
  b.fill('dark', plate([[-inner, 0.33], [inner, 0.33], [inner, belt - 0.05], [-inner, belt - 0.05]], 0.03), [0, 0, car.cowl + 0.02]);
  const seatAt = (x: number, z: number, wide: number): void => {
    b.fill('seat', pad(wide, 0.17, 0.5, 5, 28), [x, seatY - 0.075, z]);
    b.fill('dark', box(wide * 0.8, seatY - 0.45, 0.4), [x, 0.33, z]);
    b.inside([x, seatY - 0.02, z - 0.23], [-0.2, 0, 0], () => {
      b.fill('seat', cushion(wide, 0.62, 0.16, 6), [0, 0.3, 0]);
      const heads = wide > 0.8 ? [-wide * 0.3, wide * 0.3] : [0];
      for (const h of heads) b.fill('seat', cushion(0.27, 0.17, 0.11, 5), [h, 0.72, 0]);
    });
  };
  const driverZ = (kind === 'pickup' ? 0.16 : 0.1);
  seatAt(0.38, driverZ, 0.5);
  seatAt(-0.38, driverZ, 0.5);
  if (kind !== 'pickup') seatAt(0, driverZ - 0.92, 1.3);
  if (kind === 'mpv') seatAt(0, driverZ - 1.66, 1.2);
  // mirror inside
  b.fill('darkRound', cushion(0.24, 0.07, 0.03, 6), [0, car.roof - 0.13, car.roofFront + 0.06]);

  // --------------------------------- face, tail, small parts ---------------------------------
  const noseY = car.line[car.line.length - 1][1];
  const nose = (x: number, y: number): number => l + 0.05 * (1 - (x / planAt(l)) ** 2) * (y > noseY - 0.02 ? 0.4 : 1);
  for (const s of [-1, 1]) {
    // headlight: bright bowl with a chrome ring, round the corner of the car
    const x = s * (planAt(l) - 0.13);
    const y = noseY + 0.035;
    b.inside([x, y, l - 0.045], [-0.32, s * 0.34, 0], () => {
      b.fill('chrome', cushion(0.37, 0.2, 0.14, 4), [0, 0, 0]);
      b.fill('lamp', cushion(0.31, 0.145, 0.13, 4), [0, 0, 0.022]);
      b.fill('shine', new THREE.SphereGeometry(0.026, 10, 8), [s * 0.07, 0.03, 0.07]);
    });
    b.fill('lamp', drum(0.045, 0.045, 0.03, 14), [s * (planAt(l) - 0.17), 0.42, l + 0.105], [Math.PI / 2, 0, 0]);
    const back = s * (planAt(l) - 0.1);
    b.inside([back, car.line[0][1] + (kind === 'pickup' ? 0.12 : 0.16), -l + 0.02], [0, Math.PI - s * 0.32, 0], () => {
      b.fill('tail', cushion(0.19, 0.34, 0.1, 6), [0, 0, 0]);
      b.fill('lamp', cushion(0.15, 0.07, 0.05, 6), [0, -0.06, 0.035]);
    });
    // door mirror
    const mz = car.cowl - 0.2;
    b.fill('dark', beam([s * (base(mz) + 0.01), belt + 0.03, mz], [s * (w + 0.07), belt + 0.08, mz + 0.02], 0.04, 0.05));
    b.fill('paint', cushion(0.19, 0.14, 0.1, 5), [s * (w + 0.11), belt + 0.11, mz + 0.03]);
    b.fill('shine', plate([[-0.06, -0.045], [0.06, -0.045], [0.06, 0.045], [-0.06, 0.045]], 0.004), [s * (w + 0.11), belt + 0.11, mz - 0.024], [0, Math.PI, 0]);
  }
  // grille and number plates; every seed has its own number
  const number = Array.from({ length: 6 }, () => Math.floor(rng() * 10));
  const grille = 0.94;
  b.put('dark', plate([[-grille / 2, 0], [grille / 2, 0], [grille / 2 - 0.05, 0.15], [-grille / 2 + 0.05, 0.15]], 0.04), [0, noseY - 0.13, nose(0, 0.5) - 0.02]);
  for (let i = 0; i < 3; i++) b.put('chrome', box(grille - 0.1 - i * 0.02, 0.014, 0.02), [0, noseY - 0.1 + i * 0.042, nose(0, 0.5) + 0.022]);
  b.put('chrome', drum(0.05, 0.05, 0.02, 18), [0, noseY - 0.05, nose(0, 0.5) + 0.02], [Math.PI / 2, 0, 0]);
  for (const s of [1, -1]) {
    b.inside([0, s > 0 ? 0.34 : 0.52, s * (l + (s > 0 ? 0.135 : 0.058))], s > 0 ? 0 : Math.PI, () => {
      b.put('plateBin', plate([[-0.22, 0], [0.22, 0], [0.22, 0.11], [-0.22, 0.11]], 0.012));
      number.forEach((digit, i) => digitInk(b, digit, [-0.165 + i * 0.058 + (i > 0 ? 0.012 : 0) + (i > 4 ? 0.012 : 0), 0.028, 0.0135]));
    });
  }
  // wipers, exhaust, roof
  for (const x of [0.36, -0.24]) {
    const p = front((x + base(car.cowl)) / (2 * base(car.cowl)), 0.03);
    const q = front((x - 0.42 + base(car.cowl)) / (2 * base(car.cowl)), 0.2);
    b.fill('dark', tube([[p[0], p[1] + 0.01, p[2] + 0.02], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.02, (p[2] + q[2]) / 2 + 0.03], [q[0], q[1], q[2] + 0.02]], () => 0.008, 5));
  }
  b.fill('chrome', drum(0.032, 0.032, 0.2, 12), [-0.5, 0.23, -l - 0.09], [Math.PI / 2, 0, 0]);
  const roofTop = car.roof + 0.062;
  const middle = (car.roofFront + car.roofBack) / 2;
  if (roof === 'taxi') {
    b.put('dark', box(0.62, 0.03, 0.2), [0, roofTop - 0.012, middle + 0.2]);
    b.fill('lamp', cushion(0.56, 0.18, 0.17, 7), [0, roofTop + 0.1, middle + 0.2]);
    for (const s of [1, -1]) for (const [i, letter] of ['T', 'A', 'X', 'I'].entries()) letterInk(b, letter, [(i - 1.5) * 0.105 * s, roofTop + 0.065, middle + 0.2 + s * 0.088], 0.07, s);
  }
  if (roof === 'siren') {
    b.put('dark', box(0.9, 0.03, 0.18), [0, roofTop - 0.012, middle + 0.3]);
    b.fill('tail', cushion(0.42, 0.13, 0.17, 7), [0.23, roofTop + 0.07, middle + 0.3]);
    b.fill('lamp', cushion(0.42, 0.13, 0.17, 7), [-0.23, roofTop + 0.07, middle + 0.3]);
  }
  if (roof === 'rack') {
    for (const s of [-1, 1]) b.fill('chrome', tube([[s * 0.52, roofTop, car.roofBack + 0.12], [s * 0.53, roofTop + 0.09, car.roofBack + 0.2], [s * 0.53, roofTop + 0.09, car.roofFront - 0.2], [s * 0.52, roofTop, car.roofFront - 0.12]], () => 0.017, 7));
    for (let i = 0; i < 4; i++) { const z = mix(car.roofBack + 0.25, car.roofFront - 0.25, i / 3); b.fill('chrome', tube([[-0.53, roofTop + 0.075, z], [0, roofTop + 0.08, z], [0.53, roofTop + 0.075, z]], () => 0.013, 6)); }
    for (const [x, z, sx, sz, h, turn] of [[-0.2, middle - 0.35, 0.6, 0.46, 0.26, 0.1], [0.26, middle + 0.2, 0.46, 0.62, 0.2, -0.15], [-0.18, middle + 0.28, 0.4, 0.5, 0.24, 0.05]]) {
      b.put('case', box(sx, h, sz, { taper: 0.96 }), [x, roofTop + 0.09, z], [0, turn, 0]);
      for (const k of [-0.25, 0.25]) b.put('dark', box(0.03, h + 0.012, sz + 0.006), [x + k * sx, roofTop + 0.085, z], [0, turn, 0]);
    }
  }
  // open bed of the pickup: floor with ribs, inner walls, tailgate line
  if (kind === 'pickup') {
    const [from, to, floor] = [-l + 0.07, car.tail - 0.06, 0.74];
    b.fill('dark', box(w * 2 - 0.3, 0.04, to - from), [0, floor - 0.04, (from + to) / 2]);
    for (let i = -4; i <= 4; i++) b.put('panel', box(0.09, 0.018, to - from - 0.04, { grain: 'z' }), [i * 0.17, floor, (from + to) / 2]);
    for (const s of [-1, 1]) {
      b.put('panel', box(0.22, 0.24, 0.74, { taper: 0.9 }), [s * (w - 0.22), floor, car.axleBack]);
    }
    // inner wall and flat edge follow the outside of the car
    const high = topAt(-1.5);
    const edge = (z: number): number => planAt(z) * sideAt(high - shoulder) - shoulder;
    both('panel', loft(Array.from({ length: 13 }, (_, i): Vec3[] => { const z = mix(from, to, i / 12); const x = edge(z); return [[x - 0.09, floor, z], [x - 0.09, high + 0.012, z], [x + 0.02, high + 0.012, z]]; }), { closed: false, caps: false }));
    b.fill('panel', box((edge(from) - 0.08) * 2, high - floor + 0.012, 0.05), [0, floor, from]);
    b.fill('panel', box(w * 1.86, car.belt - floor + 0.02, 0.05), [0, floor, to]);
  }

  // wing of the sports car
  if (kind === 'coupe') {
    const z = -l + 0.2;
    for (const s of [-1, 1]) b.fill('dark', beam([s * 0.52, topAt(z) - 0.01, z + 0.05], [s * 0.52, topAt(z) + 0.15, z - 0.02], 0.035, 0.12, { face: [1, 0, 0] }));
    b.fill('paint', loft(Array.from({ length: 13 }, (_, i): Vec3[] => { const u = (i / 12) * 2 - 1; const x = u * 0.8; const y = topAt(z) + 0.165 - 0.03 * u ** 4; return [[x, y - 0.012, z + 0.15], [x, y + 0.022, z + 0.06], [x, y + 0.03, z - 0.16], [x, y - 0.012, z - 0.13]]; }), { closed: true, caps: true, grain: 'x' }));
  }

  // drawn lines: doors, bonnet, boot, handles
  const line = (points: Vec3[], width = 0.011, sides = [1, -1]): void => { for (const s of sides) b.ink(stroke(points.map(([x, y, z]): Vec3 => [s * x, y, z]), width)); };
  const onSide = (z: number, y: number): Vec3 => [planAt(z) * sideAt(y) + 0.003, y, z];
  const seamDown = (z: number, low = 0.36): Vec3[] => Array.from({ length: 9 }, (_, i) => onSide(z, mix(topAt(z) - shoulder, Math.max(low, floorAt(z) + 0.02), i / 8)));
  const doorLines = [doorFrom, ...(twoDoors ? [] : [Math.max(car.axleBack + archR * 0.8, car.posts[1] ?? car.tail + 0.42)])];
  doorLines.forEach((z) => line(seamDown(z)));
  if (!twoDoors) line(Array.from({ length: 9 }, (_, i) => onSide(mix(doorLines[1], doorFrom, i / 8), 0.4)));
  for (const z of [doorFrom + 0.16, ...(twoDoors ? [] : [doorLines[1] + 0.16])]) {
    for (const s of doorway && z === doorFrom + 0.16 ? [-1] : [-1, 1]) { const p = onSide(z, 0.87); b.fill('chrome', pad(0.035, 0.035, 0.17, 5, 16), [s * (p[0] + 0.012), 0.87, z]); }
  }
  // crease along the side
  const crease = Array.from({ length: 17 }, (_, i) => onSide(mix(-l * 0.9, l * 0.86, i / 16), 0.76)).filter(([, , z]) => 0.76 > floorAt(z) + 0.02);
  line(crease, 0.007, doorway ? [-1] : [1, -1]);
  if (doorway) for (const half of [[...crease.filter(([, , z]) => z < doorFrom), onSide(doorFrom, 0.76)], [onSide(doorTo, 0.76), ...crease.filter(([, , z]) => z > doorTo)]]) if (half.length > 1) line(half, 0.007, [1]);
  const hood = (u: number, z: number): Vec3 => [u * (planAt(z) * sideAt(topAt(z)) - shoulder), topAt(z) + 0.02 * (1 - u ** 4) + 0.004, z];
  line([0, 0.3, 0.6, 0.85, 1].map((k) => hood(0.86, mix(car.cowl + 0.06, l - 0.16, k))));
  line([0, 0.3, 0.6, 1].map((k) => hood(0.52, mix(car.cowl + 0.12, l - 0.22, k))), 0.006);
  b.ink(stroke(Array.from({ length: 11 }, (_, i) => hood((i / 10) * 1.72 - 0.86, l - 0.16)), 0.011));
  b.flush(body, '');

  // the driver's door opens round its front edge
  const hinge = doorTo;
  const doorLeft = part(body, 'doorLeft', [planAt(hinge) * 0.985, 0, hinge]);
  const leaf = zs.filter((z) => z > doorFrom + 0.012 && z < doorTo - 0.004);
  const shell = leaf.map((z) => Array.from({ length: rows + 1 }, (_, k): Vec3 => { const y = mix(0.4, topAt(z) - shoulder - 0.005, k / rows); const [x] = onSide(z, y); return [x + 0.004 - planAt(hinge) * 0.985, y, z - hinge]; }));
  b.fill('paint', loft(shell.slice().reverse(), { closed: false, caps: false, smooth: true }));
  b.fill('seat', loft(shell.map((ring) => ring.map(([x, y, z]): Vec3 => [x - 0.05, y, z])), { closed: false, caps: false, smooth: true }));
  b.fill('dark', tube([shell[0][0], shell[0][rows], shell[shell.length - 1][rows], shell[shell.length - 1][0], shell[0][0]].map(([x, y, z]): Vec3 => [x - 0.024, y, z]), () => 0.012, 5));
  { const p = onSide(doorFrom + 0.16, 0.87); b.fill('chrome', pad(0.035, 0.035, 0.17, 5, 16), [p[0] + 0.016 - planAt(hinge) * 0.985, 0.87, doorFrom + 0.16 - hinge]); }
  if (doorway) {
    // with a hole behind it the door needs its own upper edge, sill and crease
    const at = ([x, y, z]: Vec3): Vec3 => [x + 0.004 - planAt(hinge) * 0.985, y, z - hinge];
    const edge = leaf.map((z): Vec3[] => { const top = topAt(z); const [x] = onSide(z, top - shoulder - 0.005); return ([[x, top - shoulder - 0.005, z], [x - shoulder * 0.28, top - shoulder * 0.32, z], [x - shoulder, top, z]] as Vec3[]).map(at); });
    b.fill('paint', loft(edge.reverse(), { closed: false, caps: false, smooth: true }));
    b.fill('dark', tube(Array.from({ length: 13 }, (_, i): Vec3 => { const z = mix(doorFrom + 0.012, Math.min(car.cowl, doorTo - 0.004), i / 12); return at([base(z) + 0.012, belt + 0.006, z]); }), () => 0.019, 6));
    b.ink(stroke(Array.from({ length: 9 }, (_, i) => at(onSide(mix(doorFrom + 0.02, doorTo - 0.02, i / 8), 0.76))), 0.007));
  }
  b.flush(doorLeft, 'door');

  // steering wheel: turns round its own axis
  const wheelPlace: Vec3 = [0.38, seatY + 0.34, driverZ + 0.47];
  b.fill('darkRound', tube([[0.38, belt - 0.2, car.cowl - 0.16], [0.38, wheelPlace[1] - 0.05, wheelPlace[2] + 0.1], wheelPlace], () => 0.028, 8));
  b.flush(body, 'column');
  const steering = part(body, 'steering', wheelPlace);
  steering.rotation.set(0.62, 0, 0, 'YXZ');
  steering.userData.grip = 0.185;
  b.fill('darkRound', new THREE.TorusGeometry(0.185, 0.017, 9, 30));
  for (const a of [Math.PI / 2 + Math.PI, 0, Math.PI]) b.fill('darkRound', beam([0, 0, 0], [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0], 0.035, 0.018));
  b.fill('darkRound', new THREE.SphereGeometry(0.055, 14, 10).scale(1, 1, 0.5));
  b.flush(steering, 'steering');

  const wheel = (name: 'wheelFrontLeft' | 'wheelFrontRight' | 'wheelBackLeft' | 'wheelBackRight', s: number, z: number): THREE.Group => {
    const target = part(group, name, [s * (w - 0.125), car.wheel, z]);
    target.userData.wheelRadius = car.wheel;
    target.userData.steers = z > 0;
    carWheel(b, [0, 0, 0], car.wheel, 0.21, s, { tyre: 'tyre', rim: 'rim', dark: 'dark' });
    b.flush(target, name);
    return target;
  };
  const rig = {
    body,
    wheelFrontLeft: wheel('wheelFrontLeft', 1, car.axleFront),
    wheelFrontRight: wheel('wheelFrontRight', -1, car.axleFront),
    wheelBackLeft: wheel('wheelBackLeft', 1, car.axleBack),
    wheelBackRight: wheel('wheelBackRight', -1, car.axleBack),
    doorLeft,
    steering,
  };

  const floor = 0.36;
  const sockets: Record<string, THREE.Object3D> = {
    driver: socket(body, 'driver', [0.38, seatY, driverZ]),
    passenger: socket(body, 'passenger', [-0.38, seatY, driverZ]),
    feet: socket(body, 'feet', [0, floor, driverZ + 0.5]),
    headlightLeft: socket(body, 'headlightLeft', [planAt(l) - 0.13, noseY + 0.03, l + 0.3]),
    headlightRight: socket(body, 'headlightRight', [-planAt(l) + 0.13, noseY + 0.03, l + 0.3]),
    beside: socket(group, 'beside', [w + 0.55, 0, (doorFrom + doorTo) / 2], [0, -Math.PI / 2, 0]),
  };
  if (kind === 'pickup') sockets.bed = socket(body, 'bed', [0, 0.76, (-l + car.tail) / 2]);
  else {
    sockets.backLeft = socket(body, 'backLeft', [0.36, seatY, driverZ - 0.92]);
    sockets.backRight = socket(body, 'backRight', [-0.36, seatY, driverZ - 0.92]);
  }
  const meta = describe(
    {
      id: 'vehicle-modern-car',
      title: 'Modern car',
      category: 'crowd-vehicles',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "front to +Z, driver on the left; kind: mpv, sedan, pickup, coupe; roof: taxi, rack, siren; tinted hides the inside; colors: { envAccent } = paint; Pack3.rollWheels(car, metres, steer); Motion.driveCar(man, car, t); rig.doorLeft.rotation.y down to -1.1 opens the door, with { doorway: true } there is a real hole behind it for Noir.enterCar; sockets.headlightLeft for World3.lampAt",
      tags: ['car', 'mobil', 'taxi', 'pickup', 'mpv', 'sedan', 'city', 'road', 'modern', 'vehicle'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}

/** Rounded block that shows its corners from the front: lamps, headrests, mirrors. */
function cushion(width: number, height: number, depth: number, square: number): THREE.BufferGeometry {
  return pad(width, depth, height, square, 24).rotateX(Math.PI / 2);
}

/** Digit of straight strokes, like the figures of a clock radio, 0.034 x 0.055 m. */
function digitInk(b: Builder, digit: number, at: Vec3): void {
  const [w, h] = [0.034, 0.0275];
  const bars: [number, number, number, number][] = [[0, 2, 1, 2], [1, 1, 1, 2], [1, 0, 1, 1], [0, 0, 1, 0], [0, 0, 0, 1], [0, 1, 0, 2], [0, 1, 1, 1]];
  const lit = ['012345', '12', '01346', '01236', '1256', '02356', '023456', '012', '0123456', '012356'][digit];
  for (const k of lit) {
    const [x0, y0, x1, y1] = bars[Number(k)];
    b.ink(tube([[at[0] + x0 * w, at[1] + y0 * h, at[2]], [at[0] + x1 * w, at[1] + y1 * h, at[2]]], () => 0.0052, 4));
  }
}

/** Block letters for signs. `at` = left bottom corner of the letter's middle, s = side the sign looks to. */
function letterInk(b: Builder, letter: string, at: Vec3, size: number, s: number): void {
  const shapes: Record<string, [number, number][][]> = { T: [[[-0.4, 1], [0.4, 1]], [[0, 1], [0, 0]]], A: [[[-0.4, 0], [0, 1], [0.4, 0]], [[-0.22, 0.38], [0.22, 0.38]]], X: [[[-0.36, 0], [0.36, 1]], [[-0.36, 1], [0.36, 0]]], I: [[[0, 0], [0, 1]]] };
  for (const path of shapes[letter]) b.ink(tube(path.map(([x, y]): Vec3 => [at[0] + s * x * size, at[1] + y * size, at[2]]), () => size * 0.09, 5));
}
