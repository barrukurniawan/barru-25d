// node render.mjs <film dir> stills 0,1.5,3     -> <film>/build/stills/t_*.jpg + sheet.jpg
// node render.mjs <film dir> gate               -> <film>/build/gate.json, numbers for tools/gate-2d.mjs (drawn films) or tools/gate-3d.mjs (films with World3)
// node render.mjs <film dir> video [workers]    -> <film>/build/video.mp4 (silent, 24 fps)
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'; import { createRequire } from 'node:module'; import { spawn, spawnSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), { chromium } = createRequire(path.join(here, '../node_modules/'))('playwright');
const [film, mode, arg] = process.argv.slice(2), dir = path.resolve(film), out = path.join(dir, 'build'); mkdirSync(path.join(out, 'stills'), { recursive: true });
const cap = path.join(out, 'captions.json'), chunks = existsSync(cap) ? JSON.parse(readFileSync(cap, 'utf8')) : [], FPS = 24;
// films that use World3 also get the 3D asset pack (src/*.ts), bundled fresh on every run
const pack = /\bWorld3\b/.test(readFileSync(path.join(dir, 'film.js'), 'utf8')) ? await (await import('../tools/lib/pack3d.mjs')).browserPack() : null;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : 'default'), '--ignore-gpu-blocklist', '--enable-gpu-rasterization'] });
async function open() {
  const p = await browser.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', e => console.error('PAGE ERROR', e.stack)); p.on('console', m => m.type() === 'error' && console.error('CONSOLE', m.text()));
  await p.goto(pathToFileURL(path.join(here, 'page.html')).href); for (const f of ['three.js', 'ink.js', 'stage.js', 'cast.js', 'folk2d.js', 'cat2d.js', 'bodies.js', 'multiplane.js', 'ink3d.js', 'sockets3d.js', 'parts3d.js', 'cast3d.js', 'people3d.js', 'build3d.js', 'toons3d.js', 'motion.js', 'motions-man.js', 'motions-bear.js', 'crowd3d.js', 'west3d.js', 'props3d.js', 'screens2d.js', 'noir3d.js']) await p.addScriptTag({ path: path.join(here, f) }); if (pack) { await p.addScriptTag({ content: pack }); for (const f of ['world3d.js', 'moods.js', 'light3d.js', 'places3d.js', ...(mode === 'gate' ? ['gate3d.js'] : [])]) await p.addScriptTag({ path: path.join(here, f) }); } await p.addScriptTag({ path: path.join(dir, 'film.js') });
  // SVG templates named in the film's ASSETS list
  const need = await p.evaluate(() => typeof ASSETS === 'undefined' ? [] : ASSETS), reg = need.length ? JSON.parse(readFileSync(path.join(here, '../registry.json'), 'utf8')).assets : [], lib = {}; for (const id of need) { const a = reg.find(a => a.id === id); if (!a) throw Error(`ASSETS: "${id}" is not in registry.json`); lib[id] = { svg: readFileSync(path.join(here, '..', a.svg), 'utf8'), meta: JSON.parse(readFileSync(path.join(here, '..', a.meta), 'utf8')) }; } await p.evaluate(l => { window.LIB = l; }, lib);
  const dur = await p.evaluate(async c => { window.CHUNKS = c; for (const f of (window.FONTS || [])) await document.fonts.load(f).catch(() => {}); Stage.init(); await build(); return DURATION; }, chunks); return { p, dur };
}
const grab = (p, t, q) => p.evaluate(([t, q]) => { drawFrame(t); return document.getElementById('c').toDataURL('image/jpeg', q).split(',')[1]; }, [t, q]);
if (mode === 'stills') {
  const code = readFileSync(path.join(dir, 'film.js'), 'utf8'); if (code.includes('World3') && !code.includes('World3.mood')) console.log('note: no main light chosen. Every scene should call World3.mood(name, { at }), see "Light" in SKILL.md');
  const { p } = await open(), ts = arg.split(','), fs = []; for (const t of ts) { const f = path.join(out, 'stills', `t_${t}.jpg`); writeFileSync(f, Buffer.from(await grab(p, +t, .92), 'base64')); fs.push(f); }
  if (fs.length > 1) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...fs.flatMap(f => ['-i', f]), '-filter_complex', fs.map((_, i) => `[${i}]scale=400:-1[s${i}]`).join(';') + ';' + fs.map((_, i) => `[s${i}]`).join('') + `hstack=${fs.length}`, path.join(out, 'stills/sheet.jpg')], { stdio: 'inherit' });
} else if (mode === 'gate' && pack) {                                                        // 3D film: engine/gate3d.js looks at the posed bodies and the finished pictures
  const N = 3, parts = await Promise.all(Array.from({ length: N }, async (_, w) => { const { p, dur } = await open(); return p.evaluate(([w, N, dur]) => { const fr = World3.frame.bind(World3); World3.frame = (t, cam, o) => fr(t, cam, { ...o, samples: 1 }); const rows = [], T = Gate3.moments(dur); for (let i = w; i < T.length; i += N) { drawFrame(T[i][0]); rows.push(Gate3.look(...T[i])); } return { rows, signs: Gate3.signs(), bodies: Gate3.bodies(), say: Gate3.promises(), loose: typeof GATE === 'undefined' ? [] : GATE.loose || [], dark: typeof GATE === 'undefined' ? {} : GATE.dark || {}, words: (window.CHUNKS || []).map(c => c.text) }; }, [w, N, dur]); }));
  writeFileSync(path.join(out, 'gate.json'), JSON.stringify({ ...parts[0], rows: parts.flatMap(p => p.rows).sort((a, b) => a.t - b.t) }));
} else if (mode === 'gate') {                                                                // numbers only: gate(t) of the film for every frame, for tools/gate-2d.mjs
  const N = 3, parts = await Promise.all(Array.from({ length: N }, async (_, w) => { const { p, dur } = await open(); return p.evaluate(([w, N, n, F]) => { if (typeof gate !== 'function') return null; const fr = Stage.frame.bind(Stage); Stage.frame = (t, cam, blur) => fr(t, cam, blur, 1); const rows = []; for (let i = w; i < n; i += N) { drawFrame(i / F); rows.push([i, gate(i / F)]); } return { rows, dress: typeof CLOTHES === 'function' ? CLOTHES().map(([a, c]) => [a, c.filter(q => Folk.near(q, HERO_COLOUR))]) : [] }; }, [w, N, Math.round(dur * FPS), FPS]); }));
  if (!parts[0]) { console.error('this film has no function gate(t): see examples/kucing-pasar/film.js'); process.exitCode = 1; } else writeFileSync(path.join(out, 'gate.json'), JSON.stringify({ rows: parts.flatMap(p => p.rows).sort((a, b) => a[0] - b[0]).map(r => r[1]), dress: parts[0].dress }));
} else {
  const N = Number(arg || 3), tmp = path.join(out, 'parts'); rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true }); let done = 0;
  await Promise.all(Array.from({ length: N }, async (_, w) => {
    const { p, dur } = await open(), n = Math.round(dur * FPS), per = Math.ceil(n / N);
    const ff = spawn('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-color_range', 'tv', path.join(tmp, `p${w}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = w * per; i < Math.min(n, (w + 1) * per); i++) { if (!ff.stdin.write(Buffer.from(await grab(p, i / FPS, .97), 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); if (++done % 48 === 0) console.log(`${done}/${n}`); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  writeFileSync(path.join(tmp, 'list.txt'), Array.from({ length: N }, (_, w) => `file 'p${w}.mp4'`).join('\n')); const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', path.join(out, 'video.mp4')], { stdio: 'inherit' }); console.log(r.status === 0 ? 'built build/video.mp4' : 'concat failed');
}
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 4000))]); process.exit(process.exitCode || 0);   // Chrome sometimes never answers the close; everything is written by now, leaving ends it
