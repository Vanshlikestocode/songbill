// records the screen while a bird sings to a file, and saves the beak log. node test/delight.mjs "query" outname
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const [q, out] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=metal', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: 'review/tmp', size: { width: 1280, height: 720 } } }), p = await c.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto('http://localhost:5959/lab.html?' + q); await p.waitForFunction('window.lab&&lab.ready', null, { timeout: 30000 }); await p.waitForFunction('lab.go', null, { timeout: 20000 }); const pre = Date.now(); await p.evaluate('lab.go()'); await p.waitForFunction('lab.done', null, { timeout: 60000 });
const log = await p.evaluate('lab.log'); await writeFile(`review/${out}.json`, JSON.stringify(log)); const f = log.map((l) => l[2]).slice(60).sort((a, b) => a - b); console.log('frames', f.length, 'median ms', f[f.length >> 1] * 1000, 'p95', f[Math.floor(f.length * 0.95)] * 1000);
await c.close(); await p.video().saveAs(`review/${out}.webm`); await b.close();
