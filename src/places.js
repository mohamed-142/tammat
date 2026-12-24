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
const REACH = new Map();
const region = (lang) => { try { const d = new Intl.DisplayNames([lang], { type: 'region' }); return (cc) => (cc ? d.of(cc) : ''); } catch (e) { return (cc) => cc; } };
const near = (a, b) => Math.abs(a.lat - b.lat) < 0.25 && Math.abs(a.lng - b.lng) < 0.25;
export function places() {
  if (all) return all;
  const ar = region('ar'), en = region('en');
  all = PRAYER.C.slice();
  CITIES.split('\n').forEach((row) => {
    const [id, a, e, cc, lat, lng, z, pop] = row.split('|');
    const c = { id: 'g' + id, ar: a || e, en: e, cc, lat: +lat, lng: +lng, tz: ZONES[z], m: METHOD[cc] || 'mwl', h: HANAFI.has(cc) ? 1 : 0 };
    const reach = 3 + Math.sqrt(pop / 31.4); // km: about how far a city this big spreads, at 10,000 people per square km
    const twin = PRAYER.C.find((x) => near(x, c) && (x.ar.replace('ّ', '') === c.ar.replace('ّ', '') || c.en.startsWith(x.en)));
    REACH.set(twin ? twin.id : c.id, Math.max(reach, REACH.get(twin && twin.id) || 0));
    if (twin) return;
    Object.defineProperties(c, { car: { get: () => ar(cc) }, cen: { get: () => en(cc) } });
    all.push(c);
  });
  byId = new Map(all.map((c) => [c.id, c]));
  return all;
}
export const placeById = (id) => PRAYER.C.find((c) => c.id === id) || (String(id)[0] === 'g' ? (places(), byId.get(id)) : undefined);

const km = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) * r / 2), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
// Neighbourhoods of Greater Cairo, where three big cities meet and the closest centre is often the wrong one
const AREAS = `cairo 30.062,31.250 30.044,31.236 30.052,31.245 30.088,31.325 30.061,31.219 30.082,31.238 30.078,31.247 30.093,31.247 30.103,31.268 30.083,31.270 30.128,31.330 30.121,31.313 30.106,31.300 30.152,31.338 30.169,31.418 30.120,31.360 30.120,31.400 30.015,31.300 29.960,31.257 29.970,31.285 29.985,31.240 29.985,31.275 30.020,31.228 30.006,31.231 29.930,31.275 30.067,31.300 30.055,31.340 30.050,31.370 30.088,31.283 30.067,31.280 30.035,31.260 30.075,31.345
giza 30.013,31.208 30.038,31.212 30.055,31.200 30.052,31.210 30.076,31.207 30.105,31.210 30.035,31.185 30.010,31.170 29.995,31.150 30.000,31.195 29.980,31.212 29.970,31.100 29.979,31.134 30.030,31.170 30.055,31.180
shubra 30.129,31.242 30.140,31.290 30.145,31.270 30.120,31.258`;
let areas;
const areaBox = (at) => at.lat > 29.8 && at.lat < 30.3 && at.lng > 30.9 && at.lng < 31.6;
function areaOf(at) {
  if (!areaBox(at)) return null;
  areas = areas || AREAS.split('\n').flatMap((l) => { const [n, ...pts] = l.split(' '), c = n === 'cairo' ? PRAYER.C.find((x) => x.id === n) : places().find((x) => x.cc === 'EG' && x.en === { giza: 'Giza', shubra: 'Shubra al Khaymah' }[n]);
    return pts.map((p) => { const [lat, lng] = p.split(',').map(Number); return { lat, lng, c }; }); });
  const a = areas.map((x) => [km(at, x), x.c]).sort((x, y) => x[0] - y[0])[0];
  return a[0] < 3.5 && a[1] ? a : null;
}
// The city to name for a spot on the map. A centre counts by how big its city is: ten kilometres from the middle of Cairo
// is still Cairo, ten kilometres from a small town is not that town. `tz` is the phone's time zone, which settles most borders.
export function nearestPlace(lat, lng, tz) {
  const at = { lat, lng }, all = places(), area = areaOf(at);
  let best = null, least = Infinity;
  all.forEach((c) => { const d = km(at, c), k = d / (REACH.get(c.id) || 5) * (tz && c.tz !== tz ? 2 : 1); if (k < least) { least = k; best = c; } });
  if (area && !(km(at, best) < area[0] && !INSIDE.has(best.en))) return area[1];
  if (areaBox(at)) return best;
  // a district listed on its own, such as a neighbourhood of Dubai, gives way to the city it lies in
  const big = REACH.get(best.id) - 3, inside = (c) => { const r = REACH.get(c.id) - 3, d = km(best, c); return c.tz === best.tz && r > big * 2.8 && d < r * 0.65; };
  const city = all.filter((c) => c !== best && inside(c)).sort((a, b) => REACH.get(b.id) - REACH.get(a.id))[0];
  return city || best;
}
// Districts that people search for by name but that are part of Cairo
const INSIDE = new Set(['Cairo', 'Giza', 'Shubra al Khaymah', 'Madinat an Nasr', 'Hadaiq al Qubbah', 'Bulaq Abu al Ila']);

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
