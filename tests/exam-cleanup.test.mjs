import test from 'node:test';
import assert from 'node:assert/strict';
import { previewRemoval,eraseSelection,linkedTests } from '../public/js/services/exam-cleanup.js';

const target={id:'m',name:'Mock Tests'};
const path='batches/2027/tests/a', legacy='batches/2028/tests/b';
function fixture(){
  const rows=new Map(Object.entries({
    'examTypes/m':{name:target.name,active:true},
    'examTypeReservations/mock tests':{typeId:'m'},
    'examTypeReservations/unrelated':{typeId:'x'},
    [path]:{name:'A',typeId:'m',locked:true},
    [path+'/parts/se/marks/a']:{},[path+'/parts/mcq/marks/b']:{},
    [path+'/parts/essay/marks/b']:{},[path+'/parts/essay']:{},
    [path+'/rankings/published']:{},[path+'/marks/a']:{},
    [legacy]:{name:'B',category:'mock',archived:true},
    [legacy+'/marks/b']:{},
    'batches/2028/tests/c':{name:'C',typeId:'x',category:'mock'},
    'batches/2028/tests/c/marks/b':{}
  }));
  for(let i=0;i<301;i++) rows.set(path+'/history/'+i,{});
  const snapshot=p=>({id:p.split('/').pop(),exists:rows.has(p),data:()=>rows.get(p),ref:ref(p)});
  const ref=p=>({path:p,get:async()=>snapshot(p),delete:async()=>rows.delete(p),collection:n=>list(p+'/'+n)});
  function list(p,match=k=>k.substring(0,k.lastIndexOf('/'))===p,n=Infinity){
    return {doc:id=>ref(p+'/'+id),limit:m=>list(p,match,m),
      where:(key,op,v)=>list(p,k=>match(k)&&rows.get(k)[key]===v),
      get:async()=>({docs:[...rows.keys()].filter(match).slice(0,n).map(snapshot)})};
  }
  const db={rows,collection:list,collectionGroup:name=>list(name,k=>k.split('/').at(-2)===name),
    runTransaction:fn=>fn({get:r=>r.get(),update:(r,d)=>rows.set(r.path,{...rows.get(r.path),...d}),
      delete:r=>rows.delete(r.path)}),
    batch(){
      const pending=[];
      return {delete:r=>pending.push(r),commit:async()=>{
        assert.ok(pending.length<=150);
        if(db.fail && pending[0].path.includes('/history/')) throw Error('offline');
        for(const r of pending)rows.delete(r.path);
      }};
    }};
  return db;
}
test('cascade removes published, archived and implicit part data across batches',async()=>{
  const db=fixture();
  const plan=await previewRemoval(db,target);
  assert.deepEqual(plan.tests.map(t=>t.name),['A','B']);
  await eraseSelection(db,plan);
  assert.deepEqual([...db.rows.keys()],['examTypeReservations/unrelated','batches/2028/tests/c','batches/2028/tests/c/marks/b']);
});
test('one interrupted test stays hidden and can be resumed without touching its type',async()=>{
  const db=fixture(),one={batch:'2027',name:'A',id:'a'};
  db.fail=true;
  await assert.rejects(eraseSelection(db,await previewRemoval(db,one)),/offline/);
  assert.equal(db.rows.get(path).locked,false);
  assert.equal(db.rows.get(path).deleting,true);
  db.fail=false;
  await eraseSelection(db,await previewRemoval(db,one));
  assert.ok(![...db.rows.keys()].some(k=>k.startsWith(path)));
  assert.ok(db.rows.has(legacy)&&db.rows.has('examTypes/m'));
});
test('stale preview cannot silently include another paper',async()=>{
  const db=fixture(),plan=await previewRemoval(db,target);
  db.rows.set('batches/2030/tests/d',{name:'D',typeId:'m'});
  await assert.rejects(eraseSelection(db,plan),/selection changed/);
  assert.ok(db.rows.get(path).locked && db.rows.get('examTypes/m').active);
});
test('ambiguous legacy categories and explicit foreign IDs are excluded',()=>{
  assert.deepEqual(linkedTests([target,{id:'other',name:'Mock'}],[{category:'mock'},{typeId:'other',category:'m'}],'m'),[]);
});
test('interrupted type can resume with a new preview',async()=>{
  const db=fixture();
  db.fail=true;
  await assert.rejects(eraseSelection(db,await previewRemoval(db,target)),/offline/);
  assert.ok(db.rows.get('examTypes/m').deleting);
  db.fail=false;
  await eraseSelection(db,await previewRemoval(db,target));
  assert.equal(db.rows.size,3);
});
