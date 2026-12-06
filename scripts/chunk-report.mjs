import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const dist = resolve(dirname(fileURLToPath(import.meta.url)), '../frontend/dist');
const manifest = JSON.parse(readFileSync(resolve(dist, '.vite/manifest.json'), 'utf8'));

const gzipKb = (file) => gzipSync(readFileSync(resolve(dist, file))).length / 1024;

/** Every chunk a page needs on first load: the entry and the named lazy chunk, plus all their static imports. */
function closure(startKeys) {
  const seen = new Set();
  const visit = (key) => {
    if (seen.has(key) || !manifest[key]) return;
    seen.add(key);
    (manifest[key].imports ?? []).forEach(visit);
  };
  startKeys.forEach(visit);
  return [...seen];
}

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
const keyOf = (name) => Object.keys(manifest).find((key) => key.endsWith(name));

/**
 * @param {string[]} extraLazyNames source file names of lazy chunks the route loads, for example LandingPortal.jsx
 * @returns {{files: Array<{file:string, gzipKb:number, kind:string}>, js:number, css:number}}
 */
export function firstLoad(extraLazyNames = []) {
  const keys = closure([entryKey, ...extraLazyNames.map(keyOf)]);
  const files = [];
  for (const key of keys) {
    const chunk = manifest[key];
    files.push({ file: chunk.file, gzipKb: gzipKb(chunk.file), kind: 'js' });
    for (const css of chunk.css ?? []) files.push({ file: css, gzipKb: gzipKb(css), kind: 'css' });
  }
  const sum = (kind) => files.filter((f) => f.kind === kind).reduce((total, f) => total + f.gzipKb, 0);
  return { files, js: sum('js'), css: sum('css') };
}

/** Gzipped size of one lazy chunk by source name. Includes the chunk's own static imports that are not shared with first load. */
export function lazySize(name, alreadyLoaded = new Set()) {
  const keys = closure([keyOf(name)]).filter((key) => !alreadyLoaded.has(manifest[key].file));
  return keys.map((key) => ({ file: manifest[key].file, gzipKb: gzipKb(manifest[key].file) }));
}

export const chunkFiles = () => Object.values(manifest).map((chunk) => chunk.file);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const landing = firstLoad(['src/portals/landing/LandingPortal.jsx']);
  console.log('Landing first load (gzipped):');
  for (const f of landing.files) console.log(`  ${f.kind.padEnd(3)} ${f.gzipKb.toFixed(1).padStart(7)} kB  ${f.file}`);
  console.log(`  JS total ${landing.js.toFixed(1)} kB, CSS total ${landing.css.toFixed(1)} kB`);
}
