import * as THREE from 'three';
import { box, Builder, grain, part, plate, socket, turned } from '../../core/build';
import { createRng, lumpGeometry, mix } from '../../core/shapes';
import { describe, ToonKit } from '../../core/toonStyle';
import type { AssetInstance, CommonOptions } from '../../core/types';

export interface BookshelfOptions extends CommonOptions {
  width?: number;
  height?: number;
  /** 0 = empty shelves, 1 = full */
  fill?: number;
  /** 0 = in its row, 1 = the secret book is pulled out */
  bookOut?: number;
}

type BookshelfRig = { shelf: THREE.Group; book: THREE.Group };

const COVERS = ['bookRed', 'bookBlue', 'bookGreen', 'bookTan', 'bookBrown'];

/** Tall shelf full of books, jars and scrolls. Back on z = -depth / 2. Turn `rig.shelf` for a secret door, pull `rig.book` along +Z. */
export function createFurnitureBookshelf(options: BookshelfOptions = {}): AssetInstance<BookshelfRig> {
  const { width: w = 1.3, height: h = 2.15, fill = 0.92, bookOut = 0 } = options;
  const depth = 0.34;
  const kit = new ToonKit(options);
  const rng = createRng((options.seed ?? 1) + 3500);
  const group = new THREE.Group();
  const b = new Builder(kit, rng);
  const small = { inkDepth: 0.015, outline: 0.007 };
  const book = { inkDepth: 0.008, outline: 0, paint: 'cloth' } as const;
  b.bin('frame', 'woodAlt', { ...small, outline: 0.01 }).bin('boards', 'wood', small).bin('back', 'mortar', { paint: 'wood', outline: 0 })
    .bin('bookRed', 'envAccent', book).bin('bookBlue', 'roofAlt', book).bin('bookGreen', 'foliageDark', book).bin('bookTan', 'cloth', book).bin('bookBrown', 'envSecondary', book)
    .bin('bands', 'gold', { ...book, paint: 'plain' }).bin('pages', 'paper', { ...book, paint: 'plain' }).bin('jar', 'waterBase', { ...small, hardEdges: false, paint: 'plain', outline: 0.004 }).bin('skull', 'paper', { ...small, hardEdges: false, paint: 'stone', outline: 0.004 });
  const shelf = part(group, 'shelf', [-w / 2, 0, 0]);
  const hinge = w / 2;
  const at = (x: number): number => x + hinge;

  // frame
  b.fill('back', box(w - 0.06, h - 0.12, 0.02, { grain: 'y' }), [at(0), 0.06, -depth / 2 + 0.012]);
  for (const s of [-1, 1]) b.put('frame', box(0.055, h - 0.05, depth, { grain: 'y' }), [at(s * (w / 2 - 0.0275)), 0, 0]);
  b.put('frame', box(w + 0.05, 0.1, depth + 0.03), [at(0), 0, 0.005]);
  b.put('frame', box(w + 0.09, 0.05, depth + 0.06), [at(0), h - 0.05, 0.01]);
  b.put('frame', box(w + 0.14, 0.035, depth + 0.1), [at(0), h, 0.01]);
  const crown: [number, number][] = [[-w / 2, 0], [w / 2, 0], [w / 2, 0.05], [w * 0.26, 0.06], [w * 0.13, 0.16], [0, 0.19], [-w * 0.13, 0.16], [-w * 0.26, 0.06], [-w / 2, 0.05]];
  b.put('frame', grain(plate(crown, 0.035), 'x'), [at(0), h + 0.035, depth / 2 - 0.02]);

  const rows = Math.max(3, Math.round((h - 0.15) / 0.4));
  const gap = (h - 0.15) / rows;
  const inner = w - 0.13;
  const secret = { row: Math.min(rows - 1, Math.round(1.25 / gap)), done: false, x: 0, y: 0, high: 0 };
  /** one standing book, bottom middle on x, y; its back looks to +Z */
  const standing = (x: number, y: number, wide: number, high: number, tilt: number, cover: string, front = 0.1): void => {
    const deep = 0.17 + rng() * 0.05;
    b.inside([at(x), y, front - deep / 2], [0, 0, tilt], () => {
      b.put(cover, box(wide, high, deep, { grain: 'y' }));
      b.put('pages', box(wide * 0.7, 0.004, deep * 0.9), [0, high - 0.001, -0.004]);
      const bands = rng();
      if (bands > 0.35) for (const u of bands > 0.7 ? [0.16, 0.8] : [0.72]) b.put('bands', box(wide * 1.03, high * 0.045, 0.004), [0, high * u, deep / 2]);
    });
  };
  for (let row = 0; row < rows; row++) {
    const y = 0.1 + row * gap;
    if (row) b.put('boards', box(inner + 0.03, 0.028, depth - 0.03), [at(0), y - 0.028, 0.005]);
    const clear = gap - 0.028;
    let x = -inner / 2 + 0.008;
    while (x < inner / 2 - 0.03) {
      const left = inner / 2 - x;
      const roll = rng();
      if (!secret.done && row === secret.row && x > -0.12) {
        Object.assign(secret, { done: true, x: x + 0.026, y, high: clear * 0.84 });
        x += 0.054;
        continue;
      }
      if (rng() > fill) {
        x += 0.1 + rng() * 0.2;
        continue;
      }
      if (roll < 0.07 && left > 0.27) {
        // pile of lying books
        let up = y;
        for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) {
          const t = 0.032 + rng() * 0.022;
          b.put(COVERS[Math.floor(rng() * 5)], box(0.22 - i * 0.012, t, 0.17), [at(x + 0.125), up, 0.01], [0, (rng() - 0.5) * 0.25, 0]);
          b.put('pages', box(0.2 - i * 0.012, t * 0.62, 0.012), [at(x + 0.125), up + t * 0.19, 0.092]);
          up += t;
        }
        x += 0.26;
        continue;
      }
      if (roll < 0.12 && left > 0.17) {
        b.put('jar', turned([[0, 0], [0.05, 0], [0.062, 0.03], [0.062, 0.09], [0.038, 0.13], [0.034, 0.155], [0.045, 0.165], [0.045, 0.18], [0, 0.18]], 14), [at(x + 0.08), y, 0.03]);
        x += 0.16;
        continue;
      }
      if (roll < 0.145 && left > 0.2 && row > 1) {
        // skull
        const [sx, sz] = [at(x + 0.095), 0.03];
        b.put('skull', lumpGeometry({ center: [0, 0.095, 0], radius: [0.065, 0.066, 0.078] }, { detail: 4, bumps: 4, bumpHeight: 0.04, seed: 3 }), [sx, y, sz]);
        b.put('skull', box(0.07, 0.05, 0.075, { taper: 1.15 }), [sx, y, sz + 0.018]);
        for (const s of [-1, 1]) b.ink(new THREE.SphereGeometry(0.018, 10, 8).scale(1, 1.1, 0.4), [sx + s * 0.027, y + 0.087, sz + 0.069]);
        b.ink(new THREE.ConeGeometry(0.009, 0.02, 3).scale(1, 1, 0.4), [sx, y + 0.058, sz + 0.068]);
        x += 0.19;
        continue;
      }
      const wide = 0.028 + rng() * 0.036;
      const leaning = rng() < 0.07 && left > 0.16;
      const high = clear * mix(0.62, 0.9, rng());
      if (leaning) {
        standing(x + wide / 2 + high * 0.17, y + 0.003, wide, high * 0.92, 0.19, COVERS[Math.floor(rng() * 5)], 0.09);
        x += wide + high * 0.2 + 0.006;
      } else {
        if (x + wide > inner / 2) break;
        standing(x + wide / 2, y, wide - 0.002, high, 0, COVERS[Math.floor(rng() * 5)], 0.09 + rng() * 0.025);
        x += wide;
      }
    }
  }
  b.flush(shelf);

  const loose = part(shelf, 'book', [at(secret.x), secret.y, 0.1 + bookOut * 0.13]);
  b.put('bookRed', box(0.05, secret.high, 0.19, { grain: 'y' }), [0, 0, -0.095]);
  for (const u of [0.14, 0.24, 0.78]) b.put('bands', box(0.052, secret.high * 0.04, 0.004), [0, secret.high * u, 0]);
  b.put('bands', new THREE.OctahedronGeometry(0.018).scale(1, 1.4, 0.3), [0, secret.high * 0.52, 0.002]);
  b.flush(loose, 'book');

  const sockets = { top: socket(shelf, 'shelfTop', [at(0), h + 0.04, 0]), book: socket(loose, 'handGrip', [0, secret.high * 0.7, 0.02]) };
  const rig = { shelf, book: loose };
  const meta = describe(
    {
      id: 'furniture-bookshelf',
      title: 'Bookshelf',
      category: 'interior-props',
      zDepthZone: 'stage',
      groundContact: 'base',
      isTileable: false,
      use: 'study, library, wizard, scholar; several in a row with other seeds make a library; rig.book is pulled out along +Z, then rig.shelf turns round its left edge like a secret door',
      tags: ['books', 'shelf', 'library', 'study', 'interior', 'furniture'],
    },
    group,
    rig,
  );
  return { group, rig, sockets, meta };
}
