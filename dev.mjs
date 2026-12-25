// Local static server for public/, plus POST /report so a browser test can hand back its numbers.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
process.chdir(new URL('.', import.meta.url).pathname);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json' };
const HOST = JSON.parse(await readFile('vercel.json', 'utf8')).headers.filter((h) => h.source === '/(.*)').flatMap((h) => h.headers.map((x) => [x.key, x.value])); // the same headers as the real host
const port = Number(process.env.PORT) || 5959;
http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (req.method === 'POST' && path === '/report') { let b = ''; for await (const c of req) b += c; await writeFile('review/report.json', b); return res.end('ok'); }
  try { const body = await readFile(join(process.env.ROOT || 'public', path.endsWith('/') ? path + 'index.html' : path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || (path.endsWith('/') ? TYPES['.html'] : 'application/octet-stream'), 'cache-control': 'no-store', ...Object.fromEntries(HOST) }); res.end(body); } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
