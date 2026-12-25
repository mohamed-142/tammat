import assert from 'node:assert/strict';
import test from 'node:test';
import { localName, PACK_NAMES } from '../src/names.js';

const h = (id, name) => ({ id, name });
test('ready-made habits follow the language, both ways', () => {
  assert.equal(localName(h('life0x1798000000000', 'Drink water'), 'ar'), 'شرب الماء');
  assert.equal(localName(h('q1798000000000', 'الوتر'), 'en'), 'Witr');
  assert.equal(localName(h('fd3_1798000000000', 'Walk 20 minutes'), 'ar'), 'مشي ٢٠ دقيقة');
  assert.equal(localName(h('life1x1798000000000m', 'Walk 20 minutes'), 'ar'), 'المشي ٢٠ دقيقة');
  assert.equal(localName(h('fard3x1798000000000', 'الوتر'), 'ar'), 'صلاة الوتر');
  PACK_NAMES.forEach(([a, e]) => { assert.equal(localName(h('q1', a), 'en'), e); assert.equal(localName(h('q1', e), 'ar'), a); assert.equal(localName(h('q1', a), 'ar'), a); });
});
test('what a person wrote stays', () => {
  assert.equal(localName(h('n1798000000000', 'Drink water'), 'ar'), 'Drink water');
  assert.equal(localName(h('life0x1798000000000', 'Drink more water'), 'ar'), 'Drink more water');
  assert.equal(localName(h('old-site-3', 'Witr'), 'ar'), 'Witr');
  assert.equal(localName(h('n1798000000000', 'New habit'), 'ar'), 'عادة جديدة');
});
