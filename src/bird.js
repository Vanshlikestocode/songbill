// A bird made of stuffed paper: one painted sheet per side bent over a small skeleton, a hinged lower beak,
// and two wings built from separate feathers that open for flight and fold away on the perch.
import * as T from 'three';

const clamp = T.MathUtils.clamp, lerp = T.MathUtils.lerp, damp = T.MathUtils.damp;
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const UNIT = 1 / 560; // texture pixels to scene units for a robin

function featherGeometry() {
  // a feather lies along +x from its quill, 1 long and 1 wide, with a slightly cupped surface and a round tip
  const g = new T.PlaneGeometry(1, 1, 10, 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.5, v = p.getY(i) * 2;
    const half = 0.5 * Math.min(1, 0.35 + x * 2.2) * Math.sqrt(Math.max(0, 1 - Math.max(0, (x - 0.72) / 0.28) ** 2));
    p.setXYZ(i, x, v * half * (v > 0 ? 0.72 : 1), 0.05 * (1 - v * v));
  }
  g.computeVertexNormals();
  return g;
}
const FEATHER = featherGeometry();

// Quill, barbs and a pale rim, drawn once in grey and tinted per feather with colours sampled from the plate.
let featherMap;
function featherTexture() {
  if (featherMap) return featherMap;
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 96);
  for (let i = 0; i < 150; i++) for (const s of [-1, 1]) {
    x.strokeStyle = `rgba(${i % 3 ? '30,24,20' : '255,255,255'},${0.1 + (i * 7919 % 13) / 70})`;
    x.lineWidth = 0.7; x.beginPath(); x.moveTo(i * 1.9 - 14, 52); x.quadraticCurveTo(i * 1.9 + 8, 52 + s * 20, i * 1.9 + 26, 52 + s * 54); x.stroke();
  }
  const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(0.9, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,.65)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = 'rgba(15,10,8,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 52); x.lineTo(240, 52); x.stroke();
  featherMap = new T.CanvasTexture(c); featherMap.colorSpace = T.SRGBColorSpace; featherMap.anisotropy = 4;
  return featherMap;
}

class Wing {
  constructor(side, len, colours) {
    this.side = side; this.len = len;
    const rows = [['primary', 9], ['secondary', 8], ['covert', 11], ['lesser', 9]];
    this.feathers = rows.flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => ({ kind, f: i / (n - 1), i })));
    const m = new T.MeshStandardMaterial({ map: featherTexture(), side: T.DoubleSide, roughness: 0.95 });
    m.customProgramCacheKey = () => 'wing' + side;
    m.onBeforeCompile = (s) => { // feathers bow against the air
      s.uniforms.bow = this.bow = { value: 0 };
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (gl_FrontFacing == ' + (side > 0 ? 'false' : 'true') + ') diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.52,.42) * (0.35 + texture2D(map, vMapUv).r * .8), .62);');
      s.vertexShader = 'uniform float bow;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += bow * position.x * position.x;');
    };
    this.mesh = new T.InstancedMesh(FEATHER, m, this.feathers.length);
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.feathers.forEach((q, i) => this.mesh.setColorAt(i, new T.Color(colours[q.kind][q.i % colours[q.kind].length])));
    this.lag = 0; this.o = new T.Object3D();
  }
  // span 0 folded .. 1 stretched; lift in radians; twist pitches the whole wing
  pose(span, lift, twist, speed, dt) {
    this.lag = damp(this.lag, speed, 18, dt);
    if (this.bow) this.bow.value = clamp(-this.lag * 0.028, -0.4, 0.4) * this.side;
    const L = this.len, s = this.side, open = clamp(span, 0, 1);
    // arm in the wing's own plane: x points out along the span, y points forward
    const a1 = lerp(-2.5, -0.35, open), a2 = lerp(0.35, 0.42, open), a3 = lerp(-2.65, -0.18, open);
    const el = [Math.cos(a1) * L * 0.3, Math.sin(a1) * L * 0.3], wr = [el[0] + Math.cos(a2) * L * 0.34, el[1] + Math.sin(a2) * L * 0.34], tip = [wr[0] + Math.cos(a3) * L * 0.2, wr[1] + Math.sin(a3) * L * 0.2];
    const o = this.o;
    this.feathers.forEach((q, i) => {
      let x, y, a, l, w, z;
      if (q.kind === 'primary') {
        x = lerp(wr[0], tip[0], q.f); y = lerp(wr[1], tip[1], q.f);
        a = lerp(lerp(-1.62, -2.72, 1 - open), lerp(-0.32, -2.62, 1 - open), q.f ** 0.9); l = L * lerp(0.56, 0.66, Math.sin(q.f * 2.3)); w = L * 0.125; z = 0.004 * q.i;
      } else if (q.kind === 'secondary') {
        x = lerp(el[0], wr[0], q.f); y = lerp(el[1], wr[1], q.f);
        a = lerp(lerp(-1.85, -2.78, 1 - open), lerp(-1.62, -2.7, 1 - open), q.f); l = L * 0.46; w = L * 0.13; z = 0.004 * q.i - 0.034;
      } else {
        const t = q.f * 1.75, k = q.kind === 'covert';
        const seg = t < 0.45 ? [[0, 0], el, t / 0.45] : t < 1.25 ? [el, wr, (t - 0.45) / 0.8] : [wr, tip, (t - 1.25) / 0.5];
        x = lerp(seg[0][0], seg[1][0], seg[2]); y = lerp(seg[0][1], seg[1][1], seg[2]) + L * 0.02;
        a = lerp(-1.8, lerp(-1.0, -1.7, 1 - open), q.f) - (1 - open) * 1.0; l = L * (k ? 0.27 : 0.15); w = L * (k ? 0.13 : 0.12); z = (k ? 0.03 : 0.045) + 0.002 * q.i;
      }
      o.position.set(x, y, z * L); o.rotation.set(0, 0, a); o.scale.set(l, w, L * 0.7); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    // hang the plane on the shoulder: span goes sideways (z of the bird), forward stays forward (x of the bird)
    const out = new T.Vector3(0, Math.sin(lift), Math.cos(lift) * s), fwd = new T.Vector3(Math.cos(twist), Math.sin(twist), 0);
    // folded wings lie along the flank instead of sticking out
    const n = new T.Vector3().crossVectors(out, fwd).normalize(); fwd.crossVectors(n, out).normalize();
    this.mesh.matrixAutoUpdate = false;
    this.mesh.matrix.makeBasis(out, fwd, n.multiplyScalar(s)).setPosition(this.at || new T.Vector3());
    this.mesh.matrixWorldNeedsUpdate = true;
  }
}

function sample(img, x, y, r = 5) {
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = true;
  g.drawImage(img, x - r, y - r, r * 2, r * 2, 0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data; return new T.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, T.SRGBColorSpace);
}
const load = (u) => new T.TextureLoader().loadAsync(u).then((t) => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });

// a bird we have no portrait of comes on as a plain cut-out: a shape, not a claim about its colours
function cutout(t) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = t.image.width; c.height = t.image.height; g.drawImage(t.image, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#3d5688'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(255,240,205,.42)'; g.lineWidth = 1.5; for (let k = -c.height; k < c.width; k += 11) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + c.height, c.height); g.stroke(); }
  const o = new T.CanvasTexture(c); o.colorSpace = T.SRGBColorSpace; o.anisotropy = 8; return o;
}
export async function makeBird(id, d, shade) {
  let [map, jawMap] = await Promise.all([load(`birds/${id}.webp`), load(`birds/${id}-jaw.webp`)]); if (shade) [map, jawMap] = [cutout(map), cutout(jawMap)];
  return new Bird(d, map, jawMap);
}

export class Bird {
  constructor(d, map, jawMap) {
    this.d = d;
    this.group = new T.Group(); this.body = new T.Group(); this.group.add(this.body);
    const u = this.u = UNIT * (d.size / 14) ** 0.36 * 1.0;
    const hip = this.hip = [(d.feet[0][0] + d.feet[1][0]) / 2, (d.feet[0][1] + d.feet[1][1]) / 2];
    const at = (p, z = 0) => new T.Vector3((p[0] - hip[0]) * u, (hip[1] - p[1]) * u, z);
    const [GX, GY] = d.grid;

    // skeleton: root, chest, neck/head, tail
    const bone = (p, parent) => { const b = new T.Bone(), w = at(p); b.userData.w = w; b.position.copy(w); if (parent) { b.position.sub(parent.userData.w); parent.add(b); } b.userData.rest = b.position.clone(); return b; };
    const root = this.root = bone(hip), chest = this.chest = bone([lerp(hip[0], d.neck[0], 0.45), lerp(hip[1], d.neck[1], 0.45)], root), head = this.head = bone([lerp(d.neck[0], d.eye[0], 0.3), lerp(d.neck[1], d.eye[1], 0.3)], chest), tail = this.tail = bone(d.tail, root);
    const bones = [root, chest, head, tail];

    const n = (GX + 1) * (GY + 1), pos = [], uv = [], si = [], sw = [], idx = [];
    const ax = at(d.neck), eye = at(d.eye), axis = eye.clone().sub(ax), al = axis.length(); axis.normalize();
    const tb = at(d.tail), tt = at(d.tailtip).sub(tb), tl = tt.length(); tt.normalize();
    const v = new T.Vector3();
    for (const s of [1, -1]) for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
      const px = i / GX * (d.w - 1), py = j / GY * (d.h - 1); v.copy(at([px, py]));
      const flat = clamp(v.clone().sub(tb).dot(tt) / tl, 0, 1); // the tail stays thin
      pos.push(v.x, v.y, s * (d.lift[j * (GX + 1) + i] * u * lerp(0.95, 0.3, smooth(0, 0.4, flat)) + 0.004)); uv.push(px / (d.w - 1), 1 - py / (d.h - 1));
      const h = smooth(-0.55 * al, 0.6 * al, v.clone().sub(ax).dot(axis)), t = smooth(-0.12, 0.3, v.clone().sub(tb).dot(tt) / tl);
      const c = (1 - h) * (1 - t) * smooth(-0.1, 0.5, v.x / Math.max(0.1, chest.userData.w.x + 0.2));
      si.push(0, 1, 2, 3); sw.push(Math.max(0, 1 - h - t - c), c, h * (1 - t), t);
    }
    for (let s = 0; s < 2; s++) for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const a = s * n + j * (GX + 1) + i, b = a + 1, c = a + GX + 1, e = c + 1;
      s ? idx.push(a, b, c, b, e, c) : idx.push(a, c, b, b, c, e);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    g.setIndex(idx); g.computeVertexNormals();
    const paint = (m) => new T.MeshStandardMaterial({ map: m, emissiveMap: m, emissive: '#fff', emissiveIntensity: 0.22, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.92, side: T.DoubleSide });
    this.skin = new T.SkinnedMesh(g, paint(map)); this.skin.castShadow = this.skin.receiveShadow = true; this.skin.frustumCulled = false;
    this.skin.add(root); this.skin.bind(new T.Skeleton(bones)); this.body.add(this.skin);

    // the beak: lower half hinged at the gape, with a warm mouth behind it
    const [jx, jy, jw, jh] = d.jaw, gape = d.beak[0], tip = d.beak.at(-1);
    this.jaw = new T.Group(); this.jaw.position.copy(at(gape)).sub(head.userData.w); head.add(this.jaw);
    for (const s of [1, -1]) {
      const q = new T.Mesh(new T.PlaneGeometry(jw * u, jh * u), paint(jawMap)); q.position.copy(at([jx + jw / 2, jy + jh / 2])).sub(at(gape)); q.position.z = s * 0.006; q.castShadow = true; this.jaw.add(q);
    }
    this.beakLen = at(tip).sub(at(gape)).length(); this.beakAngle = Math.atan2(gape[1] - tip[1], tip[0] - gape[0]);
    const mouth = new T.BufferGeometry(); mouth.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)); mouth.setIndex([0, 1, 2]);
    this.mouth = new T.Mesh(mouth, new T.MeshBasicMaterial({ color: '#c8452c', side: T.DoubleSide })); this.mouth.position.copy(this.jaw.position); head.add(this.mouth);

    // wings: colours come from the painted wing itself
    const im = map.image, sc = im.width / d.w, wingAt = (f, off = 0) => sample(im, lerp(d.shoulder[0], d.wingtip[0], f) * sc, (lerp(d.shoulder[1], d.wingtip[1], f) + off) * sc, 9 * sc);
    const mix = (c, k) => '#' + c.clone().multiplyScalar(k * 1.7).getHexString();
    const col = { primary: [mix(wingAt(0.92), 1.5), mix(wingAt(0.86), 1.75)], secondary: [mix(wingAt(0.7), 1.7), mix(wingAt(0.62), 1.5)], covert: [mix(wingAt(0.4), 1.6), mix(wingAt(0.48), 1.8)], lesser: [mix(wingAt(0.12), 1.6), mix(wingAt(0.2), 1.8)] };
    const len = at(d.wingtip).sub(at(d.shoulder)).length() * 1.28;
    this.wings = [1, -1].map((s) => { const w = new Wing(s, len, col); w.at = at([lerp(d.shoulder[0], d.wingtip[0], 0.08), lerp(d.shoulder[1], d.wingtip[1], 0.0) - 24], s * d.lift.reduce((a, b) => Math.max(a, b)) * u * 0.55); this.body.add(w.mesh); return w; });

    // legs: bent wire that always reaches the perch
    const wire = new T.MeshStandardMaterial({ color: d.legs, roughness: 0.8 }), rod = new T.CylinderGeometry(0.011, 0.014, 1, 6); rod.translate(0, 0.5, 0);
    this.legs = d.feet.map((f, k) => {
      const z = (k ? -1 : 1) * 0.075, parts = [0, 1].map(() => { const m = new T.Mesh(rod, wire); m.castShadow = true; this.group.add(m); return m; });
      const foot = new T.Group();
      for (const a of [-0.35, 0, 0.35, Math.PI]) { const t = new T.Mesh(rod, wire); t.scale.set(0.8, a === Math.PI ? 0.07 : 0.1, 0.8); t.rotation.set(0, a, -Math.PI / 2 - 0.35, 'YXZ'); foot.add(t); }
      this.group.add(foot); return { hip: at(f, z), parts, foot, z };
    });
    this.legLen = 0.26 * (d.size / 14) ** 0.36; this.tuck = 0;
    this.s = { open: 0, gaze: 0, tilt: 0, nextGaze: 0.5, breath: 0, flick: 0, span: 0, lift: 0, phase: 0, squat: 0, squatV: 0, tailV: 0, tailA: 0 };
    this.mode = 'perched'; this.voice = 0; this.pitch = 0.5; this.time = 0; this.perched(1);
  }
  // how much room it takes up on a perch, facing right
  get box() { const d = this.d, u = this.u, h = this.hip; return { l: -h[0] * u, r: (d.w - h[0]) * u, t: h[1] * u + this.legLen, b: (h[1] - d.h) * u + this.legLen }; }
  settle(p, f) { this.group.position.copy(p); this.facing = f; this.yaw = f > 0 ? 0 : Math.PI; this.group.rotation.set(0, this.yaw, 0); this.mode = 'perched'; }
  dispose() { this.group.removeFromParent(); this.skin.skeleton.dispose(); this.wings.forEach((w) => w.mesh.dispose()); this.group.traverse((o) => { o.geometry !== FEATHER && o.geometry?.dispose(); o.material?.map !== featherMap && o.material?.map?.dispose(); o.material?.dispose(); }); }
  perched(k) { this.body.position.y = this.legLen * k; }
  // voice 0..1 is how loud this bird's own sound is right now; pitch 0..1 where in its range
  sing(voice, pitch = 0.5) { this.voice = voice; this.pitch = pitch; }

  // fly from one point to a perch: a dip-and-rise path with bursts of wingbeats, then a braking flare
  flyTo(from, to, seconds = 2.6) {
    this.flight = { from: from.clone(), to: to.clone(), t: 0, T: seconds, mid: from.clone().lerp(to, 0.55).add(new T.Vector3(0, 0.55, 0.5)) };
    this.mode = 'flying'; this.group.position.copy(from);
    this.facing = to.x >= from.x ? 1 : -1; this.yaw = this.facing > 0 ? 0 : Math.PI; this.group.rotation.set(0, this.yaw, 0);
  }
  update(dt) {
    const s = this.s; this.time += dt; const t = this.time; dt = Math.min(dt, 0.05);
    let span = 0, lift = 0, twist = 0, pitch = 0, bank = 0, spread = 0, legs = 0, vel = 0;
    if (this.mode === 'flying') {
      const f = this.flight; f.t += dt; const k = clamp(f.t / f.T, 0, 1), e = 1 - (1 - k) ** 1.7; // slows into the perch
      const at = (q) => new T.Vector3().copy(f.from).multiplyScalar((1 - q) ** 2).addScaledVector(f.mid, 2 * q * (1 - q)).addScaledVector(f.to, q * q);
      const p = at(e), q = at(Math.min(1, e + 0.02)).sub(p), brake = smooth(0.62, 0.97, k);
      // small birds bound: a burst of beats lifts them, then they close their wings and dip
      const cyc = (f.t * 1.55) % 1, burst = Math.max(brake, smooth(0, 0.08, cyc) * (1 - smooth(0.56, 0.68, cyc)));
      p.y += Math.sin((cyc - 0.2) * Math.PI * 2) * 0.09 * (1 - smooth(0.5, 0.8, k)) * smooth(0, 0.1, k);
      this.group.position.copy(p);
      const hz = lerp(9, 12, brake); s.phase += dt * hz * Math.PI * 2;
      const beat = Math.sin(s.phase), down = Math.cos(s.phase) < 0;
      lift = lerp(0.35, lerp(0.95, 0.75, brake) * beat + 0.18, burst); vel = Math.cos(s.phase) * hz * burst;
      span = lerp(0.12, down ? 1 : 0.62, burst); span = s.span = damp(s.span, span, 40, dt); twist = lerp(0, down ? -0.25 : 0.4, burst) + brake * 0.5;
      const climb = Math.atan2(q.y, Math.hypot(q.x, q.z)); pitch = lerp(-0.62 + climb * 0.6, 0.22, brake); bank = clamp(q.z * 3, -0.35, 0.35) * (1 - brake);
      spread = brake; legs = smooth(0.6, 0.9, k);
      this.yaw = damp(this.yaw, (this.facing > 0 ? 0 : Math.PI) + clamp(-q.z * 6, -0.5, 0.5) * (1 - brake) * this.facing, 8, dt); this.group.rotation.y = this.yaw;
      if (k >= 1) { this.mode = 'perched'; s.squatV = -1.5; s.tailV = 7; this.landed?.(this); this.landT = 0; }
    } else {
      this.landT = (this.landT ?? 9) + dt; legs = 1;
      // wings shut with one last shuffle
      span = s.span = damp(s.span, this.landT < 0.14 ? 0.5 : 0, 13, dt); lift = lerp(-1.2, 0.5, smooth(0, 0.6, span)); vel = 0;
    }
    // crouch and tail are springs, so every landing and hop settles
    s.squatV += (-s.squat * 210 - s.squatV * 15) * dt; s.squat += s.squatV * dt;
    s.tailV += (-(s.tailA) * 130 - s.tailV * 9) * dt; s.tailA += s.tailV * dt;
    // idle life: breathing, quick head turns that stop dead, now and then a tail flick
    const quiet = this.mode === 'perched';
    if (quiet && t > s.nextGaze && this.voice < 0.15) { s.nextGaze = t + 0.5 + Math.random() * 2.2; s.gaze = (Math.random() - 0.5) * 1.5; s.tilt = (Math.random() - 0.5) * 0.45; if (Math.random() < 0.3) s.tailV += 3.5; }
    if (!quiet) s.gaze = s.tilt = 0;
    // beak: opens fast, closes a little slower; higher notes open wider, as in real songbirds
    const want = quiet ? clamp(this.voice * lerp(0.75, 1.15, this.pitch), 0, 1) : 0; s.open = damp(s.open, want, want > s.open ? 60 : 26, dt);
    this.song = damp(this.song || 0, this.voice > 0.08 ? 1 : 0, 3, dt);
    const gape = s.open * 0.78;
    this.jaw.rotation.z = this.d.shut - gape * 0.78; this.mouth.visible = gape > 0.02;
    if (this.mouth.visible) { const p = this.mouth.geometry.attributes.position, a = this.beakAngle, l = this.beakLen * 0.72; p.setXYZ(1, Math.cos(a) * l, Math.sin(a) * l, 0); p.setXYZ(2, Math.cos(a - gape * 0.78) * l * 0.92, Math.sin(a - gape * 0.78) * l * 0.92, 0); p.needsUpdate = true; }
    const h = this.head; h.rotation.y = damp(h.rotation.y, s.gaze * (1 - this.song * 0.8), 22, dt); h.rotation.x = damp(h.rotation.x, s.tilt, 22, dt);
    h.rotation.z = damp(h.rotation.z, -pitch * 0.75 + this.song * 0.2 + gape * 0.24, 20, dt);
    const br = Math.sin(t * 5.2) * 0.012 + s.open * 0.035 * Math.sin(t * 70) + this.song * 0.03; this.chest.scale.set(1 + br * 0.5, 1 + br * 0.5, 1 + br * 2.2); h.scale.set(1 / this.chest.scale.x, 1 / this.chest.scale.y, 1 / this.chest.scale.z);
    this.chest.rotation.z = this.song * 0.05;
    this.tail.rotation.z = s.tailA * 0.2 - this.song * 0.1 - spread * 0.55 + (quiet ? s.open * 0.03 * Math.sin(t * 31) : 0); this.tail.scale.z = 1 + spread * 5; this.tail.scale.y = 1 + spread * 0.2;
    this.body.rotation.set(bank, 0, damp(this.body.rotation.z, pitch + (quiet ? this.song * 0.06 : 0), 14, dt));
    this.body.position.y = this.legLen + s.squat * 0.6 - (quiet ? 0 : (1 - legs) * 0.05);
    for (const w of this.wings) { w.pose(span, lift, twist, vel, dt); w.mesh.visible = !quiet || span > 0.03; }
    this.legsTo(legs);
  }
  legsTo(k) {
    const up = new T.Vector3(0, 1, 0), v = new T.Vector3();
    this.body.updateMatrix();
    for (const L of this.legs) {
      const a = L.hip.clone().applyMatrix4(this.body.matrix), b = new T.Vector3(L.hip.x * 0.8, 0, L.z), tucked = a.clone().add(new T.Vector3(-0.12, 0.0, 0)); b.lerpVectors(tucked, b, k);
      const len = a.distanceTo(b), knee = a.clone().lerp(b, 0.42).add(v.set(-Math.sqrt(Math.max(0, (this.legLen * 0.62) ** 2 - (len / 2) ** 2)) - 0.02, 0, 0));
      [[a, knee], [knee, b]].forEach(([p, q], i) => { const m = L.parts[i]; m.position.copy(p); v.subVectors(q, p); m.scale.y = v.length() || 1e-3; m.quaternion.setFromUnitVectors(up, v.normalize()); m.visible = k > 0.05; });
      L.foot.position.copy(b); L.foot.visible = k > 0.05;
    }
  }
}
