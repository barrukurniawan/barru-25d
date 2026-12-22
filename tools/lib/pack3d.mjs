// Bundles src/ (TypeScript, three.js assets) with esbuild: once for the browser, once for Node.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

async function loadEsbuild() {
  try {
    return await import('esbuild');
  } catch {
    throw Error('esbuild is missing: run setup.sh (or npm install) once in the skill folder');
  }
}

/** Browser script: everything src/index.ts exports, as window.Pack3. It uses the THREE that engine/three.js already loaded. */
export async function browserPack() {
  const esbuild = await loadEsbuild();
  const useGlobalThree = {
    name: 'global-three',
    setup(build) {
      build.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'global-three' }));
      build.onLoad({ filter: /.*/, namespace: 'global-three' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
    },
  };
  const result = await esbuild.build({
    entryPoints: [path.join(root, 'src/index.ts')],
    bundle: true,
    format: 'iife',
    globalName: 'Pack3',
    target: 'es2022',
    write: false,
    logLevel: 'error',
    plugins: [useGlobalThree],
  });
  return `${result.outputFiles[0].text}\nwindow.Pack3 = Pack3;`;
}

/** The same module inside Node, for the registry and the validator. No browser needed: assets never touch the DOM. */
export async function nodePack() {
  const esbuild = await loadEsbuild();
  const folder = path.join(root, 'node_modules/.cache/barru-25d');
  mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `pack3-${process.pid}.mjs`);
  await esbuild.build({
    entryPoints: [path.join(root, 'src/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    outfile: file,
    external: ['three'],
    logLevel: 'error',
  });
  const pack = await import(pathToFileURL(file).href);
  const { rmSync } = await import('node:fs');
  rmSync(file, { force: true });
  return pack;
}

/** One line of registry.json: where the factory lives plus everything that was measured on the finished asset. */
export function registryEntry({ file, factory }, asset) {
  return { ...asset.meta, animated: Boolean(asset.update), file, factory };
}
