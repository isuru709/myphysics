import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {legacyRows,saveLegacy,changeArchive} from '../public/js/services/legacy-import.js';
import {canImport} from '../public/js/services/results.js';
import {publishPhysics} from '../public/js/services/publish.js';

const roster=[{uid:'alice',registrationNo:'001',fullName:'Alice'},{uid:'bob',registrationNo:'002',fullName:'Bob'}];
const head=['student_ID','Marks'],exam={locked:false,maxMarks:75};
const parse=(...rows)=>legacyRows([head,...rows],roster,exam);
test('legacy workbook keeps blank results, zero and leading zeros distinct',()=>{
  assert.deepEqual(parse(['001',0],['002',''],[]),[{studentId:'001',marks:0,studentUid:'alice',studentName:'Alice',valid:true}]);
  assert.equal(parse(['001',75])[0].marks,75);
  assert.throws(()=>parse(['001','']));
  assert.throws(()=>parse([1,55]));
});
test('invalid legacy file rejected in full, including duplicate roster and workbook IDs',()=>{
  for(const row of [['001',10],['003',5],['002',-1],['002',76],['002','0x10'],['002',44,8],['',5]])
    assert.throws(()=>parse(['001',5],row));
  assert.throws(()=>legacyRows([['Marks','student_ID'],[10,'001']],roster,exam));
  assert.throws(()=>legacyRows([head,['001',8]],[...roster,roster[0]],exam));
});
function fixture(){
  const state={...exam},writes=[];
  const ref={path:'test',collection(k){return {...this,path:this.path+'/'+k}},doc(id){return this.collection(id)}};
  const db={runTransaction:async fn=>fn({get:async()=>({data:()=>({...state})}),
    update:(r,d)=>{Object.assign(state,d);writes.push(r.path)},delete:r=>writes.push(r.path),set:r=>writes.push(r.path)})};
  return {db,state,writes,ref};
}
test('one legacy commit invalidates board and blocks a stale second save',async()=>{
  const {db,state,ref,writes}=fixture();
  await saveLegacy(db,ref,exam,parse(['001',5],['002',0]));
  assert.deepEqual(writes,['test/marks/alice','test/marks/bob','test/rankings/published','test']);
  assert.equal(state.marksRevision,1);
  await assert.rejects(saveLegacy(db,ref,exam,parse(['001',50])));
  assert.equal(writes.length,4);
});
test('published, frozen and archived tests cannot accept legacy imports',async()=>{
  for(const patch of [{locked:true},{reviewToken:'checking'},{archived:true}]){
    const {db,state,ref,writes}=fixture();Object.assign(state,patch);
    await assert.rejects(saveLegacy(db,ref,state,parse(['001',45])));
    assert.equal(writes.length,0);
  }
});
test('archiving hides scores and preserves marks, restore remains hidden',async()=>{
  const {db,state,ref,writes}=fixture();
  Object.assign(state,{locked:true,ranksShared:true});
  await changeArchive(db,ref,{...state});
  assert(state.archived && !state.locked && !state.ranksShared);
  assert(!canImport('admin',true,state));
  await assert.rejects(publishPhysics(db,ref));
  await changeArchive(db,ref,{...state});
  assert(!state.archived && !state.locked && !state.ranksShared);
  assert(!writes.some(path=>path.includes('marks')));
});
test('malformed links and encoded separators do not stop routing',async()=>{
  globalThis.window={addEventListener(){},location:{hash:'#/page?x=one%3Dtwo&broken=%&url=a=b?c'}};
  try{
    const {router}=await import('../public/js/router.js');
    let params;
    router.addRoute('/page',p=>params=p);router.resolve();
    assert.deepEqual(params,{x:'one=two',broken:'%',url:'a=b?c'});
    window.location.hash='#/constructor';router.resolve();
    assert.equal(window.location.hash,'#/login');
  }finally{delete globalThis.window}
});
test('hosting deploys only compiled assets and references the root rules',()=>{
  const config=JSON.parse(readFileSync(new URL('../firebase.json',import.meta.url)));
  assert.equal(config.hosting.public,'public/build');
  assert.equal(config.firestore.rules,'firestore.rules');
  assert(config.hosting.predeploy.includes('npm --prefix public run build'));
  const csp=config.hosting.headers.flatMap(h=>h.headers).find(h=>h.key==='Content-Security-Policy');
  assert.match(csp.value,/frame-ancestors 'none'/);
  assert(!csp.value.split('script-src ')[1].split(';')[0].includes('unsafe-inline'));
});
