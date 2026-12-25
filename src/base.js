// Dates, storage and the small helpers the app class builds on.
import { Component } from 'preact';
import { localNames } from './names.js';

const pad = (n) => (n < 10 ? '0' : '') + n;
const isoCache = new Map(), numCache = new Map();
export const dayNum = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export function numToIso(n) {
  let s = isoCache.get(n);
  if (!s) { const d = new Date(n * 864e5); s = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); isoCache.set(n, s); }
  return s;
}
export function isoToNum(s) {
  let n = numCache.get(s);
  if (n === undefined) { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); n = m ? Math.round(Date.UTC(+m[1], m[2] - 1, +m[3]) / 864e5) : NaN; numCache.set(s, n); }
  return n;
}

// A number as text, in Arabic digits or Latin ones. One redraw writes hundreds of numbers, and toLocaleString takes most of the redraw's
// time on a slow phone, so whole numbers use a table; anything else keeps the slow way.
const ARABIC = '٠١٢٣٤٥٦٧٨٩';
export function numText(v, lang) {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < 0) return n.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', { useGrouping: false });
  const s = String(n);
  if (lang !== 'ar') return s;
  let o = '';
  for (let i = 0; i < s.length; i++) o += ARABIC[s.charCodeAt(i) - 48];
  return o;
}

// What is written to the phone. Everything else in the state is only about the screen that is open.
export const SAVED = ['onb', 'habits', 'done', 'cnt', 'grown', 'leafSeen', 'dayOrd', 'tg', 'mt', 'et', 'theme', 'acc', 'fsz', 'wkStart', 'lang', 'auto', 'pvM', 'pvY', 'pxSeen', 'fdP', 'dgClosed',
  'prCityId', 'prMethod', 'prAsr', 'prAdj', 'prSrc', 'prLocSet', 'lastOpen', 'ltSeen', 'npAsk', 'npDen', 'prAt', 'prTravel', 'prTrSkip', 'appLock'];
export const SETTINGS = ['tg', 'mt', 'et', 'theme', 'acc', 'fsz', 'wkStart', 'auto', 'prCityId', 'prMethod', 'prAsr', 'prAdj', 'prSrc', 'prLocSet'];

// The tree's days, { '2026-12-24': true }: every day in the record, and the days kept from habits that were deleted since.
export function grownDays(done, grown) {
  const o = { ...grown };
  Object.keys(done || {}).forEach((k) => { if (done[k]) o[k.slice(0, 10)] = true; });
  return o;
}
// ... only the ones that the record of `habits` does not show by itself
export function keptDays(habits, done, grown) {
  const ids = new Set(habits.map((h) => h.id)), all = grownDays(done, grown);
  Object.keys(done || {}).forEach((k) => { if (done[k] && ids.has(k.slice(k.indexOf(':') + 1))) delete all[k.slice(0, 10)]; });
  return all;
}

const ANCHORS = ['none', 't', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const plain = (o) => o && typeof o === 'object' && !Array.isArray(o) ? o : {};

// One habit, with every field checked, or null when it is not a habit. `today` is an ISO date.
export function cleanHabit(h, today) {
  if (!h || typeof h !== 'object' || typeof h.id !== 'string' || !h.id || typeof h.name !== 'string' || !h.name.trim()) return null;
  const isoOr = (v, d) => (isNaN(isoToNum(v)) ? d : v), num = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : d);
  const days = Array.isArray(h.days) && h.days.length === 7 ? h.days.map((x) => (x ? 1 : 0)) : [1, 1, 1, 1, 1, 1, 1];
  const target = num(h.target, 1, 10000, 0);
  const o = { id: h.id, name: h.name.slice(0, 200), kind: h.kind === 'count' && target ? 'count' : 'once', target, a: ANCHORS.includes(h.a) ? h.a : 'none', off: num(h.off, -180, 180, 0),
    tm: TIME.test(h.tm) ? h.tm : '20:00', days, remind: !!h.remind, forever: !!h.forever, ramadan: false, since: isoOr(h.since, today) };
  if (o.forever) o.foreverOn = isoOr(h.foreverOn, today);
  if (TIME.test(h.rtm)) o.rtm = h.rtm;
  if (h.wt) o.wt = num(h.wt, 1, 6, 0);
  if (Array.isArray(h.hd)) o.hd = h.hd.filter((x) => x >= 1 && x <= 30);
  if (h.hm) o.hm = num(h.hm, 1, 12, 0);
  if (h.step) o.step = num(h.step, 1, 100, 0);
  if (/^[1-6]$/.test(h.color)) o.color = h.color;
  if (typeof h.link === 'string' && h.link) o.link = h.link.slice(0, 2000);
  if (h.dn && typeof h.dn === 'object') { o.dn = {}; for (let i = 0; i < 7; i++) if (typeof h.dn[i] === 'string' && h.dn[i]) o.dn[i] = h.dn[i].slice(0, 200); }
  return o;
}

// Settings from a file, keeping only values the app itself could have written.
export function cleanSettings(raw) {
  const s = plain(raw), o = {}, one = (k, list) => { if (list.includes(s[k])) o[k] = s[k]; };
  one('theme', ['light', 'dark', 'sys']); one('acc', ['teal', 'berry', 'blue', 'char']); one('fsz', ['s', 'm', 'l']); one('wkStart', [0, 1, 2]); one('auto', [true, false]); one('prAsr', [0, 1]); one('prSrc', ['manual', 'gps']); one('prLocSet', [true, false]);
  ['mt', 'et'].forEach((k) => { if (TIME.test(s[k])) o[k] = s[k]; });
  ['prCityId', 'prMethod'].forEach((k) => { if (typeof s[k] === 'string' && /^[\w-]{1,40}$/.test(s[k])) o[k] = s[k]; });
  if (s.tg && typeof s.tg === 'object') { o.tg = {}; ['pray', 'hijri', 'notif', 'morning', 'evening'].forEach((k) => { if (typeof s.tg[k] === 'boolean') o.tg[k] = s.tg[k]; }); }
  if (s.prAdj && typeof s.prAdj === 'object') { o.prAdj = {}; ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach((k) => { if (Number.isInteger(s.prAdj[k]) && Math.abs(s.prAdj[k]) <= 30) o.prAdj[k] = s.prAdj[k]; }); }
  if (o.tg && o.tg.pray && !o.prCityId) o.tg.pray = false;
  return o;
}

// The old Adati website exported { app: 'habit-tracker', config: { tasks, versions }, ticks: { 'day|task': true } },
// where versions are the weekly plans over time and weekdays start on Sunday.
function fromOldSite(j) {
  const cfg = plain(j.config), tasks = plain(cfg.tasks), vs = (Array.isArray(cfg.versions) ? cfg.versions : []).filter((v) => v && v.days).sort((a, b) => (a.from < b.from ? -1 : 1));
  const has = (v, d, id) => Array.isArray(v.days[d]) && v.days[d].includes(id), week = [0, 1, 2, 3, 4, 5, 6], order = [];
  vs.slice().reverse().forEach((v) => week.forEach((d) => (Array.isArray(v.days[d]) ? v.days[d] : []).forEach((id) => { if (!order.includes(id)) order.push(id); })));
  const habits = order.filter((id) => tasks[id] && !tasks[id].deleted).map((id) => {
    const t = tasks[id], last = vs.filter((v) => week.some((d) => has(v, d, id))).pop(), first = vs.find((v) => week.some((d) => has(v, d, id))), dn = {};
    week.forEach((d) => { if (t.nameByDay && t.nameByDay[d]) dn[(d + 1) % 7] = t.nameByDay[d]; });
    return { id, name: t.name, kind: 'once', a: 'none', remind: false, days: [6, 0, 1, 2, 3, 4, 5].map((d) => (has(last, d, id) ? 1 : 0)), link: t.link, dn: Object.keys(dn).length ? dn : undefined,
      since: first.from > '0000-01-01' ? first.from : undefined, forever: !!t.completed, foreverOn: t.completed };
  });
  const done = {};
  Object.entries(plain(j.ticks)).forEach(([k, v]) => { if (v === true) done[k.replace('|', ':')] = true; });
  return { format: 'habits-backup', habits, done };
}

// A backup file's text as { habits, done, cnt, dayOrd, settings }, or null when it cannot be read.
export function parseBackup(txt, today) {
  let j;
  try { j = JSON.parse(txt); } catch (x) { return null; }
  if (j && j.app === 'habit-tracker' && j.config) j = fromOldSite(j);
  if (!j || typeof j !== 'object' || j.format !== 'habits-backup' || !Array.isArray(j.habits)) return null;
  const seen = new Set(), habits = [];
  j.habits.forEach((h) => { const c = cleanHabit(h, today); if (c && !seen.has(c.id)) { seen.add(c.id); habits.push(c); } });
  if (!habits.length && j.habits.length) return null;
  const good = (k) => { const i = k.indexOf(':'); return i > 0 && !isNaN(isoToNum(k.slice(0, i))) && seen.has(k.slice(i + 1)); };
  const done = {}, cnt = {}, dayOrd = {}, grown = {};
  Object.entries(plain(j.grown)).forEach(([k, v]) => { if (v === true && !isNaN(isoToNum(k))) grown[k] = true; });
  Object.entries(plain(j.done)).forEach(([k, v]) => { if (v === true && good(k)) done[k] = true; });
  Object.entries(plain(j.cnt)).forEach(([k, v]) => { if (Number.isFinite(v) && v >= 0 && good(k)) cnt[k] = Math.min(10000, Math.round(v)); });
  Object.entries(plain(j.dayOrd)).forEach(([k, v]) => { if (/^[0-6]$/.test(k) && Array.isArray(v)) dayOrd[k] = v.filter((x) => seen.has(x)); });
  // a habit without a start date starts at its first record
  j.habits.forEach((h) => { const c = h && habits.find((x) => x.id === h.id); if (!c) return; const ks = Object.keys(done).filter((k) => k.slice(k.indexOf(':') + 1) === c.id).map((k) => k.slice(0, 10)).sort(); if (ks[0] && ks[0] < c.since) c.since = ks[0]; });
  return { habits, done, cnt, dayOrd, grown, settings: cleanSettings(j.settings) };
}

export class Base extends Component {
  constructor(props) { super(props); this.state = Object.assign({}, props && props.saved); if (props && props.attach) props.attach(this); this.refreshDay(); }
  // state changes are visible at once; the screen follows
  setState(o) {
    super.setState(o);
    this.state = Object.assign({}, this.state, o);
    if (this.props && this.props.onChange && Object.keys(o).some((k) => SAVED.includes(k) || k === 'bks')) this.props.onChange(this.state);
  }
  set(o) { this.setState(o); }

  now() { return new Date(); }
  refreshDay() {
    const d = this.now(), n = dayNum(d);
    if (n === this.n0) return false;
    this.n0 = n; this.t0 = d; this.tw = (d.getDay() + 1) % 7; this._hj = {}; this._off = {};
    return true;
  }
  dt(off) { return new Date(this.t0.getFullYear(), this.t0.getMonth(), this.t0.getDate() + off, 12); }
  offOf(d) { return dayNum(d) - this.n0; }
  iso(off) { return numToIso(this.n0 + off); }
  offIso(s) { return isoToNum(s) - this.n0; }
  K(off, id) { return numToIso(this.n0 + off) + ':' + id; }
  wdI(off) { return (((off + this.tw) % 7) + 7) % 7; } // Saturday = 0
  // the day a habit started, as days from today
  sn(h) { return h.since ? this.offIso(h.since) : 0; }

  L(ar, en) { return this.prLang() === 'ar' ? ar : en; }
  months() { return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'].map((a, i) => this.L(a, ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][i])); }
  weekdays() { return ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'].map((a, i) => this.L(a, ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i])); }
  dShort(iso) { const o = this.offIso(iso); if (isNaN(o)) return ''; const d = this.dt(o); return this.ar(d.getDate()) + ' ' + this.months()[d.getMonth()] + (d.getFullYear() === this.t0.getFullYear() ? '' : ' ' + this.ar(d.getFullYear())); }

  // Hijri, Umm al-Qura calendar
  hjParts(off) {
    if (this._hj[off]) return this._hj[off];
    const p = {};
    new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(this.dt(off)).forEach((x) => { p[x.type] = parseInt(x.value, 10); });
    return (this._hj[off] = { d: p.day, m: p.month, y: p.year || p.relatedYear });
  }
  hDayOf(off) { return this.hjParts(off).d; }
  hMonOf(off) { return this.hjParts(off).m; }
  hjMonth(m) { return this.L(['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'][m - 1], ['Muharram', 'Safar', 'Rabi I', 'Rabi II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul-Qadah', 'Dhul-Hijjah'][m - 1]); }
  hijri(off, noYear) { const h = this.hjParts(off); return this.ar(h.d) + ' ' + this.hjMonth(h.m) + (noYear ? '' : ' ' + this.ar(h.y)); }
  hijriSpan(a, b) { const x = this.hjParts(a), y = this.hjParts(b); return this.hjMonth(x.m) + (x.y !== y.y ? ' ' + this.ar(x.y) : '') + (x.m === y.m ? '' : ' – ' + this.hjMonth(y.m)) + ' ' + this.ar(y.y); }

  // is the habit planned on this weekday / Hijri day, whatever its dates
  onPlan(off, h) { return !!(h.days || [])[this.wdI(off)] && (!h.hd || h.hd.includes(this.hDayOf(off))) && (!h.hm || this.hMonOf(off) === h.hm); }
  // ... and was it part of the list then: from the day it started until the day it was finished
  onDay(off, h) { return off >= this.sn(h) && !(h.forever && off >= this.offIso(h.foreverOn)) && this.onPlan(off, h); }

  // keep a result until one of `deps` changes
  memo(name, deps, f) {
    const M = this._memo || (this._memo = {}), m = M[name];
    if (m && m.deps.length === deps.length && m.deps.every((d, i) => d === deps[i])) return m.v;
    const v = f(); M[name] = { deps, v }; return v;
  }

  parseBackup(txt) { const b = parseBackup(txt, this.iso(0)); return b && { ...b, habits: localNames(b.habits, this.prLang()) }; }
  backupData(habits, done, cnt) {
    const s = this.state, settings = {};
    SETTINGS.forEach((k) => { if (s[k] !== undefined) settings[k] = s[k]; });
    return { app: 'tammat', format: 'habits-backup', version: 1, exportedAt: new Date().toISOString(), habits, done, cnt, grown: keptDays(habits, done, s.grown), dayOrd: s.dayOrd || {}, settings };
  }
  setLang(lang) { if (lang === this.prLang()) return this.set({ langO: false }); this.set({ lang, langO: false }); if (this.props.onLang) this.props.onLang(); }

  // The phone's back button: close what is on top, then return to today. False means nothing was left to close.
  goBack() {
    const s = this.state, root = document.querySelector('.app');
    if (s.screen !== 'app' || s.locked) return false;
    const z = (el) => +el.style.zIndex || 0;
    const top = [...root.querySelectorAll('div')].filter((el) => /^(absolute|fixed)$/.test(el.style.position) && el.style.inset && z(el) >= 20).sort((a, b) => z(a) - z(b)).pop();
    if (top) { (top.querySelector('[data-back]') || top).click(); return true; }
    const other = root.querySelector('[data-back]');
    if (other) { other.click(); return true; }
    if ((s.tab || 'today') !== 'today') { this.setState({ tab: 'today' }); return true; }
    if (s.view === 'week' || s.day) { this.setState({ view: 'day', day: 0, wk: 0, stW: null }); return true; }
    return false;
  }
}
