// The day's playbill: a picture to keep, and a short replay made from the times and beak movements noted down.
import { Theatre } from './theatre.js';
import { sunAltitude, season } from './sun.js';
const INK = '#2a1a1c', NAME = '900 1px Elsie', TEXT = '1px "Alegreya Sans"';
const font = (f, px) => f.replace('1px', px + 'px'), clock = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const longDate = (t) => new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const pics = new Map();
const pic = (u) => { if (!pics.has(u)) pics.set(u, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; })); return pics.get(u); };

// a still portrait with its beak shut, fitted into a box
export async function portrait(g, birds, { id, shade }, x, y, w, h, flip) {
  const d = birds[id], [b, j] = await Promise.all([pic(`birds/${id}.webp`), pic(`birds/${id}-jaw.webp`)]), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = d.w; c.height = d.h;
  const [jx, jy, jw, jh] = d.jaw, [gx, gy] = d.beak[0]; q.save(); q.translate(gx, gy); q.rotate(-(d.shut || 0)); q.drawImage(j, jx - gx, jy - gy, jw, jh); q.restore(); q.drawImage(b, 0, 0, d.w, d.h);
  if (shade) { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#3d5688'; q.fillRect(0, 0, d.w, d.h); }
  const s = Math.min(w / d.w, h / d.h); g.save(); g.translate(x + w / 2, y + h / 2); if (flip) g.scale(-1, 1); g.drawImage(c, -d.w * s / 2, -d.h * s / 2, d.w * s, d.h * s); g.restore();
}
const fit = (g, f, text, px, max) => { do g.font = font(f, px); while (g.measureText(text).width > max && (px -= 2) > 14); return px; };

// cast: [{ sci, name, id, shade, first }] in order of appearance
export async function picture(canvas, birds, cast, when) {
  await Promise.all([document.fonts.load(font(NAME, 40)), document.fonts.load(font(TEXT, 40))]); const W = canvas.width = 1200, H = canvas.height = 1600, g = canvas.getContext('2d'), mid = W / 2;
  g.fillStyle = '#ffd76a'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(178,58,85,.13)'; g.lineWidth = 2; for (let k = -H; k < W; k += 13) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 9; g.strokeRect(34, 34, W - 68, H - 68); g.lineWidth = 2; g.strokeRect(50, 50, W - 100, H - 100); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = font(TEXT, 38); g.fillText('At the window theatre', mid, 122); fit(g, NAME, longDate(when), 78, W - 180); g.fillText(longDate(when), mid, 206);
  // the company on a painted sky
  const show = cast.slice(0, cast.length > 9 ? 8 : 9), lines = show.length + (cast.length > 9), step = Math.min(92, 520 / Math.max(1, lines)), top = 250, tall = Math.max(640, 1160 - lines * 92), list = top + tall + 58, sky = g.createLinearGradient(0, top, 0, top + tall); sky.addColorStop(0, '#4aa3cf'); sky.addColorStop(1, '#ffe9a8'); g.save(); g.beginPath(); g.rect(90, top, W - 180, tall); g.fillStyle = sky; g.fill(); g.clip(); g.strokeStyle = 'rgba(38,46,82,.2)'; g.lineWidth = 1.5; for (let y = top; y < top + tall; y += 12) { g.beginPath(); g.moveTo(90, y); g.lineTo(W - 90, y); g.stroke(); }
  const on = cast.slice(0, 6), cols = on.length < 3 ? on.length || 1 : on.length === 4 ? 2 : 3, rows = Math.ceil(on.length / cols) || 1, cw = (W - 220) / cols, ch = (tall - 50) / rows; for (let i = 0; i < on.length; i++) { const r = Math.floor(i / cols), n = Math.min(cols, on.length - r * cols), c = i % cols; await portrait(g, birds, on[i], mid - n * cw / 2 + c * cw + 14, top + 25 + r * ch + 12, cw - 28, ch - 24, c >= n / 2); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(90, top, W - 180, tall);
  // names in order of appearance, first the largest, as on a playbill
  g.font = font(TEXT, 34); g.fillStyle = INK; g.fillText('In order of appearance', mid, list);
  show.forEach((b, i) => { const y = list + (i + 0.86) * step, t = clock(b.first); g.font = font(TEXT, 32); const tw = g.measureText(t).width + 22; fit(g, NAME, b.name, Math.min(i ? 58 : 70, step * 0.76), W - 260 - tw); const nw = g.measureText(b.name).width; g.textAlign = 'left'; g.fillText(b.name, mid - (nw + tw) / 2, y); g.font = font(TEXT, 32); g.fillText(t, mid - (nw + tw) / 2 + nw + 22, y); g.textAlign = 'center'; });
  if (cast.length > 9) { g.font = font(TEXT, 34); g.fillText(`and ${cast.length - 8} more`, mid, list + 8.8 * step); }
  g.font = font(TEXT, 28); g.fillText('Named by a listening program, which can be wrong.   Songbill', mid, H - 78);
}

const EVERY = 3.2, FLY = 2.4, SING = 8, END = 2.6;
// one act per bird first, then second visits, at most six, in the order they happened
export function choose(acts, n = 6) { const seen = new Set(), a = [], b = []; for (const x of [...acts].sort((p, q) => p.t - q.t)) { (seen.has(x.sci) ? b : a).push(x); seen.add(x.sci); } return [...a.slice(0, n)].sort((p, q) => p.t - q.t); }
export const length = (n) => (n - 1) * EVERY + FLY + SING + END;
export function mime() { return ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((m) => window.MediaRecorder?.isTypeSupported(m)); }

export class Replay {
  constructor(canvas, birds, place, still) { this.c = canvas; canvas.width = 720; canvas.height = 1280; this.birds = birds; this.place = place; this.still = still; }
  // acts as noted in the diary; clips: Map of act time -> 32 kHz sound, only when the visitor asked for it. record gives back a file.
  async play(acts, { clips, record, tick } = {}) {
    this.stop(); await Promise.all([document.fonts.load(font(NAME, 40)), document.fonts.load(font(TEXT, 40))]); const th = this.th = new Theatre(null, this.birds, this.still, [720, 1280]), g = this.c.getContext('2d'), total = length(acts.length), type = record && mime(); let rec, ctx, out; const parts = [];
    const light = (t) => { const d = new Date(t); th.stage.setTime(sunAltitude(d, this.place.lat, this.place.lon), season(d, this.place.lat)); }; light(acts[0].t);
    if (clips) { ctx = this.ctx = new AudioContext(); await ctx.resume(); out = record ? ctx.createMediaStreamDestination() : ctx.destination; }
    if (type) { const s = this.c.captureStream(30); if (clips) s.addTrack(out.stream.getAudioTracks()[0]); rec = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 6e6 }); rec.ondataavailable = (e) => e.data.size && parts.push(e.data); }
    const voice = (a, dt) => { if (a.t0 === undefined) { a.t0 = 0; const x = clips?.get(a.act.t); if (x) { const b = ctx.createBuffer(1, x.length, 32000), s = ctx.createBufferSource(); b.copyToChannel(x, 0); s.buffer = b; s.connect(out); s.start(); } } a.t0 += dt; const k = a.t0 * 10, i = k | 0, e = a.act.env, v = (+e[i] || 0) / 9, w = (+e[i + 1] || 0) / 9; return { level: v + (w - v) * (k - i), pitch: 0.6 }; };
    return new Promise((ok) => {
      let t = 0, next = 0, last = performance.now(), said = null; this.end = (whole) => { this.end = null; cancelAnimationFrame(this.raf); th.clear(); th.stage.dispose(); ctx?.close(); if (rec?.state === 'recording') { rec.onstop = () => ok(whole ? new Blob(parts, { type: type.split(';')[0] }) : null); rec.stop(); } else ok(null); }; rec?.start(500);
      const loop = (now) => {
        const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt; while (next < acts.length && t >= next * EVERY) { const a = acts[next++]; light(a.t); th.enter(a.t, a.id, a.shade, { act: a }).then((x) => { if (x) said = a; }); }
        th.update(Math.min(dt, 0.05), voice); g.drawImage(th.stage.el, 0, 0); const done = t > total - END; this.slip(g, done ? { name: longDate(acts[0].t), sub: `${acts.length} ${acts.length === 1 ? 'bird' : 'birds'} at the window. Songbill` } : said && { name: said.name, sub: 'Heard at ' + clock(said.t) }); tick?.(Math.min(1, t / total)); if (t >= total) return this.end?.(true); this.raf = requestAnimationFrame(loop);
      }; this.raf = requestAnimationFrame(loop);
    });
  }
  slip(g, m) {
    if (!m) return; const w = 600, x = 60, y = 1010, h = 158; g.fillStyle = '#ffe08a'; g.fillRect(x, y, w, h); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x, y, w, h); g.lineWidth = 1.5; g.strokeRect(x + 9, y + 9, w - 18, h - 18); g.fillStyle = INK; g.textAlign = 'center'; fit(g, NAME, m.name, 62, w - 60); g.fillText(m.name, 360, y + 84); g.font = font(TEXT, 32); g.fillText(m.sub, 360, y + 128);
  }
  stop() { this.end?.(false); }
}
