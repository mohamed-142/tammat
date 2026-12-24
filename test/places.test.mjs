import assert from 'node:assert/strict';
import test from 'node:test';
import { prayerMinutes } from '../src/prayer.js';
import { findPlaces, nearestPlace, placeById, places } from '../src/places.js';

const norm = (t) => String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
const first = (q) => findPlaces(norm(q), norm)[0].en;

test('towns are found by Arabic or English name, however they are spelled', () => {
  assert.equal(first('المنصوره'), 'Al Mansurah'); assert.equal(first('منصورة'), 'Al Mansurah'); assert.equal(first('طنطا'), 'Tanta'); assert.equal(first('tanta'), 'Tanta');
  assert.equal(first('القاهرة'), 'Cairo'); assert.equal(first('اسكندريه'), 'Alexandria'); assert.equal(first('المدينة'), 'Madinah'); assert.equal(findPlaces(norm('zzzz'), norm).length, 0);
});
test('no city is listed twice and every one has a zone the phone knows', () => {
  const all = places(); assert.equal(new Set(all.map((c) => c.id)).size, all.length);
  assert.equal(all.filter((c) => c.ar === 'القاهرة').length, 1);
  new Set(all.map((c) => c.tz)).forEach((tz) => new Intl.DateTimeFormat('en', { timeZone: tz }));
});
test('a spot on the map gets the name of its city', () => {
  assert.equal(nearestPlace(30.05, 31.24).id, 'cairo'); assert.equal(nearestPlace(31.04, 31.38).en, 'Al Mansurah'); assert.equal(nearestPlace(21.42, 39.83).id, 'makkah');
});
test('every city gives six prayer times', () => places().forEach((c) => { const t = prayerMinutes(c, c.m, new Date(2027, 5, 21, 12)); assert.ok(t.every(Number.isFinite), c.en + ' ' + t); }));
test('ids stay readable from saved data', () => { assert.equal(placeById('cairo').ar, 'القاهرة'); const t = places().find((c) => c.en === 'Tanta'); assert.equal(placeById(t.id), t); assert.equal(placeById('nope'), undefined); });
