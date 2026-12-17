import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewList,sections,supportsSection,monthKey,csvSafe,reportRows} from '../public/js/services/analytics.js';
import {scoringVersion,calculateScore} from '../public/js/services/scoring.js';
import {gradeSheet} from '../public/js/services/physics.js';
import {aliasFor} from '../public/js/services/results.js';
import {adminRows,weightedRows} from '../public/js/services/rankings.js';

const mcq={count:3,choices:5,fields:{mcq_marks:{max:50}}};
const parts={mcq,se:{fields:{Q1:{max:100}}},essay:{selectionCount:1,mode:'either',fields:{Q9_A:{max:150},Q9_B:{max:150}}}};
const exam={engine:3,scoringVersion,parts};
const cell=mark=>({status:'scored',mark});
const fields={mcq:{mcq_marks:cell(45)},se:{Q1:cell(50)},essay:{Q9_B:cell(120)}};
test('written scores combine raw selected maxima before weighting',()=>{
  const r=calculateScore(parts,fields);
  assert.equal(r.score,79);
  assert.deepEqual(sections(r),{mcq:90,se:50,essay:80,written:68});
  assert.deepEqual(sections(calculateScore(parts,{...fields,essay:{}})),{});
  assert.equal(supportsSection(exam,'written'),true);
  assert.equal(supportsSection({...exam,parts:{mcq}},'written'),false);
  assert.equal(supportsSection({},'mcq'),false);
});
test('private section percentages never enter a published row',async()=>{
  const students=[{uid:'u',alYear:'2027',role:'student',status:'approved'}];
  const records=Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,new Map([['u',{fields:f}]])]));
  const ref={collection(){return this},doc(id){return {...this,id}},async get(){return {docs:[{id:'u',data:()=>records[this.id].get('u')}]}}};
  const aliases=new Map([[await aliasFor('2027','u'),'u']]);
  const admin=await adminRows({...exam,ref},'2027',students,aliases);
  assert.equal(admin[0].sections.written,68);
  const published=await weightedRows(exam,records,'2027',students);
  assert.equal(published[0].score,79);
  assert.equal('sections' in published[0],false);
});
test('MCQ preview excludes absent and empty sheets, counts blanks, preserves total',()=>{
  let stats;
  const rows=gradeSheet([['index_number','MCQ1','MCQ2','MCQ3'],['1','1','-','3'],['2','AB','',''],['3','','',''],['4','2','2','']],mcq,'1 2 3',s=>stats=s);
  assert.deepEqual(stats.map(s=>[s.total,s.correct,s.blank]),[[2,1,0],[2,1,1],[2,1,1]]);
  assert.deepEqual(rows[1],['1',33.3333]);
  assert.equal(JSON.stringify(stats).includes('index_number'),false);
});
test('month boundary uses Sri Lanka time and undated exams stay ungrouped',()=>{
  assert.equal(monthKey({createdAt:{toMillis:()=>Date.parse('2026-12-31T18:30:00Z')}}),'2027-01');
  assert.equal(monthKey({}),'');
});
test('follow-up needs three consecutive completed scores strictly below 40',()=>{
  const list=[[0,30],[20,29,40],[88,39,0,35],[10,10,80]].map(a=>({history:a.map(score=>({score}))}));
  assert.deepEqual(reviewList(list),[list[2]]);
});
test('CSV protects formula-like cells, workbook keeps text indices',()=>{
  assert.equal(csvSafe('  =2+2'),"'  =2+2");
  assert.equal(csvSafe(-5),-5);
  assert.equal(csvSafe('@text'),"'@text");
  const rows=reportRows([{uid:'abc',rank:1,count:1,avgMarks:0}],new Map([['abc',{registrationNo:'001',fullName:'Sample'}]]),'avgMarks','Average');
  assert.equal(rows[1][1],'001');
  assert.equal(rows[1][6],0);
  assert(!rows[1].includes('abc'));
});
