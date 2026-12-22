// node tools/mount-head.mjs <body id> <head id> out.svg [--var=value ...]   standalone SVG that keeps its layers, joints and CSS variables (for Remotion, HTML, CSS animation)
import { writeFileSync } from 'node:fs'; import { load } from './lib/compose.mjs';
export function mountHead(bodyId, headId, vars = {}) { const B = load(bodyId), H = load(headId), S = H.meta.socket || { x: 200, y: 400 }, inner = H.svg.slice(H.svg.indexOf('<style>'), H.svg.lastIndexOf('</svg>')), css = Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');
  const out = B.svg.replace(/(<g id="neckAnchor"[^>]*>)/, (_, g) => `${g}<g id="${headId}" transform="translate(${200 - S.x} ${400 - S.y})">${inner}</g>`); return css ? out.replace('<svg ', `<svg style="${css}" `) : out; }
if (process.argv[1]?.endsWith('mount-head.mjs')) { const [b, h, out, ...v] = process.argv.slice(2); writeFileSync(out, mountHead(b, h, Object.fromEntries(v.map(x => x.split('='))))); console.log(out); }
