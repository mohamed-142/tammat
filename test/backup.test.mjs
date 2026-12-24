import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanHabit, cleanSettings, dayNum, isoToNum, numToIso, parseBackup } from '../src/base.js';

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
test('a file from the old website keeps its habits, days, names and ticks', () => {
  const v = (from, days) => ({ from, days: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], ...days } });
  const old = { app: 'habit-tracker', version: 1, ticks: { '2026-12-04|walk': true, '2026-12-06|quran': true, '2026-12-05|gone': true, '2026-12-07|course': true },
    config: { v: 1, at: 5, tasks: { walk: { id: 'walk', name: 'المشي', link: 'https://example.com/', nameByDay: { 5: 'مشي الجمعة' } }, quran: { id: 'quran', name: 'ورد' }, gone: { id: 'gone', name: 'قديمة', deleted: true }, course: { id: 'course', name: 'دورة', completed: '2026-12-08' } },
      versions: [v('0000-01-01', { 1: ['course'], 5: ['gone', 'walk'] }), v('2026-12-06', { 0: ['quran'], 5: ['walk'], 6: ['quran'] })] } };
  const r = parseBackup(JSON.stringify(old), T), by = Object.fromEntries(r.habits.map((h) => [h.id, h]));
  assert.deepEqual(Object.keys(by).sort(), ['course', 'quran', 'walk']);
  assert.deepEqual(by.quran.days, [1, 1, 0, 0, 0, 0, 0]); assert.deepEqual(by.walk.days, [0, 0, 0, 0, 0, 0, 1]);
  assert.deepEqual([by.walk.dn, by.walk.since, by.quran.since], [{ 6: 'مشي الجمعة' }, '2026-12-04', '2026-12-06']);
  assert.deepEqual([by.course.forever, by.course.foreverOn, by.walk.remind], [true, '2026-12-08', false]);
  assert.deepEqual(Object.keys(r.done).sort(), ['2026-12-04:walk', '2026-12-06:quran', '2026-12-07:course']);
});
test('settings in a file are checked one by one', () => {
  assert.deepEqual(cleanSettings({ theme: 'dark', acc: 'x', mt: '99:00', et: '21:30', tg: { pray: true, junk: 1 }, prAdj: { fajr: 3, asr: 900 } }), { theme: 'dark', et: '21:30', tg: { pray: false }, prAdj: { fajr: 3 } });
});
