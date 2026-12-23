import * as THREE from 'three';
import { part } from '../../core/build';
import { createRng, lumpGeometry, mix, stroke, type Vec3 } from '../../core/shapes';
import { withColors } from '../../core/modern';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { beat, clamp01, faces, fract, ramp, sinceStart, strengths } from '../../core/vfx';

// ------------------------------------------------------------------------------------------------ scratches

export interface FloorScratches extends AssetInstance<{ marks: THREE.Group }> {
  start: number | null;
  /** seconds until all marks are there */
  seconds: number;
}

/** Marks of nails and boots on a floor. They appear one after the other from -Z to +Z, `start` = second of the first one. */
export function createVfxFloorScratches(options: CommonOptions & { width?: number; depth?: number; count?: number; start?: number | null; seconds?: number } = {}): FloorScratches {
  const { width: W = 1.2, depth: D = 2.4, count = 46 } = options;
  const LOOP = 6;
  const kit = new ToonKit(withColors(options, { fire: '#F08A3A' }));
  const rng = createRng((options.seed ?? 1) * 41 + 9);
  const group = new THREE.Group();
  const marks = part(group, 'marks');
  const bend = 0.012 + rng() * 0.014;
  const shape = stroke([[0, 0, 0], [bend, 0, 0.33], [bend * 0.8, 0, 0.66], [0, 0, 1]], 0.032);
  shape.scale(1, 0.12, 1);
  const list = Array.from({ length: count }, (_, i) => {
    // four in a row belong to one hand
    const hand = Math.floor(i / 4);
    const side = hand % 2 ? 1 : -1;
    const seed = createRng((options.seed ?? 1) * 97 + hand);
    const [x, z, a] = [side * W * (0.12 + seed() * 0.34), D * (((hand + seed() * 0.6) / Math.ceil(count / 4)) - 0.5), (seed() - 0.5) * 0.7];
    const off = ((i % 4) - 1.5) * 0.026;
    return { x: x + Math.cos(a) * off, z: z - Math.sin(a) * off, a: a + (rng() - 0.5) * 0.12, L: 0.2 + seed() * 0.42 + rng() * 0.06, w: 0.55 + rng() * 0.6, at: (hand + (i % 4) * 0.04) / Math.ceil(count / 4) };
  });
  const mesh = kit.instances(shape, 'fire', 'scratches', list.map(() => new THREE.Matrix4()), { paint: 'plain', inkGroup: 'none', castShadow: false, receiveShadow: false, rim: false, shadeFrom: -2 });
  mesh.frustumCulled = false;
  marks.add(mesh);
  const rig = { marks };
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const asset = {
    group,
    rig,
    start: options.start ?? null,
    seconds: options.seconds ?? 2.5,
    update(_delta: number, elapsed: number): void {
      const q = sinceStart(asset.start, elapsed, LOOP);
      const span = asset.start === null ? LOOP * 0.7 : asset.seconds;
      list.forEach((mark, i) => {
        const k = clamp01((q - mark.at * span) / 0.16);
        matrix.compose(new THREE.Vector3(mark.x, 0.008, mark.z), spin.setFromAxisAngle(up, mark.a), k > 0 ? new THREE.Vector3(mark.w, 1, mark.L * k) : new THREE.Vector3(1e-4, 1e-4, 1e-4));
        mesh.setMatrixAt(i, matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  } as unknown as FloorScratches & { update: (delta: number, elapsed: number) => void };
  asset.update(0, asset.start === null ? LOOP * 0.8 : asset.start + 99);
  asset.meta = describe({ id: 'vfx-floor-scratches', title: 'Scratches on a floor', category: 'vfx', zDepthZone: 'stage', groundContact: 'free', isTileable: false, loop: LOOP, use: 'somebody was dragged or fought here; start = second of the first mark, seconds = until all are there; runs from -Z to +Z; colors.fire = colour', tags: ['scratches', 'marks', 'floor', 'fight', 'thriller'] }, group, rig);
  return asset;
}

// ------------------------------------------------------------------------------------------------ breath in the dust

export interface BreathDust extends AssetInstance<{ puffs: THREE.Group }> {
  start: number | null;
}

/** Dust that a lying person blows away with every breath. Origin = mouth just above the ground, it flies to +Z. */
export function createVfxBreathDust(options: CommonOptions & { period?: number; reach?: number; start?: number | null } = {}): BreathDust {
  const { period = 1.5, reach = 0.4 } = options;
  const kit = new ToonKit(withColors(options, { dust: '#B9A7C8' }));
  const seed = options.seed ?? 1;
  const rng = createRng(seed * 53 + 7);
  const LOOP = period * 4;
  const group = new THREE.Group();
  const holder = part(group, 'puffs');
  const count = 22;
  const list = Array.from({ length: count }, () => ({ late: rng() * 0.26, side: (rng() - 0.5) * 0.9, far: mix(0.4, 1, rng()), high: rng(), size: mix(0.5, 1, rng()), turn: rng() * 6 }));
  const mesh = kit.instances(lumpGeometry({ center: [0, 0, 0], radius: [1, 0.8, 1] }, { detail: 4, bumps: 9, bumpHeight: 0.4, seed: seed * 5 + 2 }), 'dust', 'breathPuffs', list.map(() => new THREE.Matrix4()), { paint: 'plain', castShadow: false, receiveShadow: false, inkGroup: 'puffs', oneBody: true, inkDepth: 0.06, shadeFrom: -0.3, rim: false, outline: 0.12 });
  mesh.frustumCulled = false;
  mesh.children.forEach((child) => { child.frustumCulled = false; });
  holder.add(mesh);
  const rig = { puffs: holder };
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const asset = {
    group,
    rig,
    start: options.start ?? null,
    update(_delta: number, elapsed: number): void {
      const since = asset.start === null ? elapsed : elapsed - asset.start;
      const q = since < 0 ? 0 : fract(since / period);
      list.forEach((puff, i) => {
        const u = clamp01((q - puff.late * 0.5) / 0.62);
        const r = 0.018 * puff.size * (0.5 + 1.1 * Math.sqrt(u)) * ramp(0, 0.1, u) * (1 - ramp(0.55, 1, u));
        const away = reach * puff.far * (1 - (1 - u) ** 2.4);
        const at: Vec3 = [puff.side * away * 0.75, 0.012 + 0.09 * puff.high * u, away];
        const size = Math.max(1e-4, r);
        mesh.setMatrixAt(i, matrix.compose(new THREE.Vector3(...at), spin.setFromEuler(new THREE.Euler(puff.turn, puff.turn * 2 + u * 2, 0)), new THREE.Vector3(size, size, size)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  } as unknown as BreathDust & { update: (delta: number, elapsed: number) => void };
  asset.update(0, (asset.start ?? 0) + period * 0.36);
  asset.meta = describe({ id: 'vfx-breath-dust', title: 'Breath that moves the dust', category: 'vfx', zDepthZone: 'stage', groundContact: 'free', isTileable: false, loop: LOOP, use: 'person who lies face down: put the origin before the mouth, turn +Z to where the face looks; period = seconds per breath, reach in metres, start', tags: ['breath', 'dust', 'lying', 'floor', 'thriller'] }, group, rig);
  return asset;
}

// ------------------------------------------------------------------------------------------------ glow

/** Soft round glow with a thin streak: glowing eyes, a lamp in the lens, a small signal light. Always looks at the camera. */
export function createVfxGlow(options: CommonOptions & { size?: number; streak?: number; flicker?: number } = {}): AssetInstance<{ glow: THREE.Group }> & { power: number } {
  const { size = 0.12, streak = 1.8, flicker = 0.1 } = options;
  const LOOP = 4;
  const kit = new ToonKit(withColors(options, { lightRay: '#8FC2FF' }));
  const rng = createRng((options.seed ?? 1) * 29 + 3);
  const group = new THREE.Group();
  const glow = faces(part(group, 'glow'), 'full');
  const disc = new THREE.RingGeometry(0.0001, size, 40, 8).toNonIndexed();
  strengths(disc, (x, y) => { const r = Math.hypot(x, y) / size; return 0.95 * Math.pow(1 - Math.min(1, r), 2.1) + (r < 0.2 ? 0.35 : 0); });
  glow.add(kit.light(disc, 'lightRay', 'glowDisc', 0));
  if (streak > 0) {
    const L = size * streak * (0.98 + rng() * 0.04);
    const bar = new THREE.PlaneGeometry(L * 2, size * 0.2, 24, 4).toNonIndexed();
    strengths(bar, (x, y) => 0.75 * Math.pow(1 - Math.min(1, Math.abs(x) / L), 1.7) * (1 - Math.min(1, Math.abs(y) / (size * 0.1))));
    glow.add(kit.light(bar, 'lightRay', 'glowStreak', 0));
  }
  const rig = { glow };
  const asset = {
    group,
    rig,
    /** 0 = off, 1 = full */
    power: 1,
    update(_delta: number, elapsed: number): void {
      const k = asset.power * (1 + flicker * (0.6 * Math.sin(elapsed * beat(1.6, LOOP)) + 0.4 * Math.sin(elapsed * beat(3.7, LOOP) + 1)));
      glow.visible = k > 0.01;
      glow.scale.setScalar(Math.max(1e-3, k));
    },
  } as unknown as AssetInstance<{ glow: THREE.Group }> & { power: number; update: (delta: number, elapsed: number) => void };
  asset.meta = describe({ id: 'vfx-glow', title: 'Soft glow with a streak', category: 'vfx', zDepthZone: 'stage', groundContact: 'free', isTileable: false, loop: LOOP, use: 'glowing eyes, lamp, signal light; size = radius in metres, streak = length, asset.power 0 to 1, colors.lightRay = colour', tags: ['glow', 'eyes', 'light', 'lamp', 'flare'] }, group, rig);
  return asset;
}
