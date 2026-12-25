// Dev only: one bird flies in and sings to a sound file, played into the same path a microphone would use. Silent.
import * as T from 'three';
import { makeBird } from './bird.js';
import { Stage } from './stage.js';
import { Sound } from './sound.js';
const q = new URLSearchParams(location.search), st = new Stage(document.body), data = await (await fetch('birds/birds.json')).json();
st.setTime({ alt: +(q.get('alt') ?? 9), morning: true }, q.get('season') || 'spring');
const birds = [];
async function add(id) { const b = await makeBird(id.replace('~', ''), data[id.replace('~', '')], id[0] === '~'), q = st.takePerch(b, b.box); if (!q) return; b.home = q.p; b.f = q.f; st.bough.add(b.group); b.landed = () => st.bounce(1.6); birds.push(b); return b; }
for (const id of (q.get('b') || 'robin').split(',')) await add(id);
import { Theatre } from './theatre.js';
const lab = window.lab = { st, birds, T, Theatre, data, log: [], ready: true };
if (q.get('wav')) {
  const ctx = new AudioContext(), buf = await ctx.decodeAudioData(await (await fetch(q.get('wav'))).arrayBuffer()), src = ctx.createBufferSource(), snd = new Sound(ctx); src.buffer = buf; await snd.open(src); await ctx.resume();
  const b = birds[0]; b.group.position.set(-9, 3, 0); let last = performance.now(), on = false; const lead = 4.2;
  lab.go = () => { lab.t0 = ctx.currentTime + 0.1; src.start(lab.t0); setTimeout(() => { b.flyTo(b.home.clone().add(new T.Vector3(-5.2, 1.9, 1.2)), b.home, 2.6); on = true; }, (lead - 2.6) * 1000); src.onended = () => (lab.done = true); };
  const tick = (now) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; snd.read(); const v = snd.band(2200, 8500, dt); b.sing(on ? v.level : 0, v.pitch); if (on) b.update(dt); st.update(dt); lab.log.push([ctx.currentTime - lab.t0, b.s.open, dt]); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (q.get('soak')) { // an hour of the whole chain: sound in, model every second, bird on stage
    src.loop = true; const w = new Worker('build/ear.worker.js', { type: 'module' }), s = (lab.soak = { sent: 0, back: 0, skipped: 0, ms: [], err: [] }); let busy = false;
    w.onmessage = ({ data: m }) => { if (m.type === 'ready') { lab.go(); setInterval(() => { lab.log.length = 0; if (snd.total < 96000) return; if (busy) return void s.skipped++; busy = true; s.sent++; const a = snd.last3(); w.postMessage({ type: 'hear', id: s.sent, audio: a }, [a.buffer]); }, 1000); } else if (m.type === 'heard') { busy = false; s.back++; s.ms.push(m.ms); if (s.ms.length > 300) s.ms.shift(); s.top = m.ix[m.sc.indexOf(Math.max(...m.sc))]; } else if (m.type === 'error') s.err.push(m.message); };
    w.postMessage({ type: 'open', base: new URL('.', location.href).href, threads: 4 });
  }
} else { for (const b of birds) { b.settle(b.home, b.f); b.update(1 / 60); } let last = performance.now(); const tick = (n) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; birds.forEach((b) => b.update(dt)); st.update(dt); requestAnimationFrame(tick); }; tick(last); }
