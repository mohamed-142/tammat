import assert from 'node:assert/strict';
import test from 'node:test';
import { numText } from '../src/base.js';

test('numbers read exactly as the phone itself writes them', () => {
  for (const [lang, tag] of [['ar', 'ar-EG'], ['en', 'en-US']]) {
    const same = (v) => assert.equal(numText(v, lang), Number(v).toLocaleString(tag, { useGrouping: false }), lang + ' ' + v);
    for (let n = 0; n <= 10000; n++) same(n);
    [123456789, -1, -30, 1.5, 33.333, 1e21, NaN, Infinity, '12', '', null, undefined].forEach(same);
  }
  assert.equal(numText(2026, 'ar'), '٢٠٢٦');
});
