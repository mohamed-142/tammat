// The tree on the Progress screen, drawn from one number: how many days have something logged.
// Every day is one leaf, every seven days a twig, every 30 days a gold flower; after the 52 weeks, one gold flower a day.
import { Component, h } from 'preact';

export const FULL = 364; // days until the tree has all its leaves
const GROUND = 186, X = 100;
const f1 = (n) => Math.round(n * 10) / 10;
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }; // the same number always gives the same tree
const at = (table, d) => { // a value between the listed days
  if (d <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) if (d <= table[i][0]) { const [a, x] = table[i - 1], [b, y] = table[i]; return x + (y - x) * (d - a) / (b - a); }
  return table[table.length - 1][1];
};
const HEIGHT = [[0, 9], [1, 24], [3, 40], [7, 68], [14, 84], [30, 102], [60, 112], [100, 117], [200, 123], [365, 130]];
const CROWN = [[0, 0.1], [7, 0.46], [30, 0.7], [60, 0.78], [100, 0.85], [200, 1.02], [365, 1.3]];
const TRUNK = [[0, 3.4], [7, 4.4], [30, 6], [100, 9.5], [365, 16]];
const LEAF = [[1, 31], [7, 27], [14, 22], [30, 18], [60, 15.5], [100, 14.5], [200, 13.8], [365, 14]];
const VIEW = [[0, 80], [1, 84], [7, 112], [30, 142], [100, 176], [200, 194], [365, 218]]; // the picture steps back as the tree grows
const BARE = [[1, 0.55], [7, 0.16], [30, 0.34], [100, 0.5], [365, 0.62]];
// the big branches: week they appear, place on the trunk, side, angle from upright, full length
const LIMBS = [[1, 0.52, 1, 64, 58], [2, 0.57, -1, 62, 60], [3, 0.68, 1, 48, 52], [4, 0.72, -1, 46, 51], [5, 0.6, 1, 84, 46], [6, 0.82, -1, 26, 38], [7, 0.84, 1, 28, 36], [8, 0.63, -1, 86, 45], [9, 0.93, 1, 4, 24]];
const SHADES = ['#4d8f35', '#62a745', '#7cbf4f', '#96cf6b'], EDGE = '#3b7a1c';

const point = ([a, b, c], t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
const angle = ([a, b, c], t) => Math.atan2((1 - t) * (b[1] - a[1]) + t * (c[1] - b[1]), (1 - t) * (b[0] - a[0]) + t * (c[0] - b[0]));
const branch = (p, ang, len, up) => { // leaves at `ang` and bends upwards
  const m = [p[0] + Math.cos(ang) * len * 0.55, p[1] + Math.sin(ang) * len * 0.55], a = ang + (-Math.PI / 2 - ang) * up;
  return [p, m, [m[0] + Math.cos(a) * len * 0.5, m[1] + Math.sin(a) * len * 0.5]];
};
const wood = (curve, from, to) => {
  const left = [], right = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, p = point(curve, t), a = angle(curve, t) + Math.PI / 2, w = (from + (to - from) * t) / 2, x = Math.cos(a) * w, y = Math.sin(a) * w;
    left.push(f1(p[0] + x) + ' ' + f1(p[1] + y)); right.unshift(f1(p[0] - x) + ' ' + f1(p[1] - y));
  }
  return 'M' + left.concat(right).join('L') + 'z';
};
const leafPath = ({ p, a, side }, len) => {
  const c = Math.cos(a), s = Math.sin(a), w = len * 0.36, P = (x, y) => f1(p[0] + c * x - s * y * side) + ' ' + f1(p[1] + s * x + c * y * side);
  return `M${P(0, 0)}C${P(len * 0.25, w * 1.15)} ${P(len * 0.75, w * 1.05)} ${P(len, 0)}C${P(len * 0.72, -w * 0.75)} ${P(len * 0.25, -w * 0.8)} ${P(0, 0)}z`;
};
const along = (l, len) => [l.p[0] + Math.cos(l.a) * len, l.p[1] + Math.sin(l.a) * len];
const PETALS = [0, 1, 2, 3, 4].map((i) => { const a = (i * 72 - 90) * Math.PI / 180; return `<circle cx="${f1(Math.cos(a) * 6.2)}" cy="${f1(Math.sin(a) * 6.2)}" r="5"/>`; }).join('');
const flower = ([x, y], r) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(r * 10) / 100})" fill="#e0b13a">${PETALS}<circle r="3.4" fill="#fcf1d6"/></g>`;

// The skeleton on day d with the leaves of days 1 to `last`.
function skeleton(d, last) {
  const height = at(HEIGHT, d), size = at(CROWN, d), width = at(TRUNK, d), len = at(LEAF, d), week = Math.floor((last - 1) / 7);
  const grown = (born, days) => 0.3 + 0.7 * Math.sqrt(Math.min(1, Math.max(0, d - born) / days));
  const trunk = [[X, GROUND], [X - 3 * size, GROUND - height * 0.5], [X + 1.5 * size, GROUND - height]];
  const leaves = [], branches = [], limbs = [];
  const put = (curve, first, from, to, front) => { // the seven leaves of a week, along its branch
    const n = Math.min(7, last - first + 1);
    for (let i = 0; i < n; i++) {
      const day = first + i, t = from + (to - from) * (n < 7 ? (i + 1) / n : i / 6), side = i % 2 ? -1 : 1;
      leaves.push({ day, front, side, p: point(curve, t), a: angle(curve, t) + side * (i === 6 ? 0.12 : 0.72 + 0.22 * chance(day)), len: len * (0.88 + 0.24 * chance(day + 0.5)) });
    }
  };
  put(trunk, 1, at(BARE, d), 1, true); // the first week sits on the stem itself and rises with it
  LIMBS.forEach(([wk, place, side, deg, full], i) => {
    if (week < wk) return;
    const born = wk * 7, low = place - 0.1 * (1 - Math.min(1, d / 90)) - 0.11 * Math.max(0, d - 90) / 275;
    const curve = branch(point(trunk, Math.min(0.95, low)), -Math.PI / 2 + side * deg * Math.PI / 180, full * size * grown(born, 150), 0.45);
    limbs.push(curve); branches.push(wood(curve, Math.max(2.2, width * 0.46 * grown(born, 300)), 1.8));
    put(curve, born + 1, d - born > 60 ? 0.5 : 0.25, 1, i % 2 === 1);
  });
  for (let wk = 10; wk <= week; wk++) { // later weeks branch out of the big branches, going round them
    const k = wk - 10, born = wk * 7, round = Math.floor(k / 9), i = (k * 4) % 9, t = [0.95, 0.62, 0.8, 0.45, 0.7][round % 5] - 0.05 * chance(wk), side = (round + i) % 2 ? 1 : -1;
    const curve = branch(point(limbs[i], t), angle(limbs[i], t) + side * (0.55 + 0.5 * chance(wk + 0.3)), (21 + 9 * chance(wk + 0.7)) * size * grown(born, 60), 0.25);
    branches.push(wood(curve, 2.2, 1.1)); put(curve, born + 1, 0.2, 1, wk % 3 > 0);
  }
  return { trunk: wood(trunk, width, Math.max(2.6, width * 0.22)), branches: branches.join(''), leaves, len };
}

// The picture for n days. mark: 'new' shows the last day's leaf large with a gold edge, 'bud' shows the next one still closed.
export function treePicture(n, mark) {
  n = Math.max(0, Math.floor(n) || 0);
  const d = Math.min(n, FULL), more = n - d, bud = mark === 'bud', { trunk, branches, leaves, len } = skeleton(d, d + (bud && n < FULL ? 1 : 0));
  const view = at(VIEW, n), z = view / 200, brown = Math.min(1, Math.max(0, (n - 30) / 90)), bark = 'rgb(' + [[59, 122], [107, 90], [28, 58]].map(([a, b]) => Math.round(a + (b - a) * brown)).join() + ')';
  const cx = leaves.reduce((s, l) => s + l.p[0], 0) / (leaves.length || 1), cy = leaves.reduce((s, l) => s + l.p[1], 0) / (leaves.length || 1);
  const back = {}, front = {}, flowers = [], R = Math.max(4.2, len * 0.42);
  let top = '';
  leaves.forEach((l) => {
    if (l.day > d) { // tomorrow's place: a closed bud
      const b = Math.max(17 * z, l.len * 0.42), [x, y] = along(l, b * 0.6), shape = `rx="${f1(b * 0.62)}" ry="${f1(b * 0.37)}"`;
      top += `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(l.a * 180 / Math.PI)})"><ellipse class="tglow" ${shape} stroke-width="${f1(5 * z)}"/><ellipse ${shape} fill="#e6f7c8" stroke="#4d8f35" stroke-width="${f1(1.4 * z)}"/></g>`;
      return;
    }
    const isNew = l.day === d && mark === 'new' && !more, big = Math.max(l.len * 1.15, 25 * z);
    if (l.day % 30 === 0) flowers.push(isNew ? '' : flower(along(l, l.len * 0.6), R));
    if (isNew) {
      const path = leafPath(l, big), [x, y] = along(l, big * 0.72);
      top += `<g class="tnew" style="transform-origin:${f1(l.p[0])}px ${f1(l.p[1])}px"><path class="tglow" d="${path}" stroke-width="${f1(6.5 * z)}"/><path d="${path}" fill="#b9ec7d" stroke="${EDGE}" stroke-width="${f1(1.5 * z)}" stroke-linejoin="round"/><path d="M${f1(l.p[0])} ${f1(l.p[1])}L${f1(x)} ${f1(y)}" stroke="${EDGE}" stroke-width="${f1(1.1 * z)}" stroke-linecap="round"/>${l.day % 30 ? '' : flower(along(l, big), R * 1.25)}</g>`;
      return;
    }
    const light = (((cx - l.p[0]) * 0.35 + (cy - l.p[1])) / 58) + (chance(l.day + 0.9) - 0.5) * 0.9;
    const shade = d < 8 ? 2 : light > 0.55 ? 3 : light > -0.1 ? 2 : light > -0.7 ? 1 : 0;
    // the two sides are drawn in opposite directions, so they need separate paths: together, overlaps would become holes
    const key = (l.front ? shade : Math.max(0, shade - 1)) * 2 + (l.side > 0 ? 1 : 0), group = l.front ? front : back;
    group[key] = (group[key] || '') + leafPath(l, l.len);
  });
  const paint = (group) => Object.keys(group).sort().map((k) => `<path d="${group[k]}" fill="${SHADES[k >> 1]}"/>`).join('');
  // the second year: a flower a day, spread over the tree
  const spot = (i) => { const l = leaves[(i * 145) % FULL]; return along(l, l.len * 0.7); };
  for (let i = 1; i <= Math.min(more, FULL); i++) flowers.push(flower(spot(i), 4));
  if (n >= FULL && bud) { const [x, y] = spot(more + 1); top += `<circle class="tglow" cx="${f1(x)}" cy="${f1(y)}" r="7" stroke-width="5"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="#fcf1d6" stroke="#b98a1e" stroke-width="1.5"/>`; }
  if (more && mark === 'new') { const [x, y] = spot(more); top += `<g class="tnew" style="transform-origin:${f1(x)}px ${f1(y)}px"><circle class="tglow" cx="${f1(x)}" cy="${f1(y)}" r="11" stroke-width="5"/>${flower([x, y], 9)}</g>`; }
  const shadow = `<ellipse cx="100" cy="187" rx="${f1(at([[0, 26], [30, 40], [365, 62]], n))}" ry="${f1(at([[0, 5], [365, 8]], n))}" fill="var(--plsh)"/>`;
  return { box: [100 - view / 2, 197 - view, view, view].map(f1).join(' '), body: shadow + paint(back) + `<path d="${branches}" fill="${bark}"/><path d="${trunk}" fill="${bark}"/>` + paint(front) + flowers.join('') + top };
}

// What the tree has after n days.
export const treeParts = (n) => ({ leaves: Math.min(n, FULL), twigs: Math.max(0, Math.floor((Math.min(n, FULL) - 1) / 7)), flowers: Math.floor(Math.min(n, FULL) / 30) + Math.max(0, n - FULL) });

// <sc-tree n="{{days}}" mark="{{new, bud or nothing}}" size="112">
export class Tree extends Component {
  shouldComponentUpdate(p) { return p.n !== this.props.n || p.mark !== this.props.mark || p.size !== this.props.size; }
  render({ n, mark, size }) {
    const { box, body } = treePicture(n, mark);
    return h('svg', { viewBox: box, width: size, height: size, 'aria-hidden': 'true', style: 'display: block; flex: none; max-width: 100%', dangerouslySetInnerHTML: { __html: body } });
  }
}

// <sc-tree-show n t="{{texts}}">: the large tree, what it has, and its growth from the first day.
// It keeps its own day, so playing does not redraw the rest of the app.
export class TreeShow extends Component {
  constructor(p) { super(p); this.state = { day: p.n, on: false }; this.step = this.step.bind(this); this.toggle = this.toggle.bind(this); }
  componentWillUnmount() { cancelAnimationFrame(this.raf); }
  componentDidUpdate(p) { if (p.n !== this.props.n) { cancelAnimationFrame(this.raf); this.setState({ day: this.props.n, on: false }); } }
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
  render({ n, t }, { day, on }) {
    const has = treeParts(day), tile = (v, text, gold) => h('div', { style: `flex: 1; min-width: 0; text-align: center; padding: 10px 4px; border-radius: 14px; background: var(--${gold ? 'gs' : 'grb'})` },
      h('div', { style: `font-weight: 700; font-size: calc(21px * var(--fs, 1)); line-height: 1.3; color: var(--${gold ? 'gi' : 'grf'})` }, v ? t.num(v) : '–'), h('div', { style: 'font-size: calc(12.5px * var(--fs, 1))' }, text));
    return h('div', null,
      h('div', { class: day === n ? '' : 'tplay', style: 'display: grid; place-items: center; margin: 4px 0 12px' }, h(Tree, { n: day, mark: day === n ? t.mark : on ? 'new' : '', size: 'min(330px, 42vh)' })),
      h('div', { style: 'display: flex; gap: 8px' }, tile(has.leaves, t.leaves), tile(has.twigs, t.twigs), tile(has.flowers, t.flowers, true)),
      n > 1 && h('div', { style: 'display: flex; align-items: center; gap: 12px; margin-top: 16px' },
        h('button', { type: 'button', onClick: this.toggle, 'aria-label': on ? t.stop : t.play, style: 'width: 48px; height: 48px; flex: none; padding: 0; border: 0; border-radius: 50%; background: var(--acc); color: var(--acct); display: grid; place-items: center' },
          h('svg', { class: 'chv', width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: on ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : t.rtl ? 'M17 5v14L6 12z' : 'M7 5v14l11-7z', fill: 'currentColor' }))),
        h('div', { style: 'flex: 1; min-width: 0' },
          h('div', { style: 'font-weight: 600; font-size: calc(14px * var(--fs, 1))' }, t.play),
          h('input', { class: 'trng', type: 'range', min: 1, max: n, value: day, 'data-wheel': '', 'aria-label': t.play, 'aria-valuetext': t.day(day), style: `--p: ${f1((day - 1) / (n - 1) * 100)}%`,
            onInput: (e) => { cancelAnimationFrame(this.raf); this.setState({ on: false, day: +e.target.value }); } }),
          h('div', { style: 'display: flex; justify-content: space-between; font-size: calc(12px * var(--fs, 1)); color: var(--mut)' }, h('span', null, t.day(1)), h('span', null, t.day(day))))));
  }
}
