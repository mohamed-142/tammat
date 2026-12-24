// Prayer times, worked out on the phone with adhan-js.
import { CalculationMethod, Coordinates, HighLatitudeRule, Madhab, PolarCircleResolution, PrayerTimes } from 'adhan';
import { PRAYER } from './prayer-data.js';

export { PRAYER };

const METHOD = {
  egypt: 'Egyptian', umm: 'UmmAlQura', mwl: 'MuslimWorldLeague', isna: 'NorthAmerica', karachi: 'Karachi', turkey: 'Turkey',
  dubai: 'Dubai', kuwait: 'Kuwait', qatar: 'Qatar', singapore: 'Singapore', tehran: 'Tehran', moon: 'MoonsightingCommittee',
};

const clocks = {};
export function zoneMinutes(tz, date) {
  const f = clocks[tz] || (clocks[tz] = new Intl.DateTimeFormat('en-GB-u-nu-latn', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }));
  const p = {};
  f.formatToParts(date).forEach((x) => { p[x.type] = x.value; });
  return Number(p.hour) * 60 + Number(p.minute);
}
export const cityMinutes = (city, date) => zoneMinutes(city.tz, date);

const hijriMonth = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' });

// The prayer moments of one calendar day, as real Date values.
export function prayerDates(city, methodKey, day, hanafi) {
  const p = CalculationMethod[METHOD[methodKey] || 'MuslimWorldLeague']();
  const at = new Coordinates(city.lat, city.lng);
  p.highLatitudeRule = HighLatitudeRule.recommended(at);
  p.polarCircleResolution = PolarCircleResolution.AqrabYaum;
  p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  // Umm al-Qura sets Isha two hours after Maghrib in Ramadan, instead of an hour and a half
  if (methodKey === 'umm' && parseInt(hijriMonth.format(day), 10) === 9) p.adjustments.isha = 30;
  const t = new PrayerTimes(at, new Date(day.getFullYear(), day.getMonth(), day.getDate()), p);
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
}

// [fajr, sunrise, dhuhr, asr, maghrib, isha, asr (Hanafi)] in minutes from midnight on the city's clock.
const memo = new Map();
export function prayerMinutes(city, methodKey, day) {
  const k = [city.id, city.lat, city.lng, methodKey, day.getFullYear(), day.getMonth(), day.getDate()].join('|');
  let v = memo.get(k);
  if (!v) {
    if (memo.size > 200) memo.clear();
    const a = prayerDates(city, methodKey, day, false), b = prayerDates(city, methodKey, day, true);
    v = [a.fajr, a.sunrise, a.dhuhr, a.asr, a.maghrib, a.isha, b.asr].map((d) => zoneMinutes(city.tz, d));
    if (v[5] < v[4]) v[5] += 1440; // Isha after midnight in northern summers
    memo.set(k, v);
  }
  return v;
}
