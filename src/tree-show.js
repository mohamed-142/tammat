// The large tree in its sheet: what it has, its growth from the first day, and touching it.
// A tap brings the touched twig close, where it grows and at its own angle, with the tree around it.
// A slide picks one leaf under a magnifier; letting go brings its twig close with that leaf chosen.
// A touch that begins on the tree belongs to the tree (data-wheel), so it never closes the sheet.
import { Component, createRef, h } from 'preact';
import { along, at, carrier, FULL, flower, leafPath, skeleton, treeParts, treePicture, VIEW, weekOf } from './tree.js';

const SLIDE = 9, HOLD = 260, AWAY = 46, REACH = 52, FLY = 460; // px before a tap becomes a slide; ms of resting that also does; px from the leaves that lets go; px around a large leaf that still means it; ms of the zoom
const EDGE = '#3b7a1c', f2 = (n) => Math.round(n * 100) / 100;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const px = (n) => `calc(${n}px * var(--fs, 1))`;
const mid = (l, part) => along(l, l.len * part);
const icon = (d, size, more) => h('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', style: 'flex: none' }, h('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more }));
const bloom = (size) => h('svg', { width: size, height: size, viewBox: '-12 -12 24 24', 'aria-hidden': 'true', style: 'flex: none', dangerouslySetInnerHTML: { __html: flower([0, 0], 10) } });

// The leaves of one week as they stand close up on a stage of W by H, and the part of the picture that shows them.
export function closeUp(leaves, W, H) {
  let gap = Infinity;
  for (let i = 2; i < leaves.length; i++) gap = Math.min(gap, Math.hypot(leaves[i].p[0] - leaves[i - 2].p[0], leaves[i].p[1] - leaves[i - 2].p[1]));
  // on a young twig the leaves are crowded: a little smaller, so that a finger can tell them apart
  const near = leaves.map((l) => ({ ...l, full: l.len, len: Math.min(l.len, gap * 1.45) })), ends = near.flatMap((l) => [l.p, along(l, l.len)]), xs = ends.map((p) => p[0]), ys = ends.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min((W - 92) / (x1 - x0), (H - 74) / (y1 - y0), 104 / near[0].len), side = Math.min(W, H) / s;
  return { leaves: near, s, W, H, box: [(x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side] };
}
// Where the numbers and the weekdays go: a number on each leaf, its weekday beside the tip, pushed apart until none covers another.
export function places({ leaves, s, W, H, box }, fs = 1) {
  const on = ([x, y]) => [(x - box[0] - box[2] / 2) * s + W / 2, (y - box[1] - box[3] / 2) * s + H / 2], nums = leaves.map((l) => on(mid(l, 0.5)));
  const tags = leaves.map((l) => { const [x, y] = on(mid(l, l.day % 30 ? 1 : 1.12)); return [x + Math.cos(l.a) * 27 * fs, y + Math.sin(l.a) * 13 * fs]; });
  const apart = (t, q, w, tall, both) => {
    const dx = t[0] - q[0], dy = t[1] - q[1], ox = w - Math.abs(dx), oy = tall - Math.abs(dy); if (ox <= 0 || oy <= 0) return;
    const i = ox < oy ? 0 : 1, m = Math.sign((i ? dy : dx) || 1) * (i ? oy : ox) * (both ? 0.5 : 1); t[i] += m; if (both) q[i] -= m;
  };
  for (let k = 0; k < 60; k++) tags.forEach((t, i) => {
    tags.forEach((q, j) => { if (j > i) apart(t, q, 58 * fs, 21 * fs, true); }); nums.forEach((q) => apart(t, q, 40 * fs, 21 * fs));
    t[0] = Math.min(W - 32 * fs, Math.max(32 * fs, t[0])); t[1] = Math.min(H - 20, Math.max(20, t[1]));
  });
  return { nums, tags };
}

// <sc-tree-show n t="{{texts}}">. It keeps its own state, so playing and sliding do not redraw the rest of the app,
// and it paints the picture itself: the zoom changes it at every frame.
export class TreeShow extends Component {
  constructor(p) {
    super(p); this.state = { day: p.n, on: false, sel: 0, week: -1, bloom: 0 };
    this.stage = createRef(); this.pic = createRef(); this.tags = createRef(); this.lens = createRef();
    ['step', 'toggle', 'down', 'move', 'up', 'whole', 'resize', 'fly1'].forEach((k) => { this[k] = this[k].bind(this); });
  }
  componentDidMount() { this.plant(); addEventListener('resize', this.resize); }
  componentWillUnmount() { cancelAnimationFrame(this.raf); cancelAnimationFrame(this.zoom); clearTimeout(this.touch && this.touch.timer); removeEventListener('resize', this.resize); }
  componentDidUpdate(p, s) {
    if (p.n !== this.props.n) { cancelAnimationFrame(this.raf); this.setState({ day: this.props.n, on: false, sel: 0, week: -1, bloom: 0 }); }
    if (p.n !== this.props.n || p.t.mark !== this.props.t.mark || s.day !== this.state.day || s.on !== this.state.on) this.plant();
    else if (this.state.week >= 0) this.paint(); else this.light();
  }
  resize() { if (this.state.week >= 0) this.open(this.state.week, this.state.sel, true); }

  // ---- growing from the first day
  toggle() {
    if (this.state.on) { cancelAnimationFrame(this.raf); return this.setState({ on: false }); }
    const from = this.state.day >= this.props.n ? 1 : this.state.day;
    this.setState({ on: true, day: from }); this.t0 = 0; this.from = from; this.raf = requestAnimationFrame(this.step);
  }
  step(now) {
    if (!this.t0) this.t0 = now;
    // slow at first, where each day changes the most
    const n = this.props.n, time = Math.min(9000, 1500 + n * 60), back = Math.sqrt((this.from - 1) / Math.max(1, n - 1)), t = Math.min(1, back + (now - this.t0) / time), day = Math.round(1 + (n - 1) * t * t);
    if (day !== this.state.day) this.setState({ day });
    if (t < 1) this.raf = requestAnimationFrame(this.step); else this.setState({ on: false, day: n });
  }

  // ---- the picture
  plant() { // the whole tree of the day shown
    const { n, t } = this.props, { day, on } = this.state, mark = day === n ? t.mark : on ? 'new' : '', pic = treePicture(day, mark), d = Math.min(day, FULL);
    cancelAnimationFrame(this.zoom); this.way = null; this.near = null; this.close = 0; this.bark = pic.bark; this.home = this.cam = pic.box.split(' ').map(Number); this.view = at(VIEW, day);
    const all = skeleton(d, d + (mark === 'bud' && day < FULL ? 1 : 0)); this.parts = all.parts; this.leaves = all.leaves; // with the bud, the places of its week are the same as in the picture
    this.tags.current.classList.remove('here');
    this.pic.current.innerHTML = `<svg viewBox="${pic.box}"><g id="trAll">${pic.body}</g><g></g><g></g></svg>`;
    [this.all, this.twig, this.top] = this.pic.current.firstChild.children; this.pic.current.classList.toggle('still', day !== n);
  }
  grown() { return this.leaves.filter((l) => l.day <= this.props.n); } // without the bud
  chosen() { // the chosen leaf or flower, drawn large on the whole tree
    const { sel, bloom: b } = this.state, z = this.view / 200;
    if (b || sel > FULL) { const l = this.leaves[(b ? b * 30 : carrier(sel - FULL)) - 1], [x, y] = mid(l, b ? 0.6 : 0.7), r = 9.5 * z; return `<circle class="tglow" cx="${f2(x)}" cy="${f2(y)}" r="${f2(r + 1.5 * z)}" stroke-width="${f2(5 * z)}"/>${flower([x, y], r)}`; }
    if (!sel) return '';
    const l = this.leaves[sel - 1], big = Math.max(l.len * 1.3, 25 * z), d = leafPath(l, big), [x, y] = along(l, big * 0.72);
    return `<path class="tglow" d="${d}" stroke-width="${f2(6.5 * z)}"/><path d="${d}" fill="#b9ec7d" stroke="${EDGE}" stroke-width="${f2(1.5 * z)}" stroke-linejoin="round"/><path d="M${f2(l.p[0])} ${f2(l.p[1])}L${f2(x)} ${f2(y)}" stroke="${EDGE}" stroke-width="${f2(1.1 * z)}" stroke-linecap="round"/>${sel % 30 ? '' : flower(along(l, big), 5.5 * z)}`;
  }
  light() { if (this.top) this.top.innerHTML = this.near ? '' : this.chosen(); }

  // ---- the zoom
  paint() { // the twig that is close, over the rest of the tree
    const N = this.near; if (!N) return;
    const z = 1 / N.s, c = this.close, { d, curve: [a, b] } = this.parts[N.week], more = this.props.n - FULL; let low = '', top = '';
    N.leaves.forEach((l, i) => {
      const on = l.day === this.state.sel, len = l.full + (l.len - l.full) * c, big = len * (on ? 1.1 : 1);
      if (l.day > this.props.n) { const [x, y] = along(l, len * 0.3); low += `<ellipse transform="translate(${f2(x)} ${f2(y)}) rotate(${f2(l.a * 180 / Math.PI)})" rx="${f2(len * 0.28)}" ry="${f2(len * 0.17)}" fill="#e6f7c8" stroke="#4d8f35" stroke-width="${f2(1.6 * z)}"/>`; return; }
      const path = leafPath(l, big), [x, y] = along(l, big * 0.8), late = more > 0 && this.late(l.day).length;
      const one = `${on ? `<path class="tglow" d="${path}" stroke-width="${f2(9 * z)}"/>` : ''}<path d="${path}" fill="${on ? '#c3f088' : i % 2 ? '#7cbf4f' : '#8fcb62'}" stroke="${EDGE}" stroke-width="${f2((on ? 2 : 1.3) * z * c)}" stroke-linejoin="round"/><path d="M${f2(l.p[0])} ${f2(l.p[1])}L${f2(x)} ${f2(y)}" stroke="${EDGE}" stroke-width="${f2(1.2 * z * c)}" stroke-linecap="round" opacity=".45"/>${l.day % 30 && !late ? '' : flower(along(l, big * (0.6 + 0.35 * c)), big * 0.17)}`;
      if (on) top = one; else low += one;
    });
    // the twig melts into the branch that carries it
    this.twig.innerHTML = `<defs><linearGradient id="trJoin" gradientUnits="userSpaceOnUse" x1="${f2(a[0])}" y1="${f2(a[1])}" x2="${f2(b[0])}" y2="${f2(b[1])}"><stop offset=".05" stop-color="${this.bark}" stop-opacity="0"/><stop offset=".6" stop-color="${this.bark}"/></linearGradient></defs><path d="${d}" fill="url(#trJoin)"/>${low}${top}`;
  }
  look(box, close) { this.cam = box; this.close = close; this.pic.current.firstChild.setAttribute('viewBox', box.map(f2).join(' ')); this.all.setAttribute('opacity', f2(1 - 0.62 * close)); this.paint(); }
  fly(box, close, then) {
    cancelAnimationFrame(this.zoom); this.tags.current.classList.remove('here');
    this.way = null; if (still()) { this.look(box, close); return then(); }
    // between two far twigs it steps back a little on the way
    this.way = { box, close, then: () => { this.way = null; then(); }, from: this.cam, was: this.close, out: this.close && close ? Math.min(40, Math.hypot(this.cam[0] - box[0], this.cam[1] - box[1]) / 2) : 0, t0: 0 };
    this.zoom = requestAnimationFrame(this.fly1);
  }
  fly1(now) {
    const w = this.way; if (!w.t0) w.t0 = now;
    const t = Math.min(1, (now - w.t0) / FLY), e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, up = Math.sin(Math.PI * e) * w.out;
    this.look(w.box.map((v, i) => w.from[i] + (v - w.from[i]) * e + (i < 2 ? -up / 2 : up)), w.was + (w.close - w.was) * e);
    if (t < 1) this.zoom = requestAnimationFrame(this.fly1); else w.then();
  }
  late(day) { const k = []; for (let i = 1; i <= this.props.n - FULL; i++) if (carrier(i) === day) k.push(FULL + i); return k; } // the second-year flowers on one leaf
  open(week, sel = 0, now) {
    const el = this.stage.current, own = this.leaves.filter((l) => weekOf(l.day) === week);
    this.near = { week, ...closeUp(own, el.clientWidth, el.clientHeight) };
    Object.assign(this.near, places({ ...this.near, leaves: this.near.leaves.filter((l) => l.day <= this.props.n) }, parseFloat(getComputedStyle(el).getPropertyValue('--fs')) || 1));
    this.pic.current.classList.add('still'); this.all.innerHTML = treePicture(this.props.n, this.props.t.mark === 'bud' ? 'bud' : '', week).body; this.top.innerHTML = '';
    this.setState({ week, sel, bloom: 0 }); const here = () => this.tags.current && this.tags.current.classList.add('here');
    if (now) { cancelAnimationFrame(this.zoom); this.way = null; this.look(this.near.box, 1); here(); } else this.fly(this.near.box, 1, here);
  }
  whole(change) { // back to the whole tree
    this.setState({ week: -1, sel: 0, bloom: 0, ...(change && !change.type ? change : null) });
    if (!this.near) return;
    this.fly(this.home, 0, () => { this.near = null; this.twig.innerHTML = ''; this.all.innerHTML = treePicture(this.props.n, this.props.t.mark).body; this.light(); });
  }

  // ---- the finger
  spot(e) { const m = this.pic.current.firstChild.getScreenCTM(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return { x: p.x, y: p.y, unit: 1 / m.a }; }
  nearest(p) { let best = null, far = Infinity; this.grown().forEach((l) => { const [x, y] = mid(l, 0.55), d = Math.hypot(x - p.x, y - p.y); if (d < far) { far = d; best = l; } });
    if (this.props.t.mark === 'new' && this.props.n <= FULL) { // today's leaf is drawn larger
      const l = this.leaves[this.props.n - 1], [x, y] = along(l, Math.max(l.len * 1.15, this.view / 8) * 0.55), d = Math.hypot(x - p.x, y - p.y); if (d < Math.max(far, 13 * p.unit)) { far = d; best = l; }
    }
    return { day: best.day, far }; }
  flowerAt(p) { // the flower under a tap: a month's, or a day's of the second year
    const { n } = this.props; let best = null, far = 17 * p.unit;
    const see = (l, part, what) => { const [x, y] = mid(l, part), d = Math.hypot(x - p.x, y - p.y); if (d < far) { far = d; best = what; } };
    for (let d = 30; d <= Math.min(n, FULL); d += 30) see(this.leaves[d - 1], 0.6, { bloom: d / 30, sel: 0 });
    for (let i = 1; i <= n - FULL; i++) see(this.leaves[carrier(i) - 1], 0.7, { bloom: 0, sel: FULL + i });
    return best;
  }
  large(e) { // the nearest of the leaves that are close
    const r = this.stage.current.getBoundingClientRect(); let best = { far: Infinity };
    this.near.nums.forEach(([x, y], i) => { const far = Math.hypot(x - e.clientX + r.left, y - e.clientY + r.top); if (far < best.far) best = { far, day: this.near.leaves[i].day }; });
    return best;
  }
  slide(e) {
    let day;
    if (this.state.week >= 0) day = this.large(e).day; else { const p = this.spot(e), l = this.nearest(p); day = l.far > AWAY * p.unit ? 0 : l.day; }
    if (day !== this.state.sel || this.state.bloom) { this.state.sel = day; this.setState({ sel: day, bloom: 0 }); } // at once, so that the magnifier shows the same leaf
    if (this.state.week < 0 && day) this.magnify(e, day); else this.lens.current.style.visibility = 'hidden';
  }
  magnify(e, day) {
    const el = this.lens.current, l = this.leaves[day - 1], [x, y] = mid(l, 0.6), w = this.view / 3.6, r = this.stage.current.getBoundingClientRect(), sheet = this.stage.current.closest('.sc').getBoundingClientRect(), d = this.props.t.day(day);
    el.innerHTML = `<svg viewBox="${f2(x - w / 2)} ${f2(y - w / 2)} ${f2(w)} ${f2(w)}"><use href="#trAll"/>${this.chosen()}</svg><span></span>`; el.lastChild.textContent = d.wd + ' ' + d.date;
    const above = e.clientY - 176, side = above < Math.max(0, sheet.top) + 4; // no room above the finger: beside it
    el.style.transform = `translate(${Math.round((side ? e.clientX > r.left + r.width / 2 ? e.clientX - 176 : e.clientX + 60 : Math.min(r.right - 130, Math.max(r.left + 18, e.clientX - 56))) - r.left)}px, ${Math.round((side ? Math.max(sheet.top + 4, e.clientY - 80) : above) - r.top)}px)`; el.style.visibility = 'visible';
  }
  down(e) {
    if (this.touch || this.way || e.button || !this.props.n) return; // while the picture moves, nothing under the finger is certain
    if (this.state.day !== this.props.n || this.state.on) { cancelAnimationFrame(this.raf); this.setState({ day: this.props.n, on: false }); return; } // the first touch brings the replay back to today
    const T = { id: e.pointerId, x: e.clientX, y: e.clientY, e, slide: false }; T.begin = () => { T.slide = true; this.slide(T.e); }; T.timer = setTimeout(T.begin, HOLD); this.touch = T;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the finger is already up */ }
  }
  move(e) {
    const T = this.touch; if (!T || e.pointerId !== T.id) return;
    T.e = e; if (T.slide) this.slide(e); else if (Math.hypot(e.clientX - T.x, e.clientY - T.y) > SLIDE) { clearTimeout(T.timer); T.begin(); }
  }
  up(e) {
    const T = this.touch; if (!T || e.pointerId !== T.id) return;
    const { week, sel } = this.state; clearTimeout(T.timer); this.touch = null; this.lens.current.style.visibility = 'hidden';
    if (e.type === 'pointercancel') { if (T.slide && week < 0) this.whole(); return; }
    if (T.slide) { if (week < 0 && sel) this.open(weekOf(sel), sel); return; }
    const p = this.spot(e);
    if (week >= 0) { // a leaf, or another part of the tree around the twig
      const l = this.large(e), other = weekOf(this.nearest(p).day);
      if (l.far <= REACH) this.pick(l.day); else if (other !== week) this.open(other);
      return;
    }
    const f = this.flowerAt(p); if (f) this.setState(f); else this.open(weekOf(this.nearest(p).day));
  }
  pick(day) { this.setState({ sel: day === this.state.sel ? 0 : day, bloom: 0 }); }

  // ---- the words below the tree
  card(c, gold, more) {
    const chip = (text, tick) => h('li', { style: `display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 12px; font-size: ${px(14)}; line-height: 1.4; background: var(--${gold ? 'sur' : 'grb'}); color: var(--${gold ? 'ink' : 'grf'})` }, tick && icon('M5 12.5l4.5 4.5L19 7.5', 14, { 'stroke-width': 3 }), text);
    return h('div', { role: 'status', class: 'tcard', style: `padding: 14px 16px 16px; border-radius: 18px; border: 1px solid var(--${gold ? 'gs' : 'bd'}); background: var(--${gold ? 'gs' : 'sur'})` },
      h('div', { style: `font-weight: 700; font-size: ${px(18)}; line-height: 1.35; ${gold ? 'color: var(--gi)' : ''}` }, c.title), h('div', { style: `font-size: ${px(14)}; color: var(--${gold ? 'gi' : 'mut'})` }, c.sub),
      c.full && h('div', { style: `display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; padding: 3px 10px; border-radius: 12px; background: var(--gs); color: var(--gi); font-weight: 600; font-size: ${px(14)}` }, icon('M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z', 16, { fill: 'var(--gold)', stroke: 'none' }), this.props.t.full),
      h('div', { style: 'margin: 8px 0; font-weight: 600' }, c.got), h('ul', { style: 'list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px' }, (c.done || []).map((x) => chip(x, true)), c.some.map((x) => chip(x))), more);
  }
  dayCard(day) {
    const { t } = this.props, link = (text, go) => h('button', { type: 'button', onClick: go, style: `width: 100%; min-height: 44px; margin-top: 10px; padding: 4px 12px; border: 0; border-radius: 14px; background: var(--gs); color: var(--gi); display: flex; align-items: center; gap: 8px; text-align: start; font-weight: 600; font-size: ${px(14)}` }, bloom(24), text);
    return this.card(t.dayCard(day), false, [day <= FULL && day % 30 === 0 && link(t.bloom, () => this.whole({ bloom: day / 30 })), day <= FULL && this.late(day).slice(-3).map((k) => link(t.again(k), () => this.whole({ sel: k })))]);
  }
  counts(day, on) {
    const { n, t } = this.props, has = treeParts(day), tile = (v, text, gold) => h('div', { style: `flex: 1; min-width: 0; text-align: center; padding: 10px 4px; border-radius: 14px; background: var(--${gold ? 'gs' : 'grb'})` },
      h('div', { style: `font-weight: 700; font-size: ${px(21)}; line-height: 1.3; color: var(--${gold ? 'gi' : 'grf'})` }, v ? t.num(v) : '–'), h('div', { style: `font-size: ${px(12.5)}` }, text));
    return h('div', null, h('div', { style: 'display: flex; gap: 8px' }, tile(has.leaves, t.leaves), tile(has.twigs, t.twigs), tile(has.flowers, t.flowers, true)),
      n > 1 && h('div', { style: 'display: flex; align-items: center; gap: 12px; margin-top: 16px' },
        h('button', { type: 'button', onClick: this.toggle, 'aria-label': on ? t.stop : t.play, style: 'width: 48px; height: 48px; flex: none; padding: 0; border: 0; border-radius: 50%; background: var(--acc); color: var(--acct); display: grid; place-items: center' },
          h('svg', { class: 'chv', width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: on ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : t.rtl ? 'M17 5v14L6 12z' : 'M7 5v14l11-7z', fill: 'currentColor' }))),
        h('div', { style: 'flex: 1; min-width: 0' },
          h('div', { style: `font-weight: 600; font-size: ${px(14)}` }, t.play),
          h('input', { class: 'trng', type: 'range', min: 1, max: n, value: day, 'data-wheel': '', 'aria-label': t.play, 'aria-valuetext': t.nth(day), style: `--p: ${Math.round((day - 1) / (n - 1) * 1000) / 10}%`,
            onInput: (e) => { cancelAnimationFrame(this.raf); this.setState({ on: false, day: +e.target.value }); } }),
          h('div', { style: `display: flex; justify-content: space-between; font-size: ${px(12)}; color: var(--mut)` }, h('span', null, t.nth(1)), h('span', null, t.nth(day))))));
  }
  render({ n, t }, { day, on, sel, week, bloom: b }) {
    const lastWeek = weekOf(Math.min(n, FULL)), first = week * 7 + 1, N = week >= 0 ? this.near : null, older = 'M9 5l7 7-7 7', newer = 'M15 5l-7 7 7 7';
    const round = (label, d, to) => h('button', { type: 'button', 'aria-label': label, disabled: to < 0 || to > lastWeek, onClick: () => this.open(to), style: `width: 44px; height: 44px; flex: none; padding: 0; border: 0; border-radius: 50%; background: var(--sur2); color: var(--ink); display: grid; place-items: center; opacity: ${to < 0 || to > lastWeek ? 0.35 : 1}` }, icon(d, 20));
    const text = `min-height: 44px; border: 0; font-size: ${px(14)}; `;
    return h('div', null,
      h('div', { ref: this.stage, class: 'tstage' },
        h('div', { ref: this.pic, class: 'tpic', 'data-wheel': '', onPointerDown: this.down, onPointerMove: this.move, onPointerUp: this.up, onPointerCancel: this.up, onContextMenu: (e) => e.preventDefault() }),
        h('div', { ref: this.tags, class: 'ttags' }, N && N.nums.map(([x, y], i) => { const k = N.leaves[i].day, d = t.day(k), at1 = N.tags[i]; return [
          h('button', { key: 'b' + k, type: 'button', 'aria-label': d.wd + ' ' + d.date, 'aria-pressed': String(k === sel), onClick: () => this.pick(k), style: `left: ${f2(x)}px; top: ${f2(y)}px` }, d.num),
          h('span', { key: 's' + k, 'aria-hidden': 'true', class: k === sel ? 'on' : '', style: `left: ${f2(at1[0])}px; top: ${f2(at1[1])}px` }, d.tag)]; })),
        h('div', { ref: this.lens, class: 'tlens', 'aria-hidden': 'true' })),
      h('div', { style: 'min-height: 44px; margin: 4px 0 10px; display: flex; align-items: center; justify-content: center; gap: 8px' },
        week >= 0 && round(t.older, t.rtl ? older : newer, week - 1),
        week >= 0 || b || sel > FULL ? h('button', { type: 'button', 'data-back': '1', onClick: this.whole, style: text + 'flex: 1; padding: 0 14px; border-radius: 99px; background: var(--sur2); color: var(--ink); font-weight: 600' }, t.back)
          : n > 0 && h('button', { type: 'button', onClick: () => day === n && !on && this.open(lastWeek), style: text + `background: none; padding: 0 8px; color: var(--mut); visibility: ${day === n && !on ? 'visible' : 'hidden'}` }, t.hint),
        week >= 0 && round(t.newer, t.rtl ? newer : older, week + 1)),
      h('div', { style: 'min-height: 300px' }, b ? this.card(t.sumCard(b * 30 - 29, b * 30, 'flower'), true) : sel ? this.dayCard(sel) : week >= 0 ? this.card(t.sumCard(first, Math.min(n, first + 6)), false) : this.counts(day, on)));
  }
}
