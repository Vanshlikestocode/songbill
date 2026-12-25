// Runs on the audio thread: turns whatever the microphone gives into 32 kHz mono and hands it over ten times a second.
import { Resampler, RATE } from './resample.js';
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.r = new Resampler(sampleRate); this.out = new Float32Array(RATE / 10); this.n = 0; }
  process([input]) {
    if (!input.length) return true;
    let x = input[0]; if (input.length > 1) x = x.map((v, i) => (v + input[1][i]) / 2);
    for (const v of this.r.push(x)) { this.out[this.n++] = v; if (this.n === this.out.length) { this.port.postMessage(this.out); this.n = 0; } }
    return true;
  }
}
registerProcessor('tap', Tap);
