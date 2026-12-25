import test from 'node:test';
import assert from 'node:assert/strict';
import { Resampler, RATE } from '../src/resample.js';
const tone = (hz, sr, n) => Float32Array.from({ length: n }, (_, i) => Math.sin(2 * Math.PI * hz * i / sr));
const run = (sr, hz) => { const r = new Resampler(sr), x = tone(hz, sr, sr), o = []; for (let i = 0; i < x.length; i += 128) o.push(...r.push(x.subarray(i, i + 128))); return o; };
const amp = (x) => Math.sqrt(2 * x.slice(2000, -2000).reduce((a, v) => a + v * v, 0) / (x.length - 4000));
for (const sr of [44100, 48000, 16000, 96000]) test(`${sr} Hz keeps length and a 5 kHz tone`, () => { const o = run(sr, 5000); assert.ok(Math.abs(o.length - RATE) < 80); assert.ok(Math.abs(amp(o) - 1) < 0.01, amp(o)); });
test('sound above the new limit does not fold back into the bird range', () => assert.ok(amp(run(48000, 20000)) < 0.01));
test('block size does not change the answer', () => { const x = tone(3000, 44100, 9000), a = new Resampler(44100).push(x), r = new Resampler(44100), b = []; for (let i = 0; i < x.length; i += 128) b.push(...r.push(x.subarray(i, i + 128))); for (let i = 0; i < 6000; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-5); });
