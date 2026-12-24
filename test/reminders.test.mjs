import assert from 'node:assert/strict';
import test from 'node:test';
import { Base, numToIso } from '../src/base.js';
import { PRAYER } from '../src/prayer-data.js';
import { prayerMinutes } from '../src/prayer.js';
import { applyMarks, planReminders } from '../src/reminders.js';

process.env.TZ = 'Africa/Cairo';
const NOW = new Date('2026-12-24T14:00:00+02:00'), ALL = [1, 1, 1, 1, 1, 1, 1], T = '2026-12-24';
class App extends Base {
  now() { return NOW; } prLang() { return 'ar'; } ar(n) { return String(n); } dwN(n) { return n + ' أيام'; }
  prCity() { return PRAYER.C[0]; }
  prTimes(s, off) { const r = prayerMinutes(PRAYER.C[0], 'egypt', this.dt(off)); return { fajr: r[0], dhuhr: r[2], asr: r[3], maghrib: r[4], isha: r[5] }; }
}
const habit = (id, o) => ({ id, name: id, kind: 'once', target: 0, a: 't', off: 0, tm: '18:00', days: ALL, remind: true, since: '2026-12-01', ...o });
const app = (habits, o) => new App({ saved: { onb: true, habits, tg: { morning: false, evening: false }, ...o } });
const times = (p, key) => p.filter((x) => x.key.endsWith(':' + key)).map((x) => x.wall || new Date(x.at).toISOString());

test('a clock habit fires every day from today, and not when it is done or past', () => {
  assert.deepEqual(times(planReminders(app([habit('a')]), NOW), 'a').slice(0, 2), [T + 'T18:00', '2026-12-25T18:00']);
  assert.equal(times(planReminders(app([habit('a')], { done: { [T + ':a']: true } }), NOW), 'a')[0], '2026-12-25T18:00');
  assert.equal(times(planReminders(app([habit('a', { tm: '09:00' })]), NOW), 'a')[0], '2026-12-25T09:00');
});
test('chosen days, finished habits, switches', () => {
  assert.equal(times(planReminders(app([habit('a', { days: [0, 0, 0, 0, 0, 0, 1] })]), NOW), 'a')[0], '2026-12-25T18:00');
  assert.deepEqual(planReminders(app([habit('a', { forever: true, foreverOn: T })]), NOW), []);
  assert.deepEqual(planReminders(app([habit('a')], { tg: { notif: false } }), NOW), []);
  assert.deepEqual(planReminders(app([habit('a', { remind: false })]), NOW), []);
});
test('a prayer habit follows the prayer time of each day', () => {
  const p = times(planReminders(app([habit('a', { a: 'fajr', off: 20 })], { tg: { pray: true, morning: false, evening: false } }), NOW), 'a');
  assert.equal(p[0], '2026-12-25T03:36:00.000Z'); // Fajr 5:16 in Cairo + 20 minutes
  assert.notEqual(p[0].slice(11), p[20].slice(11));
});
test('a weekly goal goes quiet once it is met', () => {
  const done = { '2026-12-20:a': true, '2026-12-22:a': true };
  assert.equal(times(planReminders(app([habit('a', { wt: 2 })], { done }), NOW), 'a')[0], '2026-12-26T18:00');
});
test('the evening reminder counts what is left', () => {
  const p = planReminders(app([habit('a', { remind: false }), habit('b', { remind: false })], { done: { [T + ':a']: true }, tg: { morning: false } }), NOW);
  assert.deepEqual([p[0].left, p[0].bodies.length, p[1].left.length], [[T + ':b'], 1, 2]);
});
test('thirty days, in order, with one key per habit and day', () => {
  const p = planReminders(app([habit('a'), habit('b', { tm: '07:00' })], { tg: {} }), NOW);
  assert.ok(p.every((x, i) => !i || x.at >= p[i - 1].at)); assert.equal(new Set(p.map((x) => x.key)).size, p.length);
});
test('marks from notifications reach the record, and a count habit gets its full count', () => {
  const x = applyMarks(app([habit('a'), habit('c', { kind: 'count', target: 8 })]), [T + ':a', T + ':c', T + ':gone', 'x:a']);
  assert.deepEqual(x, { done: { [T + ':a']: true, [T + ':c']: true }, cnt: { [T + ':c']: 8 } });
  assert.equal(applyMarks(app([habit('a')]), [T + ':gone']), null);
});
