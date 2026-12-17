import test from 'node:test';
import assert from 'node:assert/strict';
import {combine, validatePlan, validatePart, answerHeaders, gradeSheet, validateResults} from '../public/js/services/physics.js';
import {publishPhysics} from '../public/js/services/publish.js';
const fields = names => Object.fromEntries(names.split(' ').map(k=>[k,{max:25}]));
const mcq = {count:50,choices:5,fields:{mcq_marks:{max:50}}};
const se = {fields:fields('Q1 Q2 Q3 Q4')};
const essay = {fields:fields('Q5 Q6 Q7 Q8 Q9_A Q9_B Q10_A Q10_B'),selectionCount:4,mode:'either'};
const scores = names => Object.fromEntries(names.split(' ').map(k=>[k,{status:'scored',mark:0}]));
const check = (names,mode='either',final=true)=>validatePart('essay',{...essay,mode},scores(names),final);
test('A/L plan and shorter papers',()=>{
  validatePlan({mcq,se,essay});
  validatePlan({mcq:{...mcq,count:15,choices:3}});
  assert.equal(answerHeaders(mcq).length,51);
  for(const change of [{count:0},{count:2.2},{choices:1},{choices:10}])
    assert.throws(()=>validatePlan({mcq:{...mcq,...change}}));
  for(const change of [{selectionCount:7},{selectionCount:1.1},{fields:fields('Q5 Q6 Q7 Q9_A')}])
    assert.throws(()=>validatePlan({essay:{...essay,...change}}));
});
test('structured draft allows pending, final requires all four including zero',()=>{
  validatePart('se',se,scores('Q1 Q2'));
  assert.throws(()=>validatePart('se',se,scores('Q1 Q2'),true));
  validatePart('se',se,scores('Q1 Q2 Q3 Q4'),true);
});
test('four groups exactly, zero is a choice, A/B alternatives are exclusive',()=>{
  check('Q5 Q6 Q9_B Q10_A');
  check('Q5 Q6 Q7 Q8');
  for (const names of ['Q5 Q6 Q7','Q5 Q6 Q7 Q8 Q9_A','Q5 Q6 Q7 Q9_A Q9_B','Q5 Q6 Q7 Q10_A Q10_B'])
    assert.throws(()=>check(names));
});
test('both mode counts paired questions once',()=>{
  check('Q5 Q6 Q9_A Q9_B Q10_A Q10_B','both');
  check('Q5 Q6 Q7 Q9_A','both',false);
  assert.throws(()=>check('Q5 Q6 Q7 Q9_A','both'));
});
test('blank preserves old score and conflicts are detected after merge',()=>{
  const row = combine(scores('Q5 Q6 Q7 Q9_A'),{Q9_A:{status:'preserve'},...scores('Q9_B')});
  assert.throws(()=>validatePart('essay',essay,row));
  validatePart('essay',essay,combine(row,{Q9_A:{status:'pending',mark:null}}),true);
});
test('AB is a section absence',()=>{
  const ab={status:'absent',mark:null};
  validatePart('se',se,{Q1:ab,Q2:ab,Q3:ab,Q4:ab},true);
  assert.throws(()=>validatePart('se',se,{Q1:ab},true));
  assert.throws(()=>validatePart('se',se,{Q1:ab,...scores('Q2')}));
});
test('answer key marking preserves IDs, distinguishes blank, zero, absence and scales correctly',()=>{
  const part={...mcq,count:4};
  const rows=[answerHeaders(part),['0001',1,'2','',4],['0002','-','','',''],['0003','','','',''],['0004','AB','','','']];
  assert.deepEqual(gradeSheet(rows,part,'1, 2, 3, 4').slice(1),[['0001',37.5],['0002',0],['0003',''],['0004','AB']]);
  assert.throws(()=>gradeSheet(rows,part,'1 2 3'));
  assert.throws(()=>gradeSheet(rows,part,'1 2 3 6'));
  rows[1][1]=6;
  assert.throws(()=>gradeSheet(rows,part,'1 2 3 4'));
});
test('50 answers, five choices and ordered headers',()=>{
  const key=Array(50).fill(5);
  const sheet=[answerHeaders(mcq),['001',...key]];
  assert.equal(gradeSheet(sheet,mcq,key.join(' '))[1][1],50);
  sheet[0].reverse();
  assert.throws(()=>gradeSheet(sheet,mcq,key.join(' ')));
});
test('publication covers the union of saved students',()=>{
  const records={se:new Map(),mcq:new Map()};
  assert.throws(()=>validateResults({se,mcq},records));
  records.se.set('a',{studentId:'008',fields:scores('Q1 Q2 Q3 Q4')});
  assert.throws(()=>validateResults({se,mcq},records),/008/);
  records.mcq.set('a',{studentId:'008',fields:scores('mcq_marks')});
  assert.equal(validateResults({se,mcq},records),1);
});
test('publication releases failed review and retries before publishing',async()=>{
  const exam={engine:3,locked:false,parts:{se}};
  const docs=[];
  const ref={collection(){return this},doc(){return this},id:'token',get:async()=>({docs})};
  const db={runTransaction:fn=>fn({get:async()=>({data:()=>exam}),update:(_,data)=>Object.assign(exam,data),delete(){}})};
  await assert.rejects(publishPhysics(db,ref),/Import results/);
  assert.equal(exam.locked,false);
  assert.equal(exam.reviewToken,null);
  docs.push({id:'a',data:()=>({fields:scores('Q1 Q2 Q3 Q4')})});
  await publishPhysics(db,ref);
  assert.equal(exam.locked,true);
  assert.equal(exam.marksCount,1);
  await assert.rejects(publishPhysics(db,ref));
});
