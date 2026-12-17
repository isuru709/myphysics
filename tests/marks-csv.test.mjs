import test from 'node:test';
import assert from 'node:assert/strict';
import { headersFor, templateRows, encodeCsv, parseCsv } from '../public/js/services/marks-csv.js';

const roster = ['00123', 'A,"B"', 'සිංහල'].map(registrationNo => ({ registrationNo }));
test('template preserves text IDs, quotes, commas, unicode and blank cells', () => {
  const rows = templateRows(headersFor('mcq', { mcq_marks: {} }), roster);
  assert.deepEqual(rows[0], ['index_number', 'mcq_marks']);
  assert.deepEqual(parseCsv(encodeCsv(rows)), rows);
});
test('configured questions in paper order', () => {
  assert.deepEqual(headersFor('se', { Q4: {}, Q2: {} }), ['index_number','Q2','Q4']);
  assert.deepEqual(headersFor('essay', { Q10_A: {}, Q9_B: {}, Q5: {} }), ['index_number','Q5','Q9_B','Q10_A']);
  assert.throws(() => headersFor('se', {}));
});
test('reject duplicate, missing and formula-like identifiers', () => {
  for (const registrationNo of [' 00123 ', '', '=1', '@x', null])
    assert.throws(() => templateRows(['index_number'], [...roster, { registrationNo }]));
});
test('handle newlines, zero, absent, BOM and malformed CSV', () => {
  assert.deepEqual(parseCsv('\uFEFF"a\nb",0,AB\r\n00123,,'), [['a\nb','0','AB'],['00123','','']]);
  for (const invalid of ['"abc','"x"1','a"b']) assert.throws(() => parseCsv(invalid));
});
