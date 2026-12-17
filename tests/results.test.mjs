import { test } from 'node:test';
import assert from 'node:assert/strict';
import { published, canImport, display, myResult, aliasFor, rankingRows, standings } from '../public/js/services/results.js';

test('published results query includes the visibility constraint', () => {
  assert.deepEqual(published({collection:name=>({where:(...args)=>[name,...args]})}),['tests','locked','==',true]);
});
test('only an authorized teacher can edit hidden multipart exams', () => {
  const test = {locked:false,parts:{mcq:{}}};
  assert.equal(canImport('instructor',true,test),true);
  for (const [role,permission,exam] of [['student',true,test],['instructor',false,test],
      ['instructor',true,{...test,locked:true}],['sub-teacher',true,{locked:false}]]) {
    assert.equal(canImport(role,permission,exam),false);
  }
});
test('aliases omit identity, exclude blocked and cross-batch profiles, preserve zero',async()=>{
  const base={role:'student',status:'approved',alYear:'2027',uid:'alice',fullName:'Private',email:'private@example.invalid',district:'Matara',stream:'Biology'};
  const students=[base,{...base,uid:'b',banned:true},{...base,uid:'c',alYear:'2028'},{...base,uid:'d',status:'pending'}];
  const rows=await rankingRows('2027',students,students.map(s=>({id:s.uid,data:()=>({marks:0})})));
  assert.deepEqual(rows,[{alias:await aliasFor('2027','alice'),score:0,district:'Matara',stream:'Biology'}]);
  assert.notEqual(rows[0].alias,await aliasFor('2028','alice'));
});
test('joint positions, cumulative averages, district and stream filters',()=>{
  const entry=(id,score,district='Matara')=>({alias:id.repeat(24),score,district,stream:'Biology'});
  const scores=[[entry('a',60),entry('b',70),entry('c',20,'Other')],[entry('a',80)]];
  assert.deepEqual(standings(scores).map(s=>s.rank),[1,1,3]);
  assert.equal(standings(scores,'Matara','Biology').length,2);
  assert.equal(standings(scores,'','Mathematics').length,0);
});
test('read only own marks, preserve zero, absent and pending, avoid guessing totals',async()=>{
  const calls=[];
  const ref={collection(key){calls.push(key);return this},doc(key){calls.push(key);return this},
    async get(){return {exists:true,data:()=>({marks:0,fields:{Q1:{status:'scored',mark:0},Q2:{status:'absent'}}})}}};
  assert.deepEqual(await myResult({ref},'alice'),{score:0,detail:''});
  assert.deepEqual(await myResult({ref,parts:{se:{fields:{Q1:{},Q2:{},Q3:{}}}}},'alice'),
    {score:null,detail:'Q1 0 · Q2 AB · Q3 —'});
  assert.deepEqual(calls,['marks','alice','parts','se','marks','alice']);
  assert.equal(display('<b>'), '&lt;b&gt;');
});
