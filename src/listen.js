// Microphone -> 3 second windows -> the ear -> the rule. Calls back with what was heard; keeps no sound beyond those 3 seconds.
import { Sound } from './sound.js';
import { Rule } from './rule.js';
import { week } from './sun.js';
export const able = () => !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.Worker && window.DecompressionStream && window.WebAssembly);
export class Ear {
  constructor(on) { this.on = on; }
  async load(names, place) {
    if (!this.loading) this.loading = new Promise((ok, no) => {
      const w = this.w = new Worker('build/ear.worker.js', { type: 'module' }); this.rule = new Rule(names); w.onerror = () => no(new Error('worker'));
      w.onmessage = ({ data: m }) => {
        if (m.type === 'progress') this.on.progress(m.n, m.total); else if (m.type === 'ready') { this.open = true; this.setPlace(this.at); }
        else if (m.type === 'place') { this.rule.setPlace(m.scores); this.ready = true; ok(); }
        else if (m.type === 'heard') { this.busy = false; this.ms = this.ms ? this.ms * 0.8 + m.ms * 0.2 : m.ms; if (this.sound) this.on.heard(this.rule.push(m.ix, m.sc), this.rule.adj); }
        else if (m.type === 'error') { if (m.where === 'hear') { this.busy = false; this.on.fault(m.message); } else no(new Error(m.message)); }
      };
      w.postMessage({ type: 'open', base: new URL('.', location.href).href, threads: 4 });
    }).catch((e) => { this.w?.terminate(); this.loading = null; this.open = this.ready = false; throw e; });
    this.setPlace(place); return this.loading;
  }
  setPlace(p) { this.at = p; if (this.open) this.w.postMessage({ type: 'place', lat: p.lat, lon: p.lon, week: week(new Date()) }); }
  async mic(ctx) {
    this.stop(); const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); this.stream = s; this.ctx = ctx;
    const snd = new Sound(ctx); try { await snd.open(ctx.createMediaStreamSource(s)); } catch (e) { this.stop(); throw e; }
    snd.onchunk = (c) => this.on.chunk?.(c); this.sound = snd; s.getAudioTracks()[0].onended = () => { this.stop(); this.on.lost(); };
    this.day = new Date().getDate(); this.timer = setInterval(() => {
      if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (new Date().getDate() !== this.day) { this.day = new Date().getDate(); this.setPlace(this.at); }
      if (!this.ready || this.busy || snd.total < 96000) return; this.busy = true; const a = snd.last3(); this.w.postMessage({ type: 'hear', audio: a }, [a.buffer]);
    }, 1000);
  }
  stop() { clearInterval(this.timer); this.sound?.close(); this.sound = null; this.stream?.getTracks().forEach((t) => { t.onended = null; t.stop(); }); this.stream = null; if (this.rule) this.rule.past = []; }
}
// Whose sound is it? A bird on stage opens its beak at once when its band sounds. If the ear then says that sound is somebody else's, the beak shuts until the ear hears the bird again.
export class Trust {
  constructor() { this.s = new Map(); }
  heard(k, p, loud) { const t = this.s.get(k) ?? { ok: true, quiet: 0 }; if (p >= 0.25) t.ok = true; else if (loud) t.ok = false; t.quiet = loud ? 0 : t.quiet + 1; if (t.quiet >= 6) t.ok = true; this.s.set(k, t); }
  ok(k) { return this.s.get(k)?.ok ?? true; }
  forget(k) { this.s.delete(k); }
}
