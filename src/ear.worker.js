// The ear: runs the bird model on 3 seconds of 32 kHz sound at a time, off the main thread. Sound never leaves this worker.
import * as ort from 'onnxruntime-web/wasm';
let birds, place, base;
const CACHE = 'songbill-ear-1';

const STALL = 30e3, soon = (p) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('download stalled')), STALL); p.then(ok, no).finally(() => clearTimeout(t)); });
// packed files are kept in the browser's own cache, so the second visit works offline
async function bytes(name, tell) {
  const url = base + 'ear/' + name + '.bin', store = await self.caches?.open(CACHE).catch(() => null); let r = await store?.match(url);
  if (!r) {
    r = await soon(fetch(url)); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const total = +r.headers.get('content-length') || 0, out = [], rd = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await soon(rd.read()); if (done) break; out.push(value); n += value.length; tell?.(n, total); }
    if (total && !r.headers.get('content-encoding') && n !== total) throw new Error('download was cut short');
    const all = new Blob(out); await store?.put(url, new Response(all, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {}); r = new Response(all);
  }
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
// no spinning: threads sleep between windows, which halves the work and spares a tablet's battery
const open = (b) => ort.InferenceSession.create(b, { logSeverityLevel: 3, executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableCpuMemArena: true, extra: { session: { intra_op: { allow_spinning: '0' } } } });

self.onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'open') {
      base = m.base; ort.env.wasm.wasmPaths = base + 'ort/'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(m.threads || 4, navigator.hardwareConcurrency || 2) : 1;
      ort.env.wasm.wasmBinary = (await bytes('engine')).buffer;
      birds = await open(await bytes('birds', (n, total) => postMessage({ type: 'progress', n, total }))); postMessage({ type: 'ready', threads: ort.env.wasm.numThreads });
    } else if (m.type === 'place') {
      place ||= await open(await bytes('place')); const r = await place.run({ input: new ort.Tensor('float32', Float32Array.of(m.lat, m.lon, m.week), [1, 3]) }); postMessage({ type: 'place', scores: r.probabilities.data });
    } else if (m.type === 'hear') {
      const t = performance.now(), x = m.audio; for (let i = 0; i < x.length; i += 97) x[i] += 1e-9 * (i & 1 ? 1 : -1); // exact digital silence can upset the model
      const r = await birds.run({ input: new ort.Tensor('float32', x, [1, x.length]) }), p = r.predictions.data, ix = [], sc = [];
      for (let i = 0; i < p.length; i++) if (p[i] > 0.02) { ix.push(i); sc.push(p[i]); }
      postMessage({ type: 'heard', id: m.id, ix, sc, ms: performance.now() - t }); for (const k in r) r[k].dispose();
    }
  } catch (e) { postMessage({ type: 'error', where: m.type, message: String(e?.message || e) }); }
};
