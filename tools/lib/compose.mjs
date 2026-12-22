// compose.mjs - body + head + colours + props -> one SVG string. Never edits the drawing itself, only colours, transforms and visibility.
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const registry = () => JSON.parse(readFileSync(path.join(root, 'registry.json'), 'utf8'));
let REG; export function load(id) { REG ??= Object.fromEntries(registry().assets.map(a => [a.id, a])); const a = REG[id]; if (!a) throw Error(`"${id}" is not in registry.json`); return { meta: JSON.parse(readFileSync(path.join(root, a.meta), 'utf8')), svg: readFileSync(path.join(root, a.svg), 'utf8') }; }
const mul = (a, b) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * parseInt(b.slice(i, i + 2), 16) / 255).toString(16).padStart(2, '0')).join('');
export const tones = v => { const [b, s] = Array.isArray(v) ? v : typeof v === 'object' ? [v.base, v.shadow] : [v]; return { base: b, shadow: s || mul(b, '#9C7FA8') }; };
const inner = s => s.slice(s.indexOf('</style>') + 8, s.lastIndexOf('</svg>')).trim();
const setTag = (s, id, fn) => { const re = new RegExp(`<g id="${id.replace(/[.]/g, '\\.')}"[^>]*>`); if (!re.test(s)) throw Error(`no group "${id}"`); return s.replace(re, fn); };
const css = (pre, meta, pal = {}) => Object.entries(meta.palette).map(([k, v]) => { const t = tones(pal[k] ?? v); return `.${pre}${k}{fill:${t.base}}.${pre}${k}-sh{fill:${t.shadow}}`; }).join('');
const prefix = (s, pre) => s.replace(/ id="/g, ` id="${pre}`).replace(/url\(#/g, `url(#${pre}`).replace(/class="(?!ink"|rim")/g, `class="${pre}`);
function dress(a, o, pre) { let s = inner(a.svg); const show = id => { s = setTag(s, id, t => t.replace(' display="none"', '')); }, hide = id => { s = setTag(s, id, t => t.includes('display=') ? t : t.replace('>', ' display="none">')); };
  for (const id of o.show || []) show(id); for (const id of o.hide || []) hide(id);
  for (const [k, v] of Object.entries((typeof o.pose === 'string' ? a.meta.poses[o.pose] : o.pose) || {})) { const j = a.meta.joints[k]; if (!j) throw Error(`${a.meta.id}: no joint "${k}"`); const q = typeof v === 'number' ? { r: v } : v; s = setTag(s, k, t => t.replace(/ style="[^"]*"/, '').replace('>', ` transform="translate(${j.x + (q.x || 0)} ${j.y + (q.y || 0)}) rotate(${q.r || 0}) scale(${q.s || 1}) translate(${-j.x} ${-j.y})">`)); }
  for (const [side, pose] of Object.entries(o.hands || {})) { const g = a.meta.hands[side].group; for (const p of ['relaxed', 'grip', 'open']) (p === pose ? show : hide)(`${g}.${p}`); }
  if (o.mouth) for (const id of a.svg.matchAll(/<g id="(mouth\.\w+)"/g)) (id[1] === `mouth.${o.mouth}` ? show : hide)(id[1]);
  return { s, css: css(pre, a.meta, o.palette) }; }
// o = { body, head, palette, headPalette, show, hide, pose, hands, mouth, headShow, headPose, headRotation, props:[{ id, hand, angle, scale, palette }], pre }
export function compose(o) {
  const pre = o.pre || 'a', B = load(o.body), M = B.meta, show = [...(o.show || [])]; if (o.cloak) show.push(...M.layers.filter(l => /^(backCloak|frontAccessories)$/.test(l.id)).map(l => l.id));
  const hands = { ...(o.hands || {}) }; for (const p of o.props || []) hands[p.hand] ??= 'grip'; const b = dress(B, { ...o, show, hands }, pre + 'b-'); let s = b.s, C = b.css, slots = M.palette;
  (o.props || []).forEach((p, i) => { const R = load(p.id), d = dress(R, p, `${pre}p${i}-`), h = M.hands[p.hand], S = R.meta.socket, k = p.scale || 1; C += d.css; s = setTag(s, `${h.group}.grip`, t => `<g transform="translate(${h.grip.x} ${h.grip.y}) rotate(${p.angle || 0}) scale(${k}) translate(${-S.x} ${-S.y})">${prefix(d.s, '\u0001' + i + '-')}</g>` + t); });
  let out = prefix(s, pre + 'b-').replace(/(id="|url\(#|class=")[\w-]*\u0001(\d+)-/g, (_, a, i) => `${a}${pre}p${i}-`).replace(/class="[\w-]*b-(ink|rim)"/g, 'class="$1"');
  if (o.head) { const H = load(o.head), S = H.meta.socket || { x: 200, y: 400 }, pal = { ...Object.fromEntries(['skin', 'coat'].filter(k => slots[k] && H.meta.palette[k]).map(k => [k, o.palette?.[k] ?? slots[k]])), ...(o.headPalette || {}) }, d = dress(H, { ...o, palette: pal, show: o.headShow, hide: o.headHide, pose: o.headPose, hands: {} }, pre + 'h-'), A = M.neckAnchor, r = (o.headRotation || 0) + (A.neckAngle || 0); C += d.css;
    const g = `<g id="${pre}-head" transform="translate(${A.x} ${A.y}) rotate(${r}) scale(${M.headScale * (o.headSize || 1)}) translate(${-S.x} ${-S.y})">${prefix(d.s, pre + 'h-')}</g>\n`; out += g; }
  return { svg: out, css: C, meta: M };
}
export const wrap = (vb, css, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}"><style>.ink{fill:#141414}.rim{fill:var(--rim-light,none)}${css}</style>${bg ? `<path fill="${bg}" d="M${vb[0]} ${vb[1]}h${vb[2]}v${vb[3]}h${-vb[2]}z"/>` : ''}${body}</svg>`;
// several characters on one ground line, true relative size. list = [{ ...compose spec, scale }]
export function lineup(list, o = {}) { const gap = o.gap ?? 40, H = o.height ?? Math.max(1700, ...list.map(i => load(i.body).meta.ground.y + 100)); let x = gap, css = '', body = ''; list.forEach((it, i) => { const c = compose({ ...it, pre: 'c' + i }), k = it.scale || 1, vb = c.meta.viewBox; body += `<g transform="translate(${x + (it.dx || 0)} ${H - 60 - c.meta.ground.y * k}) scale(${k})">${c.svg}</g>`; css += c.css; x += vb[2] * k + gap + (it.dx || 0); }); return wrap([0, 0, Math.round(x), H], css, body, o.bg); }
