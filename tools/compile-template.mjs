// Turns src/app.html into a render function. The template language is small:
//   {{name}} or {{a.b}}                       a value (text or attribute)
//   <sc-if value="{{x}}">…</sc-if>            shown when x is truthy
//   <sc-for list="{{xs}}" as="x">…</sc-for>   repeated for each item
//   (names starting with $ are the compiler's own, so loop names never clash)
//   <sc-tree>, <sc-tree-show>               the parts drawn by src/tree.js and src/tree-show.js
//   onClick="{{f}}"                           an event handler
const VOID = new Set(['input', 'br', 'img', 'meta', 'link', 'hr']);
const PARTS = { 'sc-tree': '$Tree', 'sc-tree-show': '$TreeShow' }, FROM = { $Tree: 'tree', $TreeShow: 'tree-show' };
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', '#39': "'" };
const decode = (s) => s.replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (_, e) => ENT[e]);

function parse(src) {
  const root = { kids: [] }, stack = [root];
  const re = /<!--[\s\S]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s=>\/]+(?:\s*=\s*"[^"]*")?)*)\s*(\/?)>/g;
  let pos = 0, m;
  const text = (t) => { if (t) stack[stack.length - 1].kids.push({ text: t }); };
  while ((m = re.exec(src))) {
    text(src.slice(pos, m.index)); pos = re.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) {
      const top = stack.pop();
      if (top.tag !== m[1]) throw new Error(`Line ${src.slice(0, m.index).split('\n').length}: </${m[1]}> closes <${top.tag}>`);
      continue;
    }
    const attrs = [...m[3].matchAll(/([^\s=]+)(?:\s*=\s*"([^"]*)")?/g)].map((a) => [a[1], a[2] === undefined ? null : a[2]]);
    const n = { tag: m[2], attrs, kids: [] };
    stack[stack.length - 1].kids.push(n);
    if (!m[4] && !VOID.has(m[2])) stack.push(n);
  }
  text(src.slice(pos));
  if (stack.length !== 1) throw new Error(`<${stack[stack.length - 1].tag}> is never closed`);
  return root;
}

export function compile(src) {
  const used = new Set(), parts = new Set();
  const expr = (p, scope) => {
    p = p.trim();
    if (p === 'true' || p === 'false') return p;
    if (!/^[A-Za-z_]\w*(\.\w+)*$/.test(p)) throw new Error('Not a value: ' + p);
    const path = p.split('.');
    if (!scope.includes(path[0])) { used.add(path[0]); path.unshift('$v'); }
    return path.map((x, i) => (i ? (i > 1 ? '?.' : '.') + x : x)).join('');
  };
  const mixed = (t, scope) => {
    const whole = /^\{\{([^}]+)\}\}$/.exec(t);
    if (whole) return expr(whole[1], scope);
    const out = t.split(/(\{\{[^}]+\}\})/).filter(Boolean).map((x) => (x.startsWith('{{') ? '$s(' + expr(x.slice(2, -2), scope) + ')' : JSON.stringify(decode(x))));
    return out[0].startsWith('"') ? out.join('+') : ['""', ...out].join('+');
  };
  const attr = (n, name) => { const a = n.attrs.find((x) => x[0] === name); if (!a) throw new Error(`<${n.tag}> needs ${name}`); return a[1]; };
  const kids = (n, scope) => n.kids.flatMap((k) => {
    if (k.text !== undefined) {
      if (!k.text.trim()) return k.text.includes('\n') ? [] : ['" "'];
      return k.text.replace(/[ \t\r\n]+/g, ' ').split(/(\{\{[^}]+\}\})/).filter(Boolean).map((x) => (x.startsWith('{{') ? '$s(' + expr(x.slice(2, -2), scope) + ')' : JSON.stringify(decode(x))));
    }
    return [node(k, scope)];
  });
  const node = (n, scope) => {
    if (n.tag === 'sc-if') { const c = kids(n, scope); return `(${mixed(attr(n, 'value'), scope)}?${c.length === 1 ? c[0] : '$h($F,null,' + c.join(',') + ')'}:null)`; }
    if (n.tag === 'sc-for') { const as = attr(n, 'as'), c = kids(n, scope.concat(as)); return `(${mixed(attr(n, 'list'), scope)}||[]).map((${as})=>${c.length === 1 ? c[0] : '$h($F,null,' + c.join(',') + ')'})`; }
    const typing = n.tag === 'input' && !n.attrs.some((a) => a[0] === 'type' && a[1] === 'file');
    const at = new Map();
    n.attrs.forEach(([k, val]) => {
      if (/^on[A-Z]/.test(k)) { if (k === 'onChange' && typing) k = 'onInput'; if (!/^\{\{[^}]+\}\}$/.test(val)) throw new Error(k + ' needs a handler'); }
      at.set(k, val === null ? 'true' : mixed(val, scope));
    });
    const props = at.size ? '{' + [...at].map(([k, x]) => JSON.stringify(k) + ':' + x).join(',') + '}' : 'null';
    if (PARTS[n.tag]) parts.add(PARTS[n.tag]);
    return `$h(${[PARTS[n.tag] || JSON.stringify(n.tag), props, ...kids(n, scope)].join(',')})`;
  };
  const body = kids(parse(src), []);
  if (body.length !== 1) throw new Error('The template needs one root element');
  return { code: `import { h as $h, Fragment as $F } from 'preact';\n${[...parts].map((x) => `import { ${x.slice(1)} as ${x} } from '../src/${FROM[x]}.js';\n`).join('')}const $s = (x) => (x == null ? '' : String(x));\nexport const render = ($v) => ${body[0]};\n`, used };
}
