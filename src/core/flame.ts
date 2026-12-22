import * as THREE from 'three';
import { mix } from './shapes';
import { ToonKit } from './toonStyle';

export interface FlameStyle {
  /** half width of the biggest tongue */
  radius: number;
  height: number;
  /** 1 = candle, 3 = torch, 5 = hearth */
  tongues?: number;
  /** ink hull in metres, only for plain three.js */
  outline?: number;
}

export interface Flame {
  group: THREE.Group;
  /** the picture depends on `elapsed` only */
  update: (elapsed: number) => void;
}

/** Drop-shaped tongue on y = 0 that leans and twists a little. `inside` shows its far half only, so that the core stays visible. */
function tongueGeometry(radius: number, height: number, bend: number, inside: boolean): THREE.BufferGeometry {
  const rings = 11;
  const profile = Array.from({ length: rings }, (_, i) => {
    const u = i / (rings - 1);
    return new THREE.Vector2(Math.max(0.0004, radius * Math.pow(Math.sin(Math.PI * Math.pow(0.06 + u * 0.94, 0.6)), 0.92)), u * height);
  });
  const shape = new THREE.LatheGeometry(profile, 10);
  const position = shape.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const u = position.getY(i) / height;
    position.setX(i, position.getX(i) + Math.sin(u * 4.2 + bend) * radius * 0.42 * u);
    position.setZ(i, position.getZ(i) + Math.cos(u * 3.1 + bend * 1.7) * radius * 0.2 * u);
  }
  if (inside) {
    const index = shape.getIndex() as THREE.BufferAttribute;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i);
      index.setX(i, index.getX(i + 1));
      index.setX(i + 1, a);
    }
  }
  shape.computeVertexNormals();
  shape.deleteAttribute('uv');
  return shape;
}

/** Comic fire from 1 to 5 tongues: orange border, yellow core, readable from every side. Origin = foot of the flame. */
export function createFlame(kit: ToonKit, rng: () => number, style: FlameStyle, name = 'flame'): Flame {
  const { radius, height, tongues = 1, outline = 0.006 } = style;
  const group = new THREE.Group();
  group.name = name;
  const parts: { holder: THREE.Group; phase: number; lean: number }[] = [];
  const glow = { paint: 'plain', castShadow: false, rim: false, inkGroup: `${name}Fire`, inkDepth: 1.5 } as const;
  for (let i = 0; i < tongues; i++) {
    const a = i ? ((i - 1) / Math.max(1, tongues - 1)) * Math.PI * 2 + 0.7 : 0;
    const size = i ? mix(0.5, 0.68, rng()) : 1;
    const away = i ? radius * 0.72 : 0;
    const holder = new THREE.Group();
    holder.name = `${name}Tongue${i}`;
    holder.position.set(Math.sin(a) * away, 0, Math.cos(a) * away);
    const [r, h, bend] = [radius * (i ? 0.66 : 1), height * size, i * 1.9 + rng()];
    holder.add(kit.mesh(tongueGeometry(r, h, bend, true), 'fire', `${name}Border${i}`, glow));
    const core = kit.mesh(tongueGeometry(r * 0.6, h * 0.62, bend, false), 'fireCore', `${name}Core${i}`, glow);
    core.position.y = h * 0.045;
    holder.add(core);
    if (ToonKit.hulls && outline) holder.add(kit.line(tongueGeometry(r + outline, h + outline * 2, bend, true).translate(0, -outline, 0), `${name}Ink${i}`));
    group.add(holder);
    parts.push({ holder, phase: rng() * 6, lean: i ? Math.sin(a) * -0.22 : 0 });
  }
  return {
    group,
    update: (elapsed) => {
      parts.forEach(({ holder, phase, lean }, i) => {
        const beat = Math.sin(elapsed * (9 + i * 1.7) + phase) * 0.6 + Math.sin(elapsed * (15.3 + i) + phase * 2) * 0.4;
        holder.scale.set(1 - beat * 0.08, 1 + beat * 0.16, 1 - beat * 0.08);
        holder.rotation.z = lean + Math.sin(elapsed * 5.1 + phase) * 0.1 + Math.sin(elapsed * 2.3 + phase) * 0.05;
      });
    },
  };
}
