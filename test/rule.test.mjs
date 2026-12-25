import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Rule } from '../src/rule.js';
const F = JSON.parse(readFileSync(new URL('fixtures/rule.json', import.meta.url)));
test('the page lets in the same birds, at the same moments, as the tested Python rule', () => {
  const ids = Object.keys(F.geo).map(Number), r = new Rule({ ix: ids, geo: ids.map((_, i) => i) }), seen = new Set(), out = []; r.setPlace(ids.map((i) => F.geo[i]));
  F.windows.forEach((w, t) => { for (const i of r.push(w.map((x) => x[0]), w.map((x) => x[1]))) { const k = Math.floor(t / 60) + ':' + i; if (!seen.has(k)) { seen.add(k); out.push([t, ids[i]]); } } });
  assert.ok(out.length > 5); assert.deepEqual(out.sort((a, b) => a[0] - b[0] || a[1] - b[1]), F.entrances);
});
test('one loud second is not enough, and a bird that does not live here stays out', () => {
  const r = new Rule({ ix: [7, 8], geo: [0, 1] }); r.setPlace([1, 0.01]);
  assert.deepEqual(r.push([7, 8], [0.99, 0.99]), []); for (let i = 0; i < 3; i++) r.push([], []); assert.deepEqual(r.push([7], [0.99]), []);
  for (let i = 0; i < 6; i++) assert.ok(!r.push([8], [0.99]).includes(1));
});
