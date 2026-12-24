import assert from 'node:assert/strict';
import test from 'node:test';
import { prayerMinutes } from '../src/prayer.js';
import { findPlaces, nearestCity, nearestPlace, placeById, places } from '../src/places.js';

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
  assert.equal(nearestPlace(30.05, 31.24).id, 'cairo'); assert.equal(nearestPlace(31.04, 31.38).en, 'Dakahlia'); assert.equal(nearestPlace(21.42, 39.83).id, 'makkah');
});
test('every city gives six prayer times', () => places().forEach((c) => { const t = prayerMinutes(c, c.m, new Date(2027, 5, 21, 12)); assert.ok(t.every(Number.isFinite), c.en + ' ' + t); }));
test('ids stay readable from saved data', () => { assert.equal(placeById('cairo').ar, 'القاهرة'); const t = places().find((c) => c.en === 'Tanta'); assert.equal(placeById(t.id), t); assert.equal(placeById('nope'), undefined); });

// Real spots (landmarks and neighbourhoods), with the phone's time zone and the city each one is in
const SPOTS = `Africa/Cairo|Cairo|30.0444,31.2357 30.0911,31.3225 30.1100,31.3400 30.1219,31.4056 30.0561,31.3300 30.0600,31.3600 29.9602,31.2569 29.9700,31.3000 30.0150,31.2950 30.0800,31.2450 30.0950,31.2550 30.1310,31.3190 30.1530,31.3350 30.0730,31.2830 30.0600,31.2200 29.9850,31.2300 30.0600,31.6300
Africa/Cairo|Giza|30.0380,31.2110 30.0560,31.2000 30.0760,31.2080 29.9870,31.1400 30.0170,31.1700 29.9660,31.1000
Africa/Cairo|Shubra al Khaymah|30.1240,31.2600 30.1420,31.2750
Africa/Cairo|6th of October City|29.9720,30.9440 29.9400,30.9100
Africa/Cairo|Ash-Shaykh Zayid|30.0420,30.9760
Africa/Cairo|New Cairo|30.0300,31.4700 30.0080,31.4300
Africa/Cairo|El Shorouk|30.1400,31.6100
Africa/Cairo|New Administrative Capital|30.0100,31.7300
Africa/Cairo|Halwan|29.8500,31.3300
Africa/Cairo|Al-Ubur|30.2280,31.4700
Africa/Cairo|Alexandria|31.2156,29.9553 31.2800,30.0170 31.1000,29.7700
Africa/Cairo|Al Mansurah|31.0400,31.3780
Africa/Cairo|Tanta|30.7900,31.0000
Asia/Riyadh|Riyadh|24.7743,46.6576 24.5800,46.7700 24.8200,46.7800
Asia/Riyadh|Jeddah|21.5430,39.1700 21.7500,39.1300
Asia/Riyadh|Makkah|21.4225,39.8262 21.3500,39.9800
Asia/Riyadh|Madinah|24.4672,39.6111
Asia/Riyadh|Khobar|26.2800,50.2080
Asia/Riyadh|Dammam|26.4200,50.0900
Asia/Riyadh|Dhahran|26.3000,50.1400
Asia/Dubai|Dubai|25.2048,55.2708 25.0800,55.1400 25.1200,55.3800
Asia/Dubai|Sharjah|25.3460,55.4200
Asia/Dubai|Ajman|25.4100,55.4450
Asia/Dubai|Abu Dhabi|24.4539,54.3773
Asia/Dubai|Musaffah|24.3500,54.5200
Asia/Kuwait|Kuwait City|29.3700,47.9780
Asia/Kuwait|As Salimiyah|29.3300,48.0700
Asia/Qatar|Doha|25.2854,51.5310
Asia/Qatar|Lusail|25.3700,51.4800
Asia/Bahrain|Manama|26.2280,50.5860
Asia/Amman|Amman|31.9539,35.9106
Asia/Amman|Zarqa|32.0700,36.0880
Asia/Baghdad|Baghdad|33.3152,44.3661
Asia/Baghdad|Sadr City|33.3800,44.4600
Africa/Casablanca|Casablanca|33.5731,-7.5898 33.5300,-7.6500
Africa/Casablanca|Rabat|34.0209,-6.8416
Africa/Casablanca|Sale|34.0500,-6.8000
Africa/Tunis|Tunis|36.8065,10.1815
Africa/Algiers|Algiers|36.7538,3.0588
Africa/Khartoum|Khartoum|15.5900,32.5300
Africa/Khartoum|Omdurman|15.6600,32.4800
Europe/Istanbul|Istanbul|41.0082,28.9784 40.9900,29.0300 41.0800,29.0100
Europe/Istanbul|Ankara|39.9208,32.8541
Europe/London|London|51.5074,-0.1278 51.5450,-0.0050 51.3760,-0.0980
Europe/London|Birmingham|52.4862,-1.8904
Europe/London|Manchester|53.4808,-2.2426
Europe/Paris|Paris|48.8566,2.3522 48.9360,2.3570
Europe/Berlin|Berlin|52.5200,13.4050
America/New_York|New York|40.7580,-73.9855
America/New_York|Brooklyn|40.6782,-73.9442
America/New_York|Toronto|43.6532,-79.3832
Asia/Karachi|Karachi|24.8607,67.0011 24.9300,67.1200
Asia/Karachi|Lahore|31.5204,74.3587
Asia/Karachi|Rawalpindi|33.6000,73.0500
Asia/Karachi|Islamabad|33.7100,73.0600
Asia/Kolkata|Delhi|28.6139,77.2090
Asia/Kolkata|Mumbai|19.0760,72.8777
Asia/Jakarta|Jakarta|-6.2088,106.8456 -6.3000,106.8200
Asia/Kuala_Lumpur|Kuala Lumpur|3.1390,101.6869
Asia/Kuala_Lumpur|Johor Bahru|1.4900,103.7400
Asia/Singapore|Singapore|1.3521,103.8198 1.4360,103.7860
Asia/Hebron|Jerusalem|31.7780,35.2350
Asia/Hebron|Gaza|31.5000,34.4600`;
test('the location of the phone names the right city, in Greater Cairo and around the world', () => SPOTS.split('\n').forEach((row) => {
  const [tz, city, pts] = row.split('|');
  pts.split(' ').forEach((p) => { const [lat, lng] = p.split(',').map(Number); assert.equal(nearestCity(lat, lng, tz).en, city, p + ' is in ' + city); });
}));
test('an approximate position in Cairo or Giza never turns into Shubra El Kheima', () => {
  for (let lat = 29.93; lat <= 30.09; lat += 0.01) for (let lng = 31.1; lng <= 31.4; lng += 0.01) assert.notEqual(nearestPlace(lat, lng, 'Africa/Cairo').en, 'Qalyubia', lat.toFixed(2) + ',' + lng.toFixed(2));
});
test('in Egypt the location is named by its governorate', () => Object.entries({
  القاهرة: '30.0444,31.2357 30.0911,31.3225 29.9602,31.2569 30.1530,31.3350 30.0300,31.4700 29.8500,31.3300 30.1400,31.6100 30.0600,31.6300 30.0600,31.2200 30.1219,31.4056', الجيزة: '30.0380,31.2110 30.0560,31.2000 29.9870,31.1400 29.9720,30.9440 30.0420,30.9760 29.8500,31.2500',
  القليوبية: '30.1240,31.2600 30.4600,31.1800 30.2280,31.4700 30.3550,31.2010', الإسكندرية: '31.2156,29.9553 31.2800,30.0170 31.1000,29.7700', الدقهلية: '31.0400,31.3780 30.7190,31.2590', الغربية: '30.7900,31.0000 30.9700,31.1600', المنوفية: '30.5500,31.0100 30.3700,30.5100',
  الشرقية: '30.5900,31.5000 30.2960,31.7460', السويس: '29.9700,32.5300', بورسعيد: '31.2600,32.3000', الإسماعيلية: '30.6000,32.2700', 'البحر الأحمر': '27.2600,33.8100', 'جنوب سيناء': '27.9100,34.3300', مطروح: '31.3500,27.2400', الأقصر: '25.7000,32.6400 25.2900,32.5500', أسوان: '24.0900,32.9000', أسيوط: '27.1800,31.1800', سوهاج: '26.5600,31.7000',
}).forEach(([name, pts]) => pts.split(' ').forEach((p) => { const c = nearestPlace(...p.split(',').map(Number), 'Africa/Cairo'); assert.equal(c.ar, name, p); assert.equal(placeById(c.id), c); })));
