// The movement library in node, numbers only (no three.js needed): const Motion = await nodeMotion()
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const engine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'engine');
export async function nodeMotion() { const src = ['motion.js', 'motions-man.js', 'motions-bear.js'].map(f => readFileSync(path.join(engine, f), 'utf8')).join('\n'); return new Function('TAU', 'lerp', src + '\nreturn Motion;')(Math.PI * 2, (a, b, k) => a + (b - a) * k); }
