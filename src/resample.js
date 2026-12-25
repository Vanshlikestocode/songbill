// Any microphone rate -> 32 kHz for the bird model: a windowed-sinc low-pass, evaluated at each output sample.
export const RATE = 32000;
export class Resampler {
  constructor(from, half = 24) {
    this.step = from / RATE; this.half = Math.ceil(half * Math.max(1, this.step)); this.cut = Math.min(1, RATE / from) * 0.96;
    const Q = this.Q = 256, n = this.half * Q, t = this.table = new Float32Array(n + 2); // one side of the filter, finely sampled
    for (let i = 0; i <= n; i++) { const x = i / Q, a = Math.PI * x * this.cut, w = x / this.half; t[i] = this.cut * (x ? Math.sin(a) / a : 1) * (0.42 + 0.5 * Math.cos(Math.PI * w) + 0.08 * Math.cos(2 * Math.PI * w)); }
    this.buf = new Float32Array(this.half); this.pos = this.half; // where the next output sample falls inside buf
  }
  push(x) {
    const b = new Float32Array(this.buf.length + x.length), h = this.half, t = this.table, Q = this.Q, out = []; b.set(this.buf); b.set(x, this.buf.length);
    let p = this.pos;
    for (; p + h < b.length; p += this.step) { let s = 0; for (let k = Math.ceil(p - h), e = Math.floor(p + h); k <= e; k++) { const d = Math.abs(k - p) * Q, i = d | 0; s += b[k] * (t[i] + (t[i + 1] - t[i]) * (d - i)); } out.push(s); }
    const drop = Math.max(0, Math.floor(p) - h - 1); this.buf = b.slice(drop); this.pos = p - drop; return Float32Array.from(out);
  }
}
