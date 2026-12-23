// Did a change to engine/, src/ or assets/ damage the films we already have?
//   npm run compare                              all films, against the newest tag
//   npm run compare -- light interior            only these films
//   npm run compare -- --with a1877d3 light      against another tag or commit
// Takes the old version out of git, draws the same seconds with the old and with the present files, and compares every pixel.
// The first run against a version takes longer; its pictures are kept in node_modules/.cache/barru-compare. Nothing in the repository changes.
import { spawn, spawnSync } from 'node:child_process'; import { existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, copyFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Seconds that show the most different things of each film. A new example film belongs here too. */
const FILMS = {
  'jebakan-garasi': [.5, 2, 4.4, 6.2, 9.5, 11, 13, 15.5, 18.5, 20.2],
  'noir-check': [.6, 1.6, 2.9, 4, 5.2, 7.3, 10, 12, 14],
  'west-check': [1.5, 4, 5.75, 7.5, 9.8, 11, 12, 12.7, 15],
  'crowd-vehicles': [1, 4, 7, 10, 13, 16], 'anak-koboi': [.9, 2.875, 5.5, 11.4, 18.6, 24.6667, 26.75, 31], vfx: [1.8, 3.75, 7.2, 9.45, 13.2, 15.9], interior: [1, 4, 8], environment: [1, 5, 103], buildings: [1, 5], light: [1, 5], motions: [1, 6], 'toons-3d': [1, 6], 'gents-3d': [1, 4],
  'grizzly-attack-3d': [1, 8], 'grizzly-attack': [1, 6], 'turnaround-3d': [1, 2], 'heads-3d': [.5, 2], 'kucing-pasar': [.3, 2.3, 3.8, 5.1, 8.6], 'surat-terakhir': [.5, 2], 'body-templates': [.5, 2], 'body-side': [1], 'cast-sheet': [0, 1, 2], 'cast-sheet-2d': [.5, 1.5, 2.5, 9.5, 10.5], starter: [1, 4],
};
/** A pixel counts as changed above STEP of 255; rounding on the graphics card stays below it. Up to FEW such pixels of two million are nobody's business. */
const STEP = 12, FEW = 40, WORKERS = 3, W = 1080, H = 1920;

const args = process.argv.slice(2), at = args.indexOf('--with'), wanted = at >= 0 ? args.splice(at, 2)[1] : null, git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
const ref = wanted || git('describe', '--tags', '--abbrev=0').stdout.trim() || 'HEAD', commit = git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`).stdout.trim();
if (!commit) { console.error(`"${ref}" is not a tag or commit of this repository`); process.exit(2); }
const unknown = args.filter(a => !FILMS[a]); if (unknown.length) { console.error(`not in the list: ${unknown.join(', ')}. Films: ${Object.keys(FILMS).join(' ')}`); process.exit(2); }

const cache = path.join(root, 'node_modules/.cache/barru-compare'), old = path.join(cache, commit.slice(0, 10)), marks = path.join(cache, 'changed'), ready = path.join(old, '.ready');
if (!existsSync(ready)) {
  rmSync(old, { recursive: true, force: true }); mkdirSync(old, { recursive: true }); const tar = path.join(cache, 'old.tar');
  for (const [cmd, ...a] of [['git', 'archive', '-o', tar, commit, '--', '.', ':(exclude)examples/*/proof.mp4', ':(exclude)assets/*.jpg', ':(exclude)assets/*.png'], ['tar', '-xf', tar, '-C', old]]) { const r = spawnSync(cmd, a, { cwd: root, encoding: 'utf8' }); if (r.status) { console.error(r.stderr); process.exit(2); } }
  rmSync(tar); symlinkSync(path.join(root, 'node_modules'), path.join(old, 'node_modules')); copyFileSync(path.join(root, 'engine/three.js'), path.join(old, 'engine/three.js')); mkdirSync(ready);
}
rmSync(marks, { recursive: true, force: true }); mkdirSync(marks, { recursive: true });

const still = (base, film, t) => path.join(base, 'examples', film, 'build/stills', `t_${t}.jpg`);
const draw = (base, film, times) => new Promise(done => { let said = ''; const p = spawn('node', ['engine/render.mjs', `examples/${film}`, 'stills', times.join(',')], { cwd: base }); for (const s of [p.stdout, p.stderr]) s.on('data', d => { said += d; }); let seen = 0; const look = setInterval(() => { if (/PAGE ERROR/.test(said) || !times.every(t => existsSync(still(base, film, t)))) seen = 0; else if (++seen > 8) p.kill(); }, 1000);   // older versions sometimes hang after the last picture
  p.on('close', code => { clearInterval(look); done(code || /PAGE ERROR/.test(said) ? said.trim().slice(0, 400) || `exit ${code}` : ''); }); });
const pixels = file => spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: W * H * 3 + 1024 }).stdout;
function difference(a, b) {
  const A = pixels(a), B = pixels(b); if (A.length !== W * H * 3 || B.length !== A.length) return null; let count = 0, most = 0;
  for (let i = 0; i < A.length; i += 3) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d > most) most = d; if (d > STEP) count++; }
  return { count, most };
}

const result = { same: 0, changed: 0, failed: 0, fresh: [] };
async function check(film) {
  const times = FILMS[film]; if (!existsSync(path.join(old, 'examples', film, 'film.js'))) { result.fresh.push(film); return; }
  if (!existsSync(path.join(root, 'examples', film, 'film.js'))) { result.failed++; console.log(`MISSING  ${film}: the film is gone`); return; }
  const missing = times.filter(t => !existsSync(still(old, film, t))); for (const t of times) rmSync(still(root, film, t), { force: true });
  for (const [side, trouble] of [['old', missing.length ? await draw(old, film, missing) : ''], ['present', await draw(root, film, times)]]) if (trouble) { result.failed++; console.log(`ERROR    ${film} (${side} version): ${trouble}`); return; }
  for (const t of times) {
    const a = still(old, film, t), b = still(root, film, t), d = existsSync(a) && existsSync(b) ? difference(a, b) : null; if (!d) { result.failed++; console.log(`ERROR    ${film} ${t} s: no picture`); continue; }
    if (d.count <= FEW) { result.same++; console.log(`same     ${film} ${t} s`); continue; }
    const file = path.join(marks, `${film}_${t}.jpg`); result.changed++; console.log(`CHANGED  ${film} ${t} s: ${(d.count / (W * H) * 100).toFixed(2)}% of the picture, strongest ${d.most} of 255`);
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', a, '-i', b, '-filter_complex', '[0]split[a][c];[1]split[b][d];[c][d]blend=all_mode=difference,format=gray,lutyuv=y=val*4,format=yuvj420p[e];[a][b][e]hstack=3,scale=1620:-1', '-frames:v', '1', file]);
  }
}
console.log(`comparing with ${ref} (${commit.slice(0, 7)})`); const queue = args.length ? [...args] : Object.keys(FILMS);
await Promise.all(Array.from({ length: WORKERS }, async () => { for (let film; (film = queue.shift());) await check(film); }));
if (result.fresh.length) console.log(`new, nothing to compare: ${result.fresh.join(', ')}`);
if (!args.length) { const forgotten = readdirSync(path.join(root, 'examples')).filter(f => existsSync(path.join(root, 'examples', f, 'film.js')) && !FILMS[f]); if (forgotten.length) console.log(`not in the list of tools/compare-films.mjs: ${forgotten.join(', ')}`); }
if (result.changed) console.log(`look at old | present | difference in ${path.relative(root, marks)}: wanted or damage?`);
console.log(`${result.changed || result.failed ? 'NOT the same' : 'ok'}: ${result.same} pictures the same, ${result.changed} changed, ${result.failed} failed`); process.exit(result.changed || result.failed ? 1 : 0);
