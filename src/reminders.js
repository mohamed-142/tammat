// Works out every notification of the coming days from the habits. The phone side (Reminders.java) only shows them.
import { cityMinutes } from './prayer.js';

const DAYS = 30;
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

// `app` is the running app: it knows which habit is planned on which day, the prayer times and the language.
export function planReminders(app, now = new Date()) {
  const s = app.state, tg = { pray: false, notif: true, morning: true, evening: true, ...s.tg }, L = (a, e) => app.L(a, e), ar = (n) => app.ar(n);
  if (!tg.notif || !s.onb) return [];
  const habits = (s.habits || []).filter((h) => !h.forever), done = s.done || {}, cnt = s.cnt || {}, out = [];
  const isDone = (off, h) => !!done[app.K(off, h.id)] || (h.kind === 'count' && cnt[app.K(off, h.id)] >= h.target);
  const wallDate = (off, m) => { const d = app.dt(off); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m); };
  // clock times follow the phone's clock, wherever it goes; prayer times are real moments
  const wall = (off, m) => { const d = wallDate(off, m), p = (n) => String(n).padStart(2, '0'); return { at: d.getTime(), wall: app.iso(off + Math.floor(m / 1440)) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) }; };
  const city = tg.pray ? app.prCity(s) : null;
  const prayer = (off, m) => {
    const d = wallDate(off, m), local = d.getHours() * 60 + d.getMinutes();
    let diff = cityMinutes(city, d) - local;
    if (diff > 720) diff -= 1440; if (diff < -720) diff += 1440;
    return { at: d.getTime() - diff * 6e4 };
  };
  const tips = [L('القليل الدائم يكفي.', 'A little, often, is enough.'), L('خطوة صغيرة تكفي لتبدأ.', 'One small step is enough to start.'), L('دقائق قليلة، وتُتمّها.', 'A few minutes and it’s done.')];

  for (let off = 0; off < DAYS; off++) {
    const pt = city ? app.prTimes(s, off) : null, iso = app.iso(off), today = habits.filter((h) => app.onDay(off, h)), must = today.filter((h) => !h.wt), left = must.filter((h) => !isDone(off, h));
    const weekMet = (h) => { if (!h.wt) return false; const a = off - ((app.wdI(off) - (s.wkStart || 0) + 7) % 7); let n = 0; for (let o = a; o < a + 7; o++) if (o <= 0 && isDone(o, h)) n++; return n >= h.wt; };
    today.forEach((h, i) => {
      if (!h.remind || isDone(off, h) || weekMet(h)) return;
      const t = pt && pt[h.a] !== undefined ? prayer(off, pt[h.a] + (h.off || 0)) : wall(off, mins(h.a === 't' ? h.tm : h.rtm || '20:00'));
      if (t.at <= now.getTime()) return;
      const count = h.kind === 'count', run = off === 0 && !h.wt && app.streakOf ? app.streakOf(h).n : 0, name = (h.dn && h.dn[app.wdI(off)]) || h.name;
      out.push({ ...t, key: iso + ':' + h.id, title: name, count,
        body: count ? L('هدفك اليوم ' + ar(h.target) + '.', 'Today’s goal: ' + h.target + '.') : run > 1 ? L('أنجزتها ' + app.dwN(run) + ' على التوالي. أكمل.', run + ' days in a row. Keep going.') : tips[(off + i) % tips.length] });
    });
    if (tg.morning && must.length) {
      const t = wall(off, mins(s.mt || '08:00')), n = must.length;
      if (t.at > now.getTime()) out.push({ ...t, key: iso + ':@morning', title: L('صباح الخير', 'Good morning'),
        body: n === 1 ? L('عادة واحدة تنتظرك اليوم.', 'One habit is waiting for you today.') : n === 2 ? L('عادتان تنتظرانك اليوم.', 'Two habits are waiting for you today.') : L(ar(n) + (n <= 10 ? ' عادات' : ' عادة') + ' اليوم. ابدأ بأسهلها.', n + ' habits today. Start with the easiest.') });
    }
    if (tg.evening && left.length) {
      const t = wall(off, mins(s.et || '22:00'));
      // the phone counts what is still open at that moment, because a habit can be checked from its own notification
      if (t.at > now.getTime()) out.push({ ...t, key: iso + ':@evening', title: L('ما زال في اليوم متّسع', 'There’s still time today'), left: left.map((h) => iso + ':' + h.id),
        bodies: left.map((_, i) => { const n = i + 1; return n === 1 ? L('عادة واحدة فقط، وتُتمّ يومك ⭐', 'Just one habit to complete your day ⭐') : n === 2 ? L('عادتان فقط، وتُتمّ يومك ⭐', 'Just two habits to complete your day ⭐') : L('بقيت ' + ar(n) + (n <= 10 ? ' عادات' : ' عادة') + '. سجّل ما أنجزته.', n + ' habits left. Check off what you’ve done.'); }) });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

// Habits checked from their notification, as new state. Unknown habits and strange days are ignored.
export function applyMarks(app, keys) {
  const s = app.state, done = { ...s.done }, cnt = { ...s.cnt }; let n = 0;
  keys.forEach((k) => {
    const h = (s.habits || []).find((x) => k.slice(11) === x.id);
    if (!h || !/^\d{4}-\d\d-\d\d:/.test(k) || done[k]) return;
    done[k] = true; if (h.kind === 'count') cnt[k] = h.target; n++;
  });
  return n ? { done, cnt } : null;
}
