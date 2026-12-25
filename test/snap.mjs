// quick looks at the built site: node test/snap.mjs <out prefix> <seconds> WxH ...
import { chromium } from 'playwright';
const [pre, secs, ...sizes] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=metal', '--mute-audio'] });
for (const s of sizes) { const [w, h] = s.split('x').map(Number), c = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', timezoneId: process.env.TZID || 'Europe/Berlin' }), p = await c.newPage(); p.on('pageerror', (e) => console.log(s, 'ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(s, m.text())); await p.goto('http://localhost:5959/'); await p.waitForTimeout(secs * 1000); await p.screenshot({ path: `${pre}-${w}.jpg`, type: 'jpeg', quality: 80 }); await c.close(); }
await b.close();
