import type { CommonOptions, ColorSlot } from './types';
import type { MeshStyle } from './toonStyle';

/** Own colours of a modern thing. The film may still change every one of them through options.colors. */
export function withColors<T extends CommonOptions>(options: T, colors: Partial<Record<ColorSlot, string>>): T {
  return { ...options, colors: { ...colors, ...options.colors } };
}

/** Ink for things you could carry: thin lines, no brush marks. */
export const SMALL: MeshStyle = { inkDepth: 0.012, outline: 0.006, paint: 'plain' };

/** Rectangle with round corners, middle at [x, y]. */
export function roundRect(width: number, height: number, radius: number, x = 0, y = 0, steps = 5): [number, number][] {
  const out: [number, number][] = [];
  const corners: [number, number, number][] = [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]];
  for (const [sx, sy, from] of corners) {
    for (let i = 0; i <= steps; i++) {
      const a = from + (i / steps) * (Math.PI / 2);
      out.push([x + sx * (width / 2 - radius) + Math.cos(a) * radius, y + sy * (height / 2 - radius) + Math.sin(a) * radius]);
    }
  }
  return out;
}

export const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
