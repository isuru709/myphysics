import test from 'node:test';
import assert from 'node:assert/strict';
import {dateKey,todayLK,deadlines,stateFor,postData,dueLabel,findStudent,feedback,linkFor} from '../public/js/services/learning.js';

test('Sri Lanka midnight and inclusive due date',()=>{
  const before=todayLK(new Date('2026-12-17T18:29:59Z'));
  const after=todayLK(new Date('2026-12-17T18:30:00Z'));
  assert.equal(before,'2026-12-17');
  assert.equal(after,'2026-12-18');
  assert.equal(stateFor({dueDate:before},before),'Pending');
  assert.equal(dueLabel(before,before),'Due today');
  assert.equal(stateFor({dueDate:before},after),'Overdue');
  assert.equal(stateFor({dueDate:before,completion:{completed:true}},after),'Completed');
});
test('dates support timestamps, missing deadlines and leap years',()=>{
  assert.equal(dateKey({toDate:()=>new Date('2028-02-28T20:00:00Z')}),'2028-02-29');
  assert.equal(dateKey('2027-02-29'),'');
  assert.equal(dueLabel(null),'No deadline');
});
test('upcoming dashboard sorts deadlines, skips past and undated',()=>{
  const rows=[null,'2026-12-21','2026-12-14','2026-12-17'].map(dueDate=>({dueDate}));
  assert.deepEqual(deadlines(rows,'2026-12-17'),[rows[3],rows[1]]);
});
test('material requires notes or a safe resource',()=>{
  const input={title:'  Waves  ',month:' January ',description:'',url:''};
  assert.throws(()=>postData(false,input));
  const data=postData(false,{...input,description:'x < y'});
  assert.equal(data.name,'Waves');
  assert.equal(data.month,'January');
  assert.equal(data.description,'x < y');
  assert.equal(postData(false,{...input,url:'https://example.org'}).url,'https://example.org/');
});
test('unsafe resources and credentials rejected',()=>{
  for(const url of ['javascript:alert(1)','data:text/html,test','https://user:password@example.org/','http://example.org','//example.org','https://example.org/q"']){
    assert.equal(linkFor(url),'');
    assert.throws(()=>postData(true,{url,title:'A',description:''}));
  }
});
test('homework validates date and content limits',()=>{
  const values={title:'Solve',description:'',url:''};
  assert.equal(postData(true,values).dueDate,null);
  assert.throws(()=>postData(true,{...values,date:'2026-04-31'}));
  assert.throws(()=>postData(true,{...values,title:' '}));
  assert.throws(()=>postData(true,{...values,description:'x'.repeat(4001)}));
});
test('review keeps leading zeros and rejects duplicate indices',()=>{
  const s={registrationNo:'00123'};
  assert.equal(findStudent([s],' 00123 '),s);
  assert.throws(()=>findStudent([s],'123'));
  assert.throws(()=>findStudent([s,s],'00123'),/Duplicate/);
});
test('unchecking completion clears rating, preserves feedback',()=>{
  assert.deepEqual(feedback(false,4,' revise '),{completed:false,rating:0,feedback:'revise'});
  assert.equal(feedback(true,5,'').rating,5);
  assert.throws(()=>feedback(true,6,''));
  assert.throws(()=>feedback(true,1.5,''));
  assert.throws(()=>feedback(true,5,'x'.repeat(501)));
});
