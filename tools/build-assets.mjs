// node tools/build-assets.mjs [id ...]   -> assets/<category>/<id>.svg + <id>.json, then registry.json
import { readdirSync, writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { Asset } from './lib/ink-svg.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), only = process.argv.slice(2);   // --registry: only rebuild registry.json
const files = readdirSync(path.join(here, 'archetypes')).filter(f => f.endsWith('.mjs')).sort();
for (const f of files) {
  const list = (await import(pathToFileURL(path.join(here, 'archetypes', f)).href)).default;
  for (const m of [list].flat()) {
    if (only.length && !only.includes(m.id)) continue;
    const A = new Asset(m.id, m.viewBox, m.palette), parts = m.draw(A), dir = path.join(root, 'assets', m.category); mkdirSync(dir, { recursive: true });
    const { draw, palette, socket, neckAnchor, headScale, zIndex, headRotation, id, category, title, viewBox, ground, ...rest } = m, used = Object.fromEntries(Object.entries(palette).filter(([k]) => A.used.has(k)).map(([k, [base, shadow]]) => [k, { base, shadow }]));
    const meta = { id, category, title, ...rest, svg: `${id}.svg`, viewBox, unitsPerMeter: 700, ground: { y: ground }, ...(socket ? { socket } : {}), ...(neckAnchor ? { neckAnchor, headScale, zIndex, ...(headRotation ? { headRotation } : {}) } : {}), layers: Object.entries(A.layers).map(([id, l]) => ({ id, ...l })).sort((a, b) => a.z - b.z), joints: A.joints, ...(A.hands ? { hands: A.hands } : {}), palette: used };
    const svg = A.svg(title, parts); writeFileSync(path.join(dir, `${id}.svg`), svg);
    writeFileSync(path.join(dir, `${id}.json`), JSON.stringify(meta, null, 1).replace(/\{\s*("(?:x|base|z)":[^{}[\]]*?)\s*\}/g, (_, s) => `{ ${s.replace(/\s+/g, ' ')} }`).replace(/\[\s*([^{}[\]]*?)\s*\]/g, (_, s) => `[${s.replace(/\s+/g, ' ')}]`) + '\n'); console.log(id, (svg.length / 1024).toFixed(0) + ' KB');
  }
}
// registry.json: one line per asset, rebuilt from the metadata files, so a hand-drawn SVG + JSON pair is picked up too
const cats = ['humans', 'animals', 'living-objects', 'heads', 'props'], assets = [];
for (const c of cats) for (const f of readdirSync(path.join(root, 'assets', c)).filter(f => f.endsWith('.json')).sort()) { const m = JSON.parse(readFileSync(path.join(root, 'assets', c, f), 'utf8')); assets.push({ id: m.id, category: c, ...(m.family ? { family: m.family } : {}), title: m.title, view: m.view, ...(m.frontView ? { frontView: m.frontView } : {}), ...(m.shape ? { shape: m.shape } : {}), use: m.use, ...(m.tags ? { tags: m.tags } : {}), svg: `assets/${c}/${m.svg}`, meta: `assets/${c}/${f}`, ...(m.neckAnchor ? { neckAnchor: m.neckAnchor, headScale: m.headScale, zIndex: m.zIndex, fitHeads: m.fitHeads.map(h => 'head-' + h) } : {}), slots: Object.keys(m.palette), optional: m.layers.filter(l => l.optional).map(l => l.id) }); }
const J = o => '{ ' + Object.entries(o).map(([k, v]) => `"${k}": ${JSON.stringify(v).replace(/,"/g, ', "').replace(/":/g, '": ')}`).join(', ') + ' }';
writeFileSync(path.join(root, 'registry.json'), `{\n"version": "1.0.0",\n"styleRules": "style-rules.json",\n"howToChoose": ["1. shape first: pick the silhouette that says who the character is", "2. then use/tags", "3. two characters in one shot must not share the same shape", "4. nothing fits: copy assets/_template"],\n"families": { "organic-props": ["organic-tree", "organic-bush", "organic-plant"] },\n"assets": [\n${assets.map(J).join(',\n')}\n]\n}\n`); console.log('registry.json', assets.length, 'assets');
