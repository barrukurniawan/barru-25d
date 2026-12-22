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

/** Text as a flat card, origin in its middle, readable from +Z. Needs a browser (canvas). */
export function textCard(lines: string[], style: TextStyle = {}): THREE.Mesh {
  const { size = 0.12, color = '#141414', border, borderWidth = 0.16, font = '700 100px Futura, "Trebuchet MS", sans-serif', leading = 1.12, onTop } = style;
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
  if (onTop) card.renderOrder = onTop;
  return card;
}
