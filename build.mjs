// node build.mjs            the site, into dist/ (ready to host)
// node build.mjs src/lab.js the dev pages, into public/build only
import { build } from 'esbuild';
import { cp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
await rm('public/build', { recursive: true, force: true }); const only = process.argv.slice(2);
await build({ entryPoints: ['src/main.js', 'src/ear.worker.js', 'src/mic.worklet.js', ...only], outdir: 'public/build', bundle: true, format: 'esm', minify: true, target: ['safari17', 'chrome113'], logLevel: 'warning' });
await rm('dist', { recursive: true, force: true }); const skip = /\/(bench|model|lab\.html|bench\.html|safari\.html|ort\/.*\.wasm|build\/(lab|bench)\.js|sw\.js|\.DS_Store)$/;
await cp('public', 'dist', { recursive: true, filter: (f) => !skip.test('/' + f) });
const files = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => (f.parentPath + '/' + f.name).slice(5)).filter((f) => !f.startsWith('ear/') && f !== 'share.jpg').sort(), h = createHash('sha1');
for (const f of files) h.update(f).update(await readFile('dist/' + f)); h.update(await readFile('src/sw.js'));
const { outputDirectory, ...host } = JSON.parse(await readFile('vercel.json', 'utf8')); await writeFile('dist/vercel.json', JSON.stringify(host)); // so dist can be uploaded by itself; not in FILES, because the host does not serve it
await writeFile('dist/sw.js', `const VERSION='${h.digest('hex').slice(0, 10)}',FILES=${JSON.stringify(['./', ...files])};\n` + await readFile('src/sw.js', 'utf8'));
