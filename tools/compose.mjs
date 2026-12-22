// node tools/compose.mjs spec.json out.svg     spec = one character { body, head, palette, ... } or a list (line-up on one ground)
import { readFileSync, writeFileSync } from 'node:fs'; import { compose, lineup, wrap } from './lib/compose.mjs';
const [f, out] = process.argv.slice(2), s = JSON.parse(readFileSync(f, 'utf8')); if (Array.isArray(s)) writeFileSync(out, lineup(s, { bg: '#C9BFD6' })); else { const c = compose(s); writeFileSync(out, wrap(c.meta.viewBox, c.css, c.svg)); } console.log(out);
