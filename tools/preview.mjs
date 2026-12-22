// node tools/preview.mjs out.png <height px> file.svg ...   one row of SVGs on a neutral ground
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(path.join(path.dirname(fileURLToPath(import.meta.url)), '../node_modules/'))('playwright'), [out, h, ...f] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<body style="margin:0;background:#C9BFD6;display:inline-flex;gap:8px;align-items:end">` + f.map(x => `<img height="${h}" src="data:image/svg+xml;base64,${readFileSync(x).toString('base64')}">`).join('')); await p.waitForTimeout(150); await (await p.$('body')).screenshot({ path: out }); await b.close();
