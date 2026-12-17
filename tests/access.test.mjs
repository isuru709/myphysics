import {test} from 'node:test';
import assert from 'node:assert/strict';
import { allowedYears, publicRosterEntry, secureURL, checkStudent } from '../public/js/services/access.js';
const sample={role:'student',status:'approved',fullName:'Sample',registrationNo:'00123',alYear:'2027',email:'sample@example.invalid',guardianContact:'000',nic:'private'};
test('unassigned staff get no year and admins get all years',()=>{
  const years=['2027','2028'];
  assert.deepEqual(allowedYears({role:'admin'},years),years);
  for(const role of ['instructor','sub-teacher']) {
    assert.deepEqual(allowedYears({role},years),[]);
    assert.deepEqual(allowedYears({role,assignedBatches:['2027']},years),['2027']);
  }
});
test('only active students appear and the roster omits private details',()=>{
  assert.deepEqual(publicRosterEntry(sample),{fullName:'Sample',registrationNo:'00123'});
  for (const change of [{role:'admin'},{banned:true},{status:'pending'},{status:'rejected'}])
    assert.equal(publicRosterEntry({...sample,...change}),null);
});
test('registration validation retains leading zeros and Unicode',()=>{
  assert.doesNotThrow(()=>checkStudent({...sample,fullName:'සිසුවා'},true));
  for(const change of [{registrationNo:'=bad'},{registrationNo:''},{alYear:'27'},{fullName:' '},{fullName:5},{school:'<i>'},{guardianContact:12}])
    assert.throws(()=>checkStudent({...sample,...change},true));
});
test('lesson and flyer links use HTTPS without credentials or invalid delimiters',()=>{
  const valid='https://example.org/test.mp4?lang=en&n=3';
  assert.equal(secureURL(valid),valid);
  for(const url of [null,'','/file','http://example.org','data:text/plain,test','https://user@example.org','https://example.org/"']) assert.equal(secureURL(url),'');
});
