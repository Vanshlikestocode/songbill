// The toy theatre: a printed and tinted card frame, a ruled-line sky, paper hills, and one bough to sing on.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const INK = '#2a1a1c', lerp = T.MathUtils.lerp, clamp = T.MathUtils.clamp;
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const card = (map, o = {}) => new T.MeshStandardMaterial({ map, roughness: 0.96, alphaTest: 0.5, side: T.DoubleSide, ...o });

// engraver's shading: ruled lines inside whatever is clipped
function rule(g, x, y, w, h, angle, gap, colour, width = 1, wobble = 0) {
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(angle); g.strokeStyle = colour; g.lineWidth = width; const r = Math.hypot(w, h) / 2;
  for (let k = -r; k < r; k += gap) { g.beginPath(); for (let q = -r; q <= r; q += 24) g.lineTo(q, k + (wobble ? Math.sin(q * 0.02 + k) * wobble : 0)); g.stroke(); }
  g.restore();
}
function grain(g, w, h, n = 5000, seed = 3) { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,250,235,.10)' : 'rgba(60,30,20,.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.4); } }

// sun height -> tints. top, horizon, hills far, hills near, light colour, light strength, fill colour, fill strength
const HOURS = [
  [-14, '#16296b', '#4c62b4', '#33467f', '#22305e', '#b4c4ff', 1.5, '#7484d8', 1.5],
  [-5, '#2f5db0', '#ff9a8a', '#7a6c9f', '#4b5285', '#ffcfae', 2.0, '#a49fdc', 1.6],
  [1, '#4fb0ea', '#ffc06a', '#a9c79b', '#82b85e', '#ffe2ba', 3.1, '#efdcd6', 1.8],
  [12, '#56b9d6', '#ffdf7e', '#93c596', '#6fae55', '#fff0cc', 3.3, '#e4e6da', 1.8],
  [45, '#3fa9de', '#d5f1d4', '#86c9a4', '#69b155', '#fffaf0', 3.4, '#e6edf0', 1.9],
];
function tints(alt) {
  let i = 0; while (i < HOURS.length - 2 && alt > HOURS[i + 1][0]) i++;
  const a = HOURS[i], b = HOURS[i + 1], k = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1);
  return a.map((v, j) => (typeof v === 'string' ? new T.Color(v).lerp(new T.Color(b[j]), k) : lerp(v, b[j], k)));
}
const css = (c, a = 1) => { const [r, g, b] = c.clone().convertLinearToSRGB().toArray(); return `rgba(${r * 255 | 0},${g * 255 | 0},${b * 255 | 0},${a})`; };

const FOLIAGE = {
  spring: { leaf: ['#8fbe4c', '#a9cf5f', '#77a93f'], n: 620, size: 0.17, blossom: ['#fff3ee', '#ffd9dc', '#fbc0c8'], blossoms: 420 },
  summer: { leaf: ['#4f8f45', '#6aa84c', '#3f7a44', '#82b554'], n: 1050, size: 0.2 },
  autumn: { leaf: ['#d9822b', '#c9502e', '#e8b23a', '#a83c34', '#8f8b3a'], n: 640, size: 0.2 },
  winter: { leaf: ['#3f7a4c', '#356b47'], n: 170, size: 0.16, snow: true, berries: 90 },
};

function leafTexture(kind) {
  const [c, g] = canvas(128, 64); g.lineJoin = 'round';
  if (kind === 'blossom') {
    g.canvas.height = 128; g.translate(64, 64);
    for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * 0.4); g.beginPath(); g.ellipse(32, 0, 27, 21, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(90,40,50,.55)'; g.lineWidth = 2; g.stroke(); g.restore(); }
    g.fillStyle = '#d9a02e'; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 0.7) * 19, Math.sin(i * 0.7) * 19); g.stroke(); }
    return tex(c);
  }
  g.beginPath(); g.moveTo(4, 32);
  if (kind === 'winter') { for (const s of [-1, 1]) { const p = s < 0 ? [18, 40, 62, 84, 106] : [106, 84, 62, 40, 18]; for (const x of p) { g.quadraticCurveTo(x - s * -11, 32 + s * 12, x, 32 + s * 27); } if (s < 0) g.quadraticCurveTo(112, 22, 124, 32); } } else { g.bezierCurveTo(30, -2, 88, 0, 124, 32); g.bezierCurveTo(88, 64, 30, 66, 4, 32); }
  g.closePath(); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); rule(g, 0, 32, 128, 32, 0.5, 4, 'rgba(40,30,20,.35)', 1.1); g.restore();
  g.strokeStyle = 'rgba(42,26,28,.8)'; g.lineWidth = 2.4; g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 32); g.lineTo(118, 32); for (let x = 24; x < 104; x += 16) { g.moveTo(x, 32); g.lineTo(x + 14, 16); g.moveTo(x, 32); g.lineTo(x + 14, 48); } g.stroke();
  return tex(c);
}
function leafGeometry() { const g = new T.PlaneGeometry(1, 0.5, 4, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 0.5, y = p.getY(i); p.setXYZ(i, x, y, Math.abs(y) * 0.45 - x * x * 0.16); } g.computeVertexNormals(); return g; }

// The bough, drawn by hand as curves. Each: points, thickness at both ends. Perches are places along a curve.
const LIMBS = [
  { p: [[-5.6, -1.7, -0.5], [-3.6, -0.95, -0.15], [-1.8, -0.42, 0.1], [0, -0.5, 0.2], [1.8, -0.28, 0.1], [3.4, 0.12, -0.1], [4.6, 0.75, -0.3]], r: [0.19, 0.035] },
  { p: [[-3.3, -0.86, -0.1], [-2.5, 0.05, -0.35], [-1.55, 0.62, -0.5], [-0.35, 0.86, -0.55], [0.75, 0.82, -0.5], [1.7, 1.12, -0.6]], r: [0.1, 0.022] },
  { p: [[-2.4, 0.12, -0.36], [-2.75, 0.95, -0.6], [-2.35, 1.6, -0.8], [-1.6, 1.95, -0.9]], r: [0.06, 0.018] },
  { p: [[1.2, -0.36, 0.14], [2.0, 0.42, -0.15], [2.75, 0.98, -0.4], [3.6, 1.25, -0.5]], r: [0.065, 0.02] },
  { p: [[-1.1, -0.45, 0.15], [-0.4, -1.0, 0.45], [0.6, -1.28, 0.6], [1.6, -1.24, 0.62]], r: [0.055, 0.02] },
  { p: [[0.5, 0.83, -0.5], [0.85, 1.35, -0.65], [1.45, 1.75, -0.8]], r: [0.03, 0.012] },
  { p: [[2.6, -0.1, 0], [3.1, -0.55, 0.2], [3.8, -0.75, 0.25]], r: [0.04, 0.014] },
  { p: [[-5.55, -1.67, -0.49], [-7, -2.35, -0.8], [-9, -3.3, -1.2]], r: [0.19, 0.26] }, // runs off behind the column
];
const PERCH = [[0, 0.52], [1, 0.62], [0, 0.34], [0, 0.7], [1, 0.36], [3, 0.6], [1, 0.86], [2, 0.8], [0, 0.18], [4, 0.75], [0, 0.86], [5, 0.75], [6, 0.7]];

export class Stage {
  constructor(host, size) { // size fixes the picture for a replay; otherwise it fills its host
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor('#5b1a2c');
    this.el = r.domElement; this.host = host; this.size = size; host?.append(this.el); this.dpr = size ? 1 : Math.min(devicePixelRatio || 1, 2);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(30, 1, 0.1, 60); this.look = { x: 0, y: 0, tx: 0, ty: 0 };
    this.fill = new T.HemisphereLight('#fff', '#a07a6a', 1.4); this.sun = new T.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 4; this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.025;
    Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 26 }); this.foot = new T.PointLight('#ffb765', 0, 9, 1.6); this.foot.position.set(0, -2.6, 3); this.scene.add(this.fill, this.sun, this.foot);
    [this.skyC, this.skyG] = canvas(1536, 1024); this.sky = new T.Mesh(new T.PlaneGeometry(24, 16), new T.MeshBasicMaterial({ map: tex(this.skyC) })); this.sky.position.set(0, 1, -7); this.scene.add(this.sky);
    this.hills = [this.hill(-5.2, 0, 1), this.hill(-3.9, 1, 1), this.hill(-2.8, 2, 1)];
    this.disc = this.makeDisc(); this.clouds = [0, 1, 2].map((i) => this.cloud(i));
    this.bough = new T.Group(); this.scene.add(this.bough); this.sway = { a: 0, v: 0 };
    this.curves = LIMBS.map((l) => new T.CatmullRomCurve3(l.p.map((q) => new T.Vector3(...q)))); this.wood(); this.used = new Map(); this.t = 0;
    this.frame = new T.Group(); this.scene.add(this.frame);
    this.resize(); if (!size) { this.watch = new ResizeObserver(() => this.resize()); this.watch.observe(host); }
  }
  wood() {
    const [c, g] = canvas(512, 128); g.fillStyle = '#8c6350'; g.fillRect(0, 0, 512, 128); const r = rng(8); g.strokeStyle = 'rgba(42,26,28,.6)';
    for (let i = 0; i < 90; i++) { g.lineWidth = 0.6 + r() * 1.6; const y = r() * 128, x = r() * 512; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y + 4 - r() * 8, x + 60, y + 4 - r() * 8, x + 60 + r() * 110, y); g.stroke(); }
    g.fillStyle = 'rgba(255,214,170,.35)'; g.fillRect(0, 22, 512, 22); const t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1);
    const geo = LIMBS.map((l, k) => { const N = 70, g2 = new T.TubeGeometry(this.curves[k], N, 1, 9), p = g2.attributes.position, c3 = new T.Vector3(), v = new T.Vector3(); for (let i = 0; i <= N; i++) { this.curves[k].getPointAt(i / N, c3); const rad = this.radius(k, i / N) * (1 + 0.1 * Math.sin(i * 1.7 + k)); for (let j = 0; j <= 9; j++) { const q = i * 10 + j; v.fromBufferAttribute(p, q).sub(c3).multiplyScalar(rad).add(c3); p.setXYZ(q, v.x, v.y, v.z); } } g2.computeVertexNormals(); return g2; });
    const m = new T.Mesh(mergeGeometries(geo), new T.MeshStandardMaterial({ map: t, roughness: 0.95 })); m.castShadow = m.receiveShadow = true; this.bough.add(m);
  }
  radius(k, u) { return lerp(LIMBS[k].r[0], LIMBS[k].r[1], u ** 0.8); }
  perch(i) { const [k, u] = PERCH[i], p = this.curves[k].getPointAt(u); p.y += this.radius(k, u) * 0.96; return p; }
  // what the frame leaves open, at the depth of the bough
  room() { const o = this.opening, W = this.halfW * 0.98, H = W / this.cam.aspect, k = this.k, y = (v) => (v - this.up) / k; return { l: -W * (1 - 2 * o.side) / k, r: W * (1 - 2 * o.side) / k, t: y(this.midY + H * (1 - 2.7 * o.top)), b: y(this.midY - H * (1 - 2 * o.low) + this.hidden) }; }
  // the page lays cards over the bottom of the stage: lift the bough into what is left
  cover(px) {
    if (px !== undefined) this.px = px; const o = this.opening, H = this.halfW * 0.98 / this.cam.aspect, h = this.size?.[1] || this.host.clientHeight, t = this.midY + H * (1 - 2.7 * o.top), b0 = this.midY - H * (1 - 2 * o.low), b = Math.max(b0, this.midY - H + (this.px || 0) / h * 2 * H); this.hidden = b - b0;
    this.k = clamp((t - b) / 2.9, 0.55, 1); this.up = Math.max(b > b0 ? -9 : 0, b + 0.36 * (t - b) + 0.45 * this.k);
  }
  // the perch where this bird covers the others least and is not cut off by the frame; birds face the middle. null when the stage is full
  takePerch(who, box) {
    const R = this.room(), over = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.t, b.t) - Math.max(a.b, b.b)); let best = null;
    PERCH.forEach((_, i) => {
      if ([...this.used.values()].some((u) => u.i === i)) return; const p = this.perch(i), f = p.x > 0.25 ? -1 : 1, B = { l: p.x + (f > 0 ? box.l : -box.r), r: p.x + (f > 0 ? box.r : -box.l), t: p.y + box.t, b: p.y + box.b }, A = (B.r - B.l) * (B.t - B.b);
      const hid = [...this.used.values()].reduce((n, u) => n + over(B, u.B) / Math.min(A, u.A), 0), out = 1 - over(B, R) / A, cost = hid * 2 + out * 5 + i * 0.015; if (!best || cost < best.cost) best = { i, p, f, B, A, cost, hid, out };
    });
    if (!best || (this.used.size > 1 && (best.hid > 0.5 || best.out > 0.18))) return null; this.used.set(who, best); return best;
  }
  freePerch(who) { this.used.delete(who); }
  bounce(v) { this.sway.v -= v; }

  dress(season) { // leaves, blossom, snow, berries
    if (season === this.season) return; this.season = season; this.leaves?.forEach((m) => { this.bough.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); m.dispose(); }); this.leaves = [];
    const f = FOLIAGE[season], r = rng(21), o = new T.Object3D(), p = new T.Vector3(), tan = new T.Vector3(), perches = PERCH.map((_, i) => this.perch(i));
    const scatter = (n, geo, mat, cols, size, tip, snow) => {
      const m = new T.InstancedMesh(geo, mat, n); m.castShadow = true; m.receiveShadow = true; let i = 0;
      for (let guard = 0; i < n && guard < n * 12; guard++) {
        const k = Math.floor(r() * LIMBS.length), u = tip ? 0.25 + 0.75 * r() ** 0.6 : r(); this.curves[k].getPointAt(u, p); this.curves[k].getTangentAt(u, tan); const rad = this.radius(k, u);
        if (!snow) { p.x += (r() - 0.5) * 0.34; p.y += (r() - 0.45) * 0.34; p.z += (r() - 0.5) * 0.4; }
        // keep the perches clear so no leaf hides a face
        if (!snow && perches.some((q) => Math.abs(q.x - p.x) < 0.6 && p.y > q.y - 0.1 && p.y - q.y < 1.0 && p.z > q.z - 0.1)) continue;
        o.position.copy(p); if (snow) { o.position.y += rad * 0.75; o.rotation.set(0, 0, Math.atan2(tan.y, tan.x)); o.scale.set(0.16 + r() * 0.2, rad * 0.8 + 0.015, rad * 1.05); if (Math.abs(tan.y) > 0.75) continue; } else { o.rotation.set((r() - 0.5) * 1.5, (r() - 0.5) * 1.7, r() * 6.28); const s = size * (0.7 + r() * 0.7); o.scale.set(s, s, s); }
        o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new T.Color(cols[Math.floor(r() * cols.length)])); i++;
      }
      m.count = i; this.bough.add(m); this.leaves.push(m);
    };
    scatter(f.n, leafGeometry(), card(leafTexture(season)), f.leaf, f.size, true);
    if (f.blossom) scatter(f.blossoms, new T.PlaneGeometry(0.72, 0.72), card(leafTexture('blossom')), f.blossom, 0.2, true);
    if (f.snow) scatter(150, new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ roughness: 1 }), ['#ffffff', '#f2f6ff'], 1, false, true);
    if (f.berries) scatter(f.berries, new T.SphereGeometry(0.22, 8, 6), new T.MeshStandardMaterial({ roughness: 0.6 }), ['#cf2f2a', '#b52227'], 0.19, true);
    this.paintHills?.();
  }
  hill(z, k) {
    const [c, g] = canvas(1536, 512), m = new T.Mesh(new T.PlaneGeometry(17, 5.67), card(tex(c))); m.position.set(0, -2.35 - k * 0.35, z); m.receiveShadow = true; m.castShadow = k > 0; m.userData = { c, g, k }; this.scene.add(m); return m;
  }
  paintHill(m, tone) {
    const { c, g, k } = m.userData, w = c.width, h = c.height, r = rng(40 + k), snow = this.season === 'winter'; g.clearRect(0, 0, w, h);
    const line = (x) => 150 + k * 40 + Math.sin(x * 0.0042 + k * 2.1) * 62 + Math.sin(x * 0.011 + k) * 20;
    g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, line(x)); g.lineTo(w, h); g.closePath();
    g.fillStyle = css(snow ? tone.clone().lerp(new T.Color('#eef3fb'), 0.72) : tone); g.fill(); g.save(); g.clip();
    for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 0; x <= w; x += 12) g.lineTo(x, line(x + i * 60) + 24 + i * 32); g.lineWidth = 1.2; g.strokeStyle = 'rgba(42,26,28,.32)'; g.stroke(); }
    rule(g, 0, 0, w, h, 0.9, 9, 'rgba(42,26,28,.13)', 1, 2); grain(g, w, h, 3000, k); g.restore();
    // trees, hedges and a village with a church, inked and tinted
    const tree = (x, y, s, col) => { g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y - s * 0.4); g.lineTo(x, y + s * 0.34); g.stroke(); g.beginPath(); const n = 9; for (let a = 0; a <= n; a++) { const q = a / n * 6.283, q0 = (a - 0.5) / n * 6.283, d = s * (0.92 + 0.1 * Math.sin(a * 2.4 + x)), P = (t, e) => [x + Math.cos(t) * e * 0.86, y - s * 1.1 + Math.sin(t) * e]; a ? g.quadraticCurveTo(...P(q0, d * 1.32), ...P(q, a === n ? s * (0.92 + 0.1 * Math.sin(x)) : d)) : g.moveTo(...P(0, d)); } g.closePath(); g.fillStyle = col; g.fill(); g.save(); g.clip(); rule(g, x, y - s * 2.4, s * 1.2, s * 2.6, 0.7, 4, 'rgba(42,26,28,.42)'); g.restore(); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y - s * 1.1, s * 0.55, 3.5, 4.9); g.stroke(); };
    const bare = this.season === 'winter' ? '#c4cddb' : this.season === 'autumn' ? '#d98a3a' : null;
    for (let i = 0; i < 26 - k * 4; i++) { const x = r() * w; tree(x, line(x) + r() * 26 + 6, 12 + k * 9 + r() * 12, bare && r() < 0.7 ? bare : css(tone.clone().multiplyScalar(0.62 + r() * 0.3))); }
    if (k === 1) {
      const x0 = 980; const house = (x, s, wall, roof) => { const y = line(x) + 26; g.lineWidth = 1.8; g.strokeStyle = INK; g.fillStyle = wall; g.fillRect(x, y - s, s * 1.4, s); g.strokeRect(x, y - s, s * 1.4, s); g.beginPath(); g.moveTo(x - 4, y - s); g.lineTo(x + s * 0.7, y - s * 1.75); g.lineTo(x + s * 1.4 + 4, y - s); g.closePath(); g.fillStyle = snow ? '#f3f6fc' : roof; g.fill(); g.stroke(); g.fillStyle = this.night > 0.4 ? '#ffd25e' : '#4b4a63'; g.fillRect(x + s * 0.25, y - s * 0.7, s * 0.24, s * 0.3); g.fillRect(x + s * 0.85, y - s * 0.7, s * 0.24, s * 0.3); };
      [[0, 34, '#f3dfb5', '#c4553e'], [62, 28, '#e9b8a0', '#a8453c'], [112, 38, '#f6e7c6', '#4d6f8f'], [230, 30, '#f0cfa8', '#c4553e']].forEach(([d, s, a, b]) => house(x0 + d, s, a, b));
      const y = line(x0 + 190) + 26; g.fillStyle = '#e7d9bd'; g.fillRect(x0 + 182, y - 74, 26, 74); g.strokeRect(x0 + 182, y - 74, 26, 74); g.beginPath(); g.moveTo(x0 + 178, y - 74); g.lineTo(x0 + 195, y - 132); g.lineTo(x0 + 212, y - 74); g.closePath(); g.fillStyle = '#4d6f8f'; g.fill(); g.stroke();
    }
    m.material.map.needsUpdate = true;
  }
  makeDisc() {
    const [c, g] = canvas(256, 256); g.translate(128, 128); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, d = i % 2 ? 84 : 122; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.arc(0, 0, 76, 0, 7); g.fill(); g.stroke(); for (let q = 64; q > 8; q -= 9) { g.globalAlpha = 0.18; g.beginPath(); g.arc(-6, -6, q, 0, 7); g.stroke(); }
    const m = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: tex(c), alphaTest: 0.4 })); m.position.z = -6.4; this.scene.add(m); return m;
  }
  cloud(i) {
    const [c, g] = canvas(512, 220), puffs = [[86, 158, 44], [158, 122, 60], [246, 92, 76], [336, 112, 64], [414, 152, 48]].map(([x, y, q], k) => [x, y + ((i * 13 + k * 7) % 5) * 4 - 8, q * (1 - 0.06 * ((i + k) % 3))]); g.beginPath(); for (const [x, y, q] of puffs) { g.moveTo(x + q, y); g.arc(x, y, q, 0, 7); } g.rect(84, 150, 332, 46); g.rect(140, 104, 250, 60); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); rule(g, 0, 110, 512, 100, 0, 6, 'rgba(60,40,70,.3)', 1.2, 1); g.restore(); g.strokeStyle = 'rgba(42,26,28,.45)'; g.lineWidth = 2; for (const [x, y, q] of puffs) { g.beginPath(); g.arc(x, y, q * 0.72, 3.6, 5.2); g.stroke(); }
    const m = new T.Mesh(new T.PlaneGeometry(3 + i * 0.5, 1.2 + i * 0.2), new T.MeshBasicMaterial({ map: tex(c), alphaTest: 0.5 })); m.position.set([-2.9, 2.7, 0.2][i], [1.5, 2.1, 2.75][i], -5.9 + i * 0.2); this.scene.add(m); return m;
  }

  setTime({ alt, morning }, season) {
    if (season !== this.season) this.dress(season);
    const [, top, low, far, near, sun, ss, fc, fs] = tints(alt), g = this.skyG, w = 1536, h = 1024; this.night = clamp((-alt - 2) / 8, 0, 1); this.alt = alt;
    const rosy = new T.Color('#ffc4b8'), gr = g.createLinearGradient(0, h * 0.12, 0, h * 0.74); for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, css(top.clone().lerp(low, (i / 6) ** 1.35).lerp(i < 4 ? top.clone().lerp(rosy, i / 4) : rosy.clone().lerp(low, (i - 4) / 2), clamp(1.4 - Math.abs(alt - 2) / 10, 0, 1)))); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // ruled sky: engravers drew air as lines, close together above and opening towards the horizon
    for (let y = 4, k = 0; y < h * 0.8; y += lerp(5, 15, y / h) + (k++ % 3), 0) { g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.006 + y) * 1.6); g.lineWidth = lerp(1.7, 0.7, y / h); g.strokeStyle = this.night > 0.5 ? 'rgba(214,224,255,.17)' : 'rgba(38,46,82,.17)'; g.stroke(); }
    if (this.night > 0.15) { const r = rng(5); g.fillStyle = `rgba(255,240,200,${this.night})`; for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h * 0.6, s = 2 + r() * 5; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, d = k % 2 ? s * 0.3 : s; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } }
    grain(g, w, h, 2500); this.sky.material.map.needsUpdate = true;
    this.paintHills = () => [far.clone().lerp(low, 0.35), far, near].forEach((t, i) => this.paintHill(this.hills[i], t)); this.paintHills();
    this.sun.color.copy(sun); this.sun.intensity = ss; this.fill.color.copy(fc); this.fill.groundColor.set('#8a6470'); this.fill.intensity = fs; this.foot.intensity = this.night * 26;
    const day = alt > -4, k = day ? clamp(alt / 60, 0, 1) : 0.6, side = morning ? -1 : 1; this.disc.position.set(day ? side * lerp(3.4, 0.6, k) : 2.3, day ? lerp(0.35, 3.0, k ** 0.7) : 2.7, -6.4); this.disc.scale.setScalar(day ? 1 : 0.72); this.disc.material.color.set(day ? (alt < 8 ? '#ff8d4d' : '#ffd65a') : '#fff3cf');
    this.sun.position.set(day ? side * lerp(4.2, 2, k) : 3, day ? lerp(3.2, 6, k) : 5, 9); for (const c of this.clouds) c.material.color.copy(low).lerp(new T.Color('#fff'), this.night > 0.5 ? 0.05 : 0.6).multiplyScalar(this.night > 0.5 ? 0.75 : 1);
    this.dirty = true;
  }

  resize() {
    const [w, h] = this.size || [this.host.clientWidth, this.host.clientHeight], a = w / h; if (!w || !h) return; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h); this.cam.aspect = a;
    this.halfW = clamp(1.45 + a * 1.35, 1.9, 4.1); this.dist = this.halfW / (Math.tan(15 * Math.PI / 180) * a) * (a < 1 ? 0.98 : 1); this.cam.updateProjectionMatrix(); this.midY = a < 1 ? 0.3 : 0.18; this.buildFrame(a); this.cover();
    this.sky.scale.setScalar(Math.max(1, this.dist / 12)); this.hills.forEach((m) => { m.scale.x = Math.max(1, a / 1.75); });
  }
  buildFrame(a) { // redrawn for the shape of the screen, so the columns never eat a phone
    this.frame.children.slice().forEach((m) => { this.frame.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); });
    const z = 2.2, H = 2 * Math.tan(15 * Math.PI / 180) * (this.dist - z), W = H * a, w = Math.round(a > 1 ? 2048 : 1536 * a + 200), h = Math.round(w / a), [c, g] = canvas(w, h), s = Math.min(w, h) / 1000;
    const col = Math.min(w * 0.085, 118 * s), top = Math.min(h * 0.15, 150 * s), low = Math.min(h * 0.085, 92 * s);
    const box = (x, y, bw, bh, fill, tone) => { g.fillStyle = fill; g.fillRect(x, y, bw, bh); if (tone) { g.save(); g.beginPath(); g.rect(x, y, bw, bh); g.clip(); rule(g, x, y, bw, bh, ...tone); g.restore(); } g.strokeStyle = INK; g.lineWidth = 2.6 * s; g.strokeRect(x, y, bw, bh); };
    box(0, 0, w, h, '#b23a55', [0.78, 9 * s, 'rgba(60,10,30,.34)', 1.6 * s]);
    for (const m of [0, 1]) { g.save(); if (m) { g.translate(w, 0); g.scale(-1, 1); } // columns
      const x = col * 0.2, cw = col * 0.62; box(x, top * 0.7, cw, h - top * 0.7 - low, '#f2d38a'); const sh = g.createLinearGradient(x, 0, x + cw, 0); sh.addColorStop(0, 'rgba(120,60,20,.5)'); sh.addColorStop(0.35, 'rgba(255,245,210,.6)'); sh.addColorStop(1, 'rgba(140,60,30,.55)'); g.fillStyle = sh; g.fillRect(x, top * 0.7, cw, h - top * 0.7 - low);
      g.strokeStyle = 'rgba(42,26,28,.65)'; g.lineWidth = 1.6 * s; for (let k = 1; k < 7; k++) { g.beginPath(); g.moveTo(x + cw * k / 7, top); g.lineTo(x + cw * k / 7, h - low * 1.7); g.stroke(); }
      // a vine winds up the column
      const L = h - top - low * 1.6; g.strokeStyle = '#2f5d4d'; g.lineWidth = 4 * s; g.beginPath(); for (let q = 0; q <= 1; q += 0.01) g.lineTo(x + cw / 2 + Math.sin(q * L / (46 * s)) * cw * 0.42, top + q * L); g.stroke();
      for (let q = 0, i = 0; q < L; q += 34 * s, i++) { const px = x + cw / 2 + Math.sin(q / (46 * s)) * cw * 0.42; g.save(); g.translate(px, top + q); g.rotate(i % 2 ? 0.7 : 2.5); g.beginPath(); g.ellipse(14 * s, 0, 15 * s, 7 * s, 0, 0, 7); g.fillStyle = i % 5 ? '#4f9a7c' : '#e2543b'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.5 * s; g.stroke(); g.restore(); }
      box(col * 0.1, top * 0.62, col * 0.82, 26 * s, '#3f6fa0', [0, 5 * s, 'rgba(20,20,50,.4)', 1.3 * s]); box(col * 0.06, h - low * 1.75, col * 0.9, low * 0.8, '#3f6fa0', [0, 6 * s, 'rgba(20,20,50,.4)', 1.4 * s]); g.restore(); }
    // opening
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(col, top * 0.6, w - 2 * col, h - top * 0.6 - low, [Math.min(70 * s, col), Math.min(70 * s, col), 0, 0]); g.fill(); g.restore();
    // apron with footlight shells
    box(0, h - low, w, low, '#8e2c46', [0, 7 * s, 'rgba(50,8,24,.4)', 1.6 * s]); box(0, h - low, w, low * 0.2, '#f2d38a'); const n = Math.max(5, Math.round(w / (170 * s)));
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n, y = h - low * 0.12, R = low * 0.52; g.beginPath(); g.moveTo(x, y); for (let k = 0; k <= 8; k++) { const q = Math.PI + k / 8 * Math.PI; g.lineTo(x + Math.cos(q) * R * 1.15, y + Math.sin(q) * R * (k % 2 ? 1.08 : 0.98)); } g.closePath(); g.fillStyle = '#f6dfa0'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8 * s; g.stroke(); for (let k = 1; k < 8; k++) { const q = Math.PI + k / 8 * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); g.stroke(); } }
    // swagged valance
    const sw = Math.max(3, Math.round((w - 2 * col) / (300 * s))), sl = w / sw; for (let i = 0; i < sw; i++) { const x = i * sl, d = top * (0.98 + 0.08 * (i % 2)); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, top * 0.46); g.quadraticCurveTo(x + sl / 2, d * 1.5, x + sl, top * 0.46); g.lineTo(x + sl, 0); g.closePath(); g.fillStyle = '#c9445c'; g.fill(); g.save(); g.clip(); for (let k = 1; k < 12; k++) { g.beginPath(); g.moveTo(x, top * 0.46 * k / 12); g.quadraticCurveTo(x + sl / 2, d * 1.5 * k / 12 * 1.02, x + sl, top * 0.46 * k / 12); g.strokeStyle = k % 3 ? 'rgba(70,8,28,.42)' : 'rgba(255,190,180,.5)'; g.lineWidth = (k % 3 ? 2 : 5) * s; g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 2.4 * s; g.stroke();
      for (let q = 0.02; q < 1; q += 0.028) { const px = x + sl * q, py = (1 - q) ** 2 * top * 0.46 + 2 * q * (1 - q) * d * 1.5 + q * q * top * 0.46; g.beginPath(); g.moveTo(px, py - 2 * s); g.lineTo(px, py + 17 * s); g.strokeStyle = '#f0c45a'; g.lineWidth = 5 * s; g.stroke(); g.strokeStyle = 'rgba(42,26,28,.6)'; g.lineWidth = 1 * s; g.stroke(); } }
    grain(g, w, h, 4000, 9);
    const t = tex(c); t.anisotropy = 8; for (const [dz, tint] of [[-0.05, '#e9d9b8'], [0, '#ffffff']]) { const m = new T.Mesh(new T.PlaneGeometry(W * 1.045, H * 1.045), card(t, { color: tint })); m.position.set(0, this.midY, z + dz); this.frame.add(m); }
    this.opening = { top: top / h, low: low / h, side: col / w };
  }
  update(dt, still) {
    this.t += dt; const l = this.look; l.x = T.MathUtils.damp(l.x, l.tx, 3, dt); l.y = T.MathUtils.damp(l.y, l.ty, 3, dt); const s = this.sway;
    s.v += (-s.a * 90 - s.v * 5) * dt; s.a += s.v * dt; this.bough.rotation.z = s.a * 0.02 + (still ? 0 : Math.sin(this.t * 0.7) * 0.0025); const still0 = still || this.y === undefined; this.y = still0 ? this.up : T.MathUtils.damp(this.y, this.up, 4, dt); this.z = still0 ? this.k : T.MathUtils.damp(this.z, this.k, 4, dt); this.bough.position.y = this.y + s.a * 0.03; this.bough.scale.setScalar(this.z); this.hills.forEach((m, i) => { m.position.y = -2.35 - i * 0.35 + this.y * 0.75; });
    if (!still) this.clouds.forEach((c, i) => { c.position.x += dt * (0.012 + i * 0.006); if (c.position.x > 8) c.position.x = -8; });
    this.cam.position.set(l.x * 0.75, this.midY + l.y * 0.35, this.dist); this.cam.lookAt(l.x * 0.12, this.midY, 0); this.r.render(this.scene, this.cam);
  }
  dispose() { this.watch?.disconnect(); this.r.dispose(); this.r.forceContextLoss(); this.el.remove(); }
}
