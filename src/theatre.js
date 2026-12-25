// The company: who is on the bough, how they come and go, and whose beak follows the sound.
import * as T from 'three';
import { Stage } from './stage.js';
import { makeBird } from './bird.js';
const ENV = 8; // seconds of beak movement noted down for the replay
export class Theatre {
  constructor(host, birds, still, size) { this.stage = new Stage(host, size); this.data = birds; this.still = still; this.on = new Map(); this.coming = new Set(); }
  has(k) { return this.on.has(k) || this.coming.has(k); }
  // resolves to the actor, or null if it was called off while its picture loaded
  async enter(k, id, shade, extra = {}) {
    if (this.has(k)) return this.on.get(k); this.coming.add(k); const run = this.run; let bird; try { bird = await makeBird(id, this.data[id], shade); } finally { if (run === this.run) this.coming.delete(k); }
    if (run !== this.run) { bird.dispose(); return null; }
    let seat; while (!(seat = this.stage.takePerch(k, bird.box))) { const old = [...this.on.values()].filter((a) => !a.leaving).sort((a, b) => a.seen - b.seen)[0]; if (!old) { bird.dispose(); return null; } this.drop(old); } // a full bough: the one unheard longest makes room
    const a = { k, bird, seat, seen: performance.now(), voice: 0, pitch: 0.5, env: '', wait: 0, ...extra }; this.on.set(k, a); this.stage.bough.add(bird.group);
    if (this.still) { bird.settle(seat.p, seat.f); a.down = true; } else {
      const from = seat.p.clone().add(new T.Vector3(-seat.f * (this.stage.halfW + 1.6), 1.7 + Math.random() * 0.5, 1.2)); bird.landed = () => { this.stage.bounce(1 + this.data[id].size / 30); a.down = true; bird.landed = null; }; bird.flyTo(from, seat.p, 2.4);
    }
    return a;
  }
  leave(k) {
    const a = this.on.get(k); if (!a || a.leaving) return; if (this.still) return this.drop(a);
    a.leaving = true; const p = a.bird.group.position, s = a.seat.f; a.bird.landed = () => this.drop(a); a.bird.flyTo(p, p.clone().add(new T.Vector3(s * (this.stage.halfW + 2.4), 2.4, 1.4)), 2.2);
  }
  drop(a) { a.gone = true; this.on.delete(a.k); this.stage.freePerch(a.k); a.bird.dispose(); }
  clear() { this.run = (this.run || 0) + 1; this.coming.clear(); for (const a of [...this.on.values()]) this.drop(a); }
  // voice(actor, dt) -> { level, pitch } says how loud that bird's own sound is now
  update(dt, voice) {
    for (const a of [...this.on.values()]) {
      const v = a.down && !a.leaving ? voice(a, dt) : null; a.voice = v?.level || 0; a.pitch = v?.pitch ?? 0.5; a.bird.sing(a.voice, a.pitch); a.bird.update(dt);
      if (a.down && a.note && a.env.length < ENV * 10) { a.wait += dt; while (a.wait >= 0.1) { a.wait -= 0.1; a.env += Math.min(9, a.voice * 9.99 | 0); } if (a.env.length >= ENV * 10) { a.note(a); a.note = null; } }
    }
    this.stage.update(dt, this.still);
  }
}
