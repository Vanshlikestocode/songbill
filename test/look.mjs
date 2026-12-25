// screenshots of the lab stage: node test/look.mjs out.jpg "query" [w h]
import { chromium } from 'playwright';
const [out, q = '', w = 1280, h = 720] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=metal', '--mute-audio'] }), p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text())); await p.goto('http://localhost:5959/lab.html?' + q); await p.waitForFunction('window.lab&&lab.ready', null, { timeout: 30000 }); await p.screenshot({ path: out, type: 'jpeg', quality: 85 }); await b.close();
