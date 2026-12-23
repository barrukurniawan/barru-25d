import * as THREE from 'three';
import { box, Builder, drum, part, socket, turned } from '../../core/build';
import { SMALL, withColors } from '../../core/modern';
import { createRng, tube, type Vec3 } from '../../core/shapes';
import { strengths } from '../../core/vfx';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface LampHangingOptions extends CommonOptions {
  /** hanging = enamel shade on a cable, standing = work light on three legs */
  kind?: 'hanging' | 'standing';
  /** length of the cable, or height of the stand, in metres */
  length?: number;
  /** strength of the slow swing, 0 = still */
  swing?: number;
  /** false = the bulb is off */
  on?: boolean;
  /** standing only: work = round work light that looks to +Z, shade = small enamel shade that looks down */
  head?: 'work' | 'shade';
  /** length of the visible cone of light under the lamp in metres, 0 = none */
  beam?: number;
}

const LAMP_COLORS = { metal: '#5E6B86', paper: '#FFF1CF', rubber: '#2C2E3C', fireCore: '#FFE9A8', glass: '#C9CFDD', lightRay: '#FF9A4C', windowGlow: '#FF9A56' };

/** Lamp of a garage or cellar. The light itself comes from the mood (hero.at) or World3.lampAt(i, lamp.sockets.light, ...). */
export function createLampHanging(options: LampHangingOptions = {}): AssetInstance<{ swing: THREE.Group; head: THREE.Group }> {
  const { kind = 'hanging', on = true } = options;
  const kit = new ToonKit(withColors(options, LAMP_COLORS));
  const rng = createRng((options.seed ?? 1) + 7400);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('shade', 'metal', { ...SMALL, hardEdges: false, side: 'double' }).bin('inner', on ? 'windowGlow' : 'paper', { ...SMALL, hardEdges: false, side: 'double', paint: 'plain', shadeFrom: -0.9, rim: false }).bin('dark', 'rubber', { ...SMALL, hardEdges: false }).bin('bulb', on ? 'fireCore' : 'glass', { ...SMALL, hardEdges: false, castShadow: false });
  const strength = options.swing ?? (kind === 'hanging' ? 0.03 : 0);
  const length = options.length ?? (kind === 'hanging' ? 0.75 : 1.75);
  let swing: THREE.Group;
  let head: THREE.Group;
  let light: THREE.Object3D;
  if (kind === 'hanging') {
    // the origin is the hook in the ceiling, the lamp hangs below it
    swing = part(group, 'swing');
    head = part(swing, 'head', [0, -length, 0]);
    b.put('dark', drum(0.05, 0.032, 0.04, 16), [0, -0.04, 0]);
    b.flush(group, 'hook');
    const bend = (rng() - 0.5) * 0.012;
    b.put('dark', tube([[0, -0.03, 0], [bend, -length / 2, 0], [0, -length + 0.12, 0]], () => 0.0055, 7));
    b.flush(swing, 'cable');
    b.put('dark', turned([[0.0, 0.16], [0.018, 0.155], [0.03, 0.12], [0.034, 0.07], [0.045, 0.055], [0.045, 0.03]], 16));
    b.put('shade', turned([[0.04, 0.065], [0.075, 0.05], [0.12, 0.015], [0.185, -0.045], [0.215, -0.075], [0.222, -0.09], [0.215, -0.088]], 34));
    b.put('inner', turned([[0.21, -0.086], [0.18, -0.048], [0.115, 0.008], [0.07, 0.04], [0.02, 0.05]], 34));
    b.put('bulb', new THREE.SphereGeometry(0.042, 18, 12).scale(1, 1.18, 1), [0, -0.05, 0]);
    light = socket(head, 'light', [0, -0.07, 0]);
  } else {
    swing = part(group, 'swing');
    const down = options.head === 'shade';
    const y = length;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4 + rng() * 0.05;
      b.put('dark', tube([[Math.sin(a) * 0.36, 0.012, Math.cos(a) * 0.36], [Math.sin(a) * 0.18, 0.28, Math.cos(a) * 0.18], [0, 0.56, 0]], () => 0.011, 8));
      b.put('dark', box(0.05, 0.02, 0.05), [Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36]);
      b.put('dark', tube([[Math.sin(a) * 0.2, 0.25, Math.cos(a) * 0.2], [0, 0.3, 0]], () => 0.006, 6));
    }
    b.put('shade', drum(0.014, 0.014, y - 0.75, 12), [0, 0.28, 0]);
    b.put('dark', drum(0.022, 0.022, 0.06, 12), [0, 0.95, 0]);
    b.put('shade', drum(0.0105, 0.0105, 0.55, 12), [0, y - 0.62, 0]);
    b.flush(group, 'stand');
    head = part(swing, 'head', [0, y, 0]);
    if (down) {
      b.put('dark', turned([[0.0, 0.07], [0.02, 0.065], [0.026, 0.03], [0.03, 0.02]], 16));
      b.put('shade', turned([[0.028, 0.03], [0.06, 0.018], [0.11, -0.02], [0.15, -0.062], [0.156, -0.074], [0.15, -0.072]], 30));
      b.put('inner', turned([[0.147, -0.07], [0.105, -0.026], [0.05, 0.008], [0.015, 0.016]], 30));
      b.put('bulb', new THREE.SphereGeometry(0.036, 18, 12), [0, -0.045, 0]);
    } else {
    // lamp head looks to +Z and a little down
    b.put('dark', tube([[-0.15, 0, 0], [-0.15, -0.1, 0], [0, -0.14, 0], [0.15, -0.1, 0], [0.15, 0, 0]], () => 0.008, 8));
    b.inside([0, 0, 0], [0.22, 0, 0], () => {
      b.put('shade', turned([[0.0, 0], [0.06, 0], [0.075, 0.03], [0.09, 0.09], [0.14, 0.17], [0.148, 0.18]], 28), [0, 0, -0.08], [Math.PI / 2, 0, 0]);
      b.put('inner', turned([[0.142, 0.176], [0.085, 0.095], [0.02, 0.06]], 28), [0, 0, -0.08], [Math.PI / 2, 0, 0]);
      b.put('bulb', new THREE.SphereGeometry(0.05, 18, 12), [0, 0, 0.04]);
      for (let i = -2; i <= 2; i++) b.put('dark', tube([[i * 0.05, -Math.sqrt(0.0205 - (i * 0.05) ** 2), 0.104], [i * 0.05, 0, 0.122], [i * 0.05, Math.sqrt(0.0205 - (i * 0.05) ** 2), 0.104]] as Vec3[], () => 0.0026, 5));
    });
    }
    light = socket(head, 'light', down ? [0, -0.06, 0] : [0, 0, 0.12]);
  }
  b.flush(head, 'head');
  if (options.beam && on) {
    // many thin shells one inside the other: the sum is bright in the middle and soft at the edge
    const [length2, top] = [options.beam, kind === 'hanging' ? 0.16 : 0.11];
    for (let i = 0; i < 22; i++) {
      const wide = 0.5 - i * 0.0175;
      const cone = new THREE.CylinderGeometry(top * (1 - i * 0.027), top + length2 * wide, length2, 48, 12, true).toNonIndexed();
      cone.translate(0, -length2 / 2, 0);
      strengths(cone, (_x, y) => 0.0195 * Math.pow(1 - Math.min(1, -y / length2), 1.5));
      cone.translate(light.position.x, light.position.y, light.position.z);
      head.add(kit.light(cone, 'lightRay', `beam${i}`, 0.3));
    }
  }
  const rig = { swing, head };
  const sockets = { light };
  const meta = describe({ id: 'lamp-hanging', title: 'Garage lamp, hanging or on a stand', category: 'interior-props', zDepthZone: 'stage', groundContact: kind === 'hanging' ? 'free' : 'base', isTileable: false, use: 'garage, cellar, questioning; origin = hook in the ceiling (hanging) or floor (standing); kind, length, swing, head: shade = small shade that looks down, beam: 1.9 = visible cone, on: false; mood garage-lamp gives the light, hero.at = sockets.light', tags: ['lamp', 'light', 'garage', 'cellar', 'prop'] }, group, rig);
  const asset: AssetInstance<{ swing: THREE.Group; head: THREE.Group }> = { group, rig, sockets, meta };
  if (strength > 0) {
    asset.update = (_delta, elapsed) => {
      swing.rotation.z = Math.sin(elapsed * 1.7) * strength;
      swing.rotation.x = Math.sin(elapsed * 1.33 + 1) * strength * 0.6;
    };
  }
  return asset;
}

/** Desk lamp with two arms. The shade leans over the desk to +X. */
export function createLampDesk(options: CommonOptions & { on?: boolean } = {}): AssetInstance<{ arm: THREE.Group; shade: THREE.Group }> {
  const kit = new ToonKit(withColors(options, { ...LAMP_COLORS, metal: '#D9A92F' }));
  const rng = createRng((options.seed ?? 1) + 7500);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  b.bin('paint', 'metal', { ...SMALL, hardEdges: false, side: 'double' }).bin('inner', 'paper', { ...SMALL, hardEdges: false, shadeFrom: -0.9, rim: false }).bin('dark', 'rubber', { ...SMALL, hardEdges: false }).bin('bulb', options.on === false ? 'glass' : 'fireCore', { ...SMALL, hardEdges: false, castShadow: false });
  b.put('paint', turned([[0, 0], [0.085, 0], [0.088, 0.012], [0.07, 0.022], [0.02, 0.03], [0, 0.03]], 26));
  b.put('dark', drum(0.014, 0.014, 0.03, 12), [0, 0.025, 0]);
  b.flush(group, 'foot');
  const lean = 0.42 + (rng() - 0.5) * 0.03;
  const arm = part(group, 'arm', [0, 0.05, 0]);
  const knee: Vec3 = [-Math.sin(lean) * 0.24, Math.cos(lean) * 0.24, 0];
  const top: Vec3 = [knee[0] + 0.235, knee[1] + 0.15, 0];
  for (const s of [-1, 1]) {
    b.put('paint', tube([[0, 0, s * 0.011], knee.map((v, i) => (i === 2 ? s * 0.011 : v)) as Vec3], () => 0.0052, 7));
    b.put('paint', tube([[knee[0], knee[1], s * 0.011], [top[0], top[1], s * 0.011]], () => 0.0052, 7));
  }
  b.put('dark', drum(0.016, 0.016, 0.036, 12), [knee[0], knee[1], -0.018], [Math.PI / 2, 0, 0]);
  b.flush(arm, 'arm');
  const shade = part(arm, 'shade', top);
  b.put('dark', drum(0.02, 0.026, 0.05, 14), [0, -0.02, 0]);
  b.put('paint', turned([[0.026, 0], [0.04, -0.012], [0.075, -0.075], [0.09, -0.1], [0.087, -0.1]], 28));
  b.put('inner', turned([[0.085, -0.098], [0.07, -0.074], [0.036, -0.018], [0.01, -0.012]], 28));
  b.put('bulb', new THREE.SphereGeometry(0.026, 16, 10), [0, -0.06, 0]);
  b.flush(shade, 'shade');
  shade.rotation.z = 0.35;
  const sockets = { light: socket(shade, 'light', [0, -0.085, 0]) };
  const rig = { arm, shade };
  const meta = describe({ id: 'lamp-desk', title: 'Desk lamp', category: 'interior-props', zDepthZone: 'stage', groundContact: 'base', isTileable: false, use: 'desk at night, questioning, study; the shade leans to +X; mood police-desk gives the light, hero.at = sockets.light; on: false', tags: ['lamp', 'light', 'desk', 'office', 'prop'] }, group, rig);
  return { group, rig, sockets, meta };
}
