import * as THREE from 'three';

export interface TextStyle {
  /** height of a capital letter line in metres */
  size?: number;
  color?: string;
  /** colour and width (share of the letter size) of a border round the letters */
  border?: string;
  borderWidth?: number;
  font?: string;
  /** line height as a share of the letter size */
  leading?: number;
  /** drawn over everything, a higher number later */
  onTop?: number;
}

/** Splits a text into lines of about `width` letters, so that the lines are nearly equal in length. '\n' forces a new line. */
export function wrapText(text: string, width = 15): string[] {
  return text.split('\n').flatMap((part) => {
    const words = part.trim().split(/\s+/);
    const count = Math.max(1, Math.ceil(part.trim().length / width));
    const goal = part.trim().length / count;
    const lines: string[] = [''];
    for (const word of words) {
      const last = lines[lines.length - 1];
      const longer = last ? `${last} ${word}` : word;
      if (last && lines.length < count + 1 && longer.length > goal + word.length * 0.45) lines.push(word);
      else lines[lines.length - 1] = longer;
    }
    return lines;
  });
}

/** Room a text needs, without measuring letters: works in Node as well. Futura capitals are about 0.68 wide, small letters 0.52. */
export function textRoom(lines: string[], size: number, leading = 1.12): { width: number; height: number } {
  const wide = (line: string): number => [...line].reduce((sum, c) => sum + (c === ' ' ? 0.3 : /[MWmw]/.test(c) ? 0.86 : /[iljI.,!'’:;|]/.test(c) ? 0.28 : c === c.toUpperCase() && c !== c.toLowerCase() ? 0.68 : 0.53), 0);
  return { width: Math.max(...lines.map(wide)) * size, height: lines.length * size * leading };
}

const SAFE_FONTS = ['Georgia, "Times New Roman", serif', 'Arial, Helvetica, sans-serif'];

/** Letters a font stack cannot draw: they come out empty or as the box for "unknown letter". Needs a browser (canvas). */
export function missingGlyphs(text: string, font: string): string[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  const look = (letter: string): string => {
    pen.clearRect(0, 0, 64, 64);
    pen.font = font.replace(/\d+(\.\d+)?px/, '40px');
    pen.textBaseline = 'middle';
    pen.fillText(letter, 8, 32);
    const pixels = pen.getImageData(0, 0, 64, 64).data;
    let sign = '';
    for (let i = 3; i < pixels.length; i += 4) sign += pixels[i] > 100 ? '1' : '0';
    return sign;
  };
  const box = look('\u{10FFFE}');
  return [...new Set(text)].filter((letter) => {
    if (!letter.trim()) return false;
    const seen = look(letter);
    return !seen.includes('1') || seen === box;
  });
}

/** The first font of the list that can draw every letter: the wanted one, then safe ones that every system has. */
export function safeFont(text: string, font: string): { font: string; missing: string[] } {
  const size = font.match(/^.*?\d+(\.\d+)?px/)?.[0] ?? '700 100px';
  let missing: string[] = [];
  for (const candidate of [font, ...SAFE_FONTS.map((family) => `${size} ${family}`)]) {
    missing = missingGlyphs(text, candidate);
    if (!missing.length) return { font: candidate, missing };
  }
  return { font, missing };
}

/** Text as a flat card, origin in its middle, readable from +Z. Needs a browser (canvas). */
export function textCard(lines: string[], style: TextStyle = {}): THREE.Mesh {
  const { size = 0.12, color = '#141414', border, borderWidth = 0.16, leading = 1.12, onTop } = style;
  const { font, missing } = safeFont(lines.join(''), style.font ?? '700 100px Futura, "Trebuchet MS", sans-serif');
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d') as CanvasRenderingContext2D;
  const edge = border ? borderWidth * 100 : 0;
  pen.font = font;
  const width = Math.ceil(Math.max(...lines.map((line) => pen.measureText(line).width)) + edge * 2 + 12);
  const height = Math.ceil(lines.length * 100 * leading + edge * 2 + 24);
  canvas.width = width;
  canvas.height = height;
  pen.font = font;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  lines.forEach((line, i) => {
    const y = 12 + edge + (i + 0.5) * 100 * leading + 4;
    if (border) {
      pen.strokeStyle = border;
      pen.lineWidth = edge * 2;
      pen.strokeText(line, width / 2, y);
    }
    pen.fillStyle = color;
    pen.fillText(line, width / 2, y);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.premultiplyAlpha = true;
  map.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true, fog: false, depthTest: !onTop });
  material.toneMapped = false;
  const card = new THREE.Mesh(new THREE.PlaneGeometry((width / 100) * size, (height / 100) * size), material);
  card.name = 'text';
  card.userData.unlit = true;
  // tools/gate-3d.mjs reads these: a sign with a missing letter never goes into a video
  card.userData.words = lines.join(' ');
  card.userData.missing = missing;
  if (onTop) card.renderOrder = onTop;
  return card;
}
