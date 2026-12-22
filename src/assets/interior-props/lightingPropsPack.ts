import * as THREE from 'three';
import { beam, box, Builder, drum, part, socket, turned } from '../../core/build';
import { createFlame, type Flame } from '../../core/flame';
import { createRng, curve, tube, type Vec3 } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface LightOptions extends CommonOptions {
  /** false = burnt out */
  lit?: boolean;
  /** adds a THREE.PointLight to rig.flame. Only for plain three.js; in a film use World3.lampAt(i, asset.sockets.light, radius, t) */
  light?: boolean;
}

type LightRig = { flame: THREE.Group };
type LanternRig = LightRig & { handle: THREE.Group };

/** Hangs flames and the optional PointLight into rig.flame; returns the flicker. */
function kindle(flame: THREE.Group, fires: Flame[], options: LightOptions, reach: number, up: number): (elapsed: number) => void {
  flame.visible = options.lit ?? true;
  const lamp = options.light ? new THREE.PointLight('#FFB255', 2, reach, 1.4) : null;
  if (lamp) {
    lamp.position.y = up;
    flame.add(lamp);
  }
  return (elapsed) => {
    fires.forEach((fire, i) => fire.update(elapsed + i * 1.37));
    if (lamp) lamp.intensity = 2 + Math.sin(elapsed * 11) * 0.12 + Math.sin(elapsed * 17.3) * 0.08;
  };
}

/** Carried lantern of iron with four open sides. `sockets.handGrip` is the ring, so it hangs from a hand. */
export function createLightLantern(options: LightOptions = {}): AssetInstance<LanternRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3600);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.012, outline: 0.005, paint: 'plain' } as const;
  b.bin('iron', 'metal', small).bin('ironRound', 'metal', { ...small, hardEdges: false }).bin('wax', 'paper', { ...small, hardEdges: false }).bin('brass', 'gold', { ...small, hardEdges: false });
  const [r, low, high] = [0.075, 0.04, 0.225];
  b.put('iron', box(0.19, 0.022, 0.19), [0, 0, 0]);
  b.put('iron', box(0.165, 0.018, 0.165), [0, 0.022, 0]);
  for (const x of [-r, r]) {
    for (const z of [-r, r]) b.put('iron', box(0.013, high - low, 0.013, { grain: 'y' }), [x, low, z]);
  }
  for (let i = 0; i < 4; i++) {
    b.inside([0, 0, 0], (i * Math.PI) / 2, () => {
      b.put('iron', beam([0, low, r], [0, high, r], 0.006, 0.006));
      b.put('iron', beam([-r, low + 0.075, r], [r, low + 0.075, r], 0.006, 0.006));
      b.put('iron', box(r * 2 + 0.012, 0.014, 0.012), [0, high - 0.012, r]);
    });
  }
  b.put('iron', box(0.2, 0.016, 0.2), [0, high, 0]);
  b.put('iron', box(0.185, 0.07, 0.185, { taper: 0.42 }), [0, high + 0.016, 0]);
  b.put('iron', box(0.06, 0.03, 0.06), [0, high + 0.086, 0]);
  b.put('iron', box(0.095, 0.024, 0.095, { taper: 0.3 }), [0, high + 0.116, 0]);
  b.put('wax', drum(0.027, 0.024, 0.055, 12), [0, low, 0]);
  b.put('brass', drum(0.04, 0.034, 0.012, 14), [0, low, 0]);
  b.flush(group);

  const handle = part(group, 'handle', [0, high + 0.1, 0]);
  const bow = Array.from({ length: 13 }, (_, i): Vec3 => {
    const a = (i / 12) * Math.PI;
    return [Math.cos(a) * 0.072, Math.sin(a) * 0.125 + 0.005, 0];
  });
  b.put('ironRound', tube([[0.034, 0, 0], ...bow, [-0.034, 0, 0]], () => 0.006, 6));
  b.put('brass', tube([[-0.028, 0.129, 0], [0, 0.131, 0], [0.028, 0.129, 0]], () => 0.0115, 8));
  b.flush(handle, 'handle');

  const flame = part(group, 'flame', [0, low + 0.052, 0]);
  const fire = createFlame(kit, rng, { radius: 0.026, height: 0.095, outline: 0.003 }, 'candleFire');
  flame.add(fire.group);
  const flicker = kindle(flame, [fire], options, 6, 0.05);

  const sockets = { handGrip: socket(handle, 'handGrip', [0, 0.131, 0]), light: socket(flame, 'light', [0, 0.05, 0]) };
  sockets.handGrip.userData.upright = true;
  const rig = { flame, handle };
  const meta = describe(
    {
      id: 'light-lantern',
      title: 'Hand lantern',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "night walk, watchman, search, cellar; Motion.hold(man, 'R', lantern) hangs it from the hand; World3.lampAt(0, lantern.sockets.light, 2, t) lights the scene; stands on a table or hangs from a hook",
      tags: ['lantern', 'light', 'night', 'fire', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta, update: (_delta, elapsed) => flicker(elapsed) };
}

/** Torch in an iron ring: the back plate lies on z = 0 and belongs on a wall, about 1.5 m up. */
export function createLightWallTorch(options: LightOptions = {}): AssetInstance<LightRig> {
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3700);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.015, outline: 0.006 };
  b.bin('iron', 'metal', { ...small, paint: 'plain' }).bin('ironRound', 'metal', { ...small, paint: 'plain', hardEdges: false }).bin('wood', 'woodAlt', { ...small, hardEdges: false }).bin('pitch', 'mortar', { ...small, hardEdges: false, paint: 'cloth' });
  const lean = 0.32;
  // plate with a pointed foot, two nails
  b.put('iron', box(0.085, 0.27, 0.016, { taper: 1.15, taperZ: 1 }), [0, 0.03, 0.008]);
  b.put('iron', box(0.05, 0.05, 0.016, { taper: 1.7, taperZ: 1 }), [0, 0, 0.008]);
  for (const y of [0.09, 0.265]) b.put('iron', new THREE.OctahedronGeometry(0.014), [0, y, 0.02]);
  b.inside([0, 0.11, 0.075], [lean, 0, 0], () => {
    b.put('wood', tube([[0, -0.09, 0], [0, 0.1, 0], [0, 0.28, 0]], (u) => 0.02 + u * 0.013, 9));
    b.put('pitch', tube([[0, 0.25, 0], [0, 0.29, 0], [0, 0.34, 0], [0, 0.375, 0]], (u) => 0.05 + Math.sin(u * Math.PI) * 0.018, 9));
    for (const y of [0.268, 0.318, 0.356]) b.put('pitch', new THREE.TorusGeometry(0.058, 0.0085, 5, 14).rotateX(Math.PI / 2), [0, y, 0], [0.12, 0, 0.1]);
    for (const y of [0.02, 0.19]) b.put('ironRound', new THREE.TorusGeometry(0.036, 0.0085, 6, 16).rotateX(Math.PI / 2), [0, y, 0]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      b.put('iron', beam([Math.sin(a) * 0.04, 0.2, Math.cos(a) * 0.04], [Math.sin(a) * 0.082, 0.36, Math.cos(a) * 0.082], 0.012, 0.006, { face: [Math.sin(a), 0, Math.cos(a)] }));
    }
    b.put('ironRound', new THREE.TorusGeometry(0.082, 0.007, 6, 18).rotateX(Math.PI / 2), [0, 0.36, 0]);
  });
  b.put('ironRound', tube([[0, 0.12, 0.014], [0, 0.115, 0.045], [0, 0.128, 0.058]], () => 0.009, 6));
  b.put('ironRound', tube([[0, 0.25, 0.014], [0, 0.285, 0.05], [0, 0.29, 0.1]], () => 0.009, 6));
  b.flush(group);

  const head: Vec3 = [0, 0.11 + Math.cos(lean) * 0.355, 0.075 + Math.sin(lean) * 0.355];
  const flame = part(group, 'flame', head);
  const fire = createFlame(kit, rng, { radius: 0.082, height: 0.34, tongues: 4 }, 'torchFire');
  flame.add(fire.group);
  const flicker = kindle(flame, [fire], options, 9, 0.14);

  const sockets = { light: socket(flame, 'light', [0, 0.14, 0.05]), wall: socket(group, 'wall', [0, 0, 0]) };
  const rig = { flame };
  const meta = describe(
    {
      id: 'light-wall-torch',
      title: 'Wall torch',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'castle, dungeon, tunnel, tavern; back plate on z = 0: put it on a wall at y = 1.5; World3.lampAt(1, torch.sockets.light, 2, t) lights the wall',
      tags: ['torch', 'fire', 'light', 'castle', 'dungeon', 'wall'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta, update: (_delta, elapsed) => flicker(elapsed) };
}

export interface CandleOptions extends LightOptions {
  /** 1 = one candle on a dish with a ring, 3 = candlestick with three arms */
  count?: 1 | 3;
  /** 1 = new, 0.3 = almost burnt down */
  left?: number;
}

/** Candle on a brass dish or a three-armed candlestick. */
export function createLightCandle(options: CandleOptions = {}): AssetInstance<LightRig> {
  const { count = 1, left = 0.75 } = options;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3800);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.008, outline: 0.004, hardEdges: false, paint: 'plain' } as const;
  b.bin('brass', 'gold', small).bin('wax', 'paper', small);
  const fires: Flame[] = [];
  const tips: Vec3[] = [];
  const high = 0.05 + 0.13 * left;
  /** wax, drips and wick; bottom on the given place */
  const candle = (x: number, y: number, radius: number): void => {
    b.inside([x, y, 0], rng() * 6, () => {
      b.put('wax', turned([[radius * 1.06, 0], [radius, high * 0.4], [radius * 0.96, high * 0.9], [radius * 0.8, high], [radius * 0.45, high - 0.004], [0, high - 0.006]], 18));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rng();
        const drop = high * (0.25 + rng() * 0.5);
        const [sx, sz] = [Math.sin(a) * radius, Math.cos(a) * radius];
        b.put('wax', tube([[sx * 0.85, high - 0.001, sz * 0.85], [sx * 1.02, high - 0.01, sz * 1.02], [sx * 1.04, high - drop * 0.6, sz * 1.04], [sx * 1.06, high - drop, sz * 1.06]], (u) => 0.0035 + u * 0.0028, 6));
      }
      b.ink(tube([[0, high - 0.008, 0], [0.001, high + 0.006, 0], [0.003, high + 0.016, 0]], () => 0.0018, 5));
    });
    tips.push([x, y + high + 0.004, 0]);
  };
  if (count === 1) {
    b.put('brass', turned([[0, 0], [0.055, 0], [0.075, 0.008], [0.09, 0.022], [0.086, 0.024], [0.068, 0.012], [0, 0.01]], 34));
    b.put('brass', turned([[0.026, 0.01], [0.031, 0.016], [0.027, 0.036], [0.031, 0.04], [0.025, 0.041], [0.022, 0.036]], 14));
    b.put('brass', new THREE.TorusGeometry(0.026, 0.005, 6, 16), [0.108, 0.0315, 0]);
    candle(0, 0.014, 0.0205);
  } else {
    b.put('brass', turned([[0, 0], [0.085, 0], [0.09, 0.01], [0.06, 0.026], [0.024, 0.036], [0.015, 0.06], [0.026, 0.08], [0.015, 0.1], [0.012, 0.17], [0.021, 0.19], [0.013, 0.21], [0.013, 0.27]], 26));
    for (const s of [-1, 1]) b.put('brass', tube(curve([[0, 0.19, 0], [s * 0.05, 0.165, 0], [s * 0.11, 0.18, 0], [s * 0.135, 0.235, 0]], 14), () => 0.0075, 8));
    for (const [x, y] of [[-0.135, 0.23], [0, 0.265], [0.135, 0.23]]) {
      b.put('brass', turned([[0.006, 0], [0.02, 0.008], [0.038, 0.014], [0.04, 0.019], [0.02, 0.018], [0.0215, 0.034], [0.017, 0.034]], 22), [x, y, 0]);
      candle(x, y + 0.016, 0.0165);
    }
  }
  b.flush(group);

  const middle = tips[count === 3 ? 1 : 0];
  const flame = part(group, 'flame', middle);
  tips.forEach(([x, y], i) => {
    const fire = createFlame(kit, rng, { radius: 0.0165, height: 0.07, outline: 0.0025 }, `candleFire${i}`);
    fire.group.position.set(x - middle[0], y - middle[1] + 0.004, 0);
    flame.add(fire.group);
    fires.push(fire);
  });
  const flicker = kindle(flame, fires, options, 4, 0.04);

  const sockets = { light: socket(flame, 'light', [0, 0.035, 0]), handGrip: count === 1 ? socket(group, 'handGrip', [0.108, 0.026, 0]) : socket(group, 'handGrip', [0, 0.13, 0]) };
  sockets.handGrip.userData.upright = true;
  const rig = { flame };
  const meta = describe(
    {
      id: 'light-candle',
      title: 'Candle and candlestick',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: "night letter, prayer, study, vigil; count: 1 or 3; lit: false = blown out; on a table: World3.add(candle, { x, y: 0.75, z }); World3.lampAt(0, candle.sockets.light, 2.2, t)",
      tags: ['candle', 'light', 'night', 'study', 'prop'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta, update: (_delta, elapsed) => flicker(elapsed) };
}
