// Live sound: a 3 second memory for the bird model, and an instant reading of loudness and pitch for the beaks.
import { RATE } from './resample.js';
const SPAN = 3 * RATE;
export class Sound {
  constructor(ctx) {
    this.ctx = ctx; this.ring = new Float32Array(SPAN); this.at = 0; this.total = 0;
    const a = this.an = ctx.createAnalyser(); a.fftSize = 1024; a.smoothingTimeConstant = 0; a.minDecibels = -120;
    this.db = new Float32Array(a.frequencyBinCount); this.hz = ctx.sampleRate / a.fftSize; this.floor = new Map(); this.quiet = 0;
  }
  async open(node) {
    await this.ctx.audioWorklet.addModule('build/mic.worklet.js');
    this.tap = new AudioWorkletNode(this.ctx, 'tap', { numberOfOutputs: 0 }); node.connect(this.tap); node.connect(this.an); this.node = node;
    this.tap.port.onmessage = ({ data }) => { for (const v of data) { this.ring[this.at] = v; this.at = (this.at + 1) % SPAN; } this.total += data.length; this.onchunk?.(data); };
  }
  close() { this.node?.disconnect(); this.tap?.port.close(); this.tap = null; }
  last3() { const o = new Float32Array(SPAN); o.set(this.ring.subarray(this.at)); o.set(this.ring.subarray(0, this.at), SPAN - this.at); return o; }
  read() { this.an.getFloatFrequencyData(this.db); }
  // how far this band stands above its own background, 0..1, and where in the band the peak is
  band(lo, hi, dt) {
    const a = Math.max(1, Math.floor(lo / this.hz)), b = Math.min(this.db.length - 1, Math.ceil(hi / this.hz)); let top = -200, at = a;
    for (let i = a; i <= b; i++) if (this.db[i] > top) { top = this.db[i]; at = i; }
    if (!isFinite(top)) top = -120;
    const k = lo + '-' + hi, f = this.floor.get(k) ?? { v: top, pk: top + 14 };
    f.v += (top - f.v) * (1 - Math.exp(-dt / (top < f.v ? 0.25 : 9))); f.pk = Math.max(top, f.pk - dt * 1.5, f.v + 14); this.floor.set(k, f); // background sinks fast and rises slowly
    const from = Math.max(f.v + 7, f.pk - 17); return { level: Math.min(1, Math.max(0, (top - from) / Math.max(6, f.pk - 3 - from))), pitch: (at - a) / Math.max(1, b - a) };
  }
}
