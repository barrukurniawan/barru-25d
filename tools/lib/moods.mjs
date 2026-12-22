// The light moods in node, numbers only: const MOODS = nodeMoods()
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'engine', 'moods.js');
export function nodeMoods() { return new Function(readFileSync(file, 'utf8') + '\nreturn MOODS;')(); }
