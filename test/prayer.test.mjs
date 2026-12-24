import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { PRAYER, prayerDates, prayerMinutes } from '../src/prayer.js';

const known = JSON.parse(fs.readFileSync(new URL('./prayer-2026-12-19.json', import.meta.url)));
const day = (y, m, d) => new Date(y, m - 1, d, 12), city = (id) => PRAYER.C.find((c) => c.id === id);

test('every city and method matches the approved times for 19 December 2026', () => {
  for (const [id, methods] of Object.entries(known)) for (const [m, want] of Object.entries(methods)) {
    const got = prayerMinutes(city(id), m, day(2026, 12, 19));
    want.forEach((w, i) => assert.ok(Math.abs(got[i] - w) <= 1, `${id} ${m} #${i}: ${got[i]} instead of ${w}`));
  }
});
test('Umm al-Qura: Isha is two hours after Maghrib in Ramadan only', () => {
  const gap = (d) => { const p = prayerDates(city('makkah'), 'umm', d); return Math.round((p.isha - p.maghrib) / 6e4); };
  assert.equal(gap(day(2027, 2, 15)), 120); assert.equal(gap(day(2026, 12, 19)), 90);
});
test('the times stay in order all year in every city', () => {
  for (const c of PRAYER.C) for (let i = 0; i < 365; i += 7) { const t = prayerMinutes(c, c.m, day(2027, 1, 1 + i)); for (let k = 1; k < 6; k++) assert.ok(t[k] > t[k - 1], `${c.id} day ${i}: ${t}`); assert.ok(t[6] >= t[3]); }
});
