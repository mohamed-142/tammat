import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanHabit } from '../src/base.js';
import { sampleYear } from '../src/sample.js';

test('the made-up year covers a whole year, fits the habits, and never rings', () => {
  const s = sampleYear(new Date(2026, 11, 24, 15), 'ar'), by = Object.fromEntries(s.habits.map((h) => [h.id, h])), keys = Object.keys(s.done).sort();
  assert.equal(keys[0].slice(0, 10), '2025-12-24');
  assert.equal(keys.at(-1).slice(0, 10), '2026-12-24');
  assert.equal(new Set(keys.map((k) => k.slice(0, 7))).size, 13);
  s.habits.forEach((h) => assert.ok(cleanHabit(h, '2026-12-24')));
  Object.keys(s.cnt).forEach((k) => { const h = by[k.slice(11)]; assert.ok(s.cnt[k] <= h.target); assert.equal(s.cnt[k] >= h.target, !!s.done[k]); });
  keys.forEach((k) => { const h = by[k.slice(11)], d = k.slice(0, 10); assert.ok(d >= h.since && !(h.foreverOn && d >= h.foreverOn)); });
  assert.equal(s.tg.notif, false);
  assert.equal(s.auto, false);
});
