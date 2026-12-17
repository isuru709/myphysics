import test from 'node:test';
import assert from 'node:assert/strict';
import {scoringVersion} from '../public/js/services/scoring.js';
import {standings,aliasFor} from '../public/js/services/results.js';
import {weightedRows,percentRows,sharedRows,matchesGroup,summary,rankable} from '../public/js/services/rankings.js';
import {publishPhysics} from '../public/js/services/publish.js';

const person = {uid:'a',fullName:'Private',role:'student',status:'approved',alYear:'2027',stream:'Biology',district:'Matara'};
const paper = {engine:3,scoringVersion,typeId:'custom',locked:false,parts:{
  mcq:{count:50,choices:5,fields:{mcq_marks:{max:50}}},
  se:{fields:{Q1:{max:100}}},
  essay:{selectionCount:1,mode:'either',fields:{Q9_A:{max:150},Q9_B:{max:150}}}
}};
const records = {mcq:new Map(), se:new Map(), essay:new Map()};
const field = mark=>({status:'scored',mark});
for(const uid of ['a','b','c','d','e']) {
  records.mcq.set(uid,{fields:{mcq_marks:field(uid==='b'?0:40)}});
  records.se.set(uid,{fields:{Q1:field(uid==='b'?0:80)}});
  if(uid!=='c') records.essay.set(uid,{fields:{Q9_B:field(uid==='b'?0:120)}});
}
records.se.set('d',{fields:{Q1:{status:'absent',mark:null}}});
test('weighted board excludes absent, incomplete and banned students and preserves zero',async()=>{
  const users=['a','b','c','d','e'].map(uid=>({...person,uid,banned:uid==='e'}));
  const rows=await weightedRows(paper,records,'2027',users);
  assert.deepEqual(rows.map(r=>r.score),[80,0]);
  assert.deepEqual(Object.keys(rows[0]).sort(),['alias','district','score','stream']);
  assert.equal(rows[0].alias,await aliasFor('2027','a'));
  assert.notEqual(rows[0].alias,await aliasFor('2028','a'));
});
test('legacy and weighted results share a percentage scale',()=>{
  const rows=[{alias:'a'.repeat(24),score:45}];
  const a=percentRows({maxMarks:50},rows);
  assert.equal(a[0].score,90);
  assert.equal(standings([a,percentRows(paper,rows)])[0].avgMarks,67.5);
  assert.deepEqual(percentRows({totalMarks:40},rows),[]);
});
test('ties, repeated rows, rounding, and exam counts',()=>{
  const row=(k,score)=>({alias:k.repeat(24),score});
  const ranked=standings([[row('a',81.01),row('a',0),row('b',81.01),row('c',20)],[row('a',81)]]);
  assert.deepEqual(ranked.map(s=>[s.rank,s.count,s.avgMarks]),[[1,2,81.01],[1,1,81.01],[3,1,20]]);
});
test('custom categories and earlier multipart papers',()=>{
  assert.equal(matchesGroup(paper,'type:custom'),true);
  assert.equal(matchesGroup(paper,'full'),true);
  assert.equal(rankable({...paper,scoringVersion:null}),false);
  assert.equal(rankable({category:'main'}),true);
});
test('summary ignores missing marks, keeps zero, and handles both medians',()=>{
  assert.deepEqual(summary([null,0,80,100]),{count:3,mean:60,median:80,best:100});
  assert.equal(summary([0,40,60,99]).median,50);
  assert.equal(summary([null]),null);
});
test('no shared reads for hidden or opted-out exams',async()=>{
  assert.deepEqual(await sharedRows(paper),[]);
  assert.deepEqual(await sharedRows({...paper,locked:true,ranksShared:false}),[]);
});
function scenario() {
  const exam=structuredClone(paper);
  const changes=[];
  const ref={collection(n){return {...this,n}},doc(id){return {...this,id:id||'nonce'}},
    get:async function(){return {docs:[{id:'a',data:()=>records[this.id].get('a')}]}}};
  const db={collection(){return this},where(){return this},get:async()=>({docs:[{id:'a',data:()=>person}]}),
    runTransaction:fn=>fn({get:async()=>({data:()=>exam}),update:(_,value)=>Object.assign(exam,value),
      set:(r,v)=>changes.push([r.id,v.rows]),delete:r=>changes.push([r.id,null])})};
  return {db,ref,exam,changes};
}
test('sharing is optional and publication writes a pseudonymous board',async()=>{
  const {db,ref,exam,changes}=scenario();
  await publishPhysics(db,ref,'2027');
  assert.equal(exam.locked,true);
  assert.equal(exam.ranksShared,true);
  assert.equal(changes[0][0],'published');
  assert.equal(changes[0][1][0].score,80);
  assert.ok(!JSON.stringify(changes).includes(person.fullName));
});
test('publication removes any old board by default',async()=>{
  const {db,ref,exam,changes}=scenario();
  await publishPhysics(db,ref);
  assert.equal(exam.ranksShared,false);
  assert.deepEqual(changes,[['published',null]]);
});
test('failed roster read releases review without publishing',async()=>{
  const {db,ref,exam,changes}=scenario();
  db.get=async()=>{throw Error('offline')};
  await assert.rejects(publishPhysics(db,ref,'2027'),/offline/);
  assert.equal(exam.locked,false);
  assert.equal(exam.reviewToken,null);
  assert.deepEqual(changes,[]);
});
