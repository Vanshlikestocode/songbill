// May this bird come on stage? The same rule that was tested on expert-marked recordings (PRD.md). Don't tune it here.
export const RULE = { T: 0.5, strong: 0.8, need: 4, span: 5, geo: 0.1, prior: 0.6 };
export class Rule {
  constructor(names) { this.pos = new Map(names.ix.map((ix, i) => [ix, i])); this.geoOf = names.geo; this.past = []; }
  setPlace(scores) { this.place = scores; }
  likely(i) { const g = this.geoOf[i]; return g < 0 ? 0 : this.place[g]; }
  // one window's scores in; birds that have earned their entrance out, as indexes into names. adj holds every adjusted score.
  push(ix, sc) {
    const now = new Map();
    ix.forEach((x, k) => {
      const i = this.pos.get(x); if (i === undefined) return; const g = this.likely(i); if (g < RULE.geo) return;
      const p = Math.min(1 - 1e-4, Math.max(1e-4, sc[k])); now.set(i, 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + RULE.prior * Math.log(Math.min(1, Math.max(0.02, g)))))));
    });
    this.past.push(now); if (this.past.length > RULE.span) this.past.shift(); this.adj = now;
    return [...now].filter(([i, p]) => p >= RULE.T && this.past.filter((w) => w.get(i) >= RULE.T).length >= RULE.need && this.past.some((w) => w.get(i) >= RULE.strong)).map(([i]) => i);
  }
}
