// node tools/validate-moods.mjs   checks engine/moods.js: one main light per mood, light and shade far enough apart, known names, sane numbers
import { nodeMoods } from './lib/moods.mjs';
const bad = [], M = nodeMoods(), THEMES = ['day', 'sunset', 'night', 'dramaticDark'], BITS = ['embers', 'dust', 'glitter', 'sparks'], KEYS = ['title', 'use', 'theme', 'sky', 'fog', 'shade', 'key', 'keyOn', 'lit', 'dim', 'rim', 'hero', 'air', 'bloom', 'grade', 'glow'], hex = /^#[0-9A-Fa-f]{6}$/;
const lum = c => c[0] * .3 + c[1] * .59 + c[2] * .11, num3 = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
for (const [id, m] of Object.entries(M)) {
  const say = s => bad.push(`${id}: ${s}`), range = (name, v, a, b) => { if (v !== undefined && !(v >= a && v <= b)) say(`${name} = ${v}, expected ${a} to ${b}`); };
  if (!/^[a-z-]+$/.test(id) || !m.title || !m.use) say('id, title or use missing'); for (const k of Object.keys(m)) if (!KEYS.includes(k)) say(`unknown field ${k}`);
  if (!THEMES.includes(m.theme)) say(`unknown theme ${m.theme}`); for (const c of [m.sky?.top, m.sky?.middle, m.sky?.horizon, m.fog?.color, m.shade]) if (!hex.test(c)) say(`colour ${c}`);
  if (!num3(m.key)) say('key needs three numbers'); if (!num3(m.dim)) say('dim needs three numbers'); if (!num3(m.rim?.color) || !num3(m.rim?.dir)) say('rim needs colour and dir'); range('rim.add', m.rim?.add, 0, .3);
  const sun = m.keyOn !== false; if (sun === !!m.hero) say(sun ? 'two main lights: set keyOn false or remove hero' : 'no main light: keyOn is false and there is no hero');
  const main = m.hero ? m.hero.color : m.lit || [1, 1, 1]; if (m.hero) { if (!num3(m.hero.at) || !num3(m.hero.color) || !num3(m.hero.edge)) say('hero needs at, color, edge'); range('hero.reach', m.hero.reach, 1, 15); range('hero.vis', m.hero.vis, 0, 3); range('hero.flicker', m.hero.flicker, 0, 1); } else if (!m.lit) say('lit missing');
  if (lum(main) * (m.hero ? 1.7 : 1) < lum(m.dim) * 1.15) say('the main light is hardly brighter than the rest'); if (lum(m.rim.color) < .5) say('edge light too dark'); if (m.air?.beams && !sun) say('beams need the sun or moon (keyOn)');
  range('air.beams', m.air?.beams, 0, 1); range('air.mist', m.air?.mist, 0, 1); range('bloom', m.bloom, 0, 1.5); range('contrast', m.grade?.contrast, 0, .5); range('corners', m.grade?.corners, 0, .8); for (const [k, n] of m.air?.bits || []) { if (!BITS.includes(k)) say(`unknown bits ${k}`); range(k, n, 1, 600); }
}
console.log(bad.length ? bad.join('\n') + `\n${bad.length} problems` : `ok: ${Object.keys(M).length} light moods have one main light each`); process.exit(bad.length ? 1 : 0);
