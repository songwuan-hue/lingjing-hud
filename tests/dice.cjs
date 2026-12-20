// Cross-check all 343 legal partial triples against the synthesized logic.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const analyze = vm.runInNewContext(read('src/math.js') + '\nanalyze');
const lines = read('rtl/counts.csv').trim().split(/\r?\n/).slice(1);
assert.equal(lines.length,343);
const seen = new Set();
for (const row of lines) {
  const fields = row.split(',').map(Number);
  const input = fields.slice(0,3);
  seen.add(input.join(','));
  const {total,small,big,triple,hist} = analyze(input);
  assert.deepEqual([total,small,big,triple,...hist.slice(3)],fields.slice(3));
}
assert.equal(seen.size,343);
for(const invalid of [[0,1,7],[null,2,3],[1.5,2,1],[],[1,2]]) {
  assert.throws(()=>analyze(invalid));
}
console.log('Web dice vs. RTL: all 343 inputs match.');
