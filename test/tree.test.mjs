import assert from 'node:assert/strict';
import test from 'node:test';
import { grownDays, keptDays, parseBackup } from '../src/base.js';
import { FULL, treeParts, treePicture } from '../src/tree.js';

const shapes = (n, mark) => treePicture(n, mark).body;
test('every logged day changes the tree, through the second year too', () => {
  for (let n = 1; n <= 2 * FULL + 30; n++) assert.notEqual(shapes(n, 'new'), shapes(n - 1, 'new'), 'day ' + n);
});
test('the picture is the same each time, has no broken numbers, and stays small', () => {
  for (const n of [0, 1, 7, 8, 30, 70, 71, 200, 363, 364, 365, 500, 728, 1500]) for (const mark of ['', 'new', 'bud']) {
    const b = shapes(n, mark);
    assert.equal(b, shapes(n, mark)); assert.doesNotMatch(b, /NaN|undefined|Infinity/); assert.ok(b.length < 25e4, n + ': ' + b.length);
  }
});
test('a leaf for each day, a twig for each week, a flower for each 30 days', () => {
  const leaves = (n) => (shapes(n).match(/M[^M]*C[^M]*C[^M]*z/g) || []).length;
  for (const n of [1, 6, 7, 8, 29, 100, 358, FULL]) assert.equal(leaves(n), n);
  assert.deepEqual([treeParts(0), treeParts(358), treeParts(400)], [{ leaves: 0, twigs: 0, flowers: 0 }, { leaves: 358, twigs: 51, flowers: 11 }, { leaves: 364, twigs: 51, flowers: 48 }]);
});
test('deleting a habit keeps its days in the tree, also through a backup file', () => {
  const done = { '2026-12-01:a': true, '2026-12-02:b': true, '2026-12-03:b': false, '2026-12-01:b': true }, habits = [{ id: 'a', name: 'المشي' }];
  const kept = keptDays(habits, done, { '2026-11-30': true });
  assert.deepEqual(kept, { '2026-11-30': true, '2026-12-02': true });
  const back = parseBackup(JSON.stringify({ format: 'habits-backup', habits, done, grown: { ...kept, junk: true, '2026-11-29': 1 } }), '2026-12-24');
  assert.deepEqual(Object.keys(grownDays(back.done, back.grown)).sort(), ['2026-11-30', '2026-12-01', '2026-12-02']);
});
