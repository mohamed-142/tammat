// Everything that touches the phone. In a browser each part falls back to something close.
import { App as NativeApp } from '@capacitor/app';
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';

export const isNative = Capacitor.isNativePlatform();
// The separate test app that opens with a made-up year; in a browser, ?year shows the same.
export const isYearApp = isNative ? NativeApp.getInfo().then((i) => i.id.endsWith('.year'), () => false) : Promise.resolve(location.search === '?year');
const folder = async () => ((await isYearApp) ? 'Tammat-year' : 'Tammat');

// ---- storage: one small IndexedDB store of named records
let db;
const open = () => db || (db = new Promise((ok, no) => {
  const r = indexedDB.open('tammat', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
}));
export async function load(key) {
  const d = await open();
  return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
export async function save(records) {
  const d = await open();
  return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite', { durability: 'strict' }), s = t.objectStore('kv'); Object.entries(records).forEach(([k, v]) => s.put(v, k)); t.oncomplete = () => ok(); t.onabort = t.onerror = () => no(t.error); });
}

// ---- files
// Resolves to where the file went: 'documents' on the phone, 'download' in a browser.
export async function saveFile(name, text, quiet) {
  if (isNative) {
    if (quiet && (await Filesystem.checkPermissions()).publicStorage !== 'granted') throw new Error('no permission yet');
    await Filesystem.writeFile({ path: (await folder()) + '/' + name, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    if (quiet) await dropOldCopies();
    return 'documents';
  }
  if (quiet) throw new Error('only on the phone');
  const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 2000);
  return 'download';
}

// The weekly copies are kept for the last ten weeks. Files the person saved are never touched.
async function dropOldCopies() {
  const { files } = await Filesystem.readdir({ path: await folder(), directory: Directory.Documents });
  const old = files.map((f) => f.name).filter((n) => /^tammat-auto-\d{4}-\d\d-\d\d\.json$/.test(n)).sort().slice(0, -10);
  for (const n of old) await Filesystem.deleteFile({ path: (await folder()) + '/' + n, directory: Directory.Documents });
}

// Opens a habit's link outside the app. Only web links are allowed.
export function openUrl(link) {
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(link) ? link : 'https://' + link); } catch (e) { return; }
  if (u.protocol === 'https:' || u.protocol === 'http:') window.open(u.href, '_blank', 'noopener');
}

// ---- phone events
export const onBackButton = (f) => { if (isNative) NativeApp.addListener('backButton', f); };
export const leaveApp = () => { if (isNative) NativeApp.minimizeApp(); };
let bars;
export function setBars(darkIcons) {
  if (!isNative || bars === darkIcons) return;
  bars = darkIcons;
  SystemBars.setStyle({ style: darkIcons ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {});
}

// ---- notifications (android/.../RemindersPlugin.java)
const Reminders = isNative ? registerPlugin('Reminders') : null;
export const notifyAllowed = async () => (Reminders ? (await Reminders.check()).granted : true);
export const askToNotify = async () => (Reminders ? (await Reminders.ask()).granted : true);
export const openNotifySettings = () => { if (Reminders) Reminders.openSettings(); };
export const setReminders = async (items, done, texts) => { if (Reminders) await Reminders.set({ items, done, texts }); };
export const takeMarks = async () => (Reminders ? (await Reminders.takeMarks()).keys : []);
export const onMarked = (f) => { if (Reminders) Reminders.addListener('marked', f); };

// ---- location and the app lock (android/.../PhonePlugin.java)
const Phone = isNative ? registerPlugin('Phone') : null;
// Where the phone is, rounded to about a kilometre. With ask = false it answers only if location was allowed before.
export async function locate(ask) {
  let p;
  if (Phone) p = await Phone.locate({ ask });
  else if (!ask) throw new Error('only when asked');
  else p = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition((g) => ok({ lat: g.coords.latitude, lng: g.coords.longitude }), (e) => no(new Error(e.code === 1 ? 'denied' : 'none')), { timeout: 15000, maximumAge: 6e5 }));
  return { lat: Math.round(p.lat * 100) / 100, lng: Math.round(p.lng * 100) / 100, tz: Intl.DateTimeFormat().resolvedOptions().timeZone };
}
export const canLock = async () => (Phone ? (await Phone.canLock()).ok : true);
export const unlock = async (title) => (Phone ? (await Phone.unlock({ title })).ok : true);
// Hides the app's screen in the list of recent apps
export const setPrivate = (on) => { if (Phone) Phone.setPrivate({ on }).catch(() => {}); };
