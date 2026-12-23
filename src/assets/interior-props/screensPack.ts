import * as THREE from 'three';
import { beam, box, Builder, drum, loft, part, plate, socket } from '../../core/build';
import { rect, roundRect, SMALL, withColors } from '../../core/modern';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { measure, describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

/*
 * Things with a screen. The glass itself is a dark plate; the living picture lies on `sockets.screen` (userData.size = [width, height] in metres):
 *   const picture = Props3.screenOn(tv, (g, w, h, t) => { ... });   in pre: picture.set(t)
 */

function screenSocket(parent: THREE.Object3D, at: Vec3, size: [number, number], turn: Vec3 = [0, 0, 0]): THREE.Object3D {
  const mark = socket(parent, 'screen', at, turn);
  mark.userData.size = size;
  return mark;
}

const ring = (width: number, height: number, z: number, y: number, radius = 0.02): Vec3[] => roundRect(width, height, radius, 0, y, 3).map(([x, h]): Vec3 => [x, h, z]);

// ------------------------------------------------------------------------------------------------ old television

/** Small tube television with a rounded glass, knobs and a folding antenna. Stands on y = 0 and looks to +Z. */
export function createScreenCrtTv(options: CommonOptions & { antenna?: boolean } = {}): AssetInstance<{ body: THREE.Group; antenna: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { paper: '#C9BEA6', rubber: '#3C3A46', glass: '#2A3350', metal: '#A7AEC2' }));
  const rng = createRng((options.seed ?? 1) + 7100);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('case', 'paper', SMALL).bin('dark', 'rubber', SMALL).bin('glass', 'glass', { ...SMALL, hardEdges: false }).bin('metal', 'metal', { ...SMALL, hardEdges: false });
  const body = part(group, 'body');
  const [w, h] = [0.52, 0.44];
  const y = 0.02 + h / 2;
  const off = (rng() - 0.5) * 0.01;
  b.put('case', loft([ring(w * 0.52, h * 0.5, -0.4, y - 0.02), ring(w * 0.62, h * 0.62, -0.36, y - 0.01), ring(w * 0.9, h * 0.92, -0.16, y), ring(w, h, -0.12, y), ring(w, h, 0, y)], { closed: true, caps: true }));
  const [sw, sh, sx, sy] = [0.365, 0.285, -0.05 + off * 0.2, y + 0.025];
  b.put('dark', plate(roundRect(w - 0.03, h - 0.03, 0.022, 0, y), 0.008, [roundRect(sw, sh, 0.045, sx, sy)]), [0, 0, 0.001]);
  b.put('case', plate(roundRect(sw + 0.045, sh + 0.045, 0.05, sx, sy), 0.018, [roundRect(sw, sh, 0.045, sx, sy)]), [0, 0, 0.006]);
  b.fill('glass', plate(rect(sx - sw / 2, sy - sh / 2, sx + sw / 2, sy + sh / 2), 0.004), [0, 0, 0.0005]);
  for (const [i, r] of [0.021, 0.021].entries()) b.put('metal', drum(r, r * 0.86, 0.02, 14), [w / 2 - 0.048, y + 0.12 - i * 0.062, 0.008], [Math.PI / 2, i * 0.6 + rng(), 0]);
  for (let i = 0; i < 7; i++) b.ink(box(0.05, 0.0035, 0.003), [w / 2 - 0.048, y - 0.03 - i * 0.0155, 0.0105]);
  for (let i = 0; i < 4; i++) b.put('metal', box(0.018, 0.012, 0.012, { wobble: 0.001, rng }), [-0.15 + i * 0.032, 0.036, 0.006]);
  for (const s of [-1, 1]) b.put('dark', box(0.07, 0.022, 0.2), [s * 0.17, 0, -0.12]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.ink(box(0.002, 0.012, 0.11), [s * (w / 2 - 0.0035), y + 0.06 - i * 0.026, -0.075], [0, 0, 0]);
  b.flush(body);
  const antenna = part(group, 'antenna', [0, 0.02 + h, -0.13]);
  if (options.antenna !== false) {
    b.put('dark', drum(0.036, 0.024, 0.024, 14));
    for (const s of [-1, 1]) b.put('metal', tube([[s * 0.012, 0.02, 0], [s * 0.12, 0.17, 0], [s * (0.23 + off), 0.32, 0]], (u) => 0.0042 - 0.0018 * u, 6));
  }
  b.flush(antenna, 'antenna');
  const sockets = { screen: screenSocket(body, [sx, sy, 0.0075], [sw, sh]), top: socket(body, 'top', [0, 0.02 + h, -0.06]) };
  const rig = { body, antenna };
  const meta = describe({ id: 'screen-crt-tv', title: 'Old tube television', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'cell, waiting room, poor flat; Props3.screenOn(tv, draw) puts a living picture on it; antenna: false = bare', tags: ['tv', 'screen', 'crt', 'monitor', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ flat television

/** Wide flat television on two feet. */
export function createScreenFlatTv(options: CommonOptions & { width?: number } = {}): AssetInstance<{ body: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { rubber: '#2E303E', glass: '#232B45', metal: '#8790A8' }));
  const rng = createRng((options.seed ?? 1) + 7200);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('case', 'rubber', SMALL).bin('glass', 'glass', { ...SMALL, hardEdges: false }).bin('metal', 'metal', SMALL);
  const body = part(group, 'body');
  const w = options.width ?? 1.3;
  const h = w * 0.58;
  const y = 0.07 + h / 2;
  b.put('case', plate(roundRect(w, h, 0.014, 0, y), 0.045), [0, 0, -0.045]);
  b.put('case', box(w * 0.6, h * 0.55, 0.035, { wobble: 0.004, rng }), [0, y - h * 0.32, -0.062]);
  const [sw, sh] = [w - 0.05, h - 0.062];
  b.put('case', plate(roundRect(w, h, 0.014, 0, y), 0.012, [roundRect(sw, sh, 0.004, 0, y + 0.008, 1)]));
  b.fill('glass', plate(rect(-sw / 2, y + 0.008 - sh / 2, sw / 2, y + 0.008 + sh / 2), 0.003));
  b.put('metal', box(0.05, 0.004, 0.004), [0, y - h / 2 + 0.011, 0.012]);
  for (const s of [-1, 1]) {
    b.put('case', beam([s * w * 0.3, 0.075, -0.02], [s * w * 0.34, 0.008, 0.11], 0.018, 0.028));
    b.put('case', beam([s * w * 0.3, 0.075, -0.02], [s * w * 0.34, 0.008, -0.13], 0.018, 0.028));
  }
  b.flush(body, '', true);
  // the feet touch the ground exactly
  const lowest = measure(body).min.y;
  body.position.y = -lowest;
  const sockets = { screen: screenSocket(body, [0, y + 0.008, 0.0055], [sw, sh]) };
  const rig = { body };
  const meta = describe({ id: 'screen-flat-tv', title: 'Wide flat television', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'living room, office, shop; width in metres; Props3.screenOn(tv, draw) puts a living picture on it', tags: ['tv', 'screen', 'news', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}

// ------------------------------------------------------------------------------------------------ laptop

/** Laptop. `rig.lid` turns round the hinge: rotation.x = 1.57 is shut, 0 stands upright, -0.3 is the usual angle. */
export function createScreenLaptop(options: CommonOptions & { open?: number } = {}): AssetInstance<{ base: THREE.Group; lid: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { metal: '#A9B1C6', rubber: '#2B2E3D', glass: '#26304E', paper: '#E6E9F4' }));
  const rng = createRng((options.seed ?? 1) + 7300);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('case', 'metal', SMALL).bin('dark', 'rubber', SMALL).bin('keys', 'rubber', { ...SMALL, inkDepth: 0.004 }).bin('glass', 'glass', { ...SMALL, hardEdges: false });
  const [w, d, h] = [0.36, 0.25, 0.238];
  const base = part(group, 'base');
  b.put('case', plate(roundRect(w, d, 0.014), 0.016), [0, 0.016, 0], [Math.PI / 2, 0, 0]);
  b.put('dark', plate(roundRect(w - 0.04, 0.112, 0.006), 0.001), [0, 0.0172, -0.045], [Math.PI / 2, 0, 0]);
  for (let row = 0; row < 5; row++) {
    const count = row === 4 ? 6 : 13;
    for (let i = 0; i < count; i++) {
      const wide = row === 4 && i === 2 ? 0.105 : 0.02;
      const x = row === 4 ? [-0.145, -0.115, 0, 0.115, 0.145, 0.145][i] : (i / 12 - 0.5) * 0.295 + (row % 2) * 0.004;
      b.put('keys', box(wide, 0.0022 + rng() * 0.0004, 0.0165), [x, 0.0172, -0.089 + row * 0.022]);
    }
  }
  b.put('dark', plate(roundRect(0.1, 0.062, 0.005), 0.0006), [0, 0.0168, 0.066], [Math.PI / 2, 0, 0]);
  b.flush(base, 'base');
  const lid = part(group, 'lid', [0, 0.017, -d / 2 + 0.006]);
  const [sw, sh] = [w - 0.024, h - 0.03];
  b.put('case', plate(roundRect(w, h, 0.014, 0, h / 2), 0.007), [0, 0, -0.008]);
  b.put('dark', plate(roundRect(w - 0.006, h - 0.006, 0.011, 0, h / 2), 0.0028, [rect(-sw / 2, h / 2 - sh / 2 + 0.004, sw / 2, h / 2 + sh / 2 + 0.004)]), [0, 0, -0.001]);
  b.fill('glass', plate(rect(-sw / 2, h / 2 - sh / 2 + 0.004, sw / 2, h / 2 + sh / 2 + 0.004), 0.001), [0, 0, -0.001]);
  b.put('dark', drum(0.007, 0.007, w * 0.7, 10), [-w * 0.35, -0.001, -0.002], [0, 0, -Math.PI / 2]);
  b.flush(lid, 'lid');
  lid.rotation.x = -(options.open ?? 0.3);
  const sockets = { screen: screenSocket(lid, [0, h / 2 + 0.004, 0.0012], [sw, sh]), keys: socket(base, 'keysPoint', [0, 0.02, -0.03]) };
  const rig = { base, lid };
  const meta = describe({ id: 'screen-laptop', title: 'Laptop', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'desk, evidence, night work; rig.lid.rotation.x = 1.57 shut, -0.3 open; Props3.screenOn(laptop, draw) puts a living picture on it; sockets.keysPoint for typing hands', tags: ['laptop', 'computer', 'screen', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}
