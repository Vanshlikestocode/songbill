// one hour of the full chain in Chrome, memory of all its processes every minute. node test/soak.mjs "url path" minutes out
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';
const [url, min, out] = process.argv.slice(2), s = await chromium.launchServer({ args: ['--use-angle=metal', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), b = await chromium.connect(s.wsEndpoint()), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const root = s.process().pid, rss = () => { const t = execSync('ps -Ao pid=,ppid=,rss=').toString().trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number)), k = new Set([root]); for (let i = 0; i < 4; i++) for (const [a, q] of t) if (k.has(q)) k.add(a); return Math.round(t.filter(([a]) => k.has(a)).reduce((n, l) => n + l[2], 0) / 1024); };
let crash = 0; p.on('crash', () => crash++); p.on('pageerror', (e) => appendFileSync(out, JSON.stringify({ err: e.message }) + '\n')); writeFileSync(out, ''); await p.goto('http://localhost:5959/' + url); await p.waitForFunction('window.lab&&lab.soak&&lab.soak.back>0', null, { timeout: 60000 });
for (let m = 0; m <= +min; m++) { const r = await p.evaluate(async () => { const s = lab.soak, q = [...s.ms].sort((a, b) => a - b); return { sent: s.sent, back: s.back, skipped: s.skipped, med: Math.round(q[q.length >> 1]), p95: Math.round(q[Math.floor(q.length * 0.95)]), err: s.err.length, geo: lab.st.r.info.memory }; }); appendFileSync(out, JSON.stringify({ m, rss: rss(), crash, ...r }) + '\n'); await new Promise((r) => setTimeout(r, 60000)); }
await b.close(); await s.close();
