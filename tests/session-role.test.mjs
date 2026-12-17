import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessionRole } from '../public/js/services/session-role.js';

test('existing approved admin with no banned field', () => {
  assert.equal(sessionRole({role:'admin', status:'approved'}, false), 'admin');
});
test('pending students stay pending', () => {
  assert.equal(sessionRole({role:'student', status:'pending'}, true), 'pending');
});
test('approved students need verified email', () => {
  const student = {role:'student',status:'approved'};
  assert.equal(sessionRole(student, false), 'unverified');
  assert.equal(sessionRole(student, true), 'student');
});
test('blocked accounts cannot sign in', () => {
  for (const role of ['admin','instructor','sub-teacher','student']) {
    assert.throws(() => sessionRole({role, status:'approved', banned:true},true));
    assert.throws(() => sessionRole({role, status:'rejected'},true));
  }
});
test('only recognized approved staff roles are accepted', () => {
  for (const role of ['instructor','sub-teacher']) {
    assert.equal(sessionRole({role, status:'approved'},false),role);
    assert.throws(() => sessionRole({role, status:'pending'},true));
  }
  assert.throws(() => sessionRole({role:'unknown', status:'approved'},true));
});
