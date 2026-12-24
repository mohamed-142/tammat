import './fonts.css';
import './app.css';
import { h, render } from 'preact';
import { SAVED, cleanHabit, dayNum, isoToNum, numToIso } from './base.js';
import { isNative, leaveApp, load, notifyAllowed, onBackButton, onMarked, save, saveFile, setBars, setReminders, takeMarks } from './platform.js';
import { applyMarks, planReminders } from './reminders.js';

const LOAD = { ar: () => import('../.build/app.ar.js'), en: () => import('../.build/app.en.js') };
const phoneLang = () => ((navigator.language || 'ar').toLowerCase().startsWith('ar') ? 'ar' : 'en');
let app, saving = null, again = false;

// Writes the whole record after every change; changes made while a write is running go into the next one.
function persist(state) {
  remindSoon();
  if (saving) { again = true; return saving; }
  const data = {}; SAVED.forEach((k) => { if (state[k] !== undefined) data[k] = state[k]; });
  saving = save({ data: { v: 1, ...data }, bks: state.bks || [] }).then(() => { saving = null; if (again) { again = false; persist(app.state); } },
    () => { saving = null; app.toast(app.L('تعذّر الحفظ. تأكد أن في هاتفك مساحة.', 'Couldn’t save. Check your phone has free space.'), 'del'); });
  return saving;
}

// ---- reminders: the plan follows every change, a moment later
let planTimer = 0;
function remindSoon() { clearTimeout(planTimer); planTimer = setTimeout(plan, 700); }
function plan() {
  if (!app) return;
  const s = app.state, done = Object.keys(s.done || {}).filter((k) => s.done[k] && (k.startsWith(app.iso(0)) || k.startsWith(app.iso(-1))));
  setReminders(planReminders(app), done, { done: app.L('تمّت', 'Done'), later: app.L('بعد ساعة', 'In 1 hour'), channel: app.L('تذكير العادات', 'Habit reminders') }).catch((e) => console.error(e));
  // the first habit with a reminder is the moment to ask for the phone's permission
  const h = (s.habits || []).find((x) => x.remind && !x.forever);
  if (h && s.npAsk && !s.npSh && s.screen === 'app' && s.edit == null && !s.lib && !s.fdM && !s.settings && !s.cnS) app.setState({ npSh: true, npId: h.id });
}
async function collectMarks() {
  const keys = await takeMarks();
  const next = keys.length && applyMarks(app, keys);
  if (next) app.setState(next);
}
async function checkPermission() {
  const ok = await notifyAllowed(), s = app.state, next = ok ? { npAsk: false, npDen: false } : s.npDen || s.npAsk === false ? { npAsk: false, npDen: true } : { npAsk: true, npDen: false };
  if (next.npAsk !== s.npAsk || next.npDen !== s.npDen) app.setState(next);
}
const onReturn = () => { collectMarks().catch(console.error); checkPermission().catch(console.error); remindSoon(); };

async function readSaved() {
  const [data, bks] = await Promise.all([load('data'), load('bks')]);
  if (!data) return { bks: bks || [] };
  const today = numToIso(dayNum(new Date())), habits = (data.habits || []).map((x) => cleanHabit(x, today)).filter(Boolean), ids = new Set(habits.map((x) => x.id));
  // the record of a deleted habit goes once the chance to undo has passed
  const keep = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => ids.has(k.slice(k.indexOf(':') + 1))));
  return { ...data, habits, done: keep(data.done), cnt: keep(data.cnt), bks: bks || [] };
}

// Runs when the app opens or comes back: a new day, the weekly backup, the month letter, welcome back.
function arrive() {
  const s = app.state, today = app.iso(0), live = (s.habits || []).filter((x) => !x.forever), next = {};
  if (s.lastOpen !== today) next.lastOpen = today;
  if (live.length) {
    const gap = s.lastOpen ? app.n0 - isoToNum(s.lastOpen) : 0;
    if (gap >= 3) next.wbOn = true;
    const t = app.dt(0), last = app.dt(1).getDate() === 1, first = t.getDate() === 1;
    if (last || first) {
      const m = last ? t : app.dt(-1), key = numToIso(dayNum(new Date(m.getFullYear(), m.getMonth(), 1, 12))).slice(0, 7);
      if (s.ltSeen !== key && Object.keys(s.done || {}).some((k) => s.done[k] && k.startsWith(key))) { next.letter = { y: m.getFullYear(), m: m.getMonth() }; next.ltSeen = key; }
    }
    if (s.auto !== false) {
      const friday = app.n0 - ((app.wdI(0) + 1) % 7), auto = (s.bks || []).find((b) => b.auto);
      if (!auto || dayNum(new Date(auto.at)) < friday) {
        const data = app.backupData(s.habits, s.done || {}, s.cnt || {}), txt = JSON.stringify(data);
        next.bks = [app.snapBk(data, txt.length, true)].concat(s.bks || []).slice(0, 10);
        saveFile('tammat-auto-' + today + '.json', txt, true).catch(() => {});
      }
    }
  }
  if (Object.keys(next).length) app.setState(next);
}

function tick() {
  if (!app || document.visibilityState !== 'visible') return;
  if (app.refreshDay()) { app.setState({ day: 0, wk: 0, stW: null, selDay: null, calM: 0, ydHide: false, ydS: false, ydSeen: {}, cnS: null, ctOn: false, wdOff: null, jm: {} }); arrive(); } else app.forceUpdate();
}
function visible() { if (app && document.visibilityState === 'visible') { tick(); onReturn(); } }

async function start(quick) {
  let saved = {}, failed = false;
  try { saved = await readSaved(); } catch (e) { failed = true; console.error(e); }
  const lang = saved.lang || phoneLang(), { Component } = await LOAD[lang]();
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  if (quick) saved.screen = saved.onb ? 'app' : 'welcome';
  render(null, document.getElementById('app'));
  render(h(Component, { saved, onChange: persist, onLang: async () => { await persist(app.state); await saving; const st = app.state.settings; await start(true); if (st) app.setState({ settings: true }); }, attach: (c) => { app = c; if (!isNative) window.__app = c; } }), document.getElementById('app'));
  if (failed) app.toast(app.L('تعذّر فتح بياناتك. أغلق التطبيق وافتحه من جديد.', 'Couldn’t open your data. Close the app and open it again.'), 'del');
  else { arrive(); onReturn(); }
}

document.addEventListener('visibilitychange', visible);
onMarked(() => { if (app) collectMarks().catch(console.error); });
setInterval(tick, 20000);
onBackButton(() => { if (!app.goBack()) leaveApp(); });
new MutationObserver(() => { const el = document.querySelector('.app'); if (el) setBars(!el.dataset.splash && !el.dataset.dark); }).observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['data-dark', 'data-splash'] });
if (!isNative && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
start(false);
