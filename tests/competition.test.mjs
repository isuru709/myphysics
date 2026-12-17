import test from 'node:test';
import assert from 'node:assert/strict';
import {examCatalog, competition, orderBoard, paperFormat, visibleBoard} from '../public/js/services/competition.js';
import {scoringVersion} from '../public/js/services/scoring.js';
import {sharedRows} from '../public/js/services/rankings.js';

const row=(key,score,stream='Biology')=>({alias:key.repeat(24),score,district:'Matara',stream});
const series=[
  {exam:{id:'one'},rows:[row('a',80),row('b',80),row('c',60),row('d',0),row('a',100)]},
  {exam:{id:'two'},rows:[row('b',70),row('a',90),row('c',100,'Mathematics')]},
  {exam:{id:'three'},rows:[row('a',96),row('b',90),row('d',null),row('c',110)]}
];
const {students,papers}=competition(series);
const by=k=>students.find(s=>s.uid===k.repeat(24));
test('configured empty, inactive, legacy, migrated and orphan exam types',()=>{
  const cat=examCatalog([{id:'id1',name:'Mock Tests'},{id:'empty',name:'Monthly'},{id:'old',name:'Practical',active:false}],[{category:'other_id'}]);
  assert.equal(cat.type({category:'mock'}),'id1');
  assert.equal(cat.type({typeId:'empty',category:'mock'}),'empty');
  assert.equal(cat.labels.get('empty'),'Monthly');
  assert.equal(cat.labels.has('mock'),false);
  assert.match(cat.labels.get('old'),/inactive/);
  assert(cat.labels.has('other_id') && !cat.labels.has('main'));
});
test('exam type does not determine paper structure',()=>{
  const e={engine:3,scoringVersion,typeId:'custom'};
  assert.equal(paperFormat({...e,parts:{mcq:{},se:{},essay:{}}}),'full');
  assert.equal(paperFormat({...e,parts:{mcq:{}}}),'mcq');
  assert.equal(paperFormat({...e,parts:{se:{},essay:{}}}),'written');
  assert.equal(paperFormat({typeId:'full_paper'}),'legacy');
});
test('joint firsts count once each and competition ranks skip second',()=>{
  assert.deepEqual(papers.map(p=>p.leaders.length),[2,1,1]);
  assert.deepEqual([by('a').wins,by('b').wins,by('c').wins],[2,1,1]);
  assert.deepEqual(orderBoard(students,'wins').map(r=>r.rank),[1,2,2,4]);
  assert.equal(by('c').history[0].rank,3);
  assert.equal(by('d').podiums,0);
  assert.equal(by('a').podiums,3);
});
test('zero counts while absent, invalid and duplicate results do not',()=>{
  assert.equal(by('d').avgMarks,0);
  assert.equal(by('d').count,1);
  assert.equal(by('c').count,2);
  assert.equal(by('a').count,3);
  assert.equal(papers[0].mean,55);
  assert.deepEqual(orderBoard(students,'avgMarks',3).map(s=>s.avgMarks),[88.67,80]);
});
test('test-by-test averages and cutoff use only completed papers up to each point',()=>{
  assert.deepEqual(by('a').history.map(h=>h.average),[80,85,88.67]);
  assert.deepEqual(orderBoard(competition(series.slice(0,2)).students).map(s=>s.avgMarks),[85,80,75,0]);
  assert.equal(orderBoard(students,'best')[0].value,100);
  assert.deepEqual(orderBoard(students,'change').map(s=>s.value),[40,16,10]);
});
test('first places are recalculated within the selected cohort',()=>{
  const filtered=competition(series,'Matara','Biology');
  assert.equal(orderBoard(filtered.students,'wins')[0].value,3);
  assert.equal(competition(series,'Hambantota/Tangalle').students.length,0);
});
test('unshared and draft multipart boards are never requested',async()=>{
  const e={locked:true,parts:{},engine:3,scoringVersion};
  for(const patch of [{},{ranksShared:false},{locked:false,ranksShared:true}]){
    assert(!visibleBoard({...e,...patch}));
    assert.deepEqual(await sharedRows({...e,...patch}),[]);
  }
  assert(visibleBoard({...e,ranksShared:true}));
  assert(visibleBoard({locked:true}));
});
test('empty and missing boards stay distinct',async()=>{
  const make=exists=>({locked:true,ref:{collection(){return this},doc(){return this},get:async()=>({exists,data:()=>({rows:[]})})}});
  assert.equal(await sharedRows(make(false)),null);
  assert.deepEqual(await sharedRows(make(true)),[]);
});

test('empty database gives no invented exam types',()=>{
  assert.equal(examCatalog([],[]).labels.size,0);
  assert.deepEqual([...examCatalog([{id:'rev',name:'Revision'}],[]).labels],[['rev','Revision']]);
});
test('legacy options exist only while visible papers use them',()=>{
  const papers=[{category:'main'},{typeId:'mock'},{category:'main'}];
  assert.deepEqual([...examCatalog([],papers).labels],[['main','Main Tests'],['mock','Mock Tests']]);
  assert.deepEqual([...examCatalog([],papers.slice(2)).labels],[['main','Main Tests']]);
  assert.deepEqual([...examCatalog([{id:'m',name:'Main Tests'}],papers).labels.keys()],['m','mock']);
});
