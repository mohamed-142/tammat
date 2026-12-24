// Every city the app knows: the hand-checked ones in prayer-data.js first, then the GeoNames list.
import { CITIES, ZONES } from './cities.js';
import { PRAYER } from './prayer-data.js';

const METHOD = {};
const put = (m, list) => list.split(' ').forEach((c) => { METHOD[c] = m; });
put('egypt', 'EG SD SS LY SY IQ LB DJ SO ER ET TD NG NE ML SN GM GN GW MR CM CI GH BJ TG BF SL LR KE TZ UG RW BI CD CG CF GA GQ AO ZM ZW MW MZ ZA NA BW LS SZ MG KM SC MU');
put('umm', 'SA YE BH OM'); put('dubai', 'AE'); put('kuwait', 'KW'); put('qatar', 'QA'); put('turkey', 'TR'); put('tehran', 'IR');
put('karachi', 'PK IN BD AF NP LK'); put('singapore', 'SG MY ID BN'); put('isna', 'US CA');
const HANAFI = new Set('TR PK IN BD AF NP UZ KZ KG TJ TM XK BA AL'.split(' '));

let all, byId;
const region = (lang) => { try { const d = new Intl.DisplayNames([lang], { type: 'region' }); return (cc) => (cc ? d.of(cc) : ''); } catch (e) { return (cc) => cc; } };
const near = (a, b) => Math.abs(a.lat - b.lat) < 0.25 && Math.abs(a.lng - b.lng) < 0.25;
export function places() {
  if (all) return all;
  const ar = region('ar'), en = region('en');
  all = PRAYER.C.slice();
  CITIES.split('\n').forEach((row) => {
    const [id, a, e, cc, lat, lng, z] = row.split('|');
    const c = { id: 'g' + id, ar: a || e, en: e, cc, lat: +lat, lng: +lng, tz: ZONES[z], m: METHOD[cc] || 'mwl', h: HANAFI.has(cc) ? 1 : 0 };
    if (PRAYER.C.some((x) => near(x, c) && (x.ar.replace('ّ', '') === c.ar.replace('ّ', '') || c.en.startsWith(x.en)))) return;
    Object.defineProperties(c, { car: { get: () => ar(cc) }, cen: { get: () => en(cc) } });
    all.push(c);
  });
  byId = new Map(all.map((c) => [c.id, c]));
  return all;
}
export const placeById = (id) => PRAYER.C.find((c) => c.id === id) || (String(id)[0] === 'g' ? (places(), byId.get(id)) : undefined);

const km = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) * r / 2), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
// The city to name for a spot on the map: a big city a little further away beats a village next door.
export function nearestPlace(lat, lng) {
  let best = null, d = Infinity;
  places().forEach((c, i) => { let k = km({ lat, lng }, c); k = k < 6 ? k * 0.5 : k; k += Math.min(6, i / 400); if (k < d) { d = k; best = c; } });
  return best;
}

// Cities whose name, or country, matches what was typed. `norm` irons out the ways people spell.
export function findPlaces(q, norm, limit = 40) {
  const hit = [[], [], [], []];
  for (const c of places()) {
    const names = [norm(c.ar), norm(c.en), norm(c.ar).replace(/^ال/, '')];
    if (names.some((n) => n.startsWith(q))) hit[0].push(c);
    else if (names.some((n) => n.includes(' ' + q))) hit[1].push(c);
    else if (q.length > 2 && names.some((n) => n.includes(q))) hit[2].push(c);
  }
  if (q.length > 2) { const cs = new Map(); for (const c of places()) { const k = c.cc === undefined ? c.cen : c.cc; if (!cs.has(k)) cs.set(k, norm(c.car).startsWith(q) || norm(c.car).replace(/^ال/, '').startsWith(q) || norm(c.cen).startsWith(q)); if (cs.get(k)) hit[3].push(c); } }
  return [...new Set(hit.flat())].slice(0, limit);
}
