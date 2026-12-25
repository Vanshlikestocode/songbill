// Runs clips through the real worker and posts the numbers to the local test server.
const q = new URLSearchParams(location.search), w = new Worker('build/ear.worker.js', { type: 'module' }), log = (s) => (document.body.append(s, document.createElement('br')));
const once = (type) => new Promise((ok, no) => { const f = ({ data }) => { if (data.type === type) { w.removeEventListener('message', f); ok(data); } else if (data.type === 'error') no(new Error(data.message)); }; w.addEventListener('message', f); });
try {
  const t0 = performance.now(); w.postMessage({ type: 'open', base: new URL('.', location.href).href, threads: +q.get('threads') || 4 }); const r = await once('ready'); log(`ready ${Math.round(performance.now() - t0)} ms, threads ${r.threads}`);
  const all = new Float32Array(await (await fetch('bench/clips.f32')).arrayBuffer()), N = Math.min(+q.get('n') || 1e9, all.length / 96000), out = [], ms = [];
  for (let i = 0; i < N; i++) { w.postMessage({ type: 'hear', id: i, audio: all.slice(i * 96000, (i + 1) * 96000) }); const h = await once('heard'); out.push([h.ix, h.sc]); ms.push(h.ms); }
  const s = ms.slice(1).sort((a, b) => a - b), sum = { ua: navigator.userAgent, threads: r.threads, n: N, median: s[s.length >> 1], p95: s[Math.floor(s.length * 0.95)], max: s.at(-1) }; log(JSON.stringify(sum));
  await fetch('/report', { method: 'POST', body: JSON.stringify({ ...sum, out }) }); document.title = 'done';
} catch (e) { log('ERR ' + e.message); await fetch('/report', { method: 'POST', body: JSON.stringify({ ua: navigator.userAgent, error: e.message }) }); document.title = 'failed'; }
