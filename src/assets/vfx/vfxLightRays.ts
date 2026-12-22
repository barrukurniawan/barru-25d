import * as THREE from 'three';
import { part } from '../../core/build';
import { createRng, fromTriangles, mix, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';
import { beat, faces, ramp, strengths } from '../../core/vfx';

export interface VfxLightRaysOptions extends CommonOptions {
  /** slant = shafts through a window or leaves, cone = lamp from above, halo = rays round a thing or a person */
  kind?: 'slant' | 'cone' | 'halo';
  /** slant, cone: metres from the source to the ground; halo: radius */
  length?: number;
  /** slant: width of the whole bundle; cone: diameter on the ground */
  width?: number;
  rays?: number;
  /** slant: radians from the vertical, + = falls to the right */
  angle?: number;
  /** 0.5 = faint, 1 = normal, 1.6 = strong */
  strength?: number;
}

const LOOP = 8;

/** Long sheet hanging down from y = 0, bright along its middle, fading out to both sides and at the end. */
function shaft(length: number, top: number, bottom: number, power: number, end: number): THREE.BufferGeometry {
  const across = [-1, -0.72, -0.4, 0, 0.4, 0.72, 1];
  const bright = [0, 0.5, 0.88, 1, 0.88, 0.5, 0];
  const steps = 10;
  const points: Vec3[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    for (const side of across) points.push([side * mix(top, bottom, u), -u * length, 0]);
    if (i) for (let k = 0; k < 6; k++) { const a = (i - 1) * 7 + k; index.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
  }
  return strengths(fromTriangles(points, index), (_x, y, _z, i) => bright[i % 7] * power * ramp(0, 0.06, -y / length) * mix(1, end, ramp(0.25, 1, -y / length)));
}

/** Light that can be seen in the air. It only adds light (AdditiveBlending): nothing gets darker, nothing is covered. */
export function createVfxLightRays(options: VfxLightRaysOptions = {}): AssetInstance<{ rays: THREE.Group }> {
  const { seed = 1, kind = 'slant', strength = 1 } = options;
  const length = options.length ?? (kind === 'halo' ? 1.7 : kind === 'cone' ? 3.2 : 6);
  const width = options.width ?? (kind === 'cone' ? 2.4 : 4.5);
  const count = options.rays ?? (kind === 'halo' ? 14 : kind === 'cone' ? 3 : 6);
  const angle = options.angle ?? 0.42;
  const rng = createRng(seed * 29 + 17);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const rays = part(group, 'rays');
  const beams: { mesh: THREE.Mesh; phase: number; turns: number; swing: number }[] = [];

  if (kind === 'halo') {
    faces(rays, 'full');
    const wheel = part(rays, 'wheel');
    for (let i = 0; i < count; i++) {
      const long = length * (i % 2 ? mix(0.62, 0.8, rng()) : mix(0.9, 1.08, rng()));
      const mesh = kit.light(shaft(long, 0.02, long * mix(0.1, 0.17, rng()), 0.5 * strength, 0), 'lightRay', `ray${i}`);
      mesh.rotation.z = ((i + (rng() - 0.5) * 0.5) / count) * Math.PI * 2;
      wheel.add(mesh);
      beams.push({ mesh, phase: rng() * 6.28, turns: mix(0.12, 0.4, rng()), swing: 0.16 });
    }
    const glow = kit.light(strengths(new THREE.CircleGeometry(length * 0.72, 40), (x, y) => 0.55 * strength * (1 - ramp(0, 1, Math.hypot(x, y) / (length * 0.72)))), 'lightRay', 'haloGlow');
    rays.add(glow);
    beams.push({ mesh: glow, phase: 0, turns: 0.25, swing: 0.05 });
  } else {
    for (let i = 0; i < count; i++) {
      const holder = part(rays, `beam${i}`);
      const long = kind === 'cone' ? length : length / Math.cos(angle);
      const side = count === 1 ? 0 : i / (count - 1) - 0.5;
      const half = kind === 'cone' ? (width / 2) * (1 - i * 0.24) : (width / count) * mix(0.28, 0.62, rng());
      // a cone is several sheets inside each other, a bundle lies side by side
      holder.position.set(kind === 'cone' ? 0 : side * width - Math.tan(angle) * length * 0.5 + (rng() - 0.5) * 0.3, length, kind === 'cone' ? i * 0.02 : (rng() - 0.5) * 1.4);
      holder.rotation.z = kind === 'cone' ? 0 : angle;
      const turning = faces(part(holder, `beam${i}Turn`), 'axis');
      const mesh = kit.light(shaft(long, half * (kind === 'cone' ? 0.08 : 0.72), half * (kind === 'cone' ? 1 : 1.25), (kind === 'cone' ? 0.26 : mix(0.26, 0.46, rng())) * strength, kind === 'cone' ? 0.45 : 0.12), 'lightRay', `ray${i}`);
      turning.add(mesh);
      beams.push({ mesh, phase: rng() * 6.28, turns: mix(0.12, 0.3, rng()), swing: kind === 'cone' ? 0.03 : 0.22 });
    }
    if (kind === 'cone') {
      const pool = new THREE.CircleGeometry(width / 2, 40).rotateX(-Math.PI / 2).translate(0, 0.02, 0);
      rays.add(kit.light(strengths(pool, (x, _y, z) => 0.3 * strength * (1 - ramp(0.55, 1, Math.hypot(x, z) / (width / 2)))), 'lightRay', 'lampPool', 0));
    }
  }

  const update = (_delta: number, elapsed: number): void => {
    for (const { mesh, phase, turns, swing } of beams) mesh.scale.x = 1 + swing * Math.sin(elapsed * beat(turns, LOOP) + phase);
    if (kind === 'halo') rays.children[0].rotation.z = 0.12 * Math.sin(elapsed * beat(0.125, LOOP));
  };
  update(0, 0);
  const meta = describe(
    {
      id: 'vfx-light-rays',
      title: 'Light rays',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'free',
      isTileable: false,
      loop: LOOP,
      use: 'slant: sun through a window, leaves or a cave mouth; cone: lamp or spotlight from above; halo: rays round a treasure, a hero, a holy thing (stand it 0.3 m behind). Origin = ground, for halo = middle. Adds light only',
      tags: ['light', 'rays', 'god rays', 'cahaya', 'sinar', 'spotlight', 'lampu', 'halo', 'additive'],
    },
    group,
    { rays },
  );
  return { group, rig: { rays }, update, meta };
}
