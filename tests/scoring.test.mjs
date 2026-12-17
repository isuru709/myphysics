import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateScore,scoringVersion,scoreText} from '../public/js/services/scoring.js';
import {myResult} from '../public/js/services/results.js';

const fields=(names,max)=>Object.fromEntries(names.split(' ').map(k=>[k,{max}]));
const mcq={count:50,choices:5,fields:fields('mcq_marks',50)};
const se={fields:fields('Q1 Q2 Q3 Q4',100)};
const essay={fields:fields('Q5 Q6 Q7 Q8 Q9_A Q9_B Q10_A Q10_B',150),selectionCount:4,mode:'either'};
const parts={mcq,se,essay};
const scored=mark=>({status:'scored',mark});
const row=(a,b,c)=>({
  mcq:{mcq_marks:scored(a)},
  se:Object.fromEntries(Object.keys(se.fields).map(k=>[k,scored(b)])),
  essay:{Q5:scored(c),Q6:scored(c),Q9_A:scored(c),Q10_B:scored(c)}
});
test('full paper uses 50 MCQ, 20 structured and 30 essay points',()=>{
  for (const [a,b,c,expected] of [[50,100,150,100],[0,0,0,0],[50,0,0,50],
      [0,100,150,50],[0,100,0,20],[0,0,150,30],[40,80,120,80]]) {
    const result=calculateScore(parts,row(a,b,c));
    assert.equal(result.raw.written.max,1000);
    assert.equal(result.score,expected);
  }
});
test('all 41 legal choices of four essay groups and alternatives give full credit',()=>{
  let count=0;
  const keys=Object.keys(essay.fields);
  for(let mask=0;mask<256;mask++){
    const selected=keys.filter((k,i)=>mask & (1<<i));
    if(selected.length!==4) continue;
    const data=row(50,100,150);
    data.essay=Object.fromEntries(selected.map(k=>[k,scored(150)]));
    const valid=new Set(selected.map(k=>k.split('_')[0])).size===4;
    assert.equal(calculateScore(parts,data).score,valid?100:null);
    if(valid) count++;
  }
  assert.equal(count,41);
});
test('20/30 and 100/150 scales agree',()=>{
  const small=structuredClone(parts);
  for(const id of ['se','essay']) for(const field of Object.values(small[id].fields)) field.max/=5;
  assert.equal(calculateScore(parts,row(39,75,115)).score,calculateScore(small,row(39,15,23)).score);
});
test('only the final percentage is rounded',()=>{
  const data=row(39,75,115);
  data.essay.Q5= scored(116);
  assert.equal(scoreText(calculateScore(parts,data)),'77.05%');
});
test('absent or incomplete papers have no numeric total',()=>{
  const data=row(50,100,150);
  delete data.se.Q3;
  assert.equal(calculateScore(parts,data).score,null);
  for(const k of Object.keys(se.fields))data.se[k]={status:'absent',mark:null};
  assert.equal(calculateScore(parts,data).state,'Absent');
  assert.equal(calculateScore(parts,data).score,null);
});
test('a custom MCQ maximum still contributes exactly half',()=>{
  const custom={...mcq,count:25,fields:fields('mcq_marks',25)};
  assert.equal(calculateScore({...parts,mcq:custom},row(20,100,150)).score,90);
});
test('standalone paper scales to 100',()=>{
  assert.equal(calculateScore({mcq},row(35,0,0)).score,70);
  assert.equal(calculateScore({se,essay},row(0,80,120)).score,80);
});
test('custom paired subparts count once and use their combined maxima',()=>{
  const config=structuredClone(parts);
  config.essay.mode='both';
  for(const key of ['Q9_A','Q9_B','Q10_A','Q10_B']) config.essay.fields[key].max=75;
  const data=row(50,100,150);
  for(const key of ['Q9_A','Q9_B','Q10_A','Q10_B']) data.essay[key]=scored(75);
  assert.equal(calculateScore(config,data).score,100);
  assert.equal(calculateScore(config,data).raw.written.max,1000);
});
test('student view uses the same formula and leaves earlier papers alone',async()=>{
  const data=row(40,80,120);
  const ref={collection(){return this},doc(id){return {...this,part:this.part||id}},
    async get(){return {exists:true,data:()=>({fields:data[this.part]})}}};
  const exam={parts,engine:3,ref};
  assert.equal((await myResult(exam,'s')).score,null);
  const result=await myResult({...exam,scoringVersion},'s');
  assert.equal(result.score,80);
  assert.match(result.detail,/800\/1000/);
  assert.match(result.detail,/Q10_B 120/);
});
