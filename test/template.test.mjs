import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from '../tools/compile-template.mjs';

test('values, conditions, loops and handlers', () => {
  const { code, used } = compile('<div class="a {{b}}"><sc-if value="{{on}}">x &amp; {{t}}</sc-if><sc-for list="{{xs}}" as="s"><input value="{{s.v}}" onChange="{{s.f}}"></sc-for></div>');
  assert.match(code, /"onInput":s\.f/); assert.match(code, /"x & "/);
  assert.deepEqual([...used].sort(), ['b', 'on', 't', 'xs']);
});
test('a tag that is not closed stops the build', () => assert.throws(() => compile('<div><span></div>'), /closes/));
