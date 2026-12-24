// A made-up year of habits. Only the separate "full year" test app (app.tammat.habits.year) starts with it,
// so that the screens can be tried with a long record. The real app never uses it.
import { dayNum, numToIso } from './base.js';

const ALL = [1, 1, 1, 1, 1, 1, 1]; // Saturday first
// how: the share of days it gets done on an ordinary day; from, to: days before today
const HABITS = [
  { id: 'y1', n: ['أذكار الصباح', 'Morning adhkar'], a: 'fajr', off: 20, how: 0.86, color: '1' },
  { id: 'y2', n: ['الصلوات الخمس في وقتها', 'Five prayers on time'], kind: 'count', target: 5, how: 0.88, color: '2' },
  { id: 'y3', n: ['شرب الماء', 'Drink water'], kind: 'count', target: 8, how: 0.74, color: '3' },
  { id: 'y4', n: ['المشي ٢٠ دقيقة', 'Walk 20 minutes'], a: 't', tm: '18:30', how: 0.7, color: '4' },
  { id: 'y5', n: ['القراءة ١٠ صفحات', 'Read 10 pages'], a: 't', tm: '21:00', wt: 3, how: 0.5, color: '5' },
  { id: 'y6', n: ['سورة الكهف', 'Surah Al-Kahf'], days: [0, 0, 0, 0, 0, 0, 1], how: 0.9, color: '1' },
  { id: 'y7', n: ['الاستغفار', 'Istighfar'], kind: 'count', target: 100, from: 250, how: 0.78, color: '6' },
  { id: 'y8', n: ['صيام الاثنين والخميس', 'Fast Monday and Thursday'], a: 'fajr', off: -10, days: [0, 0, 1, 0, 0, 1, 0], from: 190, how: 0.75, color: '3' },
  { id: 'y9', n: ['النوم مبكرًا', 'Sleep early'], a: 't', tm: '22:30', from: 95, how: 0.68, color: '2' },
  { id: 'y10', n: ['ترك المشروبات الغازية', 'Quit soft drinks'], to: 215, how: 0.88 },
  { id: 'y11', n: ['حفظ جزء عمّ', 'Memorise Juz Amma'], a: 'isha', off: 20, from: 330, to: 70, how: 0.8 },
];

export function sampleYear(now, lang) {
  const n0 = dayNum(now), iso = (o) => numToIso(n0 + o), first = -365, done = {}, cnt = {};
  let seed = 20261224;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric' });
  const habits = HABITS.map((h) => ({ id: h.id, name: h.n[lang === 'en' ? 1 : 0], kind: h.kind || 'once', target: h.target || 0, a: h.a || 'none', off: h.off || 0, tm: h.tm || '20:00', days: h.days || ALL,
    remind: h.a === 't' || h.a === 'fajr', wt: h.wt, color: h.color, since: iso(h.from ? -h.from : first), forever: !!h.to, foreverOn: h.to ? iso(-h.to) : undefined }));
  for (let o = first; o <= 0; o++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + o, 12), wd = (d.getDay() + 1) % 7, ramadan = parseInt(hijri.format(d), 10) === 9;
    const away = o >= -138 && o <= -131; // a holiday without the phone
    const lift = 0.72 + 0.3 * ((o - first) / 365) + (ramadan ? 0.25 : 0) - (o > -170 && o < -120 ? 0.15 : 0); // it gets better over the year, best in Ramadan, weaker in summer
    const great = !away && rnd() < (ramadan ? 0.6 : 0.12 + 0.33 * ((o - first) / 365)); // a day with everything done
    HABITS.forEach((h, i) => {
      const x = habits[i], k = iso(o) + ':' + h.id, r = rnd(), part = rnd();
      if (iso(o) < x.since || (x.foreverOn && iso(o) >= x.foreverOn) || !x.days[wd] || away) return;
      if (o === 0) { // today has only begun
        if (h.id === 'y1') done[k] = true;
        if (x.kind === 'count') cnt[k] = Math.floor(x.target * 0.4);
        return;
      }
      const ok = o === -1 ? h.id !== 'y4' && h.id !== 'y5' : r < Math.min(0.97, h.how * lift + 0.06) || (great && !h.wt);
      if (ok) done[k] = true;
      if (x.kind === 'count') cnt[k] = ok ? x.target : Math.floor(x.target * (0.2 + 0.7 * part));
    });
  }
  // Reminders are off, so this app does not ring beside the real one. Everything can be switched on in Settings.
  return { v: 1, onb: true, habits, done, cnt, lang, tg: { pray: true, hijri: true, notif: false }, prCityId: 'cairo', prLocSet: true, prSrc: 'manual', auto: false, npAsk: false, lastOpen: iso(0) };
}

// These habits also follow the app's language, unless their name was edited.
export const sampleNames = (habits, lang) => habits.map((h) => { const x = HABITS.find((y) => y.id === h.id); return x && x.n.includes(h.name) ? { ...h, name: x.n[lang === 'en' ? 1 : 0] } : h; });
