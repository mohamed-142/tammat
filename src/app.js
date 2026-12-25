// Tammat: the app's state, rules and view values. Screens are in app.html.
// Ported from the approved mockups; "off" always means days from today (0 = today, -1 = yesterday).
import { Base, SETTINGS, grownDays } from './base.js';
import { findPlaces, nearestPlace, placeById } from './places.js';
import { PRAYER, prayerMinutes, cityMinutes } from './prayer.js';
import { askToNotify, canLock, isNative, locate, openNotifySettings, openUrl, saveFile, unlock } from './platform.js';
import { FULL } from './tree.js';
import { FEATURES, VERSION } from './config.js';

const LANG = 'ar';
// without the phone's permission no habit can keep its reminder on
const noRemind = (habits) => habits.map((h) => (h.remind ? Object.assign({}, h, { remind: false }) : h));

export class Component extends Base {
  // fd: the habit's place in the short list of the first day; fdo: what differs there; fds: its line there
  packsData() {
    const F = [0, 0, 0, 0, 0, 0, 1];
    return [
      { id: 'fard', w: true, ic: 'mosque', name: 'الصلاة', sum: 'الفرائض، السنن الرواتب، الضحى، الوتر', desc: 'مرتبة من الأسهل للأصعب. اختر ما يناسبك.', note: '', items: [
        { n: 'الصلوات الخمس في وقتها', a: 'none', k: 'count', tg: 5, lv: 'b' }, { n: 'السنن الرواتب', fd: 3, fds: 'مع الصلوات', a: 'none', k: 'count', tg: 12, st: 2, s: '١٢ ركعة مع الصلوات', lv: 'b', nd: true }, { n: 'صلاة الضحى', fd: 2, a: 'dhuhr', off: -60, lv: 'm', nd: true }, { n: 'صلاة الوتر', fd: 5, a: 'isha', off: 30, lv: 'm', nd: true } ] },
      { id: 'adhkar', w: true, ic: 'beads', name: 'الأذكار', sum: 'الصباح، المساء، الاستغفار، النوم، الصلاة على النبي ﷺ', desc: 'مرتبة من الأسهل للأصعب. اختر ما يناسبك.', note: '', items: [
        { n: 'أذكار الصباح', fd: 1, a: 'fajr', off: 20, lv: 'b' }, { n: 'أذكار المساء', fd: 4, a: 'asr', off: 10, lv: 'b' }, { n: 'أذكار النوم', a: 'none', lv: 'm' },
        { n: 'الاستغفار', fd: 7, a: 'none', k: 'count', tg: 100, cw: true, s: 'عدد تختاره أنت', lv: 'b' }, { n: 'الصلاة على النبي ﷺ', fd: 8, fdo: { tg: 100 }, a: 'none', k: 'count', tg: 1000, cw: true, s: 'عدد تختاره أنت', lv: 'm' }, { n: 'الإكثار من الصلاة على النبي ﷺ', a: 'none', days: F, lv: 'm', nd: true, s: 'يوم الجمعة' } ] },
      { id: 'quran', w: true, ic: 'book', name: 'القرآن', sum: 'سورة الملك، سورة الكهف يوم الجمعة، الورد اليومي', desc: 'مرتبة من الأسهل للأصعب. اختر ما يناسبك.', note: '', items: [
        { n: 'صفحتان من القرآن الكريم', fd: 6, fdo: { a: 'none', off: 0 }, a: 'isha', off: 20, lv: 'm' }, { n: 'سورة الملك قبل النوم', a: 'none', lv: 'b' }, { n: 'حفظ آية جديدة', a: 'none', lv: 'a' }, { n: 'سورة الكهف', a: 'none', days: F, lv: 'b', nd: true, s: 'يوم الجمعة' } ] },
      { id: 'birr', w: true, ic: 'heart', name: 'البر والصدقة', sum: 'بر الوالدين، صلة الرحم، صدقة الجمعة', desc: 'عادات أسبوعية، وليست يومية. اختر اليوم الذي يناسبك.', note: '', items: [
        { n: 'بر الوالدين', a: 'none', wk: true, s: 'زيارة أو مكالمة', lv: 'b' }, { n: 'صلة الرحم', a: 'none', wk: true, s: 'تواصل مع قريب', lv: 'b' }, { n: 'صدقة الجمعة', a: 'none', days: F, s: 'ولو بالقليل', lv: 'b' } ] },
      { id: 'fast', w: true, ic: 'moon', name: 'الصيام', sum: 'الأيام البيض، الاثنين والخميس، عشر ذي الحجة', desc: 'تظهر كل عادة في أيامها فقط. مرتبة من الأسهل للأصعب.', tip: 'ابدأ بيوم واحد في الأسبوع، وزِد عندما تتعوّد.', note: '', items: [
        { n: 'صيام الاثنين والخميس', a: 'fajr', off: -10, days: [0, 0, 1, 0, 0, 1, 0], lv: 'a' }, { n: 'صيام الأيام البيض', a: 'fajr', off: -10, hd: [13, 14, 15], lv: 'm' }, { n: 'صيام العشر من ذي الحجة', a: 'fajr', off: -10, hm: 12, hd: [1, 2, 3, 4, 5, 6, 7, 8, 9], s: 'من ١ إلى ٩، ويوم ١٠ هو العيد', lv: 'a' } ] },
      { id: 'life', w: true, ic: 'drop', name: 'صحتي وحياتي', sum: 'شرب الماء، المشي، القراءة، النوم مبكرًا', desc: 'مرتبة من الأسهل للأصعب. اختر ما يناسبك.', note: '', items: [
        { n: 'شرب الماء', a: 'none', k: 'count', tg: 8, s: '٨ أكواب', lv: 'b' }, { n: 'المشي ٢٠ دقيقة', a: 'none', lv: 'b' }, { n: 'القراءة ١٠ صفحات', a: 'none', lv: 'm' }, { n: 'النوم مبكرًا', a: 'none', lv: 'm' } ] }
    ];
  }
  pkHabit(p, it, i, id, wd, tgo) {
    const days = it.wk ? [0, 1, 2, 3, 4, 5, 6].map((x) => x === (wd == null ? 6 : wd) ? 1 : 0) : (it.days ? it.days.slice() : [1, 1, 1, 1, 1, 1, 1]);
    const o = { id, name: it.n, a: it.a, off: it.off || 0, tm: it.tm || '20:00', remind: it.a !== 'none', kind: it.k || 'once', target: tgo > 0 ? tgo : (it.tg || 0), days, ramadan: !!p.ramadan, forever: false, since: this.iso(0) };
    if (it.hd) o.hd = it.hd.slice(); if (it.hm) o.hm = it.hm; if (it.st) o.step = it.st; return o;
  }
  // Swiping sideways between days or weeks. `get` reads the page shown now, `put` shows another one.
  // The rest of the gesture is followed on the element the finger landed on: the new page may not have that row at all,
  // and touch events of a removed element no longer reach its parents.
  // Nothing moves until the finger has clearly gone sideways; from then on letting go always finishes the turn,
  // however short the swipe was. Only pulling back undoes it.
  navPager(key, get, put, fx) {
    const rmF = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const raf = (f) => typeof requestAnimationFrame === 'function' ? requestAnimationFrame(f) : setTimeout(() => f(Date.now()), 16);
    const now = () => typeof performance !== 'undefined' ? performance.now() : Date.now(), SLOP = 14;
    const clr = (e) => { if (!e || !e.style) return; e.style.transform = ''; e.style.transformOrigin = ''; e.style.filter = ''; e.style.transition = ''; };
    const paint = (S, x) => { if (S.rm || !S.cl) return; const sg = S.sg, W = S.w;
      if (fx === 'cube') { const f = (e, q) => { e.style.transformOrigin = q > 0 ? 'left center' : 'right center'; e.style.transform = 'translateX(' + (q * W).toFixed(1) + 'px) rotateY(' + (q * 90).toFixed(2) + 'deg)'; e.style.filter = 'brightness(' + (1 - 0.25 * Math.abs(q)).toFixed(3) + ')'; };
        f(S.cl, x / W); f(S.el, x / W - sg); }
      else { S.cl.style.transform = 'translateX(' + x.toFixed(1) + 'px)'; S.el.style.transform = 'translateX(' + (x - sg * W).toFixed(1) + 'px)'; } };
    const done = (S, keep) => { if (S.cl && S.cl.parentNode) S.cl.parentNode.removeChild(S.cl); S.cl = null; clr(S.el); if (S.el && S.el.parentNode && S.el.parentNode.style) { const ps = S.el.parentNode.style; ps.perspective = ''; if (S.mh != null) ps.minHeight = S.mh; } S.now = S.base + (keep ? S.dir : 0); if (!keep) put(S.base); if (this[key] === S) this[key] = null; };
    const start = (S, dx) => { const sg = dx > 0 ? 1 : -1; if (S.sg === sg && S.cl) return; S.sg = sg; const el = S.el, par = el && el.parentNode;
      if (!S.cl && el && el.cloneNode && par) { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('role');
        c.style.position = 'absolute'; c.style.top = el.offsetTop + 'px'; c.style.left = el.offsetLeft + 'px'; c.style.width = el.offsetWidth + 'px'; c.style.margin = '0'; c.style.pointerEvents = 'none'; c.style.zIndex = '1';
        if (fx === 'cube') { c.style.backfaceVisibility = 'hidden'; el.style.backfaceVisibility = 'hidden'; par.style.perspective = '1100px'; }
        S.mh = par.style.minHeight; par.style.minHeight = par.offsetHeight + 'px'; // a shorter new page must not make the screen scroll under the finger
        par.appendChild(c); S.cl = c; }
      S.dir = (sg > 0) === S.rtl ? 1 : -1; put(S.base + S.dir); };
    // The first tap after a swipe. The browser takes that swipe for a scroll that still runs on, and spends the next tap on stopping it;
    // and while the new page is sliding in, its buttons are not under the finger yet. So the page is put in place at once,
    // and the tap is given by hand to what is then under the finger.
    const tapNext = (S) => { const t0 = now(), grab = (ev) => { document.removeEventListener('touchstart', grab, true); const hit = ev.target, f = ev.touches[0], t1 = now(), par = S.el && S.el.parentNode;
        if (ev.touches.length > 1 || t1 - t0 > 4000) return;
        if (this[key] === S && par && par.contains(hit)) { S.end(); if (!S.el.contains(hit)) on.s({ touches: ev.touches, currentTarget: S.el, target: hit, base: S.now }); }
        const drop = () => { hit.removeEventListener('touchend', up); hit.removeEventListener('touchcancel', drop); }, up = (u) => { drop(); const c = u.changedTouches[0]; if (c.identifier !== f.identifier || now() - t1 > 500 || Math.hypot(c.clientX - f.clientX, c.clientY - f.clientY) > SLOP) return;
          if (u.cancelable) u.preventDefault();
          else { const own = (k) => { if (k.isTrusted) { k.stopPropagation(); k.preventDefault(); } }; document.addEventListener('click', own, true); setTimeout(() => document.removeEventListener('click', own, true), 400); } // never twice
          const z = document.elementFromPoint(c.clientX, c.clientY); if (z) z.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); };
        hit.addEventListener('touchend', up, { passive: false }); hit.addEventListener('touchcancel', drop); };
      document.addEventListener('touchstart', grab, { capture: true, passive: true }); };
    const on = {
      s: (e) => { const t = e.touches[0], el = e.currentTarget; const old = this[key]; if (e.touches.length > 1) return; if (old) old.end();
        const S = this[key] = { base: e.base != null ? e.base : old && old.now != null ? old.now : get(), id: t.identifier, x: t.clientX, y: t.clientY, w: ((el && el.offsetWidth) || window.innerWidth) + (fx === 'cube' ? 0 : 20), vw: window.innerWidth, el, ax: '', lx: t.clientX, lt: now(), v: 0, max: 0,
        rtl: (typeof getComputedStyle === 'function' && el ? getComputedStyle(el).direction : 'rtl') === 'rtl', rm: rmF() }, on1 = e.target, off = () => { on1.removeEventListener('touchmove', on.m); on1.removeEventListener('touchend', fin); on1.removeEventListener('touchcancel', fin); document.removeEventListener('visibilitychange', hid); }, fin = (ev) => { if (![...ev.changedTouches].some((x) => x.identifier === S.id)) return; off(); if (this[key] === S) on.e(); }, hid = () => { if (this[key] === S) S.end(); };
        S.end = () => { off(); S.over = true; if (S.sg) done(S, !!S.far); else if (this[key] === S) this[key] = null; };
        on1.addEventListener('touchmove', on.m, { passive: true }); on1.addEventListener('touchend', fin); on1.addEventListener('touchcancel', fin); document.addEventListener('visibilitychange', hid); },
      m: (e) => { const S = this[key]; if (!S || S.an || S.x < 24 || S.x > S.vw - 24) return; const t = [...e.touches].find((x) => x.identifier === S.id); if (!t) return; const dx = t.clientX - S.x, dy = t.clientY - S.y;
        if (!S.ax) { if (Math.abs(dy) > 10 && Math.abs(dy) * 1.2 > Math.abs(dx)) S.ax = 'y'; else if (Math.abs(dx) > SLOP) { S.ax = 'x'; start(S, dx); } }
        if (S.ax !== 'x') return; const n = now(); S.v = (t.clientX - S.lx) / Math.max(1, n - S.lt); S.lx = t.clientX; S.lt = n;
        S.dx = S.sg * Math.max(0, Math.min(S.w, dx * S.sg - SLOP)); S.max = Math.max(S.max, Math.abs(S.dx)); paint(S, S.dx); },
      e: () => { const S = this[key]; if (!S || S.an) return; if (S.ax !== 'x' || !S.sg) { this[key] = null; return; }
        const dx = S.dx || 0, W = S.w, far = Math.abs(dx) >= S.max * 0.5 && S.v * S.sg > -0.3;
        S.far = far; tapNext(S); if (S.rm) { done(S, far); return; }
        const to = far ? S.sg * W : 0, from = dx, dur = (fx === 'cube' ? 420 : 300) * Math.max(0.45, Math.abs(to - from) / W), t0 = now(); S.an = true;
        const tick = () => { if (S.over) return; const k = Math.min(1, (now() - t0) / dur), ez = 1 - Math.pow(1 - k, 3); paint(S, from + (to - from) * ez);
          if (k < 1) raf(tick); else done(S, far); };
        raf(tick); } };
    return on.s;
  }
  schedTxt(it) { if (it.hm === 12) return '١ إلى ٩ ذو الحجة'; if (it.hd) return 'أيام ١٣ و١٤ و١٥ هجري'; if (it.wk) return 'مرة في الأسبوع';
    const d = it.days; if (!d || d.every(Boolean)) return 'كل يوم'; const DN = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    const on = DN.filter((x, k) => d[k]); return on.length === 1 ? 'كل ' + on[0].replace('ال', '') : on.join(' و'); }
  fmt(tm) {
    const [h, m] = tm.split(':').map(Number);
    const h12 = h % 12 || 12;
    return this.ftT(tm) + ' ' + this.ftP(tm);
  }
  ftT(tm) { const [h, m] = tm.split(':').map(Number); return this.ar(h % 12 || 12) + ':' + (m < 10 ? '٠' : '') + this.ar(m); }
  ftP(tm) { const h = Number(tm.split(':')[0]); return h < 12 ? 'ص' : 'م'; }
  whenTxt(h, prayOn) {
    if (h.a === 'none') return 'أي وقت';
    if (h.a === 't') return this.fmt(h.tm);
    if (!prayOn) return 'أي وقت';
    const o = this.sOff(h);
    if (!o) return 'مع أذان ' + this.anchorName(h.a);
    return (o < 0 ? 'قبل ' : 'بعد ') + this.anchorName(h.a) + ' بـ' + this.offName(Math.abs(o));
  }
  sOff(h) { const o = h.off || 0; return h.rel === 'before' && o > 0 ? -o : o; }
  ptMin() { return this.prTimes(this.state || {}); }
  clock(min) { min = (min + 1440) % 1440; const h = Math.floor(min / 60), m = min % 60; return this.fmt((h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m); }
  offName(o) {
    if (o < 60) return this.ar(o) + (o <= 10 ? ' دقائق' : ' دقيقة');
    if (o > 60 && o < 120 && o !== 90) return 'ساعة و' + this.ar(o - 60) + ' دقيقة';
    return { 60: 'ساعة', 90: 'ساعة ونصف', 120: 'ساعتين' }[o];
  }
  anchorName(a) {
    return { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' }[a];
  }
  snapBk(data, size, auto) { const cp = (o) => JSON.parse(JSON.stringify(o || {})); return { at: Date.now(), auto, size, data: { habits: cp(data.habits || []), done: cp(data.done), cnt: cp(data.cnt), dayOrd: cp(data.dayOrd), grown: cp(data.grown) } }; }
  mergeIn(cur, inc) { const byName = {}; cur.habits.forEach((h) => { byName[h.name.trim()] = h.id; }); const idMap = {}, add = [], ids = new Set(cur.habits.map((h) => h.id));
    inc.habits.forEach((h) => { const nm = h.name.trim(); if (byName[nm]) { idMap[h.id] = byName[nm]; return; } let id = h.id; while (ids.has(id)) id = id + 'm'; ids.add(id); idMap[h.id] = id; add.push(Object.assign({}, h, { id })); });
    const rk = (k) => { const i = k.indexOf(':'); if (i < 0) return k; const hid = k.slice(i + 1); return k.slice(0, i + 1) + (idMap[hid] || hid); };
    const done = Object.assign({}, cur.done); Object.keys(inc.done || {}).forEach((k) => { if (inc.done[k]) done[rk(k)] = true; });
    const cnt = Object.assign({}, cur.cnt); Object.keys(inc.cnt || {}).forEach((k) => { const r = rk(k), v = Number(inc.cnt[k]) || 0; cnt[r] = Math.max(cnt[r] || 0, v); });
    return { habits: cur.habits.concat(add), done, cnt, added: add.length }; }
  set(o) { this.setState(o); }
  swipe(close) {
    const reset = (el) => { el.style.transition = 'transform .22s ease'; el.style.transform = ''; el.parentElement.style.background = ''; };
    const start = (el, y, t) => { this._sw = { el, y, dy: 0, top: el.scrollTop <= 0, live: false, t }; };
    const move = (y) => { const S = this._sw; if (!S) return; const dy = y - S.y;
      if (!S.top || dy <= 0) { if (S.live) { S.live = false; S.dy = 0; reset(S.el); } if (dy < -4) S.top = false; return; }
      if (dy < 6 && !S.live) return; S.live = true; S.dy = dy;
      S.el.style.transition = 'none'; S.el.style.transform = 'translateY(' + dy + 'px)';
      S.el.parentElement.style.background = 'rgba(0,0,0,' + (0.35 * Math.max(0, 1 - dy / 450)).toFixed(3) + ')'; };
    const end = () => { const S = this._sw; this._sw = null; if (!S || !S.live) return;
      if (S.dy > 110 || (S.dy > 50 && Date.now() - S.t < 250)) { S.el.style.transition = 'transform .2s ease'; S.el.style.transform = 'translateY(110%)'; S.el.parentElement.style.background = 'rgba(0,0,0,0)'; this._swClosed = Date.now(); setTimeout(close, 190); }
      else reset(S.el); };
    return {
      ts: (e) => { if (e.target.closest && e.target.closest('[data-wheel]')) return; start(e.currentTarget, e.touches[0].clientY, Date.now()); },
      tm: (e) => move(e.touches[0].clientY), te: end,
      pd: (e) => { if (e.pointerType !== 'mouse' || e.target.closest('button,input,label,a,[data-wheel]')) return; start(e.currentTarget, e.clientY, Date.now()); },
      pm: (e) => { if (e.pointerType === 'mouse' && this._sw) move(e.clientY); },
      pu: (e) => { if (e.pointerType === 'mouse') end(); },
      bg: (e) => { if (e.target === e.currentTarget) close(); } };
  }
  openTp(key, tm, title) {
    const [h, m] = tm.split(':').map(Number);
    this.setState({ tp: { key, title, hs: this.ar(h % 12 || 12), ms: (m < 10 ? '٠' : '') + this.ar(m), pm: h >= 12, err: '' } });
  }
  en(t) { return String(t || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }
  dig(t) { return String(t || '').replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/[^٠-٩]/g, '').slice(0, 2); }
  wheelCol(tp, k) {
    const n = k === 'h' ? 12 : 60, idx = k === 'h' ? ((parseInt(this.en(tp.hs), 10) || 12) - 1) : (parseInt(this.en(tp.ms), 10) || 0);
    const pos = tp[k + 'p'] != null ? tp[k + 'p'] : idx, lab = (i) => k === 'h' ? this.ar(i + 1) : (i < 10 ? '٠' : '') + this.ar(i);
    const items = []; for (let q = Math.round(pos) - 3; q <= Math.round(pos) + 3; q++) { const d = Math.abs(q - pos), vi = ((q % n) + n) % n;
      items.push({ l: lab(vi), top: Math.round(88 + (q - pos) * 44), fs: d < 0.5 ? 30 : 22, fw: d < 0.5 ? 700 : 500, fg: d < 0.5 ? 'var(--ink)' : 'var(--mut)', op: Math.max(0.15, 1 - d * 0.28).toFixed(2) }); }
    const setPos = (p) => this.setState({ tp: Object.assign({}, this.state.tp, { [k + 'p']: p }) });
    const commit = (target) => { const vi = ((Math.round(target) % n) + n) % n; const cur = this.state.tp;
      this.setState({ tp: Object.assign({}, cur, { [k + 'p']: null, err: '' }, k === 'h' ? { hs: this.ar(vi + 1) } : { ms: lab(vi) }) }); };
    const animate = (from, to) => { const t0 = Date.now(), dur = 180, raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f) => setTimeout(f, 16);
      const step = () => { const t = Math.min(1, (Date.now() - t0) / dur), e = 1 - Math.pow(1 - t, 3); if (t < 1) { setPos(from + (to - from) * e); raf(step); } else commit(to); }; raf(step); };
    return { items, now: idx, txt: lab(idx),
      down: (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} const r = e.currentTarget.getBoundingClientRect();
        this._wh = { k, y0: e.clientY, p0: pos, mid: r.top + r.height / 2, moved: false, s: [[Date.now(), e.clientY]] }; },
      move: (e) => { const W = this._wh; if (!W || W.k !== k) return; const dy = e.clientY - W.y0; if (Math.abs(dy) > 4) W.moved = true; if (!W.moved) return;
        W.s.push([Date.now(), e.clientY]); if (W.s.length > 5) W.s.shift(); setPos(W.p0 - dy / 44); },
      up: (e) => { const W = this._wh; this._wh = null; if (!W || W.k !== k) return;
        if (!W.moved) { const off = Math.round((e.clientY - W.mid) / 44); if (off) animate(pos, Math.round(pos) + off); return; }
        const a = W.s[0], b = W.s[W.s.length - 1], v = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
        const cur = this.state.tp[k + 'p'] != null ? this.state.tp[k + 'p'] : pos; animate(cur, Math.round(cur - v * 180 / 44)); },
      wheel: (e) => { const d = e.deltaY > 0 ? 1 : -1; animate(Math.round(pos), Math.round(pos) + d); },
      key: (e) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); commit(Math.round(pos) + d); } };
  }
  stepTp(tp, k, d) {
    if (k === 'h') { let h = parseInt(this.en(tp.hs), 10) || 12; h = ((h - 1 + d + 12) % 12) + 1; this.setState({ tp: Object.assign({}, tp, { hs: this.ar(h), err: '' }) }); }
    else { let m = parseInt(this.en(tp.ms), 10) || 0; m = (m + d + 60) % 60; this.setState({ tp: Object.assign({}, tp, { ms: (m < 10 ? '٠' : '') + this.ar(m), err: '' }) }); }
  }
  // Only for adding, deleting or editing habits, for backups, and for problems. Anything whose result is already on the screen needs none.
  toast(msg, kind, undo, problem) {
    this.leafStop();
    this._undo = undo || null;
    this.setState({ toast: msg, tk: kind || 'ok', tLong: !!problem });
    clearTimeout(this._tt);
    this._tt = setTimeout(() => { this._undo = null; this.setState({ toast: '' }); }, undo || problem ? 4000 : 1600);
  }
  problem(msg, kind) { this.toast(msg, kind || 'remove', null, true); }
  ar(n) { return Number(n).toLocaleString('ar-EG', { useGrouping: false }); }

  dwN(n) { return n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا'; }
  dwA(n) { return n === 1 ? 'يومًا واحدًا' : n === 2 ? 'يومين' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا'; }
  dwG(n) { return n === 1 ? 'يوم واحد' : this.dwA(n); } // after a preposition
  // ---- the tree
  // the days with something logged; deleting a habit never takes its days away
  treeDays() { const { done, grown } = this.state; return this.memo('tree', [done, grown, this.n0], () => new Set(Object.keys(grownDays(done, grown)).filter((d) => this.offIso(d) <= 0))); }
  treeText(days) {
    const n = days.size, now = days.has(this.iso(0)), tree = n >= 100, name = this.L(tree ? 'شجرتك' : 'نبتتك', tree ? 'Your tree' : 'Your plant');
    const flower = 30 - n % 30, twig = 7 - n % 7, inDays = (x) => this.L('بعد ' + this.dwG(x), x === 1 ? 'tomorrow' : 'in ' + x + ' days');
    const next = !n ? this.L('كل يوم تسجّل فيه تنبت ورقة جديدة.', 'Every day you log something, a new leaf grows.')
      : !now ? (n >= FULL ? this.L('زهرة اليوم جاهزة. سجّل عادة واحدة لتتفتّح.', 'Today’s flower is ready. Log one habit to open it.') : this.L('برعم اليوم جاهز. سجّل عادة واحدة ليتفتّح.', 'Today’s bud is ready. Log one habit to open it.'))
      : n >= FULL ? this.L('كل يوم تتفتّح زهرة جديدة.', 'A new flower opens every day.')
      : n < 7 ? this.L(inDays(twig) + ' يكتمل أول أسبوع.', 'The first week is complete ' + inDays(twig) + '.')
      : n % 30 === 0 ? this.L('ومعها تفتّحت زهرة جديدة.', 'And a new flower opened with it.')
      : n % 7 === 0 && flower > 6 ? (n === 7 ? this.L('اكتمل أول أسبوع.', 'The first week is complete.') : this.L('واكتمل غصن جديد.', 'And a new twig is complete.'))
      : flower <= twig || flower <= 6 ? this.L(inDays(flower) + ' تتفتّح زهرة جديدة.', 'A new flower opens ' + inDays(flower) + '.')
      : this.L(inDays(twig) + ' يكتمل غصن جديد.', 'A new twig is complete ' + inDays(twig) + '.');
    const age = n ? this.L(name + ' عمرها ' + this.dwN(n), name + ' is ' + this.dwN(n) + ' old') : this.L('نبتتك تبدأ مع أول عادة تسجّلها', 'Your plant starts with the first habit you log'), mark = now ? 'new' : 'bud';
    return { one: 1, two: 2, full: FULL, trN: n, trMark: mark, trAge: age, trNext: next, trAria: age + '. ' + next, trTag: !now ? '' : n > FULL ? this.L('تفتّحت زهرة اليوم', 'Today’s flower is open') : this.L('نبتت ورقة اليوم', 'Today’s leaf has grown'),
      trNow: this.L(name + ' عمرها الآن ' + this.dwN(n), name + ' is now ' + this.dwN(n) + ' old'), trGrew: this.L(name + ' كبرت يومًا. ', name + ' grew one more day. '), trCalm: this.L('لو غبت لا تذبل، تنتظرك فقط', 'If you’re away it won’t wilt. It just waits for you'),
      budT: n >= FULL ? this.L('زهرة جديدة تنتظر أول عادة اليوم', 'A new flower awaits today’s first habit') : this.L('برعم جديد ينتظر أول عادة اليوم', 'A new bud awaits today’s first habit'),
      trWait: this.L(name + ' ما زالت هنا. ابدأ من اليوم بعادة واحدة.', name + ' is still here. Start today with one habit.'),
      trTexts: { ...this.treeTouch(days), mark, rtl: this.prLang() === 'ar', num: (x) => this.ar(x), nth: (x) => this.L('اليوم ', 'Day ') + this.ar(x), play: this.L('شاهدها تكبر من أول يوم', 'Watch it grow from day one'), stop: this.L('إيقاف', 'Pause'),
        leaves: this.L('ورقة · كل يوم', 'leaves · daily'), twigs: this.L('غصن · كل أسبوع', 'twigs · weekly'), flowers: n > FULL ? this.L('زهرة', 'flowers') : this.L('زهرة · كل ٣٠ يومًا', 'flowers · 30 days') } };
  }
  // what was done on the days of the tree, for touching it: day k is the k-th logged day
  treeTouch(days) {
    const { habits, done, cnt } = this.state, list = this.memo('treeList', [days], () => [...days].sort()), off = (k) => this.offIso(list[k - 1]);
    const day = (k) => { const o = off(k), d = this.dt(o), wd = this.weekdays()[d.getDay()]; return { num: this.ar(d.getDate()), wd, tag: this.L(wd, wd.slice(0, 3)), date: this.dShort(list[k - 1]) }; };
    const hN = (n) => this.L(n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتين' : this.ar(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' عادات' : ' عادة'), n === 1 ? '1 habit' : n + ' habits');
    const xN = (n) => this.L(n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : this.ar(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' مرات' : ' مرة'), n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
    const did = (n) => this.L('أنجزت ' + hN(n), 'You did ' + hN(n)), isDone = (o, h) => !!done[this.K(o, h.id)];
    return { day,
      dayCard: (k) => { // only what was done; nothing is said about the rest
        const o = off(k), d = day(k), was = habits.filter((h) => isDone(o, h)), due = habits.filter((h) => !h.ramadan && !h.wt && this.onDay(o, h));
        return { title: d.wd + this.L(' ', ', ') + d.date, sub: k > FULL ? this.L('زهرة من عامك الثاني', 'A flower from your second year') : this.L('الورقة رقم ' + this.ar(k), 'Leaf ' + k), full: due.length > 0 && due.every((h) => isDone(o, h)),
          got: was.length ? did(was.length) : this.L('سجّلت في هذا اليوم', 'You logged something on this day'), done: was.map((h) => (h.dn && h.dn[this.wdI(o)]) || h.name),
          some: habits.filter((h) => !isDone(o, h) && h.kind === 'count' && cnt[this.K(o, h.id)] > 0).map((h) => h.name + ': ' + this.ar(cnt[this.K(o, h.id)])) };
      },
      sumCard: (a, b, kind) => {
        let all = 0; const c = habits.map((h) => { let x = 0; for (let k = a; k <= b; k++) if (isDone(off(k), h)) x++; all += x; return { x, name: h.name }; }).filter((r) => r.x).sort((p, q) => q.x - p.x);
        const A = day(a).date, B = day(b).date;
        return { title: kind === 'flower' ? this.L('زهرة ٣٠ يومًا', 'A 30-day flower') : b - a === 6 ? this.L('غصن ٧ أيام', 'A 7-day twig') : this.L('غصن ينمو', 'A growing twig'), sub: a === b ? A : this.L('من ' + A + ' إلى ' + B, A + ' to ' + B),
          got: all ? did(all) : this.L('سجّلت في هذه الأيام', 'You logged something on these days'), some: c.slice(0, 6).map((r) => r.name + ': ' + xN(r.x)) };
      },
      hint: this.L('المس غصنًا، أو مرّر إصبعك على الأوراق', 'Tap a twig, or slide over the leaves'), back: this.L('العودة إلى الشجرة', 'Back to the tree'), older: this.L('الغصن السابق', 'Previous twig'), newer: this.L('الغصن التالي', 'Next twig'),
      full: this.L('أتممت يومك', 'Day complete'), bloom: this.L('هنا تفتّحت زهرة. ماذا أنجزت في أيامها الثلاثين؟', 'A flower opened here. See its 30 days'), again: (k) => this.L('وعليها زهرة ' + day(k).date, 'It also carries the flower of ' + day(k).date) };
  }
  // once the new leaf has been looked at, the dot on Progress goes
  leafSeen() { const today = this.iso(0); return this.treeDays().has(today) ? { leafSeen: today } : {}; }
  // the first habit of the day: a small card shows the new leaf, after the check's own moment and never over a message
  leafSoon(day) {
    const today = this.iso(0), first = Object.keys(this.state.done || {}).filter((k) => this.state.done[k] && k.startsWith(today)).length === 1;
    if (day !== 0 || !first || this._lfDay === today) return;
    clearTimeout(this._lt);
    const show = () => { const s = this.state; if (s.toast || s.cnS) { this._lt = setTimeout(show, 300); return; } if (!this.treeDays().has(today)) return; this._lfDay = today; this.set({ lf: true }); this._lt = setTimeout(() => this.set({ lf: false }), 2600); };
    this._lt = setTimeout(show, 800);
  }
  leafStop() { if (this.state.lf) { clearTimeout(this._lt); this.set({ lf: false }); } }
  // moment after a check: 1 = celebrate in place (.9s), 2 = slide out of the list (.3s), 3 = land in the done group (.3s)
  jmPut(k, v) { const m = Object.assign({}, this._jm); if (v) m[k] = v; else delete m[k]; this._jm = m; this.set({ jm: m }); }
  jmStop(k) { this._jT = this._jT || {}; (this._jT[k] || []).forEach(clearTimeout); delete this._jT[k]; }
  unJust(id, day) { const k = day + ':' + id; this.jmStop(k); this.jmPut(k, 0); this.leafStop(); }
  markJust(id, day) { this.leafSoon(day); try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
    const k = day + ':' + id; this.jmStop(k); this.set({ wbOn: false });
    if (this.lessMotion()) return this.jmPut(k, 0);
    this.jmPut(k, 1); this._jT[k] = [[650, 2], [900, 3], [1250, 0]].map(([t, v]) => setTimeout(() => this.jmPut(k, v), t)); }
  lessMotion() { return !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  setVals(s) {
    const WS = ['السبت', 'الأحد', 'الاثنين'], k = s.wkStart || 0;
    const bk = (s.bks || [])[0];
    const bkLast = bk ? (() => { const d = new Date(bk.at), now = new Date(), hh = d.getHours(), tm = this.ar(hh % 12 || 12) + ':' + (d.getMinutes() < 10 ? this.ar(0) : '') + this.ar(d.getMinutes()) + (hh < 12 ? ' ص' : ' م');
      const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
      return 'آخر نسخة: ' + (d.toDateString() === now.toDateString() ? 'اليوم ' + tm : this.ar(d.getDate()) + ' ' + MN[d.getMonth()]); })() : 'لا توجد نسخ بعد';
    const FS = [['s', 'صغير', 0.9, 14], ['m', 'عادي', 1, 18], ['l', 'كبير', 1.2, 22]], fk = s.fsz || 'm';
    const fsVals = { fsList: FS.map(([k, l, v, px]) => { const on = k === fk; return { l, on: on ? 'true' : 'false', px, bg: on ? 'var(--sur)' : 'transparent', sh: on ? '0 1px 2px rgba(0,0,0,0.08)' : 'none', fw: on ? 700 : 500, pick: () => this.set({ fsz: k }) }; }) };
    return { ...fsVals, bkLast, wsName: WS[k], wsOpen: !!s.wsO, openWs: () => this.set({ wsO: true }),
      wsList: WS.map((l, i) => ({ l, on: i === k ? 'true' : 'false', sep: i ? '1px solid var(--bd)' : '0', rBd: i === k ? 'var(--acc)' : 'var(--bd)', rDot: i === k ? 'var(--acc)' : 'transparent', fw: i === k ? 600 : 400,
        pick: () => { this.set({ wkStart: i, wsO: false, wk: 0, stW: null }); } })),
      
      lkShow: isNative, lkOn: s.appLock ? 'true' : 'false', lkBg: s.appLock ? 'var(--acc)' : 'var(--bd)', lkSide: s.appLock ? 'inset-inline-end' : 'inset-inline-start',
      toggleLk: () => { canLock().then((ok) => { if (!ok && !s.appLock) return this.problem(this.L('فعّل قفل الشاشة أو البصمة من إعدادات الهاتف أولًا', 'Set up a screen lock or fingerprint in your phone’s settings first'));
        return unlock(this.L('تأكيد', 'Confirm')).then((yes) => { if (!yes) return; this.set({ appLock: !s.appLock }); }); }); },
      pvLines: [this.L('عاداتك وسجلّك محفوظة على هاتفك. لا نرى منها شيئًا.', 'Your habits and history stay on your phone. We see none of it.'),
        this.L('موقعك، إن سمحت به، يُستخدم على هاتفك لحساب مواقيت الصلاة فقط.', 'Your location, if you allow it, is used on your phone only to work out prayer times.'),
        this.L('إن كان النسخ الاحتياطي من Google مفعّلًا على هاتفك، فقد يحفظ نسخة من بيانات التطبيق في حسابك أنت.', 'If Google backup is on, your phone may keep a copy of the app’s data in your own account.'),
        this.L('لا إعلانات، ولا نبيع بياناتك، ولا نتتبّعك.', 'No ads, no selling your data, no tracking.'),
        this.L('أسماء المدن وأماكنها من GeoNames برخصة \u2066CC BY 4.0\u2069.', 'City names and places come from GeoNames (CC BY 4.0).')].map((t) => ({ t })),
      pvOpen: !!s.pvO, openPriv: () => this.set({ pvO: true }), closePriv: () => this.set({ pvO: false }) };
  }
  prLang() { return LANG; }
  prD() { return PRAYER; }

  prX() { return this.prD().TX[this.prLang()]; }
  prDig(t) { t = String(t); return this.prLang() === 'ar' ? t.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : t; }
  prClock(min) { const X = this.prX(); min = ((min % 1440) + 1440) % 1440; const h = Math.floor(min / 60), m = min % 60;
    return this.prDig((h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m) + (h < 12 ? X.am : X.pm); }
  prNorm(t) { return String(t || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim(); }
  // The chosen city. When the phone found it, the times are for the exact spot (prAt), under the nearest city's name.
  prCity(s) { const c = placeById(s.prCityId || 'cairo') || this.prD().C[0], at = s.prSrc === 'gps' && s.prAt;
    if (!at || at.id !== c.id) return c;
    if (!this._at || this._at.k !== c.id + at.lat + ',' + at.lng) { const x = Object.create(c, { lat: { value: at.lat }, lng: { value: at.lng }, tz: { value: at.tz || c.tz } }); this._at = { k: c.id + at.lat + ',' + at.lng, c: x }; }
    return this._at.c; }
  prMk(s, c) { return s.prMethod && s.prMethod !== 'auto' ? s.prMethod : c.m; }
  prMeth(k) { return this.prD().M.find((m) => m[0] === k) || this.prD().M[0]; }
  prMName(k, short) { const m = this.prMeth(k), en = this.prLang() === 'en'; return short ? (en ? m[6] : m[5]) : (en ? m[2] : m[1]); }
  prCName(c) { return this.prLang() === 'en' ? c.en : c.ar; }
  prCFull(c) { return this.prCName(c) + this.prX().sep + (this.prLang() === 'en' ? c.cen : c.car); }
  prHan(s, c) { return s.prAsr != null ? s.prAsr === 1 : !!c.h; }
  // minutes from midnight in the city's own time zone, for the day `off` days from today
  prTimes(s, off = 0) { const c = this.prCity(s), r = prayerMinutes(c, this.prMk(s, c), this.dt(off)), a = s.prAdj || {};
    const o = { fajr: r[0], sunrise: r[1], dhuhr: r[2], asr: this.prHan(s, c) ? r[6] : r[3], maghrib: r[4], isha: r[5] };
    Object.keys(a).forEach((k) => { o[k] += a[k]; }); return o; }
  prayVals(s, tg) {
    const X = this.prX(), c = this.prCity(s), mk = this.prMk(s, c), auto = !s.prMethod || s.prMethod === 'auto', PT = this.prTimes(s), han = this.prHan(s, c);
    const KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'], NOW = cityMinutes(c, this.now());
    const nextK = KEYS.find((k) => k !== 'sunrise' && PT[k] > NOW) || 'fajr';
    // after Isha the next prayer is tomorrow's Fajr, worked out for its own day
    const after = !KEYS.some((k) => k !== 'sunrise' && PT[k] > NOW), nextAt = after ? this.prTimes(s, 1).fajr : PT[nextK];
    let dm = nextAt - NOW; if (dm < 0) dm += 1440; const dh = Math.floor(dm / 60), dmm = dm % 60;
    const hTxt = this.prLang() === 'ar' ? (dh === 1 ? 'ساعة' : dh === 2 ? 'ساعتين' : this.prDig(dh) + (dh <= 10 ? ' ساعات' : ' ساعة')) : dh + ' hr';
    const inTxt = X.nextIn + (dh ? hTxt + (dmm ? X.and_ + this.prDig(dmm) + ' ' + X.mn : '') : this.prDig(dmm) + ' ' + X.mn);
    const set = (o) => this.setState(o);
    const stopFind = () => { this._find = null; return { prFind: false }; }; // an answer that comes after the person moved on is ignored
    const pickCity = (id, src, at) => set({ ...stopFind(), prCityId: id, prAt: at ? Object.assign({ id }, at) : null, prAdj: id === c.id ? s.prAdj : {}, prSrc: src, prLocSet: true, prWhere: false, prCityScr: false, prQ: '', prTr: null, tg: Object.assign({}, tg, { pray: true }) });
    const q = this.prNorm(s.prQ);
    const hits = q ? findPlaces(q, (v) => this.prNorm(v)) : this.prD().C.filter((x) => ['makkah', 'cairo', 'dubai', 'istanbul', 'london', 'newyork'].indexOf(x.id) >= 0);
    const radio = (on) => ({ on: on ? 'true' : 'false', rBd: on ? 'var(--acc)' : 'var(--bd)', rDot: on ? 'var(--acc)' : 'transparent', fw: on ? 600 : 400 });
    const order = this.prD().M.map((m) => m[0]); const firstSix = order.slice(0, 6); if (firstSix.indexOf(mk) < 0 && !auto) firstSix.push(mk);
    const shown = s.prMAll ? order : firstSix;
    const adj = s.prAdj || {}, anyAdj = Object.keys(adj).some((k) => adj[k]);
    const offIfNew = () => (s.prLocSet ? {} : { tg: Object.assign({}, tg, { pray: false }) });
    const trTo = s.prTr ? placeById(s.prTr.id) : c, swOn = s.prTravel !== false;
    const sw = { w: this.swipe(() => set(Object.assign({ prWhere: false }, stopFind(), offIfNew()))), m: this.swipe(() => set({ prMeth: false, prMAll: false })), a: this.swipe(() => set({ prAdjO: false })), l: this.swipe(() => set({ langO: false })) };
    return {
      prTx: X, prSw: sw, prNextK: nextK, prIc: { fajr: nextK === 'fajr', dhuhr: nextK === 'dhuhr', asr: nextK === 'asr', maghrib: nextK === 'maghrib', isha: nextK === 'isha' },
      prNextLabel: X.names[KEYS.indexOf(nextK)] + ' ' + this.prClock(nextAt), prNextIn: ' · ' + inTxt,
      prNextAria: X.nextP + X.names[KEYS.indexOf(nextK)] + ' ' + this.prClock(nextAt) + '، ' + inTxt + X.tap,
      prNote: X.noteToday + this.prCName(c) + X.noteToday2,
      prSummary: this.prCName(c) + ' · ' + (auto ? X.auto : this.prMName(mk, true)),
      prOpen: !!s.prOpen, openPset: () => set({ prOpen: true }), closePset: () => set({ prOpen: false }),
      prPlace: this.prCFull(c), prPlaceSub: s.prSrc === 'manual' ? X.manual : X.fromGps,
      prChange: () => set({ prWhere: true }), obCity: s.prLocSet ? this.prCName(c) : 'حدّد المدينة',
      prMethV: auto ? X.auto : this.prMName(mk, true), prMethSub: auto ? this.prMName(mk) + X.bycountry : (this.prLang() === 'en' ? this.prMeth(mk)[4] : this.prMeth(mk)[3]),
      openMeth: () => set({ prMeth: true }),
      prStdBg: han ? 'transparent' : 'var(--sur)', prStdSh: han ? 'none' : '0 1px 2px rgba(0,0,0,.12)', prStdOn: han ? 'false' : 'true',
      prHanBg: han ? 'var(--sur)' : 'transparent', prHanSh: han ? '0 1px 2px rgba(0,0,0,.12)' : 'none', prHanOn: han ? 'true' : 'false',
      pickStd: () => set({ prAsr: 0 }), pickHan: () => set({ prAsr: 1 }),
      prAdjV: anyAdj ? X.adjSome : X.adjNone, openAdj: () => set({ prAdjO: true }),
      prToday: X.todayIn + this.prCName(c),
      prGrid: KEYS.map((k, i) => { const nx = k === nextK; return { n: X.names[i], t: this.prClock(PT[k]), bg: nx ? 'var(--soft)' : 'var(--bg)', nf: nx ? 'var(--acc)' : 'var(--mut)', fw: nx ? 600 : 400 }; }),
      prByGps: s.prSrc === 'gps', prTravelSwBg: swOn ? 'var(--acc)' : 'var(--bd)', prTravelKnob: swOn ? 'auto' : '3px', prTravelKnobE: swOn ? '3px' : 'auto', prTravelOn: swOn ? 'true' : 'false', prTravelToggle: () => set({ prTravel: !swOn }),
      prWhereOpen: !!s.prWhere, prPickCity: () => set({ prWhere: false, prCityScr: true, prQ: '' }),
      prFind: !!s.prFind, prFindNot: !s.prFind, prFindT: this.L('نحدّد موقعك…', 'Finding your location…'),
      prUseGps: () => { if (this._find) return; const run = this._find = {}; set({ prFind: true });
        locate(true).then((at) => { if (this._find === run) pickCity(nearestPlace(at.lat, at.lng, at.tz).id, 'gps', at); }, (e) => { if (this._find !== run) return; set({ ...stopFind(), prWhere: false, prCityScr: true, prQ: '' });
          this.problem(e && e.message === 'denied' ? this.L('لم يُسمح بالموقع. اختر مدينتك من القائمة.', 'Location isn’t allowed. Choose your city from the list.') : this.L('تعذّر تحديد الموقع. اختر مدينتك من القائمة.', 'Couldn’t find your location. Choose your city from the list.')); }); },
      prTrOpen: !!s.prTr, prTrBody: X.trB1 + this.prCName(trTo) + X.trB2, prTrSub: auto ? X.trS + this.prMName(trTo.m) : '', prTrSubOn: auto && trTo.m !== c.m, prTrSubOff: !(auto && trTo.m !== c.m),
      prTrYes: () => pickCity(trTo.id, 'gps', s.prTr.at), prTrNo: () => set({ prTr: null, prTrSkip: trTo.id }), prTrNoTxt: X.trNo + this.prCName(c),
      prCityOpen: !!s.prCityScr, closeCity: () => set(Object.assign({ prCityScr: false, prQ: '' }, stopFind(), offIfNew())), prQ: s.prQ || '', prQin: (e) => set({ prQ: e.target.value }),
      prResTitle: q ? X.results : X.suggested, prHasRes: hits.length > 0, prNoRes: !!q && !hits.length,
      prResults: hits.map((x) => ({ n: this.prCName(x), sub: this.prLang() === 'en' ? x.cen : x.car, cur: x.id === c.id ? 'true' : 'false', isCur: x.id === c.id && !!s.prLocSet, fw: x.id === c.id && s.prLocSet ? 600 : 500, pick: () => pickCity(x.id, 'manual') })),
      prMethOpen: !!s.prMeth, closeMeth: () => set({ prMeth: false, prMAll: false }),
      prAutoSub: X.autoIn + (this.prLang() === 'en' ? c.cen : c.car) + ': ' + this.prMName(c.m),
      prAutoR: radio(auto), prPickAuto: () => { set({ prMethod: 'auto', prMeth: false, prMAll: false }); },
      prMList: shown.map((k) => { const m = this.prMeth(k), on = !auto && k === mk; return Object.assign({ n: this.prMName(k), sub: this.prLang() === 'en' ? m[4] : m[3],
        pick: () => set({ prMethod: k, prMeth: false, prMAll: false }) }, radio(on)); }),
      prMMore: !s.prMAll, prMAllTxt: X.allM + ' (' + this.prDig(this.prD().M.length) + ')', prMShowAll: () => set({ prMAll: true }),
      prAdjOpen: !!s.prAdjO, closeAdj: () => set({ prAdjO: false }),
      prAdjRows: ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k) => { const v = adj[k] || 0, i = KEYS.indexOf(k);
        const ch = (d) => set({ prAdj: Object.assign({}, adj, { [k]: Math.max(-30, Math.min(30, v + d)) }) });
        return { n: X.names[i], t: this.prClock(PT[k]), v: v ? this.prDig((v > 0 ? '+' : '−') + Math.abs(v)) + ' ' + X.min : '0', vf: v ? 'var(--acc)' : 'var(--mut)',
          minus: () => ch(-1), plus: () => ch(1), mAria: X.minus + ' ' + X.names[i], pAria: X.plus + ' ' + X.names[i] }; }),
      prAdjReset: () => set({ prAdj: {} }), prAdjAny: anyAdj,
    };
  }

  renderVals() {
    const s = this.state || {};
    this.refreshDay();
    // off = days from today. K0 = offset of the first day of this week
    const KS = s.wkStart || 0, K0 = -((this.wdI(0) - KS + 7) % 7), wOf = (o) => Math.floor((o - K0) / 7);
    const screen = s.screen || 'splash';
    if (screen === 'splash' && !s.locked && !this._spT && typeof window !== 'undefined') this._spT = setTimeout(() => { this._spT = null; const st = this.state || {}; if ((st.screen || 'splash') === 'splash') this.set({ screen: st.onb ? 'app' : 'welcome' }); }, 2850);
    const tab = s.tab || 'today';
    const habits = s.habits || [];
    const theme = s.theme || 'sys';
    const day = s.day || 0;
    const cnt = s.cnt || {};
    const done0 = s.done || {};
    const isCnt = (h) => h.kind === 'count' && h.target > 0;
    // one source of truth per day: every key is 'YYYY-MM-DD:habit', so a day never reads another day. A count habit is done exactly when that day's count reaches the target.
    const done = Object.assign({}, done0);
    habits.forEach((h) => { if (!isCnt(h)) return; [0, -1].forEach((off) => { const k = this.K(off, h.id); if (!(k in cnt)) return; if (cnt[k] >= h.target) done[k] = true; else if (off === 0) done[k] = false; }); });
    this._done = done;
    const cntOf = (off, h) => { const k = this.K(off, h.id); return done[k] ? h.target : Math.min(cnt[k] || 0, h.target); };
    const setCnt = (off, h, n) => { const k = this.K(off, h.id); n = Math.min(h.target || Infinity, Math.max(0, Math.round(n || 0))); this.set({ cnt: Object.assign({}, cnt, { [k]: n }), done: Object.assign({}, done, { [k]: n >= h.target }) }); };
    const cntSub = (off, h) => cntOf(off, h) ? this.ar(cntOf(off, h)) + ' من ' + this.ar(h.target) : 'الهدف ' + this.ar(h.target); // the Arabic zero reads like a dot
    const openCnt = (off, h) => this.set({ cnS: { id: h.id, off }, cnTxt: '', cnOver: false });
    const tg = Object.assign({ pray: false, hijri: true, notif: true, morning: true, evening: true }, s.tg || {});
    const mkTg = (k, l, sub, dis) => { const on = !!tg[k];
      return { l, sub, on, op: dis ? 0.45 : 1, swBg: on ? 'var(--acc)' : 'var(--bd)', swSide: on ? 'inset-inline-end' : 'inset-inline-start',
        toggle: () => { if (!dis) this.setState({ tg: Object.assign({}, tg, { [k]: !on }) }); } }; };
    const tgCal = [mkTg('pray', 'مواقيت الصلاة', 'ربط العادات بالصلاة وإظهار الصلاة القادمة'), mkTg('hijri', 'التاريخ الهجري', 'تحت التاريخ، مع سطر عند اقتراب رمضان')];
    const PV = this.prayVals(s, tg);
    if (!tg.pray) tgCal[0].toggle = () => { this.setState({ tg: Object.assign({}, tg, { pray: true }) }); if (!s.prLocSet) this.setState({ prWhere: true }); };
    const mt = s.mt || '08:00', et = s.et || '22:00';
    const withTime = (o, k, tm, key, aria) => Object.assign(o, { hasTime: true, tm, tmTxt: this.fmt(tm), tmT: this.ftT(tm), tmP: this.ftP(tm), off: !tg.notif || !tg[k], aria, openTp: () => this.openTp(key, tm, aria) });
    const tgNotif = [Object.assign(mkTg('notif', 'التنبيهات', 'إيقافها يوقف كل التذكيرات'), { hasTime: false, tmTxt: '', tmT: '', tmP: '', off: false, aria: '', openTp: () => {} }),
      withTime(mkTg('morning', 'تذكير الصباح', 'ملخص عادات اليوم', !tg.notif), 'morning', mt, 'mt', 'وقت تذكير الصباح'),
      withTime(mkTg('evening', 'تذكير آخر اليوم', 'إن بقيت عادات لم تُسجَّل', !tg.notif), 'evening', et, 'et', 'وقت تذكير آخر اليوم')];
    const tp = s.tp || null;
    const ON = { bg: 'var(--acc)', fg: 'var(--acct)', bd: 'var(--acc)' };
    const OFF = { bg: 'var(--sur)', fg: 'var(--ink)', bd: 'var(--bd)' };

    // today
    const weekday = [0, 1, 2, 3, 4, 5, 6];
    const active = habits.filter((h) => !h.ramadan && !h.forever);
    const hist = (off) => habits.filter((h) => !h.ramadan && this.onDay(off, h)); // finished habits stay in the days before they ended
    const dOrd = s.dayOrd || {};
    const ordFor = (list, wd) => { const o = dOrd[wd]; if (!o) return list; const pos = (h) => { const i = o.indexOf(h.id); return i < 0 ? 1e4 + list.indexOf(h) : i; }; return list.slice().sort((a, b) => pos(a) - pos(b)); };
    const canLog = day === 0 || day === -1;
    const wtN = (w, h) => { let n = 0; for (let q = w * 7 + K0; q < w * 7 + K0 + 7; q++) if (done[this.K(q, h.id)]) n++; return n; };
    const wtMet = (w, h) => wtN(w, h) >= h.wt;
    const wtRun = (w, h) => { let n = wtN(w, h) >= h.wt ? 1 : 0; for (let q = w - 1; q > w - 60; q--) { if (q * 7 + K0 + 6 < this.sn(h)) break; if (!wtMet(q, h)) break; n++; } return n; };
    const wkTxt = (n) => n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعان متتاليان' : n <= 10 ? this.ar(n) + ' أسابيع متتالية' : this.ar(n) + ' أسبوعًا متتاليًا';
    const actDay0 = day < 0 ? hist(day) : active.filter((h) => this.onDay(day, h));
    const todayHs = ordFor(actDay0, this.wdI(day)).map((h, i) => ({ h, i })).sort((a, b) => { const g = (x) => x.h.wt && !done[this.K(day, x.h.id)] && wtN(wOf(day), x.h) >= x.h.wt ? 1 : 0; return g(a) - g(b) || a.i - b.i; }).map((x) => x.h);
    const actDay = actDay0.filter((h) => !h.wt || done[this.K(day, h.id)]);
    const todayList = todayHs.map((h, hi) => {
      const k = this.K(day, h.id), d = !!done[k];
      const wt = h.wt || 0, wn = wt ? wtN(wOf(day), h) : 0, wGold = !!wt && !d && wn >= wt, wRun = wt ? wtRun(wOf(day), h) : 0;
      const wdi = this.wdI(day), nm = (h.dn && h.dn[wdi]) || h.name;
      const ic = isCnt(h), cv = ic ? cntOf(day, h) : 0;
      return { name: wGold ? nm + ': أكملت هدف الأسبوع' : nm, done: d, sep: hi ? '1px solid var(--sur2)' : '0', remind: FEATURES.notif && h.remind && tg.notif && !wt, aria: canLog ? 'علّم على ' + nm : day > 0 ? nm : nm + (d ? this.L('، تمت', ', done') : this.L('، لم تتم', ', not done')), hasLink: !!h.link && !wGold,
        isWt: !!wt && !wGold, wGold, wtTxt: wt ? (wn ? this.ar(Math.min(wn, wt)) + ' من ' : 'الهدف ') + this.ar(wt) + ' هذا الأسبوع' : '', wGoldTxt: wGold ? this.ar(wt) + ' من ' + this.ar(wt) + (wRun > 1 ? ' · ' + wkTxt(wRun) : '') : '',
        wtDots: wt ? Array.from({ length: wt }, (_, q) => ({ c: q < wn ? (wGold ? 'var(--gold)' : 'var(--acc)') : 'var(--bd)' })) : [], notWt: !wt || !wGold,
        isCnt: ic, notCnt: !ic && !wGold, cntTxt: ic ? cntSub(day, h) : '', cntFg: d ? 'inherit' : 'var(--ink)', cntW: ic ? Math.min(100, Math.round(cv / h.target * 100)) : 0, plusShow: ic && !d && canLog, seenDone: !canLog && d && !wGold, seenNot: !canLog && !d && !wGold,
        plusAria: 'أضف إلى ' + nm, openCnt: () => { if (canLog) openCnt(day, h); },
        openLink: () => openUrl(h.link),
        when: this.whenTxt(h, tg.pray),
        boxBg: d ? 'var(--acc)' : 'transparent', boxBd: d ? 'var(--acc)' : 'var(--bd)',
        strike: 'none', op: 1, rowBg: wGold ? 'var(--gs)' : d ? 'var(--ckb)' : 'var(--sur)', rowBd: d ? 'var(--ckd)' : 'var(--bd)', nameFg: wGold ? 'var(--gi)' : d ? 'var(--mut)' : 'var(--ink)', nameFw: wGold ? 600 : 500,
        boxOp: 1, locked: !canLog, toggle: () => { if (!canLog) return; this.set({ done: Object.assign({}, done, { [k]: !d }) }); if (!d) this.markJust(h.id, day); else this.unJust(h.id, day); },
        role: canLog ? 'checkbox' : 'group', ariaChk: canLog ? (d ? 'true' : 'false') : null, cur: canLog ? 'pointer' : 'default', boxShow: canLog && !wGold && !(ic && !d), hid: h.id,
        jp: (s.jm || {})[day + ':' + h.id] || 0, cls: ['', 'hjust', 'hout', 'hin'][(s.jm || {})[day + ':' + h.id] || 0] };
    });
    const nDone = todayList.filter((x) => x.done).length;
    const pct = actDay.length ? Math.round(nDone / actDay.length * 100) : 0;
    const allDay = actDay.length > 0 && nDone === actDay.length;
    // until the first habit of the day the ring holds the tree with today's bud
    const bud = day === 0 && actDay.length > 0 && !nDone && !s.wbOn && !this.treeDays().has(this.iso(0));
    // progress: this month and this year, all counted from the real record
    const T0 = this.dt(0), YR = T0.getFullYear(), MO = T0.getMonth(), TD = T0.getDate(), ML = new Date(YR, MO + 1, 0, 12).getDate(), mS0 = 1 - TD;
    const mN = this.months(), dt = (off) => this.dt(off);
    const isDone = (off, h) => !!done[this.K(off, h.id)];
    const firstOff = habits.length ? Math.min(0, ...habits.map((h) => this.sn(h))) : null; // the first day of the oldest habit
    const listed = (off) => hist(off).filter((h) => !h.wt || isDone(off, h));
    const offPct = (off) => { const l = listed(off); return l.length ? Math.round(l.filter((h) => isDone(off, h)).length / l.length * 100) : null; };
    const avgOf = (a, b) => { let sum = 0, n = 0; for (let o = Math.max(a, firstOff == null ? 1 : firstOff); o <= Math.min(b, 0); o++) { const v = offPct(o); if (v == null || (o === 0 && v < 100)) continue; sum += v; n++; } return n ? Math.round(sum / n) : null; }; // today counts once it is complete
    const monOff = (y, m) => [this.offOf(new Date(y, m, 1, 12)), this.offOf(new Date(y, m + 1, 0, 12))];
    const { loggedSet, loggedMin } = this.memo('logged', [s.done, s.cnt, s.habits, this.n0], () => { const set = new Set(), ids = new Set(habits.map((h) => h.id)); let min = null;
      Object.keys(done).forEach((k) => { if (!done[k]) return; const i = k.indexOf(':'); if (!ids.has(k.slice(i + 1))) return; const o = this.offIso(k.slice(0, i)); if (o > 0 || isNaN(o)) return; set.add(o); if (min == null || o < min) min = o; }); return { loggedSet: set, loggedMin: min }; });
    const dayPct = (d) => d > TD ? -1 : offPct(d - TD) || 0;
    const newMon = firstOff == null || firstOff >= mS0; // started this month: nothing older to compare with
    const selD = Math.min(ML, s.selDay || TD);
    const WDL = this.weekdays(), dName = (d) => { const x = dt(d - TD); return WDL[x.getDay()] + ' ' + this.ar(d) + ' ' + mN[MO]; };
    const heat = (v) => v <= 0 ? 'var(--h0)' : v >= 90 ? 'var(--h4)' : v >= 70 ? 'var(--h3)' : v >= 40 ? 'var(--h2)' : 'var(--h1)';
    const cells = [];
    for (let i = 0; i < (this.wdI(mS0) - KS + 7) % 7; i++) cells.push({ d: '', bg: 'transparent', fg: 'var(--ink)', ring: 'none', blank: true, op: 0, fw: 500, sel: false, aria: '', pick: () => {} });
    for (let d = 1; d <= ML; d++) {
      const v = dayPct(d);
      cells.push({ d: this.ar(d), bg: heat(v), fg: v >= 90 ? 'var(--acct)' : v >= 70 ? 'var(--h3t)' : v < 0 ? 'var(--mut)' : 'var(--ink)', blank: false, op: 1,
        ring: d === TD ? '2px solid var(--acc)' : d === selD ? '2px solid var(--ink)' : 'none', fw: d === TD ? 700 : 500, sel: d === selD, aria: dName(d), pick: () => this.set({ selDay: d }) });
    }
    const sv = dayPct(selD), fut = sv < 0;
    const selHs = fut ? [] : listed(selD - TD), nOk = selHs.filter((h) => isDone(selD - TD, h)).length;
    const selList = selHs.map((h) => { const ok = isDone(selD - TD, h);
      return { name: h.name, ok, st: ok ? 'تمت' : 'لم تتم', bg: ok ? 'var(--acc)' : 'transparent', bd: ok ? 'var(--acc)' : 'var(--bd)', fg: ok ? 'var(--ink)' : 'var(--mut)' }; });
    const countIn = (h, a, b) => { let n = 0, den = 0; for (let o = Math.max(a, this.sn(h)); o <= b; o++) if (this.onDay(o, h)) { den++; if (isDone(o, h)) n++; } return { n, den, p: den ? Math.round(n / den * 100) : 0 }; };
    const inSpan = (h, a) => !h.ramadan && (!h.forever || this.offIso(h.foreverOn) >= a);
    const stats = habits.filter((h) => inSpan(h, mS0)).map((h) => { const c = countIn(h, mS0, 0), q = c.den ? c.n / c.den : 0, full = c.den >= 7 && c.n === c.den, finTxt = this.L('أنهيتها ', 'Finished ') + this.dShort(h.foreverOn);
      if (h.wt) { const W = [-1, -2, -3].filter((w) => w * 7 + K0 + 6 >= this.sn(h)), m = W.filter((w) => wtMet(w, h)).length, r = W.length ? m / W.length : 0, now = wtN(0, h);
        return { id: h.id, wt: true, name: h.name, n: c.n, den: 0, p: W.length ? Math.round(r * 100) : Math.min(100, Math.round(now / h.wt * 100)), fin: !!h.forever, finTxt,
          txt: W.length ? this.L(this.ar(m) + ' من ' + (W.length === 1 ? 'أسبوع واحد' : W.length === 2 ? 'أسبوعين' : '٣ أسابيع'), m + ' of ' + W.length + (W.length === 1 ? ' week' : ' weeks')) : this.L(this.ar(now) + ' من ' + this.ar(h.wt) + ' هذا الأسبوع', now + ' of ' + h.wt + ' this week'),
          full: W.length === 3 && m === 3, bar: W.length === 3 && m === 3 ? 'var(--gold)' : r > 0.6 ? 'var(--acc)' : 'var(--sg)', run: W.length === 3 && m === 3 ? this.L('كل أسبوع هذا الشهر', 'Every week this month') : r > 0.6 ? 'ثابت ومستمر' : 'كل أسبوع تكمله يُحسب' }; }
      return { id: h.id, name: h.name, n: c.n, den: c.den, p: c.p, txt: c.n ? this.L(this.ar(c.n) + ' من ' + this.dwN(c.den), c.n + ' of ' + this.dwN(c.den)) : 'لم تبدأ بعد', fin: !!h.forever, finTxt,
        full, bar: full ? 'var(--gold)' : q >= 0.7 ? 'var(--acc)' : 'var(--sg)', run: full ? (this.sn(h) > mS0 ? 'كل يوم منذ بدأت' : 'كل يوم هذا الشهر') : q >= 0.7 ? 'ثابت ومستمر' : 'كل يوم تسجّله يُحسب' }; });
    const pvM = s.pvM || 'cal', pvY = s.pvY || 'cal';
    const pvOpts = (cur, key, names) => [['cal', names[0]], ['bar', names[1]], ['line', names[2]]].map(([k, l]) => { const on = cur === k;
      return { l, on, kCal: k === 'cal', kBar: k === 'bar', kLine: k === 'line', bg: on ? 'var(--sur)' : 'transparent', fg: on ? 'var(--acc)' : 'var(--mut)', sh: on ? '0 1px 3px rgba(0,0,0,.08)' : 'none', pick: () => this.set({ [key]: k }) }; });
    // chart points: [x%, y%, index]; days with no habits are left out. Time runs from the reading side
    const lnPts = (vals, n) => vals.map((v, i) => { const x = n > 1 ? 2 + i * 96 / (n - 1) : 50; return v == null ? null : [this.prLang() === 'ar' ? 100 - x : x, 100 - v, i]; }).filter(Boolean);
    const fx = (q) => Math.round(q * 10) / 10;
    const band = (pts, w) => pts.map(([x, y]) => fx(x) + '% ' + fx(y - w / 2) + '%').concat(pts.slice().reverse().map(([x, y]) => fx(x) + '% ' + fx(y + w / 2) + '%')).join(', ');
    const areaP = (pts) => pts.map(([x, y]) => fx(x) + '% ' + fx(y) + '%').concat([fx(pts[pts.length - 1][0]) + '% 100%', fx(pts[0][0]) + '% 100%']).join(', ');
    const mAvg0 = avgOf(mS0, 0), mNew = mAvg0 == null, mAvg = mAvg0 || 0;
    const [pS, pE] = monOff(YR, MO - 1), prevPct = newMon ? null : avgOf(pS, pE);
    // the longest run of one habit; a protected day (or a day still open for logging) does not end it
    const runMax = (lo) => { let best = 0; habits.filter((h) => !h.wt && inSpan(h, lo)).forEach((h) => { let r = 0; for (let off = Math.max(lo, this.sn(h)); off <= 0; off++) { if (!this.onDay(off, h)) continue; if (isDone(off, h)) { r++; if (r > best) best = r; } else if (off < -1 && !protOf(off, h)) r = 0; } }); return best; };
    const runT = (n) => this.L(n === 1 ? 'يوم' : n === 2 ? 'يومان' : n ? this.ar(n) : '–', n ? String(n) : '–'), runW = (n) => this.L(n > 10 ? 'يومًا' : n > 2 ? 'أيام' : '', n > 1 ? 'days' : n ? 'day' : '');
    // streak protection: one missed day (max one per week) keeps the streak; two in a row break it
    const protOf = (off, h) => { if (off > -2 || !this.onDay(off, h) || isDone(off, h)) return false;
      let p = off - 1; while (p > off - 8 && !this.onDay(p, h)) p--; let n = off + 1; while (n < off + 8 && !this.onDay(n, h)) n++;
      if (!isDone(p, h) || (n <= -2 && !isDone(n, h))) return false;
      for (let q = off - this.wdI(off); q < off; q++) if (this.onDay(q, h) && !isDone(q, h)) return false; return true; }; // renews on Saturday
    const onM = tab === 'prog' && (s.seg || 'm') === 'm', onY = tab === 'prog' && s.seg === 'y', mk = [s.done, s.cnt, s.habits, this.n0, KS];
    const mRun = onM ? this.memo('mRun', mk, () => runMax(mS0)) : 0;
    const mBars = []; for (let d = 1; d <= ML; d++) { const v = dayPct(d), f = v < 0, sel = d === selD;
      mBars.push({ h: f ? 3 : Math.max(4, v), fut: f, sel, bg: f ? 'var(--sur2)' : d === TD ? 'var(--acc)' : 'var(--h3)', ring: sel && !f ? '2px solid var(--ink)' : 'none', aria: dName(d) + (f ? '' : this.L('، ', ', ') + this.ar(v) + '٪'), pick: () => this.set({ selDay: d }) }); }
    const mVals = []; for (let d = 1; d <= TD; d++) mVals.push(firstOff == null || d - TD < firstOff ? null : offPct(d - TD));
    let mPts = lnPts(mVals, ML); if (!mPts.length) mPts = lnPts(Array(TD - 1).fill(null).concat(0), ML);
    const pVals = []; if (prevPct != null) for (let o = pS; o <= pE; o++) pVals.push(o < firstOff ? null : offPct(o));
    const prevPts = lnPts(pVals, 31), hasPrev = prevPts.length > 1;
    const mSelP = mPts.slice().sort((a, b) => Math.abs(a[2] + 1 - selD) - Math.abs(b[2] + 1 - selD))[0];
    const mon = { mArea: areaP(mPts), mLn: band(mPts, 2.4), mPrevLn: hasPrev ? band(prevPts, 1.6) : '0 0', mDotL: fx(mSelP[0]), mDotB: fx(100 - mSelP[1]), mDotT: (mSelP[2] + 1 === TD ? 'اليوم' : this.ar(mSelP[2] + 1) + ' ' + mN[MO]) + ' · ' + this.ar(100 - mSelP[1]) + '٪',
      mScrub: (e) => { const t = e.touches && e.touches[0], el = e.currentTarget; if (!t || !el) return; const rc = el.getBoundingClientRect(), f = (t.clientX - rc.left) / Math.max(1, rc.width);
        const q = this.prLang() === 'ar' ? (0.98 - f) / 0.96 : (f - 0.02) / 0.96, d = Math.max(1, Math.min(TD, Math.round(q * (ML - 1)) + 1)); if (d !== (this.state.selDay || TD)) this.set({ selDay: d }); },
      mAvgB: mAvg, mAvgT: mNew ? '–' : this.ar(mAvg) + '٪', runN: runT(mRun), runU: runW(mRun), hasPrev,
      mTitle: mN[MO] + ' ' + this.ar(YR), mName: mN[MO], mPrevName: mN[(MO + 11) % 12], mHij: this.hijriSpan(mS0, ML - TD), mTicks: [1, 8, 15, 22, 29].filter((d) => d <= ML).map((d) => ({ t: this.ar(d) })) };
    // the year is heavier to count, so it is worked out only when shown, and once per change
    const Y = onY ? this.memo('year', mk, () => { const y0 = this.offOf(new Date(YR, 0, 1, 12)), n = this.offOf(new Date(YR, 11, 31, 12)) - y0 + 1;
      const days = []; for (let k = 0; k < n; k++) { const o = y0 + k; days.push(o > 0 || firstOff == null || o < firstOff ? null : offPct(o)); }
      const mP = mN.map((_, m) => { if (m > MO) return null; const [a, b] = monOff(YR, m); return avgOf(a, b); }), has = mP.map((v, i) => v == null ? -1 : i).filter((i) => i >= 0);
      const rows = habits.filter((h) => !h.wt && inSpan(h, y0)).map((h) => Object.assign({ id: h.id, name: h.name }, countIn(h, y0, 0))).filter((x) => x.den);
      return { y0, days, mP, has, best: has.some((i) => mP[i] > 0) ? has.reduce((b, i) => mP[i] > mP[b] ? i : b, has[0]) : -1, avg: has.length ? Math.round(has.reduce((a, i) => a + mP[i], 0) / has.length) : null, run: runMax(y0), rows }; })
      : { y0: 0, days: [], mP: mN.map(() => null), has: [], best: -1, avg: null, run: 0, rows: [] };
    const MSn = ['ينا', 'فبر', 'مار', 'أبر', 'مايو', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'];
    const yBars = Y.mP.map((v, i) => ({ h: v || 0, t: this.ar(v || 0), lop: v != null && (i === MO || i === Y.best) ? 1 : 0, bg: i === MO ? 'var(--acc)' : 'var(--h2)', s: MSn[i], lf: i === MO ? 'var(--ink)' : 'var(--mut)', fw: i === MO ? 700 : 400, aria: mN[i] + this.L('، ', ', ') + this.ar(v || 0) + '٪' }));
    let yPts = lnPts(Y.mP, 12); if (!yPts.length) yPts = lnPts(Array(MO).fill(null).concat(0), 12);
    const yLast = yPts[yPts.length - 1];
    const yDays = []; if (onY) { for (let q = 0; q < this.wdI(Y.y0); q++) yDays.push({ bg: 'transparent', ring: 'none' });
      Y.days.forEach((v, k) => yDays.push({ bg: heat(v == null ? 0 : v), ring: Y.y0 + k === 0 ? '1.5px solid var(--ink)' : 'none' })); }
    const pvV = { pvMOpts: pvOpts(pvM, 'pvM', ['أيامك', 'يومًا بيوم', 'مسارك']), pvYOpts: pvOpts(pvY, 'pvY', ['أيامك', 'شهرًا بشهر', 'مسارك']),
      pvMCal: pvM === 'cal', pvMBar: pvM === 'bar', pvMLine: pvM === 'line', pvYCal: pvY === 'cal', pvYBar: pvY === 'bar', pvYLine: pvY === 'line',
      mBars, yBars, yDays, yTitle: this.ar(YR), yArea: areaP(yPts), yLn: band(yPts, 2.4), yDotL: fx(yLast[0]), yDotB: fx(100 - yLast[1]), yDotT: this.ar(100 - yLast[1]) + '٪', yAvgT: Y.avg == null ? '–' : this.ar(Y.avg) + '٪', yBestN: Y.best < 0 ? '–' : this.L(mN[Y.best], mN[Y.best].slice(0, 3)), yRunN: runT(Y.run), yRunU: runW(Y.run), ...mon };
    const months = Y.has.map((i) => ({ n: mN[i], p: Y.mP[i], t: this.ar(Y.mP[i]) + '٪', bg: i === Y.best && Y.mP[i] >= 90 ? 'var(--gold)' : 'var(--acc)' }));
    // finished habits, kept with their record
    const FIN = habits.filter((h) => h.forever).map((h) => { const e = this.offIso(h.foreverOn); let n = 0, m = 0; for (let o = this.sn(h); o <= e; o++) { if (!this.onPlan(o, h)) continue; const ok = isDone(o, h); if (o === e && !ok) continue; m++; if (ok) n++; }
      const days = n ? this.L(this.dwA(n) + (h.wt || n === m ? '' : ' من ' + this.ar(m)), h.wt || n === m ? this.dwN(n) : n + ' of ' + this.dwN(m)) : this.L('أقل من يوم', 'less than a day'), start = this.dShort(h.since), end = this.dShort(h.foreverOn);
      return { name: h.name, days, end, off: e, d: this.L('بدأتها ' + start + ' وأنهيتها ' + end + '، وأنجزتها ' + days + '. سجلّها كامل محفوظ في التقدّم.', 'Started ' + start + ', finished ' + end + ', done ' + days + '. Its full history is kept in Progress.') }; });
    const finRow = (f, i) => ({ off: f.off, t: f.name, when: this.L('أنهيتها ' + f.end + ' · أنجزتها ' + f.days, 'Finished ' + f.end + ' · done ' + f.days), open: () => this.set({ fin: i + 1 }) });
    const finYear = FIN.map(finRow).filter((f) => dt(f.off).getFullYear() === YR).reverse(), finMonth = FIN.map(finRow).filter((f) => f.off >= mS0);
    const F = s.fin ? FIN[s.fin - 1] : null;

    // editor
    const ed = s.edit != null ? habits.find((h) => h.id === s.edit) : null;
    const updEd = (patch) => this.set({ habits: habits.map((h) => h.id === s.edit ? Object.assign({}, h, patch) : h) });
    const dl = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'], dlR = dl.slice(KS).concat(dl.slice(0, KS));
    const edWt = ed ? ed.wt || 0 : 0;
    const edFreq = ed ? [['d', 'أيام محددة'], ['w', 'عدد في الأسبوع']].map(([k, l]) => { const on = (k === 'w') === !!edWt; return { l, on, bg: on ? 'var(--sur)' : 'transparent', fw: on ? 600 : 400, sh: on ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
      pick: () => updEd(k === 'w' ? { wt: edWt || 3, days: [1, 1, 1, 1, 1, 1, 1], kind: 'once' } : { wt: 0 }) }; }) : [];
    const edWtN = ed ? [1, 2, 3, 4, 5, 6].map((n) => { const on = n === edWt; const c = on ? ON : OFF; return { l: this.ar(n), on, bg: c.bg, fg: c.fg, bd: c.bd, aria: this.ar(n) + ' في الأسبوع', pick: () => updEd({ wt: n }) }; }) : [];
    const edWtTxt = edWt ? (edWt === 1 ? 'مرة' : edWt === 2 ? 'مرتان' : this.ar(edWt) + ' مرات') + ' في الأسبوع، في أي يوم تختاره' : '';
    const edDays = ed ? dl.map((l, i) => { const on = !!ed.days[i]; const c = on ? ON : OFF;
      return { l, on, bg: c.bg, fg: c.fg, bd: c.bd, toggle: () => { const d2 = ed.days.slice(); d2[i] = on ? 0 : 1; updEd({ days: d2 }); } }; }) : [];
    const isPrayA = (a) => a !== 't' && a !== 'none';
    const modesD = [['none', 'أي وقت'], ['t', 'وقت معيّن'], ['p', 'مع صلاة']];
    const curMode = ed ? (isPrayA(ed.a) ? (tg.pray ? 'p' : 'none') : ed.a) : 'none';
    const edModes = ed ? modesD.map(([k, l]) => { const on = curMode === k; const c = on ? ON : OFF;
      return { l, on, bg: c.bg, fg: c.fg, bd: c.bd, pick: () => {
        if (k === 'p' && !tg.pray) { this.set({ tg: Object.assign({}, tg, { pray: true }) }); if (!s.prLocSet) this.set({ prWhere: true }); }
        updEd({ a: k === 'p' ? (isPrayA(ed.a) ? ed.a : 'fajr') : k }); } }; }) : [];
    const eo = ed ? this.sOff(ed) : 0;
    const STEPS = [-30, -20, -10, -5, 0, 5, 10, 20, 30];
    let eoi = STEPS.indexOf(eo);
    if (eoi < 0) eoi = STEPS.reduce((bi, v, i) => Math.abs(v - eo) < Math.abs(STEPS[bi] - eo) ? i : bi, 4);
    const edTicks = STEPS.map((v, i) => { const on = i === eoi;
      return { l: v ? this.ar(Math.abs(v)) : 'الأذان', on, aria: v ? (v < 0 ? 'قبل بـ' : 'بعد بـ') + this.ar(Math.abs(v)) + ' دقيقة' : 'مع الأذان',
        fg: on ? 'var(--acc)' : 'var(--mut)', fw: on ? 700 : 500, fs: v ? 15 : 12, pick: () => updEd({ off: v, rel: null }) }; });
    const PT = this.ptMin(), dayPT = day > 0 ? this.prTimes(s, day) : PT;
    const PN = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
    const ptList = PN.map(([k, n]) => { const cnt = active.filter((h) => h.a === k).length; const past = day === 0 && PT[k] < cityMinutes(this.prCity(s), this.now()), next = day === 0 && k === PV.prNextK;
      return { n, t: this.clock(dayPT[k]), h: cnt ? this.L(cnt === 1 ? 'عادة واحدة' : cnt === 2 ? 'عادتان' : this.ar(cnt) + (cnt > 10 ? ' عادة' : ' عادات'), cnt === 1 ? '1 habit' : cnt + ' habits') : '', fw: next ? 700 : 400, op: past ? 0.55 : 1,
        dot: next ? 'var(--acc)' : 'var(--bd)', ic: next ? 'var(--acc)' : 'var(--mut)', k: { fajr: k === 'fajr', sunrise: k === 'sunrise', dhuhr: k === 'dhuhr', asr: k === 'asr', maghrib: k === 'maghrib', isha: k === 'isha' }, bg: next ? 'var(--soft)' : 'transparent' }; });
    const dnSel = s.dnDay != null ? s.dnDay : 6;
    const anchors = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
    const edAnchors = ed && tg.pray ? anchors.map(([k, l]) => { const on = ed.a === k; const c = on ? ON : OFF;
      return { l, on, bg: c.bg, fg: c.fg, bd: c.bd, pick: () => updEd({ a: k }) }; }) : [];

    const dnCount = ed && ed.dn ? Object.keys(ed.dn).filter((k) => ed.dn[k]).length : 0;
    const edDnDays = ed ? dl.map((l, i) => { const on = dnSel === i; const c = on ? ON : OFF; const has = !!(ed.dn && ed.dn[i]);
      return { l, on, bg: c.bg, fg: c.fg, bd: c.bd, ul: has ? 'underline' : 'none', pick: () => this.set({ dnDay: i }) }; }) : [];
    const names = habits.filter((h) => !h.forever).map((h) => h.name);
    const LVD = { b: ['بداية', 'var(--grb)', 'var(--grf)'], m: ['متوسط', 'var(--hc2b)', 'var(--hc2f)'], a: ['متقدم', 'var(--hc3b)', 'var(--hc3f)'] };
    const nWa = (n) => n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتين' : n <= 10 ? this.ar(n) + ' عادات' : this.ar(n) + ' عادة';
    const allPk = this.packsData();
    const icF = (k) => ({ icMosque: k === 'mosque', icSun: k === 'sun', icBeads: k === 'beads', icBook: k === 'book', icCal: k === 'cal', icMoon: k === 'moon', icHeart: k === 'heart', icDrop: k === 'drop' });
    const libSel = s.libSel || {}, libWd = s.libWd || {}, libTg = s.libTg || {}, libOt = s.libOt || {};
    const tgOf = (p, i) => { const k = p.id + i, it = p.items[i]; if (!it.cw) return 0; if (libOt[k] != null) { const n = parseInt(libOt[k], 10); return n > 0 ? n : 0; } return libTg[k] || it.tg; };
    const addPk = (p, idx) => { const add = idx.map((i) => this.pkHabit(p, p.items[i], i, p.id + i + 'x' + Date.now(), libWd[p.id + i], tgOf(p, i)));
      const needPray = add.some((h) => h.a !== 't' && h.a !== 'none');
      this.set({ habits: habits.concat(add), libPk: null, libSel: {}, libTg: {}, libOt: {}, tg: needPray && !tg.pray ? Object.assign({}, tg, { pray: true }) : tg, ...(needPray && !s.prLocSet ? { prWhere: true } : {}) });
      this.toast(p.one ? 'أُضيفت ' + p.name : 'أُضيفت ' + nW(add.length), 'ok', () => this.set({ habits })); };
    const lib = allPk.map((p, pi) => { const L = LVD[p.lv || 'b'], hasAll = p.items.every((it) => names.indexOf(it.n) >= 0), nHas = p.items.filter((it) => names.indexOf(it.n) >= 0).length;
      const prev = pi > 0 ? allPk[pi - 1] : null, sec = p.gen ? 'عامة' : p.ramadan ? 'مواسم' : '';
      return Object.assign({ name: p.name, sum: p.sum, lvN: L[0], lvBg: L[1], lvFg: L[2], one: !!p.one, many: !p.one, has: hasAll, notHas: !hasAll,
        sec, hasSec: !!sec && !(prev && ((prev.gen && p.gen) || (prev.ramadan && p.ramadan))),
        sub: p.one ? 'تُضاف بضغطة' : p.ramadan ? p.note : nHas ? 'أضفت ' + this.ar(nHas) + ' من ' + this.ar(p.items.length) : (p.items.length === 2 ? 'عادتان' : this.ar(p.items.length) + ' عادات') + '، اختر منها',
        oneLbl: hasAll ? 'مضافة' : '+ أضف', oneBg: hasAll ? 'var(--soft)' : 'var(--sur2)', oneFg: hasAll ? 'var(--acc)' : 'var(--ink)', aria: 'باقة ' + p.name,
        oneTap: () => { if (hasAll) { this.set({ habits: habits.filter((h) => h.forever || p.items.every((it) => it.n !== h.name)) }); this.toast('أُزيلت ' + p.name, 'remove', () => this.set({ habits })); }
          else addPk(p, p.items.map((x, i) => i).filter((i) => names.indexOf(p.items[i].n) < 0)); },
        open: () => this.set({ libPk: p.id, libSel: {}, libTg: {}, libOt: {} }) }, icF(p.ic)); });
    const lpk = s.libPk ? allPk.find((p) => p.id === s.libPk) : null;
    const libPkV = (() => { if (!lpk) return { libInPk: false, libList: true, lpItems: [], lpName: '', lpDesc: '', lpTip: '', lpHasTip: false, lpBtn: '', lpCan: false, lpAdd: () => {}, lpBack: () => {} };
      const L = LVD[lpk.lv || 'b'], DS = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];
      const pick = lpk.items.map((it, i) => i).filter((i) => libSel[lpk.id + i] && names.indexOf(lpk.items[i].n) < 0);
      const badOt = pick.some((i) => lpk.items[i].cw && libOt[lpk.id + i] != null && !(tgOf(lpk, i) > 0)), bigOt = pick.some((i) => lpk.items[i].cw && libOt[lpk.id + i] != null && tgOf(lpk, i) > 10000);
      const items = lpk.items.map((it, i) => { const k = lpk.id + i, has = names.indexOf(it.n) >= 0, on = has || !!libSel[k], wd = libWd[k] == null ? 6 : libWd[k];
        return { n: it.n, has, on, sub: it.s || (it.a === 't' ? this.fmt(it.tm) : this.whenTxt({ a: it.a, off: it.off || 0 }, true)), sched: this.schedTxt(it), isCnt: it.k === 'count', cntTxt: it.k === 'count' ? 'العدد: ' + (it.cw && !has && !(tgOf(lpk, i) > 0) ? '—' : this.ar(it.cw && !has ? tgOf(lpk, i) : it.tg)) : '',
          showTg: !!it.cw && on && !has, otOn: libOt[k] != null, otVal: libOt[k] != null ? this.ar(libOt[k]) : '', otErr: libOt[k] != null && !!(s.libOtB || {})[k] && parseInt(libOt[k], 10) > 10000, otBdr: libOt[k] != null && !!(s.libOtB || {})[k] && parseInt(libOt[k], 10) > 10000 ? '#b3261e' : 'var(--acc)', otBl: () => this.set({ libOtB: Object.assign({}, s.libOtB || {}, { [k]: true }) }),
          tgs: [100, 300, 500, 1000].map((n) => { const sel = libOt[k] == null && (libTg[k] || it.tg) === n; return { l: this.ar(n), on: sel, bg: sel ? 'var(--acc)' : 'var(--sur)', fg: sel ? 'var(--acct)' : 'var(--ink)', bd: sel ? 'var(--acc)' : 'var(--bd)', pick: () => { const o = Object.assign({}, libOt); delete o[k]; this.set({ libTg: Object.assign({}, libTg, { [k]: n }), libOt: o }); } }; }),
          otBg: libOt[k] != null ? 'var(--acc)' : 'var(--sur)', otFg: libOt[k] != null ? 'var(--acct)' : 'var(--ink)', otBd: libOt[k] != null ? 'var(--acc)' : 'var(--bd)',
          otPick: () => { if (libOt[k] == null) this.set({ libOt: Object.assign({}, libOt, { [k]: '' }) }); },
          otIn: (e) => { const d = this.en(e.target.value).replace(/[^0-9]/g, '').replace(/^0+/, '').slice(0, 6); const d2 = d; this.set({ libOtB: Object.assign({}, s.libOtB || {}, { [k]: false }), libOt: Object.assign({}, libOt, { [k]: d2 }) }); },
          boxBg: on ? (has ? 'var(--mut)' : 'var(--acc)') : 'transparent', boxBd: on ? (has ? 'var(--mut)' : 'var(--acc)') : 'var(--bd)', op: has ? 0.6 : 1, hasTxt: has ? 'مضافة' : '', sep: i ? '1px solid var(--sur2)' : '0',
          aria: (has ? 'مضافة: ' : 'اختر ') + it.n, toggle: () => { if (has) return; this.set({ libSel: Object.assign({}, libSel, { [k]: !libSel[k] }) }); },
          lvN: LVD[it.lv || 'b'][0], lvBg: LVD[it.lv || 'b'][1], lvFg: LVD[it.lv || 'b'][2], lvR: 'bma'.indexOf(it.lv || 'b'),
          showWd: !!it.wk && on && !has, wds: DS.map((l, d) => ({ l, on: d === wd, bg: d === wd ? 'var(--acc)' : 'var(--sur)', fg: d === wd ? 'var(--acct)' : 'var(--ink)', bd: d === wd ? 'var(--acc)' : 'var(--bd)',
            pick: () => this.set({ libWd: Object.assign({}, libWd, { [k]: d }) }) })) }; }).sort((x, y) => x.lvR - y.lvR).map((x, j) => Object.assign(x, { sep: j ? '1px solid var(--sur2)' : '0' }));
      return { libInPk: true, libList: false, lpItems: items, lpName: lpk.name, lpDesc: lpk.desc || lpk.note || '', lpTip: lpk.tip || '', lpHasTip: !!lpk.tip, lpLvN: L[0], lpLvBg: L[1], lpLvFg: L[2],
        lpBtn: badOt ? 'اكتب عدد الورد أولًا' : pick.length ? 'أضف ' + nWa(pick.length) : 'اختر عادة واحدة على الأقل', lpCan: pick.length > 0 && !badOt, lpCant: !pick.length || badOt, lpBtnBg: pick.length && !badOt ? 'var(--acc)' : 'var(--sur2)', lpBtnFg: pick.length && !badOt ? 'var(--acct)' : 'var(--mut)',
        lpAdd: () => { if (bigOt) { const t = {}; pick.forEach((i) => { t[lpk.id + i] = true; }); return this.set({ libOtB: Object.assign({}, s.libOtB || {}, t) }); } if (pick.length && !badOt) addPk(lpk, pick); }, lpBack: () => this.set({ libPk: null, libSel: {}, libTg: {}, libOt: {} }), ...icF(lpk.ic) }; })();
    const vis0 = habits.filter((h) => !h.forever);
    const rd = s.ro && s.roDay != null ? s.roDay : 'b', rdIsDay = rd !== 'b', rdCust = rdIsDay && !!dOrd[rd], rdLock = rdIsDay && !rdCust;
    const vis = rdCust ? ordFor(vis0, rd) : vis0;
    const drag = s.drag || null;
    const saveDay = (order) => this.setState({ dayOrd: Object.assign({}, dOrd, { [rd]: order.map((h) => h.id) }) });
    const moveTo = (id, dir) => { if (rdLock) return false; const i = vis.findIndex((x) => x.id === id), j = i + dir; if (j < 0 || j >= vis.length) return false;
      if (rdCust) { const o = vis.slice(); o[i] = vis[j]; o[j] = vis[i]; saveDay(o); return true; }
      const a = habits.indexOf(vis[i]), b = habits.indexOf(vis[j]); const nh = habits.slice(); nh[a] = vis[j]; nh[b] = vis[i]; this.setState({ habits: nh }); return true; };
    const commit = (from, to) => { if (from === to) return; const order = vis.slice(); const [m] = order.splice(from, 1); order.splice(to, 0, m);
      if (rdCust) return saveDay(order);
      let k = 0; const nh = habits.map((h) => vis.indexOf(h) >= 0 ? order[k++] : h); this.setState({ habits: nh }); };
    const slot = (dy, st) => Math.sign(dy) * Math.floor(Math.abs(dy) / st + 0.45);
    const dTo = drag ? Math.max(0, Math.min(vis.length - 1, drag.from + slot(drag.dy, drag.step))) : -1;
    const habitRows = vis.map((h, idx) => {
      const nd = h.days.filter(Boolean).length;
      const daysTxt = h.wt ? (h.wt === 1 ? 'مرة' : h.wt === 2 ? 'مرتان' : this.ar(h.wt) + ' مرات') + ' في الأسبوع' : h.hd ? this.schedTxt(h) : nd === 7 ? 'كل يوم' : this.schedTxt(h);
      const when = this.whenTxt(h, tg.pray);
      const isOpen = !s.ro && s.hbOpen === h.id;
      return { isOpen, rot: isOpen ? 180 : 0, dis: !!s.ro, name: h.name, op: rdLock ? 0.55 : h.ramadan ? 0.6 : 1, bs: rdLock ? 'dashed' : 'solid',
        sub: h.ramadan ? 'تبدأ مع رمضان' : (isCnt(h) ? 'الهدف ' + this.ar(h.target) + ' · ' : '') + daysTxt + ' · ' + when + (FEATURES.notif && h.remind && tg.notif ? ' · مع تذكير' : ''),
        open: () => { if (!this._moved && !s.ro) this.set({ edit: h.id, edSnap: habits, edTgRaw: null, edTgBad: false }); }, editAria: 'تعديل ' + h.name, ro: !!s.ro && !rdLock, notRo: !s.ro, padS: s.ro && !rdLock ? 0 : 6, cur: s.ro ? 'default' : 'pointer',
        z: drag && drag.from === idx ? 5 : 1,
        dy: !drag ? 0 : drag.from === idx ? drag.dy : (drag.from < dTo && idx > drag.from && idx <= dTo) ? -drag.step : (dTo < drag.from && idx >= dTo && idx < drag.from) ? drag.step : 0,
        bd: isOpen || (drag && drag.from === idx) ? 'var(--acc)' : 'var(--bd)', sh: drag && drag.from === idx ? '0 8px 24px rgba(0,0,0,0.18)' : isOpen ? '0 0 0 1px var(--acc)' : 'none',
        tap: (e) => { const el = e.currentTarget.closest('[data-row]'); this.set({ hbOpen: isOpen ? null : h.id });
          if (!isOpen) setTimeout(() => { if (el && el.isConnected) el.scrollIntoView({ block: 'nearest', behavior: this.lessMotion() ? 'auto' : 'smooth' }); }, 40); },
        dDays: (isCnt(h) ? 'الهدف ' + this.ar(h.target) + ' · ' : '') + daysTxt, dWhen: when === 'أي وقت' ? 'في أي وقت' : when,
        dRem: !h.remind ? 'بدون تذكير' : !tg.notif ? 'التنبيهات متوقفة من الإعدادات' : when === 'أي وقت' ? 'تذكير بإشعار الساعة ' + this.fmt(h.rtm || '20:00') : 'تذكير بإشعار',
        openRm: () => this.set({ rmS: { id: h.id, on: !!h.remind } }), openFin: () => this.set({ finS: h.id }), rmAria: 'تذكير ' + h.name, finAria: 'أنهيت ' + h.name,
        tr: !drag ? 'none' : drag.from === idx ? 'box-shadow .15s ease' : 'transform .2s cubic-bezier(.2,.8,.2,1)', dragAria: 'إعادة ترتيب ' + h.name + '، استخدم الأسهم لأعلى ولأسفل',
        down: (e) => { const row = e.currentTarget.closest('[data-row]'), sc = e.currentTarget.closest('.sc');
          const d = { from: idx, y0: e.clientY, yl: e.clientY, step: row ? row.offsetHeight + 8 : 76, live: false, scroll: false, sc };
          d.tm = setTimeout(() => { if (this._d !== d || d.scroll) return; d.live = true; d.y0 = d.yl; this._moved = true;
            try { navigator.vibrate && navigator.vibrate(12); } catch (x) {} this.setState({ drag: { from: d.from, dy: 0, step: d.step } }); }, 100);
          this._d = d; this._moved = false; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} },
        move: (e) => { const d = this._d; if (!d) return;
          if (!d.live) { if (!d.scroll && Math.abs(e.clientY - d.y0) > 12) { d.scroll = true; clearTimeout(d.tm); }
            if (d.scroll && d.sc) d.sc.scrollTop -= e.clientY - d.yl; d.yl = e.clientY; return; }
          d.yl = e.clientY; let dy = e.clientY - d.y0;
          dy = Math.max(-d.from * d.step - 12, Math.min((vis.length - 1 - d.from) * d.step + 12, dy));
          this.setState({ drag: { from: d.from, dy, step: d.step } }); },
        up: () => { const d = this._d; this._d = null; if (d) clearTimeout(d.tm); const st = this.state && this.state.drag;
          if (d && d.live && st) commit(st.from, Math.max(0, Math.min(vis.length - 1, st.from + slot(st.dy, st.step))));
          this.setState({ drag: null }); setTimeout(() => { this._moved = false; }, 50); },
        key: (e) => { if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(h.id, -1); } if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(h.id, 1); } } };
    });

    const tabsD = [['today', 'اليوم'], ['prog', 'التقدّم'], ['habits', 'العادات']];
    const tabs = tabsD.map(([k, l], i) => ({ label: l, cur: tab === k ? 'page' : 'false', i1: i === 0, i2: i === 1, i3: i === 2, dot: k !== tab && i === 1 && s.leafSeen !== this.iso(0) && this.treeDays().has(this.iso(0)),
      fg: tab === k ? 'var(--acc)' : 'var(--mut)', fw: tab === k ? 600 : 400, go: () => this.set({ ...(k === 'prog' ? this.leafSeen() : {}), tab: k, selDay: null, hbOpen: null, ro: false, roDay: null, roMenu: false, tdCmp: false }) }));
    const titles = { today: s.view === 'week' ? (!s.wk ? 'هذا الأسبوع' : s.wk === -1 ? 'الأسبوع الماضي' : s.wk === 1 ? 'الأسبوع القادم' : 'الأسبوع') : 'اليوم', prog: 'التقدّم', habits: 'العادات' };
    const isMonth = (s.seg || 'm') === 'm';
    let sysDark = false;
    try { sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
    const darkNow = theme === 'dark' || (theme === 'sys' && sysDark);
    const discardEditor = () => { const snap = s.edSnap || habits, cur = habits, isNew = !snap.some((h) => h.id === s.edit); this.set({ edTgRaw: null, edTgBad: false }); this.set({ habits: snap, edit: null, edSnap: null, linkOpen: false, dnOpen: false, confirmDel: false, tp: null });
        if (cur !== snap) this.toast(isNew ? 'لم تُضف العادة' : 'لم تُحفظ التغييرات', 'remove', () => this.set({ habits: cur })); };
    const sw = { rm: this.swipe(() => this.set({ rmS: null })), np: this.swipe(() => this.set({ npSh: false, npId: null, npAsk: false, npDen: true, habits: noRemind(habits) })), ws: this.swipe(() => this.set({ wsO: false })), pv: this.swipe(() => this.set({ pvO: false })), ed: this.swipe(discardEditor), lib: this.swipe(() => this.set({ lib: false, libPk: null, libQ: '' })), fd: this.swipe(() => this.set({ fdO: false })), lt: this.swipe(() => this.set({ letter: false })), tr: this.swipe(() => this.set({ trO: false })), bd: this.swipe(() => this.set({ fin: 0 })), tp: this.swipe(() => this.set({ tp: null })), cal: this.swipe(() => this.set({ calOpen: false })), wd: this.swipe(() => this.set({ wdOff: null, pxS: null })), px: this.swipe(() => this.set({ pxS: null, pxSeen: true })), cn: this.swipe(() => this.set({ cnS: null })), yd: this.swipe(() => this.set({ ydS: false, ydSeen: {} })) };
    const HC = [['1', 'أخضر'], ['2', 'أزرق'], ['3', 'بنفسجي'], ['4', 'برتقالي'], ['5', 'وردي'], ['6', 'زيتوني']];
    const hcol = (h) => h.color || (isPrayA(h.a) && tg.pray ? '1' : '2');
    const edColors = ed ? HC.map(([k, l]) => { const on = hcol(ed) === k; return { l, on, c: 'var(--hc' + k + 'f)', ring: on ? '0 0 0 2px var(--bg), 0 0 0 4px var(--hc' + k + 'f)' : 'none', pick: () => updEd({ color: k }) }; }) : [];
    const view = s.view || 'day', wk = s.wk || 0;
    const MD = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        const d0 = dt((wk * 7 + K0)), d6 = dt((wk * 7 + K0) + 6);
    const wkLabel = d0.getMonth() === d6.getMonth() ? this.ar(d0.getDate()) + ' – ' + this.ar(d6.getDate()) + ' ' + MD[d6.getMonth()] : this.ar(d0.getDate()) + ' ' + MD[d0.getMonth()] + ' – ' + this.ar(d6.getDate()) + ' ' + MD[d6.getMonth()];
    const mins = (h) => h.a === 't' ? (() => { const [a1, b1] = h.tm.split(':').map(Number); return a1 * 60 + b1; })() : isPrayA(h.a) && tg.pray ? PT[h.a] + this.sOff(h) : -1;
    const accOpen = s.accO || {};
    const nHb = (n) => this.L(n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتان' : this.ar(n) + (n <= 10 ? ' عادات' : ' عادة'), n === 1 ? '1 habit' : n + ' habits');
    const accSum = { mins: '', mhab: stats.length ? nHb(stats.length) : '', mfin: finMonth.length ? nHb(finMonth.length) : 'لا يوجد بعد', ymon: Y.best < 0 ? '' : this.L('أفضلها ', 'Best: ') + mN[Y.best], yfin: finYear.length ? nHb(finYear.length) : 'لا يوجد بعد' };
    const acc = {}; Object.keys(accSum).forEach((k) => { const on = !!accOpen[k]; acc[k] = { on, sum: accSum[k], rot: on ? 180 : 0, t: () => this.set({ accO: Object.assign({}, accOpen, { [k]: !on }) }) }; });
    const dli = (off) => this.wdI(off);
    const schedC = (off, h) => this.onDay(off, h) && (!h.wt || isDone(off, h));
    const sched = (off, h) => this.onDay(off, h);
    const ORD = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر'];
    const BR = (() => {
      const logged = (o) => loggedSet.has(o), firstLog = loggedMin, T = this.treeText(this.treeDays());
      const hr = this.now().getHours(), night = day === 0 && allDay && hr >= 21;
      const tmr = ordFor(active.filter((h) => this.onDay(1, h) && !h.wt), this.wdI(1))[0];
      // the letter is about one month: the current one on its last day, or the month that has just ended
      const L0 = s.letter || { y: YR, m: MO }, mS = this.offOf(new Date(L0.y, L0.m, 1, 12)), mE = Math.min(0, this.offOf(new Date(L0.y, L0.m + 1, 0, 12)));
      const mFirst = firstLog == null || firstLog >= mS, m0 = Math.max(mS, firstLog == null ? mE : firstLog); let mX = 0; const mCnt = {};
      if (s.letter) for (let o = m0; o <= mE; o++) { if (logged(o)) mX++; active.forEach((h) => { if (isDone(o, h)) mCnt[h.id] = (mCnt[h.id] || 0) + 1; }); }
      const mY = mE - m0 + 1, best = active.slice().sort((a, b) => (mCnt[b.id] || 0) - (mCnt[a.id] || 0))[0];
      const f0 = this.dt(firstLog == null ? 0 : firstLog), mIdx = (L0.y - f0.getFullYear()) * 12 + L0.m - f0.getMonth() + 1, ltOrd = ORD[mIdx + 1] || '';
      return { ...T, trShow: !!s.trO, trOpen: () => this.set({ trO: true, lf: false, ...this.leafSeen() }), lfShow: !!s.lf && tab === 'today' && screen === 'app',
        ntShow: night, ntTxt: T.trGrew + (tmr ? 'نلتقي غدًا مع ' + tmr.name + '.' : 'نلتقي غدًا.'), bandBg: !canLog ? 'var(--away)' : allDay && !night ? 'var(--gs)' : 'var(--soft)',
        ltOpen: !!s.letter, ltClose: () => this.set({ letter: false }), ltTitle: mFirst ? 'شهرك الأول معنا' : this.L('شهر ' + mN[L0.m] + ' معنا', 'Your ' + mN[L0.m]),
        ltBody: 'سجّلت ' + this.dwA(mX) + ' من ' + this.ar(mY) + (best && mCnt[best.id] ? '، وأكثر عادة حافظت عليها «' + best.name + '».' : '.'), ltBtn: ltOrd ? 'أكمل الشهر ' + ltOrd : 'أكمل شهرك القادم' };
    })();
        const MNa = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const WDa = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const hjS = (off) => this.hijri(off).replace(/\s*١٤\S+\s*$/, '');
    const gS = (off) => { const x = dt(off); return WDa[x.getDay()] + ' ' + this.ar(x.getDate()) + ' ' + MNa[x.getMonth()]; };
    // header
    const headSub = view === 'week' ? wkLabel + (tg.hijri ? ' · ' + (() => { const a1 = hjS((wk * 7 + K0)).split(' '), b1 = hjS((wk * 7 + K0) + 6).split(' '); return (a1.slice(1).join(' ') === b1.slice(1).join(' ') ? a1[0] : a1.join(' ')) + ' – ' + b1.join(' '); })() : '') : gS(day) + (tg.hijri ? ' · ' + hjS(day) : '');
    const stK = s.stD === day && s.stW != null ? s.stW : wOf(day);
    const tdAway = view === 'week' ? wk !== 0 : stK !== 0 || wOf(day) !== 0, tdFut = view === 'week' ? wk > 0 : stK !== wOf(day) ? stK > 0 : day > 0;
    const tdV = { tdShow: tdAway, tdFutV: tdFut, tdPastV: !tdFut, tdN: this.ar(dt(0).getDate()), tdPath: tdFut ? 'M6 6l6 6-6 6M13 6l6 6-6 6' : 'M18 6l-6 6 6 6M11 6l-6 6 6 6',
      tdAria: view === 'week' ? 'العودة إلى هذا الأسبوع' : 'العودة إلى اليوم', tdGo: () => this.set(view === 'week' ? { wk: 0, wkSel: '' } : { day: 0, stW: null }),
      wgHs: this.navPager('_wg', () => wk, (n) => this.set({ wk: n, wkSel: '' }), 'cube') };
    const STL0 = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'], STL = STL0.slice(KS).concat(STL0.slice(0, KS)), sw0 = stK * 7 + K0;
    // the circle under the chosen day: one mark that slides along the week, and starts fresh in another week
    const stI = day - sw0, stMk = stI >= 0 && stI < 7 ? [{ k: 'w' + stK, at: 'calc(' + stI + ' * ((100% - 12px) / 7 + 2px))' }] : [];
    const strip = STL.map((l, i) => { const off = sw0 + i, sc = hist(off).filter((h) => schedC(off, h)), nd = sc.filter((h) => isDone(off, h)).length;
      const fr = off > 0 || !sc.length ? 0 : nd / sc.length, full = fr >= 1, sel = off === day, t = off === 0;
      return { l, n: this.ar(dt(off).getDate()), sel, deg: Math.round(fr * 360), rc: full ? 'var(--gold)' : 'var(--acc)', dot: full ? 'var(--gold)' : fr > 0 ? 'var(--acc)' : 'transparent',
        nf: sel ? 'var(--acct)' : t ? 'var(--acc)' : off > 0 ? 'var(--mut)' : 'var(--ink)', fw: sel || t ? 700 : 500, lFg: sel || t ? 'var(--acc)' : 'var(--mut)', 
        aria: gS(off) + (t ? '، اليوم' : '') + (off <= 0 && sc.length ? '، ' + this.ar(nd) + ' من ' + this.ar(sc.length) : ''), pick: () => this.set({ day: off }) }; });
    const yr = String(dt(day).getFullYear()).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
    const dhSub = [yr, tg.hijri ? this.hijri(day) : ''].filter(Boolean).join(' · ');
    const pgHs = this.navPager('_pg', () => day, (n) => this.set({ day: n }), 'slide'), stHs = this.navPager('_st', () => stK, (n) => this.set({ stW: n, stD: this.state.day || 0 }), 'slide');
    // calendar sheet
    const calM = s.calM || 0, mFirst = new Date(YR, MO + calM, 1, 12), mDays = new Date(YR, MO + calM + 1, 0, 12).getDate(), lead = (mFirst.getDay() + 8 - KS) % 7;
    const calCells = [];
    for (let q = 0; q < lead; q++) calCells.push({ d: '', bg: 'transparent', fg: 'var(--ink)', ring: 'none', blank: true, op: 0, fw: 500, sel: false, aria: '', pick: () => {} });
    for (let dd = 1; dd <= mDays; dd++) {
      const x = new Date(YR, MO + calM, dd, 12), off = this.offOf(x);
      const sc = hist(off).filter((h) => schedC(off, h)), v = off > 0 ? -1 : sc.length ? Math.round(sc.filter((h) => isDone(off, h)).length / sc.length * 100) : 0;
      const bg = v <= 0 ? 'var(--h0)' : v >= 90 ? 'var(--h4)' : v >= 70 ? 'var(--h3)' : v >= 40 ? 'var(--h2)' : 'var(--h1)';
      const sel = view === 'week' ? wOf(off) === wk : off === day;
      calCells.push({ d: this.ar(dd), bg, fg: v >= 90 ? 'var(--acct)' : v >= 70 ? 'var(--h3t)' : v < 0 ? 'var(--mut)' : 'var(--ink)', blank: false, op: 1, fw: off === 0 ? 700 : 500, sel,
        ring: off === 0 ? '2px solid var(--acc)' : sel ? '2px solid var(--ink)' : 'none', aria: WDa[x.getDay()] + ' ' + this.ar(dd) + ' ' + MNa[x.getMonth()],
        pick: () => this.set(view === 'week' ? { wk: wOf(off), calOpen: false } : { day: off, calOpen: false }) });
    }
    // yesterday card
    const yAll = active.filter((h) => sched(-1, h) && !h.wt);
    const ySeen = s.ydSeen || {};
    const yUn = yAll.filter((h) => !isDone(-1, h));
    const ydRows = yAll.filter((h) => !isDone(-1, h) || ySeen[h.id]).map((h) => { const d = isDone(-1, h);
      return { name: (h.dn && h.dn[dli(-1)]) || h.name, done: d, aria: 'علّم على ' + h.name + ' لأمس', bg: d ? 'var(--acc)' : 'transparent', bd: d ? 'var(--acc)' : 'var(--bd)', fg: d ? 'var(--mut)' : 'var(--ink)',
        toggle: () => { if (isCnt(h)) { this.set({ ydSeen: Object.assign({}, ySeen, { [h.id]: true }) }); return openCnt(-1, h); } const nd = Object.assign({}, done, { [this.K(-1, h.id)]: !d }); const left = yAll.filter((z) => z.id === h.id ? d : !isDone(-1, z)).length;
          this.set({ done: nd, ydSeen: Object.assign({}, ySeen, { [h.id]: true }), ydFade: left === 0 });
          if (left === 0) setTimeout(() => this.set({ ydHide: true, ydFade: false, ydS: false }), 450); } }; }).sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0)).map((r, i, arr) => Object.assign(r, { sep: i && !(r.done && !arr[i - 1].done) ? '1px solid var(--sur2)' : '0', hd: r.done && (i === 0 || !arr[i - 1].done) }));
    const nW = (n) => n === 1 ? 'عادة واحدة' : n === 2 ? 'عادتان' : n <= 10 ? this.ar(n) + ' عادات' : this.ar(n) + ' عادة';
    const ydShow = view === 'day' && day === 0 && !s.ydHide && (yUn.length > 0 || !!s.ydFade);
    // any day but today: the ring turns into the way back, and a line under it says what day this is
    const awV = (() => { const none = !todayList.length, t0 = WDa[dt(0).getDay()] + ' ' + this.ar(dt(0).getDate());
      const T = day === 1 ? this.L('هذا يوم غد', 'This is tomorrow') : day > 1 ? this.L('هذا يوم قادم', 'This day is ahead') : day === -1 ? this.L('هذا يوم أمس', 'This is yesterday') : firstOff == null || day < firstOff ? this.L('قبل أن تبدأ', 'Before you started') : this.L('هذا يوم مضى', 'This day has passed');
      const sub = none ? this.L('لا عادات في هذا اليوم', 'No habits on this day') : day === 1 ? this.L('التسجيل يفتح غدًا', 'You can log it tomorrow') : day > 1 ? this.L('التسجيل يفتح في يومه', 'You can log it when it comes') : day === -1 ? this.L('ما زال بإمكانك التسجيل فيه', 'You can still log it') : this.L('التسجيل لليوم وأمس فقط', 'You can only log today and yesterday');
      return { awN: none || day === 0 || day === -1 ? '' : day > 0 ? nW(actDay.length) : this.L('تمت ' + this.ar(nDone) + ' من ' + this.ar(actDay.length), nDone + ' of ' + actDay.length + ' done'), dayAway: day !== 0, dayHere: day === 0, awT: T, awSub: sub, awA: this.L('عد إلى', 'Back to'), awB: this.L('اليوم', 'Today'), awC: t0, awAria: this.L('عد إلى اليوم، ', 'Back to today, ') + t0,
        awGo: (e) => { const sc = e.currentTarget.closest('.app').querySelector('.sc'); if (sc) sc.scrollTop = 0; this.set({ day: 0, stW: null, tdCmp: false }); },
        prPill: !!tg.pray && day >= 0, prPillA: day === 0 ? PV.prNextAria : this.L('مواقيت ', 'Prayer times, ') + gS(day), prPillT: day === 0 ? PV.prNextLabel : this.L('فجر ' + WDa[dt(day).getDay()], WDa[dt(day).getDay()] + ' Fajr') + ' ' + this.prClock(dayPT.fajr), prPillIn: day === 0 ? PV.prNextIn : '', prPillIc: day === 0 ? PV.prIc : { fajr: true },
        prPillNote: day === 0 ? PV.prNote : this.L('مواقيت ' + this.prCName(this.prCity(s)) + ' يوم ' + gS(day) + '.', this.prCName(this.prCity(s)) + ' times for ' + gS(day) + '.') }; })();
    const stkT = (n) => n === 2 ? 'يومان متتاليان' : n <= 10 ? this.ar(n) + ' أيام متتالية' : this.ar(n) + ' يومًا متتاليًا';
    const streakOf = (h) => { let n = 0, sh = false, pOff = null; for (let off = isDone(0, h) ? 0 : -1; off >= this.sn(h); off--) { if (!sched(off, h)) continue;
        if (isDone(off, h)) n++; else if (protOf(off, h)) { sh = true; if (pOff == null) pOff = off; } else if (off === -1) continue; else break; } return { n, sh, pOff }; };
    const oldSet = Object.fromEntries(SETTINGS.map((k) => [k, s[k]])); // for undo after a restore
    this.streakOf = streakOf;
    // today: streak line under each habit (today only)
    todayList.forEach((r, i) => { const h = todayHs[i]; r.stkOn = false; r.stk = ''; r.stkSh = false; r.openSh = () => {}; if (!h || day !== 0) return;
      const st = streakOf(h); r.stkN = st.n;
      if (st.n >= 2) r.stk = stkT(st.n);
      else if (st.n === 1 && isDone(0, h)) { let before = false; for (let o = -1; o > -120 && !before; o--) if (sched(o, h) && isDone(o, h)) before = true; r.stk = before ? 'بداية جديدة' : 'بداية موفقة'; }
      r.stkOn = !!r.stk; r.stkSh = r.stkOn && st.n >= 2 && st.pOff != null && st.pOff >= -7;
      r.openSh = (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.set({ pxS: { id: h.id, off: st.pOff } }); }; });
    todayList.forEach((r) => { r.tap = () => { if (r.locked) return; if (r.isCnt && !r.wGold) r.openCnt(); else r.toggle(); }; r.key = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); r.tap(); } };
      r.openLink0 = r.openLink; r.openLink = (e) => { if (e && e.stopPropagation) e.stopPropagation(); r.openLink0(); };
      if (r.cls === 'hjust' && r.stkOn && r.stkN >= 2) r.stk = (r.stkN === 2 ? 'يوم' : this.ar(r.stkN - 1)) + ' ← ' + r.stk; });
    // a finished row stays in its own slot (hidden) so the rows around it keep their place while it moves
    const inDone = (r) => (r.done || r.wGold) && r.jp !== 1 && r.jp !== 2;
    const tDone = todayList.filter(inDone), nPend = todayList.length - tDone.length; let seenP = 0;
    const tPend = todayList.map((r) => { const gone = inDone(r); return Object.assign({}, r, { disp: gone ? 'none' : 'flex', cls: gone ? '' : r.cls, sep: !gone && seenP++ ? '1px solid var(--sur2)' : '0' }); });
    tDone.forEach((r, i) => { r.disp = 'flex'; r.sep = i ? '1px solid var(--sur2)' : '0'; });
    const dgOpen = !s.dgClosed;
    // week blocks
    const ordered = active.slice().sort((x, y) => { const a1 = mins(x), b1 = mins(y); return (a1 < 0 ? 1e4 : a1) - (b1 < 0 ? 1e4 : b1); });
    // week grid (plan view) + day popup
    const hhmm = (m) => (m < 600 ? '0' : '') + Math.floor(m / 60) + ':' + (m % 60 < 10 ? '0' : '') + (m % 60);
    const wdOff = s.wdOff == null ? null : s.wdOff;
    const pxFor = (off) => { if (s.pxSeen) return null; const h = ordered.find((x) => sched(off, x) && protOf(off, x)); return h ? { id: h.id, off } : null; };
    const openWd = (off) => this.set({ wdOff: off, pxS: pxFor(off) });
    const wgHeads = dlR.map((l, i) => { const off = (wk * 7 + K0) + i, t = off === 0, sel = off === wdOff;
      return { l, n: this.ar(dt(off).getDate()), bg: sel ? 'var(--soft)' : 'transparent', fg: t || sel ? 'var(--acc)' : 'var(--ink)', lc: t || sel ? 'var(--acc)' : 'var(--mut)', aria: gS(off) + (t ? '، اليوم' : ''), open: () => openWd(off) }; });
    // one strip per habit: days in a row (and a protected day between them) join into one bar
    const wgHs = ordered.filter((h) => [0, 1, 2, 3, 4, 5, 6].some((i) => sched(wk * 7 + K0 + i, h)));
    const wgRows = wgHs.map((h, ix) => { const col = 'var(--hc' + hcol(h) + 'f)', st = !h.wt && wk === 0 ? streakOf(h).n : 0;
      const kind = (i) => { if (i < 0 || i > 6) return ''; const off = wk * 7 + K0 + i; if (!sched(off, h) || off < this.sn(h)) return 'rest';
        return off <= 0 && isDone(off, h) ? 'done' : off > 0 ? 'next' : off === 0 ? 'now' : h.wt ? 'rest' : protOf(off, h) ? 'prot' : 'miss'; };
      const inRun = (k) => k === 'done' || k === 'prot';
      const wn = h.wt ? [0, 1, 2, 3, 4, 5, 6].filter((i) => kind(i) === 'done').length : 0;
      return { name: h.name, when: isPrayA(h.a) && tg.pray ? ((o) => o < 0 ? 'قبل ' : o > 0 ? 'بعد ' : 'مع ')(this.sOff(h)) + this.anchorName(h.a) : this.whenTxt(h, false), sep: ix < wgHs.length - 1 ? '1px solid var(--sur2)' : '0', stk: h.wt ? (wn ? this.ar(Math.min(wn, h.wt)) + ' من ' + this.ar(h.wt) : '') : st >= 2 ? stkT(st) : '',
        cells: [0, 1, 2, 3, 4, 5, 6].map((i) => { const off = wk * 7 + K0 + i, k = kind(i), a = inRun(k) && inRun(kind(i - 1)), z = inRun(k) && inRun(kind(i + 1));
          return { done: k === 'done', prot: k === 'prot', rest: k === 'rest', ms: a ? '-1px' : '2px', me: z ? '0' : '2px', rs: a ? '0' : '11px', re: z ? '0' : '11px', open: () => openWd(off),
            bg: k === 'done' ? col : k === 'prot' ? 'color-mix(in srgb, ' + col + ' 62%, var(--sur))' : k === 'miss' ? 'var(--sur2)' : 'transparent',
            bd: k === 'now' ? '2px solid ' + col : k === 'next' ? '1.5px dashed color-mix(in srgb, ' + col + ' 35%, transparent)' : '0',
            aria: h.name + '، ' + gS(off) + (k === 'done' ? '، تمت' : k === 'prot' ? '، يوم محمي' : '') }; }) }; });
    const wdVals = (() => { if (wdOff == null) return { wdOpen: false, wdTitle: '', wdSub: '', wdList: [], wdEmpty: false, wdPrev: () => {}, wdNext: () => {}, wdHs: () => {}, wdHe: () => {} };
      const off = wdOff, go = (n) => this.set({ wdOff: n, wk: wOf(n), pxS: pxFor(n) });
      const hs = ordered.filter((h) => sched(off, h) && mins(h) < 0).concat(ordered.filter((h) => sched(off, h) && mins(h) >= 0));
      const rel = off === 0 ? 'اليوم' : off === -1 ? 'أمس' : off === 1 ? 'غدًا' : '';
      const list = hs.map((h) => { const m = mins(h), d = isDone(off, h), o = this.sOff(h), nm = (h.dn && h.dn[dli(off)]) || h.name;
        return { t: m < 0 ? 'أي وقت' : this.ftT(hhmm(m)), s: m < 0 ? '' : this.ftP(hhmm(m)) + (isPrayA(h.a) && tg.pray ? ' · ' + (o < 0 ? 'قبل ' : o > 0 ? 'بعد ' : '') + this.anchorName(h.a) : ''),
          n: nm + (isCnt(h) ? ' · ' + this.ar(h.target) : ''), col: 'var(--hc' + hcol(h) + 'f)', done: d, prot: protOf(off, h), openProt: () => this.set({ pxS: { id: h.id, off } }), fg: d ? 'var(--mut)' : 'var(--ink)' }; });
      let hx = null;
      return { wdOpen: true, wdTitle: gS(off), wdSub: [rel, tg.hijri ? hjS(off) : '', hs.length ? nW(hs.length) : ''].filter(Boolean).join(' · '), wdList: list, wdEmpty: !list.length,
        wdPrev: () => go(off - 1), wdNext: () => go(off + 1),
        wdHs: (e) => { const t = e.touches[0]; hx = { x: t.clientX, y: t.clientY, w: window.innerWidth }; },
        wdHe: (e) => { const S = hx; hx = null; if (!S) return; const t = e.changedTouches[0], dx = t.clientX - S.x, dy = t.clientY - S.y;
          if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          if (S.x < 28 || S.x > S.w - 28) return this.set({ wdOff: null, pxS: null });
          const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'; go(off + ((dx > 0) === rtl ? 1 : -1)); } }; })();
    // habits tab colour bar
    habitRows.forEach((r, idx) => { const h = vis[idx]; if (!h) return; const c = hcol(h);
      r.col = 'var(--hc' + c + 'f)';
      if (r.isOpen) { const n = h.wt || h.ramadan ? -1 : streakOf(h).n; r.dStk = n < 0 ? '' : n >= 2 ? stkT(n) : n === 1 ? 'يوم واحد حتى الآن' : 'تبدأ سلسلتك مع أول يوم'; }
    });
    // insights: positive notes only, from the real record
    const dCount = (n) => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا';
    const nHab = (n) => n === 2 ? 'عادتان' : this.ar(n) + ' عادات';
    const CH = (arr) => arr.map((t) => ({ t }));
    const DLF = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    const HS = { gold: ['var(--gs)', 'var(--gsb)', 'var(--gi)'], grn: ['var(--grb)', 'var(--grb)', 'var(--grf)'], acc: ['var(--soft)', 'var(--soft)', 'var(--acc)'] };
    const mkIns = (lo, hK, hT, hSub, names, kind, rows, cA, cB, cT) => { const W = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0]);
      for (let o = Math.max(lo, firstOff == null ? 1 : firstOff); o <= 0; o++) { const v = offPct(o); if (v == null || (o === 0 && v < 100)) continue; const w = W[this.wdI(o)]; w[0] += v; w[1]++; }
      const P = W.map((w) => w[1] ? w[0] / w[1] : 0), O = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => P[b] - P[a]), two = P[O[0]] - P[O[1]] < 5 && P[O[1]] > 0;
      return { show: true, hK, hT, hSub, hasSub: !!hSub, hChips: CH(names), hBg: HS[kind][0], hBd: HS[kind][1], hFg: HS[kind][2], hStar: kind === 'gold', hUp: kind === 'grn', hDot: kind === 'acc',
        rows, hasCmp: rows.length > 0, cT, cA, cB, bestT: two ? this.L(DLF[O[0]] + ' و' + DLF[O[1]], DLF[O[0]] + ' and ' + DLF[O[1]]) : DLF[O[0]], bestP: this.ar(Math.round(P[O[0]])) + '٪' }; };
    const noIns = { show: false, hChips: [], rows: [] };
    const cmpRow = (n, a, b, g) => ({ n, a, b, d: g > 0 ? '+' + this.ar(g) : g === 0 ? 'كما هو' : '', up: g > 0, eq: g === 0 });
    const nOf = (x) => this.L(dCount(x.n) + ' من ' + this.ar(x.den), x.n + ' of ' + dCount(x.den));
    const byN = (a, b) => b.n - a.n;
    const usedDays = firstOff == null ? 0 : 1 - firstOff;
    const iM = !onM || usedDays <= 7 ? noIns : this.memo('iM', mk, () => { const R = stats.filter((x) => !x.wt && x.n > 0).sort(byN); if (!R.length) return noIns;
      const T = this.L('أبرز ما في شهرك', 'Highlight of your month');
      // compared with the same days of last month, and only for habits that were already there
      const C = R.map((x) => { const h = habits.find((z) => z.id === x.id), c = countIn(h, pS, Math.min(pE, pS + TD - 1)); return Object.assign({}, x, { prev: c.n, had: c.den > 0, g: x.n - c.n }); }).filter((x) => x.had).sort((a, b) => b.g - a.g);
      const rows = C.slice(0, 3).map((x) => cmpRow(x.name, this.ar(x.prev), this.ar(x.n), x.g)), cT = this.L('مقارنة بالشهر الماضي حتى اليوم نفسه', 'Compared with last month up to the same day'), cmp = [rows, 'الماضي', 'هذا الشهر', cT];
      const full = R.filter((x) => x.full), g = C.length ? C[0].g : 0, gT = C.filter((x) => x.g === g), strong = R[0];
      if (full.length) return mkIns(mS0, T, full.length === 1 ? 'عادة لم تفوّتها يومًا' : full.length === 2 ? 'عادتان لم تفوّتهما يومًا' : this.ar(full.length) + ' عادات لم تفوّتها يومًا', '', full.map((x) => x.name), 'gold', ...cmp);
      if (g > 0) return mkIns(mS0, T, gT.length > 1 ? this.L(nHab(gT.length) + ' زادت كل واحدة ' + dCount(g), gT.length + ' habits, each up ' + dCount(g)) : this.L(gT[0].name + ' زادت ' + dCount(g), gT[0].name + ' is up ' + dCount(g)), 'أكبر تحسّن لك هذا الشهر', gT.length > 1 ? gT.map((x) => x.name) : [], 'grn', ...cmp);
      return mkIns(mS0, T, strong.name, nOf(strong), [], 'acc', ...cmp); });
    acc.mins.sum = iM.show ? (iM.hasCmp ? this.L('٣ ملاحظات', '3 insights') : this.L('ملاحظتان', '2 insights')) : '';
    const iY = !onY || usedDays <= 7 ? noIns : this.memo('iY', mk, () => { const R = Y.rows.filter((x) => x.n > 0).sort(byN); if (!R.length) return noIns;
      const strong = R[0], tops = R.filter((x) => x.n === strong.n), m0 = Y.has[0];
      const rows = m0 == null || m0 === MO ? [] : R.map((x) => { const h = habits.find((z) => z.id === x.id), [a, b] = monOff(YR, m0), c0 = countIn(h, a, b), c1 = countIn(h, mS0, 0); return { x, c0, c1 }; }).filter((r) => r.c0.den && r.c1.den).sort((a, b) => b.c1.p - a.c1.p).slice(0, 3).map(({ x, c0, c1 }) => cmpRow(x.name, this.ar(c0.p) + '٪', this.ar(c1.p) + '٪', c1.p - c0.p));
      return mkIns(Y.y0, this.L('أبرز ما في عامك', 'Highlight of your year'), (tops.length > 1 ? nHab(tops.length) : strong.name) + this.L('، ', ', ') + nOf(strong), 'أقوى عاداتك هذا العام', tops.length > 1 ? tops.map((x) => x.name) : [], 'gold', rows, m0 == null ? '' : mN[m0], this.L('الآن', 'Now'), this.L('مقارنة بأول شهر لك هذا العام', 'Compared with your first month this year')); });
    return {
      wbShow: !!s.wbOn && day === 0 && view === 'day' && habits.some((h) => !h.forever), noWb: (day === 0 || todayList.length > 0) && !(s.wbOn && day === 0 && view === 'day' && habits.some((h) => !h.forever)), ydPillShow: ydShow && !(s.wbOn && day === 0),
      wbTxt: BR.trWait,
      wbStart: (e) => { const sc = e && e.currentTarget && e.currentTarget.closest('.sc'); this.set({ wbOn: false }); setTimeout(() => { const r = sc && [...sc.querySelectorAll('.hrow')].find((x) => x.offsetParent); if (r) { r.scrollIntoView({ behavior: this.lessMotion() ? 'auto' : 'smooth', block: 'center' }); try { r.focus({ preventScroll: true }); } catch (x) {} } }, 60); },
      wbYd: () => this.set({ wbOn: false, ydS: true, ydSeen: {}, ydHide: false }),
      // the first day: the goal and one button. The habits are picked in a sheet, as a draft (fdP) until its button adds them all at once.
      ...(() => { const open = !habits.some((h) => !h.forever), P = s.fdP || {};
        if (!open) return { fdShow: false, fdHide: true, fdSheet: false, fdGoal: false, fdList: [], fdBtn: '', fdOpen: () => {}, fdAdd: () => {}, fdNo: true, fdAddT: '', fdAbg: '', fdAfg: '' };
        const L = []; allPk.forEach((p) => p.items.forEach((it, i) => { if (it.fd) L.push({ p, i, k: p.id + i, it: Object.assign({}, it, it.fdo) }); }));
        L.sort((x, y) => x.it.fd - y.it.fd);
        const pick = L.filter((x) => P[x.k]), n = pick.length;
        const sub = (it) => it.fds || (it.a !== 'none' ? (it.off < 0 ? this.L('قبل ', 'Before ') : this.L('بعد ', 'After ')) + this.anchorName(it.a) : it.k === 'count' ? this.L(this.ar(it.tg) + ' مرة', it.tg + ' times') : 'أي وقت');
        return { fdShow: true, fdHide: false, fdSheet: !!s.fdO, fdGoal: !this.treeDays().size, fdBtn: n ? this.L('أكمل اختيارك', 'Finish choosing') : this.L('اختر عاداتك الأولى', 'Choose your first habits'), fdOpen: () => this.set({ fdO: true }),
          fdList: L.map((x, j) => { const on = !!P[x.k]; return { n: x.it.n, sub: sub(x.it), on, sep: j ? '1px solid var(--sur2)' : '0', bg: on ? 'var(--soft)' : 'transparent', boxBg: on ? 'var(--acc)' : 'transparent', boxBd: on ? 'var(--acc)' : 'var(--bd)', tap: () => this.set({ fdP: Object.assign({}, P, { [x.k]: !on }) }) }; }),
          fdNo: !n, fdAbg: n ? 'var(--acc)' : 'var(--sur2)', fdAfg: n ? 'var(--acct)' : 'var(--mut)', fdAddT: n ? this.L('أضف ' + nWa(n) + ' وابدأ', 'Add ' + nWa(n) + ' and start') : this.L('اختر عادة واحدة على الأقل', 'Choose at least one habit'),
          fdAdd: () => { if (!n) return; const at = Date.now(), add = pick.map((x) => this.pkHabit(x.p, x.it, x.i, x.k + 'x' + at)), pray = add.some((h) => h.a !== 'none') && !tg.pray;
            this.set({ habits: habits.concat(add), fdP: {}, fdO: false, ...(pray ? { tg: Object.assign({}, tg, { pray: true }), ...(s.prLocSet ? {} : { prWhere: true }) } : {}) });
            this.toast(this.L('أُضيفت ' + nW(n), 'Added ' + nWa(n)), 'ok', () => this.set({ habits, fdP: P, ...(this.state.prLocSet ? {} : { tg, prWhere: false }) })); } }; })(),
      todayPend: tPend, todayDone: tDone, hasPend: nPend > 0, hasDoneG: tDone.length > 0, dgOpen, dgRot: dgOpen ? 180 : 0, dgNTxt: this.ar(tDone.length), dgT: day === 0 ? 'أنجزتها اليوم' : day === -1 ? 'أنجزتها أمس' : 'أنجزتها', dgToggle: () => this.set({ dgClosed: dgOpen }),
      discardEditor, sw, wkHd: dlR.map((l) => ({ l })),
      roOn: !!s.ro, roOff: !s.ro, roLabel: s.ro ? 'تم' : 'ترتيب', roBg: s.ro ? 'var(--acc)' : 'var(--sur)', roFg: s.ro ? 'var(--acct)' : 'var(--ink)', roBd: s.ro ? '0' : '1px solid var(--bd)',
      toggleRo: () => this.set({ ro: !s.ro, hbOpen: null, drag: null, roDay: null, roMenu: false }), roHint: s.ro ? (rdLock ? 'شغّل «ترتيب خاص» لترتيب هذا اليوم' : 'المس النقاط لحظة، ثم اسحب') : 'اضغط على أي عادة لعرض تفاصيلها',
      ...(() => { const DN = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'], nm = rdIsDay ? DN[rd] : 'الأساسي', op = !!s.roMenu;
        const pick = (v) => () => this.set({ roDay: v === 'b' ? null : v, roMenu: false, drag: null });
        return { rdIsDay, rdCust, rdName: nm, rdOpen: op, rdRot: op ? 180 : 0, rdCvBg: op ? 'var(--acc)' : 'var(--sur2)', rdCvFg: op ? 'var(--acct)' : 'var(--ink)',
          rdBd: op ? 'var(--acc)' : 'var(--bd)', rdSh: op ? '0 0 0 3px var(--soft)' : 'none', rdAria: 'الترتيب لـ ' + nm,
          rdToggle: () => this.set({ roMenu: !op }), rdClose: () => this.set({ roMenu: false }),
          rdSwSub: rdCust ? 'رتّب يوم ' + nm + ' كما تحب' : nm + ' يتبع الترتيب الأساسي', rdSwBg: rdCust ? 'var(--acc)' : 'var(--bd)', rdKnob: rdCust ? 23 : 3,
          rdSw: () => { if (!rdIsDay) return; if (rdCust) return this.set({ roConf: true }); this.set({ dayOrd: Object.assign({}, dOrd, { [rd]: vis0.map((h) => h.id) }) }); },
          roConf: !!s.roConf, stopP: (e) => e.stopPropagation(), rdConfT: 'إعادة ' + nm + ' إلى الترتيب الأساسي؟',
          rdConfNo: () => this.set({ roConf: false }),
          rdConfYes: () => { const n = Object.assign({}, dOrd); delete n[rd]; this.set({ dayOrd: n, roConf: false }); },
          rdItems: ['b', 0, 1, 2, 3, 4, 5, 6].map((v, i) => { const on = v === rd, c = v !== 'b' && !!dOrd[v];
            return { n: v === 'b' ? 'الأساسي' : DN[v], on, sep: i === 1, ck: on ? '✓' : '', bg: on ? 'var(--soft)' : 'transparent', fg: on ? 'var(--acc)' : 'var(--ink)', fw: on ? 700 : 500,
              cust: c, base: v === 'b', pick: pick(v) }; }) }; })(),
      roFoot: s.ro ? 'اضغط «تم» عندما تنتهي. الترتيب يُحفظ تلقائيًا.' : 'لتغيير ترتيب العادات اضغط «ترتيب» بالأعلى.',
      edColors, isDayV: view === 'day', isWeekV: view === 'week', toggleView: () => this.set({ view: view === 'week' ? 'day' : 'week', calOpen: false, wdOff: null, pxS: null, tdCmp: false }), vBtnBg: view === 'week' ? 'var(--acc)' : 'var(--sur)', vBtnFg: view === 'week' ? 'var(--acct)' : 'var(--ink)', vBtnBd: view === 'week' ? 'var(--acc)' : 'var(--bd)', calAria: 'اختر يومًا من التقويم',
      headSub, strip, stMk, ...tdV, ...(() => { const band = tab === 'today' && view !== 'week', cmp = band && !!s.tdCmp; return { hdrBg: band ? BR.bandBg : 'transparent', hdrBand: screen === 'app' && band ? BR.bandBg : 'var(--bg)', hdrBd: cmp ? 'var(--ckd)' : 'transparent', hdCompact: cmp, hdFull: !cmp,
        cmpSub: day === 0 && tg.pray && PV.prNextLabel ? (PV.prNextLabel + (PV.prNextIn || '')) : dhSub,
        toTop: (e) => { const sc = e.currentTarget.closest('header').nextElementSibling; if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); },
        tdScroll: (e) => { const y = e.currentTarget.scrollTop, c = !!this.state.tdCmp; if (!band) return; if (!c && y > 170) this.setState({ tdCmp: true }); else if (c && y < 90) this.setState({ tdCmp: false }); } }; })(), stripAria: 'أيام الأسبوع', dhTitle: gS(day), dhSub, dhAria: gS(day) + '، اختر يومًا من التقويم', dayHead: tab === 'today' && view !== 'week', plainHead: !(tab === 'today' && view !== 'week'),
      stHs, pgHs,
      openCal: () => this.set({ calOpen: true, calM: ((x) => (x.getFullYear() - YR) * 12 + x.getMonth() - MO)(dt(view === 'week' ? wk * 7 + K0 : day)) }), calOpen: !!s.calOpen,
      calPrev: () => this.set({ calM: calM - 1 }), calNext: () => this.set({ calM: calM + 1 }), calTitle: MNa[mFirst.getMonth()] + ' ' + this.ar(mFirst.getFullYear()).replace(/٬/g, ''), calCells,
      calHint: view === 'week' ? 'اختر أي يوم لفتح أسبوعه.' : 'اختر أي يوم لعرضه.',
      ydCls: s.ydFade ? 'ydout' : '', ydTitle: 'بقي من أمس ' + nW(Math.max(yUn.length, 1)), ydRows, ydPill: 'من أمس ' + this.ar(Math.max(yUn.length, 1)), ydS: !!s.ydS && ydShow, ydOpenS: () => this.set({ ydS: true, ydSeen: {} }), ydCloseS: () => this.set({ ydS: false, ydSeen: {} }),
      wgHeads, wgRows, wgAny: wgRows.length > 0, ...wdVals,
      ...(() => { const px = s.pxS, ph = px && habits.find((x) => x.id === px.id);
        if (!ph) return { pxOpen: false, pxMsg: '', pxClose: () => {} };
        const n = streakOf(ph).n, nm = (ph.dn && ph.dn[dli(px.off)]) || ph.name;
        const nTxt = n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : n <= 10 ? this.ar(n) + ' أيام' : this.ar(n) + ' يومًا';
        return { pxOpen: true, pxMsg: 'فاتك «' + nm + '» يوم ' + WDa[dt(px.off).getDay()] + '، لكن سلسلتك لم تنكسر.' + (n > 0 ? ' ما زالت ' + nTxt + '.' : ''),
          pxClose: () => this.set({ pxS: null, pxSeen: true }) }; })(),
      insShow: usedDays > 7 && iM.show, insShowY: usedDays > 7 && iY.show, iM, iY, noHab: !habits.some((h) => !h.forever),
      fsV: ({ s: 0.9, l: 1.2 })[s.fsz] || 1, themeCls: (theme === 'dark' ? 'dark' : theme === 'sys' ? 'sys' : '') + (s.acc && s.acc !== 'teal' ? ' t-' + s.acc : ''),
      accList: [['teal', 'تيل', '#0f766e'], ['berry', 'توتي', '#a83f63'], ['blue', 'أزرق بحري', '#1f6aa5'], ['char', 'فحمي', '#3a4450']].map(([k, l, c]) => { const on = (s.acc || 'teal') === k; return { l, on, c, ring: on ? '0 0 0 2px var(--sur), 0 0 0 4px ' + c : 'none', pick: () => this.set({ acc: k }) }; }),
      accName: ({ teal: 'تيل', berry: 'توتي', blue: 'أزرق بحري', char: 'فحمي' })[s.acc || 'teal'],
      isSplash: screen === 'splash' || !!s.locked, spSkip: () => { if (s.locked) return this.props.onLocked(); clearTimeout(this._spT); this._spT = null; this.set({ screen: s.onb ? 'app' : 'welcome' }); }, appNm: 'تمّت', nbDone: 'تمّت', isWelcome: screen === 'welcome', isApp: screen === 'app' && !s.locked,
      goPacks: () => this.set({ onb: true, screen: 'app', tab: 'today' }),
      title: titles[tab], openSettings: () => this.set({ settings: true }),
      isToday: tab === 'today', isProg: tab === 'prog', isHabits: tab === 'habits',
      ...awV, selHijri: this.hijri(selD - TD),
      mdN: this.ar(nDone), mdMini: allDay ? '★' : nDone ? this.ar(nDone) : '', dayNum: !allDay && nDone > 0, dayBud: bud, noBud: !bud, dayZero: !allDay && !nDone && !bud, mdZ: !actDay.length ? 'يوم راحة' : 'ابدأ يومك', mdDeg: Math.round(pct * 3.6), mdCol: allDay ? 'var(--gold)' : 'var(--acc)', mdSub: allDay ? 'أتممت يومك' : !actDay.length ? 'بلا عادات' : !nDone ? nW(actDay.length) + (day === 0 ? ' اليوم' : '') : 'من ' + this.ar(actDay.length) + ' · باقي ' + this.ar(actDay.length - nDone), mdSubFg: allDay ? 'var(--gi)' : 'var(--mut)', mdSubW: allDay ? 700 : 400, mdSubMw: allDay ? '66px' : '80px',
      mdAria: allDay ? 'أتممت يومك، ' + this.ar(nDone) + ' من ' + this.ar(actDay.length) : this.ar(nDone) + ' من ' + this.ar(actDay.length) + ' أُنجزت، باقي ' + this.ar(actDay.length - nDone),
      secTitle: day === 0 ? 'عاداتك اليوم' : 'عادات هذا اليوم', leftHere: canLog, leftAway: !canLog, leftN: allDay ? 'كلها تمت' : !actDay.length ? '' : 'باقي ' + this.ar(actDay.length - nDone),
      dayAll: allDay,
      ...(() => { const noPrev = mNew || prevPct == null, dlt = mAvg - prevPct, up = !noPrev && dlt > 0, left = ML - TD, pN = mN[(MO + 11) % 12];
        return { impBg: up ? 'var(--grb)' : 'var(--sur2)', impFg: up ? 'var(--grf)' : 'var(--ink)',
          impNum: noPrev ? '–' : up ? '+' + this.ar(dlt) + '٪' : left ? this.dwN(left) : '–', impLbl: noPrev || up || !left ? this.L('عن ' + pN, 'vs ' + pN) : 'باقية في الشهر',
          impLine: mNew ? 'تظهر أرقامك بعد أول يوم كامل معنا.' : noPrev ? 'تظهر المقارنة من الشهر القادم.' : TD <= 3 && dlt < 0 ? this.L('شهر جديد، وبداية جديدة.', 'A new month, a fresh start.') : this.L('كان ' + this.ar(prevPct) + '٪ في ' + pN + '، والآن ' + this.ar(mAvg) + '٪.', 'It was ' + prevPct + '% in ' + pN + ', and ' + mAvg + '% now.') }; })(),
      isMonth, isYear: !isMonth, mBg: isMonth ? 'var(--sur)' : 'transparent', yBg: isMonth ? 'transparent' : 'var(--sur)',
      segMonth: () => this.set({ seg: 'm' }), segYear: () => this.set({ seg: 'y' }),
      acc,
      ...pvV, cells, stats, months, finMonth, finYear, finMonthEmpty: !finMonth.length, selList, selFuture: fut,
      selTitle: (selD === TD ? this.L('اليوم، ', 'Today, ') : '') + dName(selD),
      selSub: fut ? 'يوم قادم' : !nOk ? (selD === TD ? 'لم تبدأ بعد' : 'بلا تسجيل') : this.ar(nOk) + ' من ' + this.ar(selHs.length) + ' عادات تمت',
      selPct: fut || !nOk ? '–' : this.ar(sv) + '٪', selW: fut ? 0 : sv,
      habitRows,
      ...(() => { // count habits: editor fields, add sheet, tap counter
        const KD = [['once', 'مرة واحدة'], ['count', 'بعدد']], edK = ed && ed.kind === 'count' ? 'count' : 'once';
        const stepsFor = (tgt, st) => st && st < tgt && tgt % st === 0 ? [st] : [1].concat(tgt > 10 ? [10] : [], tgt > 400 ? [50] : [], tgt > 800 ? [100] : []); // never offer a step as big as the target
        const cs = s.cnS, ch = cs ? habits.find((x) => x.id === cs.id) : null, coff = cs ? cs.off : 0, cv = ch ? cntOf(coff, ch) : 0;
        const close = () => this.set({ cnS: null, ctOn: false, cnTxt: '', cnOver: false });
        const finish = (delay) => { clearTimeout(this._cnFin); this._cnFin = setTimeout(() => { const c = this.state.cnS; if (c && c.id === ch.id && c.off === coff) close(); this.markJust(ch.id, coff); }, delay); }; // closes only the sheet it belongs to
        const typed = String(s.cnTxt || ''), typedN = parseInt(typed, 10);
        const edge = () => { let S = null; return { ts: (e) => { const r = e.currentTarget.getBoundingClientRect(), x = e.touches[0].clientX; S = (x - r.left < 28 || r.right - x < 28) ? { x, y: e.touches[0].clientY, l: x - r.left < 28 } : null; },
          tm: (e) => { if (!S) return; const dx = e.touches[0].clientX - S.x; if (Math.abs(e.touches[0].clientY - S.y) < 60 && (S.l ? dx : -dx) > 70) { S = null; this._ctSkip = true; close(); } }, te: () => { S = null; } }; };
        const add = (n) => { if (!ch || cv >= ch.target) return; const nv = Math.min(ch.target, cv + n); setCnt(coff, ch, nv); if (nv >= ch.target) { try { navigator.vibrate && navigator.vibrate([20, 40, 20]); } catch (x) {} finish(500); } };
        const typeGo = () => { if (!ch || isNaN(typedN)) return; if (typedN > ch.target) return this.set({ cnTxt: '', cnOver: true }); const nv = Math.min(ch.target, typedN); setCnt(coff, ch, nv); this.set({ cnTxt: '' }); if (nv >= ch.target && cv < ch.target) finish(500); };
        const ct = !!(s.ctOn && ch);
        return {
          edKinds: ed ? KD.map(([k, l]) => { const on = edK === k; return { l, on, bg: on ? 'var(--sur)' : 'transparent', fw: on ? 600 : 400, sh: on ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
            pick: () => updEd(k === 'count' ? { kind: 'count', target: ed.target || 10 } : { kind: 'once' }) }; }) : [],
          edIsCnt: edK === 'count', edTarget: s.edTgRaw != null ? this.ar(s.edTgRaw) : ed && ed.target ? this.ar(ed.target) : '', edTgErr: !!s.edTgBad, edTgBd: s.edTgBad ? '#b3261e' : 'var(--bd)',
          edTargetBlur: () => { const n = parseInt(s.edTgRaw, 10); if (s.edTgRaw != null && n > 10000) this.set({ edTgBad: true }); },
          edTargetChange: (e) => { const d = this.en(e.target.value).replace(/[^0-9]/g, '').replace(/^0+/, '').slice(0, 6), n = parseInt(d, 10); this.set(Object.assign({ edTgRaw: d, edTgBad: false }, n > 0 && n <= 10000 ? { habits: habits.map((h) => h.id === s.edit ? Object.assign({}, h, { target: n }) : h) } : {})); },
          edStepsTxt: ed && edK === 'count' ? 'في صفحة اليوم: زر + يفتح ' + stepsFor(ed.target || 10, ed.step).map((n) => '+' + this.ar(n)).join(' و') + '، و«أكملت الكل».' : '',
          cnOpen: !!ch && !ct, ctOpen: ct, cnEdge: edge(),
          cnName: ch ? ch.name : '', cnDay: coff === -1 ? this.L('أمس، ', 'Yesterday, ') + gS(-1) : '', cnDoneT: coff === -1 ? 'اكتملت عادة أمس' : 'اكتملت عادة اليوم', cnDoneS: coff === -1 ? 'سُجّلت لأمس فقط، ولا تغيّر عدد اليوم.' : 'أحسنت. يبدأ العدّ من جديد غدًا.', cnNow: this.ar(cv), cnSome: cv > 0, cnZero: !cv, cnGoal: ch ? 'الهدف ' + ((n) => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتان' : this.ar(n) + (n % 100 >= 3 && n % 100 <= 10 ? ' مرات' : ' مرة'))(ch.target) + (coff === 0 ? ' اليوم' : '') : '', cnTarget: ch ? this.ar(ch.target) : '',
          cnW: ch ? Math.min(100, Math.round(cv / ch.target * 100)) : 0, cnFg: ch && cv >= ch.target ? 'var(--acc)' : 'var(--ink)',
          cnSteps: ch ? stepsFor(ch.target, ch.step).map((n) => ({ l: '+' + this.ar(n), aria: 'أضف ' + this.ar(n), add: () => add(n), off: cv >= ch.target, op: cv >= ch.target ? 0.4 : 1 })) : [],
          cnInput: typed, cnTypeIn: (e) => { const d = this.en(e.target.value).replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 6); this.set({ cnTxt: d, cnOver: false }); },
          cnTypeKey: (e) => { if (e.key === 'Enter') { e.preventDefault && e.preventDefault(); typeGo(); } }, cnTypeGo: typeGo, cnTypeOff: !typed, cnTypeOp: typed ? 1 : 0.45, cnOverShow: !!ch && !!s.cnOver, cnOverTxt: ch ? 'أكبر عدد ممكن هو ' + this.ar(ch.target) + '. اكتب رقمًا أصغر.' : '',
          cnDone: !!ch && cv >= ch.target, cnNotDone: !ch || cv < ch.target, cnPh: ch && cv >= ch.target ? 'صحّح العدد إن لزم' : 'اكتب العدد بنفسك',
          cnAllTxt: 'أكملت الكل', cnAllAria: ch ? 'أكملت الكل، ' + this.ar(ch.target) : '', cnAll: () => { if (!ch) return; setCnt(coff, ch, Math.max(cv, ch.target)); close(); this.markJust(ch.id, coff); },
          cnCount: () => this.set({ ctOn: true }), cnCanCount: !!ch && !ch.step,
          ctDeg: ch ? Math.round(Math.min(1, cv / ch.target) * 360) : 0, ctOf: ch ? (cv ? 'من ' : 'الهدف ') + this.ar(ch.target) : '', ctPop: s.ctPop ? 'ctpop' : 'ctpop2',
          ctHint: ch && cv >= ch.target ? 'وصلت للهدف، أحسنت' : 'المس الشاشة للعدّ',
          ctDown: (e) => { if (e.target.closest && e.target.closest('[data-noct]')) { this._ct = null; return; } const r = e.currentTarget.getBoundingClientRect(); this._ct = { x: e.clientX, y: e.clientY, edge: e.clientX - r.left < 28 || r.right - e.clientX < 28 }; },
          ctUp: (e) => { const S = this._ct; this._ct = null; if (!S || !ch) return; const dx = e.clientX - S.x, dy = e.clientY - S.y;
            if (S.edge && Math.abs(dx) > 70 && Math.abs(dy) < 60) return this.set({ ctOn: false });
            if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
            if (cv >= ch.target) return; const nv = cv + 1; setCnt(coff, ch, nv); this.set({ ctPop: !s.ctPop }); if (nv >= ch.target) finish(500);
            try { if (navigator.vibrate) navigator.vibrate(nv === ch.target ? [30, 60, 30] : nv % 100 === 0 ? 25 : 0); } catch (x) {} },
          ctCancel: () => { this._ct = null; }, ctClose: () => this.set({ ctOn: false }) }; })(),
      addHabit: () => { const id = 'n' + Date.now(); this.set({ habits: habits.concat([{ id, name: 'عادة جديدة', kind: 'once', target: 0, since: this.iso(0), a: 't', tm: '20:00', remind: true, days: [1, 1, 1, 1, 1, 1, 1], ramadan: false, forever: false }]), edit: id, edSnap: habits }); },
      openLib: () => this.set({ lib: true, libPk: null, libSel: {} }), libQ: s.libQ || '', libQin: (e) => this.set({ libQ: e.target.value }), ...(() => {
        const q = this.prNorm(s.libQ || ''), PK = this.packsData(); if (!q) return { libQEmpty: true, libQHas: false, libQNone: false, libRes: [] };
        const res = []; PK.forEach((p) => p.items.forEach((it, i) => { if (this.prNorm(it.n).indexOf(q) >= 0 && res.length < 8) res.push({ p, it, i }); }));
        const raw = (s.libQ || '').trim();
        return { libQEmpty: false, libQHas: res.length > 0, libQNone: !res.length, libNoT: 'لم نجد «' + raw + '»', libAddT: 'أضف «' + raw + '»',
          libAddQ: () => { const id = 'n' + Date.now(); this.set({ lib: false, libPk: null, libQ: '', habits: habits.concat([{ id, name: raw, kind: 'once', target: 0, since: this.iso(0), a: 't', tm: '20:00', remind: true, days: [1, 1, 1, 1, 1, 1, 1], ramadan: false, forever: false }]), edit: id, edSnap: habits }); },
          libRes: res.map((r, j) => ({ n: r.it.n, sub: r.p.name, sep: j ? '1px solid var(--sur2)' : '0', aria: 'أضف ' + r.it.n,
            add: () => { const h = Object.assign(this.pkHabit(r.p, r.it, r.i, 'q' + Date.now()), { since: this.iso(0) }); const np = h.a !== 't' && h.a !== 'none' && !tg.pray; this.set({ habits: habits.concat([h]), libQ: '', ...(np ? { tg: Object.assign({}, tg, { pray: true }), ...(s.prLocSet ? {} : { prWhere: true }) } : {}) }); this.toast('أُضيفت: ' + r.it.n, 'ok', () => this.set({ habits })); } })) }; })(),
      libNew: () => { const id = 'n' + Date.now(); this.set({ lib: false, libPk: null, habits: habits.concat([{ id, name: 'عادة جديدة', kind: 'once', target: 0, since: this.iso(0), a: 't', tm: '20:00', remind: true, days: [1, 1, 1, 1, 1, 1, 1], ramadan: false, forever: false }]), edit: id, edSnap: habits }); }, closeLib: () => this.set({ lib: false, libPk: null }), showLib: !!s.lib, lib, ...libPkV,
      mtTxt: this.fmt(mt), etTxt: this.fmt(et), mtT: this.ftT(mt), mtP: this.ftP(mt), etT: this.ftT(et), etP: this.ftP(et), openMt: () => this.openTp('mt', mt, 'تذكير الصباح'), openEt: () => this.openTp('et', et, 'تذكير آخر اليوم'),
      tpOpen: !!tp, tpTitle: tp ? tp.title : '', tpPreview: tp ? this.ar(tp.h) + ':' + (tp.m < 10 ? '٠' : '') + this.ar(tp.m) : '',
      tpAp: tp ? [[false, 'ص'], [true, 'م']].map(([v, l]) => ({ l, on: tp.pm === v, bg: tp.pm === v ? 'var(--acc)' : 'transparent', fg: tp.pm === v ? 'var(--acct)' : 'var(--ink)', pick: () => this.set({ tp: Object.assign({}, tp, { pm: v }) }) })) : [],
      tpHL: this.L('الساعة', 'Hour'), tpHs: tp ? tp.hs : '', tpMs: tp ? tp.ms : '', tpErr: tp ? tp.err || '' : '',
      tpHBd: tp && tp.err && tp.err.indexOf('الساعة') >= 0 ? '#b3261e' : 'var(--bd)', tpMBd: tp && tp.err && tp.err.indexOf('الدقيقة') >= 0 ? '#b3261e' : 'var(--bd)',
      tpSelect: (e) => { try { e.target.select(); } catch (x) {} },
      tpHChange: (e) => this.set({ tp: Object.assign({}, tp, { hs: this.dig(e.target.value), err: '' }) }),
      tpMChange: (e) => this.set({ tp: Object.assign({}, tp, { ms: this.dig(e.target.value), err: '' }) }),
      tpHUp: () => this.stepTp(tp, 'h', 1), tpHDn: () => this.stepTp(tp, 'h', -1), tpMUp: () => this.stepTp(tp, 'm', 1), tpMDn: () => this.stepTp(tp, 'm', -1),
      tpCancel: () => this.set({ tp: null }),
      tpH: tp ? this.wheelCol(tp, 'h') : { items: [], now: 0, txt: '' }, tpM: tp ? this.wheelCol(tp, 'm') : { items: [], now: 0, txt: '' },
      tpDone: () => { const h = parseInt(this.en(tp.hs), 10), m = parseInt(this.en(tp.ms || '0'), 10);
        if (!(h >= 1 && h <= 12)) return this.set({ tp: Object.assign({}, tp, { err: 'اكتب الساعة من ١ إلى ١٢' }) });
        if (!(m >= 0 && m <= 59)) return this.set({ tp: Object.assign({}, tp, { err: 'اكتب الدقيقة من ٠ إلى ٥٩' }) });
        const H = (h % 12) + (tp.pm ? 12 : 0); const v = (H < 10 ? '0' : '') + H + ':' + (m < 10 ? '0' : '') + m;
        if (tp.key === 'habit') updEd({ tm: v }); else if (tp.key === 'rtm') updEd({ rtm: v }); else this.set({ [tp.key]: v }); this.set({ tp: null }); },
      showEditor: !!ed, edTitle: ed ? 'تعديل العادة' : '', edName: ed ? ed.name : '',
      edNameChange: (e) => updEd({ name: e.target.value }),
      edDays, edAnchors, edModes, edFreq, edWtN, edWtTxt, edIsWt: !!edWt, edNotWt: !edWt,
      edWhen: ed && isPrayA(ed.a) ? this.whenTxt(ed, true) : '', edClock: ed && isPrayA(ed.a) ? 'اليوم ' + this.clock(PT[ed.a] + eo) : '',
      edOffI: eoi, fillL: Math.min(100 - eoi * 12.5, 50), fillW: Math.abs(50 - (100 - eoi * 12.5)), edOffChange: (e) => updEd({ off: STEPS[Number(e.target.value)], rel: null }), edTicks,
      ptOpen: !!s.ptOpen, togglePT: () => this.set({ ptOpen: !s.ptOpen }), ptCta: s.ptOpen ? 'إخفاء' : 'كل المواقيت', ptRot: s.ptOpen ? 180 : 0, ptList,
      edMoreOpen: s.moreOpen != null ? !!s.moreOpen : !!(ed && (ed.link || (ed.dn && ed.dn.some(Boolean)))), edMoreRot: (s.moreOpen != null ? s.moreOpen : !!(ed && (ed.link || (ed.dn && ed.dn.some(Boolean))))) ? '180deg' : '0deg',
      toggleMore: () => this.set({ moreOpen: !(s.moreOpen != null ? s.moreOpen : !!(ed && (ed.link || (ed.dn && ed.dn.some(Boolean))))) }), edLinkOpen: !!s.linkOpen, toggleLink: () => this.set({ linkOpen: !s.linkOpen }), edLink: ed && ed.link || '',
      edLinkSum: ed && ed.link ? ed.link : 'إضافة', edLinkChange: (e) => updEd({ link: e.target.value.trim() }),
      edDnOpen: !!s.dnOpen, toggleDn: () => this.set({ dnOpen: !s.dnOpen }), edDnDays,
      edDnSum: dnCount ? this.ar(dnCount) + (dnCount === 1 ? ' يوم' : ' أيام') : 'إضافة',
      edDnLabel: 'الاسم يوم ' + dl[dnSel], edDnVal: ed && ed.dn && ed.dn[dnSel] || '',
      edDnChange: (e) => updEd({ dn: Object.assign({}, ed.dn || {}, { [dnSel]: e.target.value }) }), edIsTime: curMode === 't', edIsPray: curMode === 'p', edIsNone: curMode === 'none', edTmTxt: ed ? this.fmt(ed.tm) : '', edTmT: ed ? this.ftT(ed.tm) : '', edTmP: ed ? this.ftP(ed.tm) : '', openTpHabit: () => this.openTp('habit', ed.tm, 'ساعة العادة'), edRemind: ed ? !!ed.remind : false,
      swBg: ed && ed.remind ? 'var(--acc)' : 'var(--bd)', swSide: ed && ed.remind ? 'inset-inline-end' : 'inset-inline-start',
      edRemindToggle: () => { const on = !ed.remind; updEd({ remind: on }); if (on && tg.notif && (s.npAsk || s.npDen)) this.set({ npSh: true, npId: null }); },
      ...(() => { const h = s.npId ? habits.find((x) => x.id === s.npId) : ed; if (!s.npSh || !h) return { npShOpen: false, npShT: '', npShB: '' }; const m = isPrayA(h.a) ? (tg.pray ? 'p' : 'none') : h.a;
        return { npShOpen: true, npShT: m === 't' ? 'نذكّرك الساعة ' + this.fmt(h.tm) : m === 'p' ? 'نذكّرك ' + this.whenTxt(h, true) : 'نذكّرك الساعة ' + this.fmt(h.rtm || '20:00'), npShB: 'بـ «' + h.name + '». سيطلب الهاتف إذنك مرة واحدة فقط.' }; })(),
      ...(() => { const R0 = s.rmS, h = R0 && habits.find((x) => x.id === R0.id), close = () => this.set({ rmS: null }); if (!h) return { rmOpen: false };
        const m = isPrayA(h.a) ? (tg.pray ? 'p' : 'none') : h.a, on = R0.on, lit = on && tg.notif;
        return { rmOpen: true, rmTitle: 'تذكير «' + h.name + '»', rmOn: on, rmBg: on ? 'var(--acc)' : 'var(--bd)', rmKnob: on ? 23 : 3, rmIcBg: lit ? 'var(--soft)' : 'var(--sur2)', rmIcFg: lit ? 'var(--acc)' : 'var(--mut)',
          rmSub: !tg.notif ? 'التنبيهات متوقفة من الإعدادات' : !on ? 'لن نرسل إشعارًا لهذه العادة' : m === 'p' ? 'يصلك ' + this.whenTxt(h, true) : 'يصلك الساعة ' + this.fmt(m === 't' ? h.tm : h.rtm || '20:00'),
          rmNote: m === 'none' ? 'هذه العادة في أي وقت. لتغيير ساعة الإشعار افتح «تعديل».' : 'الإشعار يأتي في وقت العادة نفسه. لتغيير الوقت افتح «تعديل».',
          rmTog: () => this.set({ rmS: { id: h.id, on: !on } }), rmClose: close,
          rmSave: () => { if (on === !!h.remind) return close(); const ask = on && tg.notif && (s.npAsk || s.npDen);
            this.set({ rmS: null, habits: habits.map((x) => x.id === h.id ? Object.assign({}, x, { remind: on }) : x), npSh: ask, npId: ask ? h.id : null }); } }; })(),
      ...(() => { const h = s.finS && habits.find((x) => x.id === s.finS); if (!h) return { finOpen: false };
        return { finOpen: true, finAsk: 'أنهيت «' + h.name + '»؟', finNo: () => this.set({ finS: null }),
          finYes: () => { this.set({ finS: null, hbOpen: null, edit: null, edTgRaw: null, edTgBad: false, linkOpen: false, dnOpen: false, habits: habits.map((x) => x.id === h.id ? Object.assign({}, x, { forever: true, foreverOn: this.iso(0) }) : x) });
            this.toast('أنهيت: ' + h.name, 'done', () => this.set({ habits })); } }; })(),
      npShYes: () => { this.set({ npSh: false, npId: null, npAsk: false }); askToNotify().then((ok) => { if (ok) return this.set({ npDen: false });
        this.set({ npDen: true, habits: noRemind(this.state.habits) }); this.problem('اسمح بالتنبيهات من إعدادات الهاتف أولًا'); }); },
      npAllow: openNotifySettings,
      npShNo: () => { this.set({ npSh: false, npId: null, npAsk: false, npDen: true, habits: noRemind(habits) }); },
      edRemNeedsTime: !!(ed && ed.remind && tg.notif && curMode === 'none'), edRtmT: this.ftT(ed && ed.rtm || '20:00'), edRtmP: this.ftP(ed && ed.rtm || '20:00'),
      openTpRem: () => this.openTp('rtm', ed.rtm || '20:00', 'وقت الإشعار'),
      edRemIcBg: ed && ed.remind && tg.notif ? 'var(--soft)' : 'var(--sur2)', edRemIcFg: ed && ed.remind && tg.notif ? 'var(--acc)' : 'var(--mut)',
      edRemSub: !ed ? '' : !tg.notif ? 'التنبيهات متوقفة من الإعدادات' : !ed.remind ? 'لن نرسل إشعارًا لهذه العادة' : curMode === 't' ? 'يصلك الساعة ' + this.fmt(ed.tm) + '، وقت العادة نفسه' : curMode === 'p' ? 'يصلك ' + this.whenTxt(ed, true) + ' · ' + this.clock(PT[ed.a] + eo) : 'العادة بلا وقت، فاختر متى يصلك الإشعار',
      confirmDel: !!s.confirmDel, askDelete: () => this.set({ confirmDel: true }), cancelDelete: () => this.set({ confirmDel: false }),
      doDelete: () => { const n = ed.name; this.set({ habits: habits.filter((h) => h.id !== s.edit), edit: null, confirmDel: false }); this.toast('حُذفت: ' + n, 'del', () => this.set({ habits })); },
      edForever: () => this.set({ finS: s.edit }),
      closeEditor: () => { const n = parseInt(s.edTgRaw, 10); if (s.edTgRaw != null && n > 10000) return this.set({ edTgBad: true }); this.set({ edit: null, linkOpen: false, dnOpen: false, confirmDel: false, edTgRaw: null, edTgBad: false }); },
      showBackup: !!s.backup, openBackup: () => this.set({ backup: true }), closeBackup: () => this.set({ backup: false }),
      autoOn: s.auto !== false, autoBg: s.auto !== false ? 'var(--acc)' : 'var(--bd)', autoSide: s.auto !== false ? 'inset-inline-end' : 'inset-inline-start', toggleAuto: () => { const on = s.auto === false; if (!on) return this.set({ auto: false }); const data = this.backupData(habits, done, cnt);
        this.set({ auto: true, bks: [this.snapBk(data, JSON.stringify(data, null, 2).length, true)].concat(s.bks || []).slice(0, 10) }); },
      backups: (s.bks || []).map((b, i) => { const d = new Date(b.at), now = new Date(), same = d.toDateString() === now.toDateString(), WDn = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MNn = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
        const hh = d.getHours(), tm = this.ar(hh % 12 || 12) + ':' + (d.getMinutes() < 10 ? this.ar(0) : '') + this.ar(d.getMinutes()) + (hh < 12 ? ' ص' : ' م');
        return { t: same ? 'اليوم ' + tm : WDn[d.getDay()] + ' ' + this.ar(d.getDate()) + ' ' + MNn[d.getMonth()] + ' · ' + tm, sub: (b.auto ? 'نسخة تلقائية' : 'نسخة يدوية') + ' · ' + nW(b.data.habits.length) + ' · ' + this.ar(Math.max(0.1, b.size / 1024).toFixed(1)) + ' ك.ب', sep: i ? '1px solid var(--bd)' : '0',
          restore: () => { if (!habits.some((h) => !h.forever)) { this.set({ habits: b.data.habits, done: b.data.done, cnt: b.data.cnt, dayOrd: b.data.dayOrd, grown: b.data.grown || {} }); return this.toast('تمت الاستعادة: ' + nW(b.data.habits.length), 'ok', () => this.set({ habits, done, cnt, grown: s.grown })); }
            this.set({ imp: { name: (same ? 'اليوم ' + tm : WDn[d.getDay()] + ' ' + this.ar(d.getDate()) + ' ' + MNn[d.getMonth()]), ok: true, n: b.data.habits.length, data: b.data } }); } }; }),
      bkNone: !(s.bks || []).length,
      doExport: () => { const d = new Date(), pad = (x) => (x < 10 ? '0' : '') + x, fn = 'tammat-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '.json';
        const data = this.backupData(habits, done, cnt), txt = JSON.stringify(data, null, 2);
        saveFile(fn, txt).then((where) => { this.set({ bks: [this.snapBk(data, txt.length, false)].concat(this.state.bks || []).slice(0, 10) });
          this.toast(where === 'documents' ? this.L('حُفظ في ملفات الهاتف: Documents/Tammat', 'Saved to your phone: Documents/Tammat') : 'حُفظ الملف: ' + fn, 'ok'); }, () => this.problem('تعذّر حفظ الملف. حاول مرة أخرى.', 'del')); },
      onImport: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
        const rd = new FileReader(); rd.onload = () => { const data = this.parseBackup(rd.result);
          if (!data) return this.set({ imp: { name: f.name, ok: false, n: 0 } });
          if (!habits.some((h) => !h.forever)) { this.set(Object.assign({}, data.settings, { habits: data.habits, done: data.done, cnt: data.cnt, dayOrd: data.dayOrd, grown: data.grown })); return this.toast('تمت الاستعادة: ' + nW(data.habits.length), 'ok', () => this.set(Object.assign({}, oldSet, { habits, done, cnt, grown: s.grown }))); }
          this.set({ imp: { name: f.name, ok: true, n: data.habits.length, data } }); }; rd.onerror = () => this.set({ imp: { name: f.name, ok: false, n: 0 } }); rd.readAsText(f); },
      hasImp: !!s.imp, impOk: !!(s.imp && s.imp.ok), impBad: !!(s.imp && !s.imp.ok), impName: s.imp ? s.imp.name : '',
      impTitle: s.imp && s.imp.ok ? 'استيراد هذه النسخة؟' : 'تعذّر قراءة الملف',
      impBody: s.imp ? (s.imp.ok ? 'فيه ' + nW(s.imp.n) + ' مع سجلّها. هل تدمجها مع عاداتك الحالية، أم تستبدل عاداتك بها؟' : 'تأكد أنه ملف نسخة احتياطية (JSON) صدّرته من تمّت.') : '',
      impMergeL: 'دمج العادات', impRepL: 'استبدال عاداتي بالملف',
      impIcBg: s.imp && !s.imp.ok ? '#fbe4df' : 'var(--soft)', impIc: s.imp && !s.imp.ok ? '#b3261e' : 'var(--acc)',
      impMerge: () => { const I = s.imp, D = I && I.data; if (!D) return this.set({ imp: null }); const m = this.mergeIn({ habits, done, cnt }, D);
        this.set({ imp: null, habits: m.habits, done: m.done, cnt: m.cnt, grown: Object.assign({}, s.grown, D.grown) });
        this.toast(m.added ? 'دُمجت ' + nW(m.added) + ' جديدة مع عاداتك' : 'دُمج السجل، ولا عادات جديدة', 'ok', () => this.set({ habits, done, cnt, grown: s.grown })); },
      impReplace: () => { const I = s.imp, D = I && I.data; if (!D) return this.set({ imp: null });
        this.set(Object.assign({}, D.settings, { imp: null, habits: D.habits, done: D.done, cnt: D.cnt, dayOrd: D.dayOrd || {}, grown: D.grown || {} }));
        this.toast('استُبدلت عاداتك بالملف', 'ok', () => this.set(Object.assign({}, oldSet, { habits, done, cnt, dayOrd: s.dayOrd, grown: s.grown }))); },
      impCancel: () => this.set({ imp: null }),
      bkHT: 'عاداتك محفوظة على هاتفك', bkHS: this.L('احفظ نسخة في ملفات الهاتف أيضًا، فهي تبقى معك لو غيّرت الهاتف', 'Save a copy to your files too, so it stays with you if you change phones'),
      showSettings: !!s.settings, closeSettings: () => this.set({ settings: false }), isDarkNow: darkNow, isLightNow: !darkNow, themeAria: darkNow ? 'الوضع الفاتح' : 'الوضع الغامق', flipTheme: () => this.set({ theme: darkNow ? 'light' : 'dark' }),
      showFin: !!F, bT: F ? this.L('أنهيت: ', 'Finished: ') + F.name : '', bD: F ? F.d : '', closeFin: () => this.set({ fin: 0 }),
      ...PV, ...this.setVals(s), ...BR, fNotif: FEATURES.notif, langOpen: !!s.langO, lgAr: this.prLang() === 'ar', lgEn: this.prLang() !== 'ar', lgArN: '\u0627\u0644\u0639\u0631\u0628\u064a\u0629', lgCur: this.prLang() === 'ar' ? '\u0627\u0644\u0639\u0631\u0628\u064a\u0629' : 'English', setAr: () => this.setLang('ar'), setEn: () => this.setLang('en'), appVer: this.prDig(VERSION), openLang: () => this.set({ langO: true }), closeLang: () => this.set({ langO: false }),
      tabs, hasPray: !!tg.pray, showHijri: !!tg.hijri, ...(() => { let n = 0; if (tg.hijri && day === 0 && this.hMonOf(0) !== 9) for (let q = 1; q <= 30 && !n; q++) if (this.hMonOf(q) === 9) n = q; return { showRam: n > 0, ramT: n === 1 ? 'رمضان غدًا، بإذن الله' : 'رمضان بعد ' + this.dwA(n) + ' تقريبًا' }; })(), tgCal, tgNotif, toastB: s.prWhere ? 12 : s.backup || s.lib || s.edit != null || s.fin || s.settings || s.prOpen || s.prCityScr || screen !== 'app' ? 28 : 96, hasToast: !!s.toast, toastWs: s.tLong ? 'normal' : 'nowrap', toastR: s.tLong ? 22 : 99, tkOk: s.tk === 'ok', tkDel: s.tk === 'del', tkRemove: s.tk === 'remove', tkDone: s.tk === 'done', tkLink: s.tk === 'link', tkShare: s.tk === 'share',
      tIconBg: { ok: 'var(--acc)', pray: 'var(--acc)', del: '#d9442f', remove: '#8a877e', done: 'var(--gold)', link: '#5b7f9e', share: '#5b7f9e' }[s.tk] || 'var(--acc)',
      hasUndo: !!(s.toast && this._undo), undo: () => { const u = this._undo; this._undo = null; clearTimeout(this._tt); this.set({ toast: '' }); if (u) u(); }, toast: s.toast || ''
    };
  }
}
