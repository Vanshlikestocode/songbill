// What was heard, day by day. Kept in this browser only; no sound, just names, times and how the beak moved.
const GAP = 60e3, KEY = 'songbill-diary', ACTS = 40;
export const dayKey = (t) => { const d = new Date(t); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-'); };
export class Diary {
  constructor(store) { this.store = store; try { this.days = JSON.parse(store.getItem(KEY)) || {}; } catch { this.days = {}; } }
  save() { try { this.store.setItem(KEY, JSON.stringify(this.days)); this.full = false; } catch { this.full = true; } }
  day(k) { return this.days[k] ||= { birds: {}, not: [], acts: [] }; }
  peek(k) { return this.days[k] || { birds: {}, not: [], acts: [] }; }
  // returns 'life' the first time ever, 'day' the first time today, 'again' for a new visit, null while it keeps singing
  heard(sci, name, t) {
    const d = this.day(dayKey(t)), b = d.birds[sci]; if (b) { const again = t - b.last > GAP; b.last = t; if (again) b.n++; this.save(); return again ? 'again' : null; }
    const life = !this.life().some((x) => x.sci === sci); d.birds[sci] = { name, first: t, last: t, n: 1 }; this.save(); return life ? 'life' : 'day';
  }
  barred(sci, t) { return this.peek(dayKey(t)).not.includes(sci); }
  // "not this bird": out of the day, the playbill and the replay, and not let back in until tomorrow. Gives back a way to undo it.
  not(sci, t) {
    const d = this.day(dayKey(t)), was = d.birds[sci], acts = d.acts.filter((a) => a.sci === sci); delete d.birds[sci]; d.acts = d.acts.filter((a) => a.sci !== sci); if (!d.not.includes(sci)) d.not.push(sci); this.save();
    return () => { d.not = d.not.filter((x) => x !== sci); if (was) d.birds[sci] = was; d.acts = [...d.acts, ...acts].sort((a, b) => a.t - b.t); this.save(); };
  }
  act(a) { const d = this.day(dayKey(a.t)); if (d.not.includes(a.sci)) return; d.acts.push(a); if (d.acts.length > ACTS) d.acts.splice(1, 1); for (const k in this.days) if (k !== dayKey(a.t)) this.days[k].acts = []; this.save(); }
  life() {
    const m = new Map(); for (const k of Object.keys(this.days).sort()) for (const [sci, b] of Object.entries(this.days[k].birds)) { const e = m.get(sci) || { sci, name: b.name, first: b.first, days: 0, months: new Set() }; e.days++; e.months.add(new Date(b.first).getMonth()); m.set(sci, e); }
    return [...m.values()];
  }
  // the day to print: today, or the latest day that had birds
  latest(t) { const has = (k) => this.days[k] && Object.keys(this.days[k].birds).length, k = dayKey(t); return has(k) ? k : Object.keys(this.days).filter(has).sort().at(-1) || k; }
  clear() { this.days = {}; this.store.removeItem(KEY); }
}
