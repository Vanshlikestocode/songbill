import test from 'node:test';
import assert from 'node:assert/strict';
import { Diary, dayKey } from '../src/diary.js';
import { Trust } from '../src/listen.js';
import { Cast, band } from '../src/cast.js';
import { sunAltitude, season, week } from '../src/sun.js';
const store = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
const T0 = new Date(2026, 4, 3, 6, 10).getTime(), DAY = 864e5;
test('first ever, first today, a second visit, and still singing are told apart', () => {
  const d = new Diary(store()); assert.equal(d.heard('A b', 'B', T0), 'life'); assert.equal(d.heard('A b', 'B', T0 + 5e3), null); assert.equal(d.heard('A b', 'B', T0 + 9e5), 'again'); assert.equal(d.heard('A b', 'B', T0 + DAY), 'day'); assert.equal(d.life()[0].days, 2); assert.equal(d.peek(dayKey(T0)).birds['A b'].n, 2);
});
test('"not this bird" removes it from day, playbill and replay until tomorrow, and can be undone', () => {
  const s = store(), d = new Diary(s); d.heard('A b', 'B', T0); d.act({ sci: 'A b', t: T0, env: '123' }); const undo = d.not('A b', T0);
  assert.equal(d.life().length, 0); assert.equal(d.peek(dayKey(T0)).acts.length, 0); assert.ok(d.barred('A b', T0 + 1000)); assert.ok(!d.barred('A b', T0 + DAY)); d.act({ sci: 'A b', t: T0, env: '9' }); assert.equal(d.peek(dayKey(T0)).acts.length, 0);
  undo(); assert.equal(new Diary(s).life().length, 1); assert.equal(d.peek(dayKey(T0)).acts.length, 1); assert.ok(!d.barred('A b', T0));
});
test('the next morning still offers the last playbill', () => { const d = new Diary(store()); d.heard('A b', 'B', T0); assert.equal(d.latest(T0 + DAY), dayKey(T0)); d.heard('A b', 'B', T0 + DAY); assert.equal(d.latest(T0 + DAY), dayKey(T0 + DAY)); assert.equal(new Diary(store()).latest(T0), dayKey(T0)); });
test('a broken or full store does not stop the show', () => {
  const d = new Diary({ getItem: () => '{oops', setItem: () => { throw new Error('full'); }, removeItem() {} }); assert.equal(d.heard('A b', 'B', T0), 'life'); assert.ok(d.full);
});
test('the beak shuts when the ear says the sound is somebody else, and is ready again after quiet', () => {
  const t = new Trust(); assert.ok(t.ok('r')); t.heard('r', 0.9, true); assert.ok(t.ok('r')); t.heard('r', 0.01, true); assert.ok(!t.ok('r')); t.heard('r', 0.6, true); assert.ok(t.ok('r')); t.heard('r', 0, true); for (let i = 0; i < 6; i++) t.heard('r', 0, false); assert.ok(t.ok('r'));
});
test('a bird without a portrait gets a plain shape, never somebody else\'s portrait', () => {
  const c = new Cast({ robin: { sci: 'Erithacus rubecula' }, blackbird: { sci: 'Turdus merula' }, housesparrow: { sci: 'Passer domesticus' } }); assert.deepEqual(c.of('Erithacus rubecula', 'European Robin'), { id: 'robin', shade: false }); assert.deepEqual(c.of('Turdus pilaris', 'Fieldfare'), { id: 'blackbird', shade: true }); assert.equal(c.of('Corvus corax', 'Common Raven').shade, true); assert.ok(band('robin')[1] > band('robin')[0]);
});
test('sun, seasons and weeks', () => {
  assert.ok(sunAltitude(new Date('2026-06-21T12:00Z'), 51.5, 0).alt > 60); assert.ok(sunAltitude(new Date('2026-12-21T00:00Z'), 51.5, 0).alt < -50); assert.equal(season(new Date(2026, 11, 25), 52), 'winter'); assert.equal(season(new Date(2026, 11, 25), -33), 'summer'); assert.equal(week(new Date(2026, 0, 1)), 1); assert.equal(week(new Date(2026, 11, 31)), 48);
});
