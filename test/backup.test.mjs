import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanHabit, dayNum, isoToNum, numToIso, parseBackup } from '../src/base.js';

const T = '2026-12-24', habit = (o) => ({ id: 'a', name: 'المشي', kind: 'once', a: 'none', days: [1, 1, 1, 1, 1, 1, 1], since: '2026-12-01', ...o });
const file = (o) => JSON.stringify({ app: 'tammat', format: 'habits-backup', version: 1, habits: [habit()], done: {}, cnt: {}, ...o });

test('dates go to a day number and back, across a leap day and a clock change', () => {
  for (const s of ['2024-02-29', '2026-04-24', '2026-10-30', '2027-01-01']) assert.equal(numToIso(isoToNum(s)), s);
  assert.equal(dayNum(new Date(2027, 0, 1, 0, 5)) - dayNum(new Date(2026, 11, 31, 23, 55)), 1);
  assert.ok(Number.isNaN(isoToNum('24-12-2026')));
});
test('a habit with strange fields is made safe', () => {
  const h = cleanHabit(habit({ a: 'x', off: 9999, tm: '25:00', days: 'all', color: 'red', link: 5, kind: 'count', target: -3 }), T);
  assert.deepEqual([h.a, h.off, h.tm, h.days.length, h.color, h.link, h.kind], ['none', 0, '20:00', 7, undefined, undefined, 'once']);
  assert.equal(cleanHabit({ id: 'a', name: ' ' }, T), null);
});
test('files that are not backups are refused', () => {
  for (const x of ['', '[]', '{}', 'null', '{"format":"habits-backup"}', file({ habits: [{ id: 1 }] })]) assert.equal(parseBackup(x, T), null);
});
test('only records of known habits on real days are restored', () => {
  const r = parseBackup(file({ done: { '2026-12-20:a': true, '2026-12-21:b': true, 'x:a': true, '2026-12-22:a': 'yes' }, cnt: { '2026-12-20:a': 5, '2026-12-21:a': -1 } }), T);
  assert.deepEqual([r.done, r.cnt], [{ '2026-12-20:a': true }, { '2026-12-20:a': 5 }]);
});
test('a habit starts at its first record when that is earlier', () => assert.equal(parseBackup(file({ done: { '2026-11-05:a': true } }), T).habits[0].since, '2026-11-05'));
