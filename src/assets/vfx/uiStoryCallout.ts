import * as THREE from 'three';
import { part, socket } from '../../core/build';
import { createRng, curve, mix } from '../../core/shapes';
import { textCard, textRoom, wrapText } from '../../core/text';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, ColorSlot, CommonOptions } from '../../core/types';
import { beat, faces, popIn, ramp } from '../../core/vfx';

export interface UiStoryCalloutOptions extends CommonOptions {
  /** speech = balloon with a tail, thought = cloud with small circles, shout = jagged balloon, arrow = curved arrow */
  kind?: 'speech' | 'thought' | 'shout' | 'arrow';
  /** what stands in it; line breaks by itself, '\n' forces one. For an arrow: a short word at its end, may be empty */
  text?: string;
  /** letter size in metres, 0.12 at 6 m distance is a little smaller than a caption */
  textSize?: number;
  /** letters per line, about */
  letters?: number;
  /** middle of the balloon, or tail end of the arrow, seen from the point it belongs to (the origin): metres right and up */
  to?: [number, number];
  /** width of the ink line in metres */
  line?: number;
  /** second at which it pops up; without it it is always there */
  start?: number | null;
  /** seconds it stays, only with start */
  hold?: number;
}

export type StoryCallout = AssetInstance<{ callout: THREE.Group }> & { start: number | null; hold: number };

type Point = [number, number];
const LOOP = 4;

const area = (points: Point[]): number => points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0) / 2;

/** Flat sheet from an outline of any shape. back = turned round, for the ink behind it. */
function sheet(outline: Point[], back = false): THREE.BufferGeometry {
  const line = area(outline) < 0 ? [...outline].reverse() : outline;
  const flat = line.map(([x, y]) => new THREE.Vector2(x, y));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(line.flatMap(([x, y]) => [x, y, 0]), 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(line.flatMap(() => [0, 0, 1]), 3));
  geometry.setIndex(THREE.ShapeUtils.triangulateShape(flat, []).flatMap(([a, b, c]) => (back ? [a, c, b] : [a, b, c])));
  return geometry;
}

/** The same outline, `width` further out. */
function grown(outline: Point[], width: number): Point[] {
  const line = area(outline) < 0 ? [...outline].reverse() : outline;
  const n = line.length;
  return line.map(([x, y], i): Point => {
    const [a, b] = [line[(i + n - 1) % n], line[(i + 1) % n]];
    const one = new THREE.Vector2(y - a[1], a[0] - x).normalize();
    const two = new THREE.Vector2(b[1] - y, x - b[0]).normalize();
    const out = one.add(two);
    const long = out.length();
    out.divideScalar(Math.max(0.3, long)).multiplyScalar(width * Math.min(2.4, 2 / Math.max(0.5, long)));
    return [x + out.x, y + out.y];
  });
}

/** Balloon for a text of the given size: a rounded box that is almost an oval, middle at (0, 0). */
function balloon(kind: 'speech' | 'thought' | 'shout', a: number, b: number, rng: () => number): Point[] {
  const ring = (angle: number, power: number): Point => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return [a * Math.sign(c) * Math.abs(c) ** (2 / power), b * Math.sign(s) * Math.abs(s) ** (2 / power)];
  };
  if (kind === 'shout') {
    const spikes = 17;
    return Array.from({ length: spikes * 2 }, (_, i): Point => {
      const [x, y] = ring(((i + (rng() - 0.5) * 0.5) / (spikes * 2)) * Math.PI * 2, 2.5);
      const k = i % 2 ? mix(1.24, 1.42, rng()) : 1.05;
      return [x * k, y * mix(1, k, 1.25)];
    });
  }
  if (kind === 'thought') {
    // bumps of nearly equal length along the edge
    const fine = Array.from({ length: 241 }, (_, i) => ring((i / 240) * Math.PI * 2, 2.3));
    const way = [0];
    for (let i = 1; i < fine.length; i++) way.push(way[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
    const bumps = Math.max(8, Math.round(way[240] / (b * 0.72)));
    const cuts = Array.from({ length: bumps }, (_, i) => ((i + (rng() - 0.5) * 0.35) / bumps) * way[240]);
    const at = (s: number): Point => {
      const w = ((s % way[240]) + way[240]) % way[240];
      const i = Math.max(1, way.findIndex((v) => v >= w));
      const u = (w - way[i - 1]) / (way[i] - way[i - 1] || 1);
      return [mix(fine[i - 1][0], fine[i][0], u), mix(fine[i - 1][1], fine[i][1], u)];
    };
    return cuts.flatMap((from, i) => {
      const to = i + 1 < bumps ? cuts[i + 1] : cuts[0] + way[240];
      const [p, q] = [at(from), at(to)];
      const middle: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const half = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2;
      const turn = Math.atan2(p[1] - middle[1], p[0] - middle[0]);
      return Array.from({ length: 9 }, (_, k): Point => {
        const angle = turn + (k / 9) * Math.PI;
        return [middle[0] + Math.cos(angle) * half * 1.02, middle[1] + Math.sin(angle) * half * 1.02];
      });
    });
  }
  return Array.from({ length: 72 }, (_, i) => ring((i / 72) * Math.PI * 2, 2.7));
}

/** Puts a bent tail into the outline; its tip ends at `tip`. */
function withTail(outline: Point[], tip: Point, wide: number): Point[] {
  const line = area(outline) < 0 ? [...outline].reverse() : outline;
  const n = line.length;
  const aim = Math.atan2(tip[1], tip[0]);
  const off = (point: Point): number => Math.abs(Math.atan2(Math.sin(Math.atan2(point[1], point[0]) - aim), Math.cos(Math.atan2(point[1], point[0]) - aim)));
  let nearest = 0;
  for (let i = 1; i < n; i++) if (off(line[i]) < off(line[nearest])) nearest = i;
  let [from, to] = [nearest, nearest];
  const gap = (): number => Math.hypot(line[(from + n * 2) % n][0] - line[to % n][0], line[(from + n * 2) % n][1] - line[to % n][1]);
  while (gap() < wide && to - from < n / 3) { from--; to++; }
  const [p, q] = [line[(from + n) % n], line[to % n]];
  const bend = (a: Point, b: Point, push: number): Point[] => [0.3, 0.55, 0.78].map((u): Point => {
    const c = Math.sin(Math.PI * u) * push;
    return [mix(a[0], b[0], u) - (b[1] - a[1]) * c, mix(a[1], b[1], u) + (b[0] - a[0]) * c];
  });
  const rest: Point[] = [];
  for (let i = to; i <= from + n; i++) rest.push(line[i % n]);
  // both sides bend the same way, so that the tail looks like a hook and not like a cone
  return [...rest, ...bend(p, tip, 0.1), tip, ...bend(q, tip, 0.1).reverse()];
}

/** Arrow from `tail` to (0, 0), thin at the tail, with a big head. */
function arrowOutline(tail: Point, wide: number): Point[] {
  const long = Math.hypot(...tail);
  const side = tail[0] >= 0 ? 1 : -1;
  const bow = long * 0.17 * side;
  const path = curve([[tail[0], tail[1], 0], [tail[0] * 0.55 - (tail[1] / long) * bow, tail[1] * 0.55 + (tail[0] / long) * bow, 0], [0, 0, 0]], 26).map(([x, y]): Point => [x, y]);
  const head = Math.min(long * 0.42, wide * 3.1);
  let end = path.length - 1;
  while (end > 1 && Math.hypot(...path[end]) < head) end--;
  const shaft = path.slice(0, end + 1);
  const normal = (i: number): Point => {
    const [a, b] = [shaft[Math.max(0, i - 1)], shaft[Math.min(end, i + 1)]];
    const size = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / size, (b[0] - a[0]) / size];
  };
  const half = (i: number): number => wide * mix(0.22, 0.5, i / end);
  const left = shaft.map(([x, y], i): Point => [x + normal(i)[0] * half(i), y + normal(i)[1] * half(i)]);
  const right = shaft.map(([x, y], i): Point => [x - normal(i)[0] * half(i), y - normal(i)[1] * half(i)]);
  const [x, y] = shaft[end];
  const aim = Math.hypot(x, y) || 1;
  const across: Point = [y / aim, -x / aim];
  const barb = head * 0.62;
  const sign = across[0] * normal(end)[0] + across[1] * normal(end)[1] > 0 ? 1 : -1;
  const wing = (k: number): Point => [x * 1.08 + across[0] * barb * k * sign, y * 1.08 + across[1] * barb * k * sign];
  return [...left, wing(1), [0, 0], wing(-1), ...right.reverse()];
}

/** Speech balloon, thought cloud, shout or arrow in the picture. Its tail points to the origin; it always faces the camera and nothing covers it. */
export function createUiStoryCallout(options: UiStoryCalloutOptions = {}): StoryCallout {
  const { seed = 1, kind = 'speech', textSize = 0.12, letters = 14 } = options;
  const text = options.text ?? (kind === 'arrow' ? '' : kind === 'shout' ? 'Awas!' : kind === 'thought' ? 'Apa itu...?' : 'Halo, apa kabar?');
  const lineWidth = options.line ?? textSize * 0.085;
  const rng = createRng(seed * 61 + 29);
  const kit = new ToonKit(options);
  const group = new THREE.Group();
  const callout = faces(part(group, 'callout'), 'full');
  const grow = part(callout, 'grow');
  const order = 40;
  const paint = (outline: Point[], slot: ColorSlot, name: string, z: number, level: number): void => {
    const mesh = kit.mesh(sheet(outline), slot, name, { paint: 'plain', castShadow: false, receiveShadow: false, rim: false, fog: false, inkGroup: 'callout', inkDepth: 1, onTop: order + level });
    mesh.position.z = z;
    grow.add(mesh);
    if (options.ink !== false) {
      // the pen line of a balloon is thicker than the line of the scene, so it is a dark sheet behind it in this engine as well
      const wide = grown(outline, lineWidth);
      const ink = ToonKit.hulls ? kit.backing(sheet(wide, true), `${name}Outline`, false, order + level - 0.5) : kit.line(sheet(wide), `${name}Outline`, false, order + level - 0.5);
      ink.position.z = z - 0.002;
      grow.add(ink);
    }
  };
  const lines = text ? wrapText(text, letters) : [];
  const room = lines.length ? textRoom(lines, textSize) : { width: 0, height: 0 };
  const wobble = (outline: Point[], amount: number): Point[] => outline.map(([x, y]): Point => [x + (rng() - 0.5) * amount, y + (rng() - 0.5) * amount]);
  let middle: Point;

  if (kind === 'arrow') {
    const tail = options.to ?? [0.75, 0.6];
    paint(wobble(arrowOutline(tail, 0.13), 0.004), 'envAccent', 'arrow', 0, 0);
    const long = Math.hypot(...tail);
    middle = [tail[0] + (tail[0] / long) * (room.width / 2 + textSize * 0.7) * Math.abs(tail[0] / long), tail[1] + (tail[1] / long) * (room.height / 2 + textSize * 0.7)];
  } else {
    // the oval has to be bigger than the box of the text, or the corners of the text stick out
    const a = Math.max(textSize * 1.6, room.width * 0.5 * (lines.length > 1 ? 1.2 : 1.16) + textSize * 0.5);
    const b = room.height * 0.5 * (lines.length > 1 ? 1.26 : 1.3) + textSize * 0.42;
    middle = options.to ?? [a * 0.55, b + textSize * 3.2];
    const shift = (outline: Point[]): Point[] => outline.map(([x, y]): Point => [x + middle[0], y + middle[1]]);
    const outline = wobble(balloon(kind, a, b, rng), textSize * 0.02);
    const tip: Point = [-middle[0], -middle[1]];
    if (kind === 'thought') {
      paint(shift(outline), 'bubble', 'balloon', 0, 2);
      const edge = Math.min(0.75, 1 / Math.hypot(tip[0] / (a * 1.12), tip[1] / (b * 1.2)));
      [0.92, 0.6, 0.28].forEach((u, i) => {
        const r = textSize * [0.22, 0.36, 0.52][i];
        const k = mix(edge, 1, u);
        const [x, y] = [tip[0] * k + textSize * 0.22 * Math.sin(i * 2), tip[1] * k];
        paint(shift(Array.from({ length: 22 }, (_, j): Point => [x + Math.cos((j / 22) * Math.PI * 2) * r * 1.12, y + Math.sin((j / 22) * Math.PI * 2) * r])), 'bubble', `drop${i}`, 0, 0);
      });
    } else {
      paint(shift(withTail(outline, tip, Math.min(a * 0.62, textSize * 1.7))), 'bubble', 'balloon', 0, 2);
    }
  }
  if (lines.length && typeof document !== 'undefined') {
    const card = textCard(lines, { size: textSize, color: kind === 'arrow' ? '#FFF6E0' : '#141414', border: kind === 'arrow' ? '#141414' : undefined, borderWidth: 0.14, font: kind === 'shout' ? '900 100px "Arial Black", Futura, sans-serif' : undefined, onTop: order + 5 });
    // the shout font is wider: it is scaled into the room that was planned for it
    const wide = (card.geometry as THREE.PlaneGeometry).parameters.width;
    if (kind === 'shout') card.scale.setScalar(Math.min(1.15, (room.width * 1.12) / wide));
    card.position.set(middle[0], middle[1], 0.01);
    grow.add(card);
  }

  const asset = {
    group,
    rig: { callout },
    sockets: { middle: socket(callout, 'middle', [middle[0], middle[1], 0]) },
    start: options.start ?? null,
    hold: options.hold ?? 2,
    update(_delta: number, elapsed: number): void {
      const once = asset.start !== null;
      const q = once ? elapsed - (asset.start as number) : 1;
      const size = once ? popIn(q, 0.2) * (1 - ramp(asset.hold - 0.12, asset.hold, q)) : 1;
      grow.visible = size > 0.01;
      const calm = kind === 'shout' ? 0.012 * Math.sin(elapsed * beat(9, LOOP)) : 0.012 * Math.sin(elapsed * beat(0.5, LOOP));
      grow.scale.setScalar(Math.max(1e-3, size * (1 + calm)));
      grow.rotation.z = (kind === 'shout' ? 0.012 * Math.sin(elapsed * beat(11, LOOP)) : 0.012 * Math.sin(elapsed * beat(0.25, LOOP))) + (once ? 0.12 * Math.exp(-Math.max(0, q) * 14) : 0);
      // an arrow nods towards the thing it means
      const nod = kind === 'arrow' ? 0.05 * (1 + Math.sin(elapsed * beat(1.25, LOOP))) : 0;
      grow.position.set(middle[0] * nod, middle[1] * nod, 0);
    },
  };
  asset.update(0, (asset.start ?? 0) + 0.5);
  const meta = describe(
    {
      id: 'ui-story-callout',
      title: 'Speech balloon, thought, arrow',
      category: 'vfx',
      zDepthZone: 'stage',
      groundContact: 'free',
      isTileable: false,
      loop: LOOP,
      use: 'origin = mouth of the speaker, head of the thinker or the thing the arrow means; start and hold = when it can be seen. At most 6 words, one balloon at a time, clear of the caption (lower fifth of the picture)',
      tags: ['speech bubble', 'balloon', 'balon kata', 'dialog', 'thought', 'pikiran', 'shout', 'teriak', 'arrow', 'panah', 'callout', 'ui'],
    },
    group,
    asset.rig,
  );
  return Object.assign(asset, { meta });
}
