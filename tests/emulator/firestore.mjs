// Run only against the Firestore Emulator with demo-myphysics. No production hostname or credentials.
import assert from 'node:assert/strict';
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host || '', /^(127\.0\.0\.1|localhost):\d+$/);
const project = 'demo-myphysics';
const root = 'projects/'+project+'/databases/(default)/documents';
const base = 'http://'+host+'/v1/'+root;
const enc = data => Buffer.from(JSON.stringify(data)).toString('base64url');
function identity(uid) {
  const now = Math.floor(Date.now()/1000);
  return enc({alg:'none',typ:'JWT'})+'.'+enc({sub:uid,user_id:uid,iat:now,auth_time:now,
    exp:now+3600,aud:project,iss:'https://securetoken.google.com/'+project,
    email:uid+'@example.invalid',email_verified:uid!=='unverified',
    firebase:{sign_in_provider:'password',identities:{}}})+'.';
}
function value(v) {
  if (typeof v === 'string') return {stringValue:v};
  if (typeof v === 'boolean') return {booleanValue:v};
  if (typeof v === 'number') return {integerValue:String(v)};
  return {mapValue:{fields:map(v)}};
}
function map(data) {
  return Object.fromEntries(Object.entries(data).map(([k,v]) => [k,value(v)]));
}
async function request(uid,path,method='GET',body) {
  const headers = {'Content-Type':'application/json'};
  if (uid) headers.Authorization='Bearer '+(uid==='seed'?'owner':identity(uid));
  const response=await fetch(base+path,{method,headers,body:JSON.stringify(body),redirect:'error'});
  return {code:response.status,text:await response.text()};
}
let passed=0;
async function check(label,call,want=200) {
  const res=await call;
  assert.equal(res.code,want,label+' '+res.code+' '+res.text.slice(0,700));
  passed++;
}
const read=(uid,path)=>request(uid,'/'+path);
const put=(uid,path,data)=>request(uid,'/'+path,'PATCH',{fields:map(data)});
const batch='batches/2027', test=batch+'/tests/', draft=test+'draft', live=test+'live';
const student={role:'student',status:'approved',alYear:'2027',registrationNo:'00123'};
const plan={parts:{mcq:{fields:{mcq_marks:{max:50}}}}};
const docs={
  'users/admin':{role:'admin',status:'approved'},
  'users/editor':{role:'instructor',status:'approved',canEditMarks:true},
  'users/teacher':{role:'instructor',status:'approved'},
  'users/alice':student,'users/bob':student,'users/unverified':student,
  'users/other':{...student,alYear:'2028'},'users/blocked':{...student,banned:true},
  'users/wait':{...student,status:'pending'},
  [batch]:{},[draft]:{...plan,locked:false},[live]:{...plan,locked:true},
  [live+'/marks/alice']:{marks:40},[live+'/parts/mcq/marks/alice']:{fields:{}},
  [draft+'/marks/alice']:{marks:10},[live+'/rankings/published']:{},
  [batch+'/videos/v']:{},[batch+'/homework/h']:{},[batch+'/materials/m']:{},
  [batch+'/doubts/d']:{studentUid:'alice'},[batch+'/doubts/d/replies/r']:{},
};
for (const [path,data] of Object.entries(docs)) {
  const r=await put('seed',path,data);
  assert.equal(r.code,200,r.text);
}
await check('public year',read(null,batch));
for(const user of [null,'wait','blocked','other','unverified']) {
  await check('denied video '+user,read(user,batch+'/videos/v'),403);
}
for(const path of ['videos/v','homework/h','materials/m','doubts/d/replies/r']) {
  await check(path,read('alice',batch+'/'+path));
  await check('other batch '+path,read('other',batch+'/'+path),403);
}
await check('private replies',read('bob',batch+'/doubts/d/replies/r'),403);
await check('private profile',read('alice','users/bob'),403);
await check('own profile',read('alice','users/alice'));
await check('cannot grant role',put('alice','users/alice',{...student,role:'admin'}),403);
await check('cannot change batch',put('alice','users/alice',{...student,alYear:'2028'}),403);
await check('no self-staff',put('stranger','users/stranger',{role:'instructor',status:'approved'}),403);
await check('pending registration',put('new','pendingRegistrations/new',{email:'new@example.invalid'}));
await check('verified pending',put('new','users/new',{...student,status:'pending',email:'new@example.invalid'}));
await check('approval',put('admin','users/new',student));
await check('private draft',read('alice',draft),403);
await check('own draft mark',read('alice',draft+'/marks/alice'),403);
await check('published',read('alice',live));
await check('legacy score',read('alice',live+'/marks/alice'));
await check('own part',read('alice',live+'/parts/mcq/marks/alice'));
await check('other part',read('bob',live+'/parts/mcq/marks/alice'),403);
await check('published board',read('bob',live+'/rankings/published'));
await check('wrong batch board',read('other',live+'/rankings/published'),403);
await check('staff publication blocked',put('editor',draft,{...plan,locked:true}),403);
const query = (uid,parent,collectionId,key,data) => request(uid,parent+':runQuery','POST',{structuredQuery:{
  from:[{collectionId}], ...(key?{where:{fieldFilter:{field:{fieldPath:key},op:'EQUAL',value:value(data)}}}:{})}});
await check('published query',query('alice','/'+batch,'tests','locked',true));
await check('all tests denied',query('alice','/'+batch,'tests'),403);
await check('all users denied',query('alice','','users'),403);
await check('teacher roster',query('teacher','','users','role','student'));
await check('teacher user list denied',query('teacher','','users'),403);
function pair(uid,exam,studentUid,id,actorUid=uid) {
  const fields={mcq_marks:{status:'scored',mark:30}};
  const write=(path,data,fieldPath)=>({update:{name:root+'/'+path,fields:map(data)},
    updateTransforms:[{fieldPath,setToServerValue:'REQUEST_TIME'}]});
  const writes=[write(exam+'/parts/mcq/marks/'+studentUid,{studentId:'00123',studentName:'Sample',fields,historyId:id},'updatedAt'),
    write(exam+'/history/'+id,{actorUid,studentUid,partId:'mcq',changes:fields,action:'import'},'timestamp')];
  return request(uid,':commit','POST',{writes});
}
await check('editor import',pair('editor',draft,'alice','first'));
await check('editor correction',pair('editor',draft,'alice','second'));
await check('standalone overwrite blocked',put('editor',draft+'/parts/mcq/marks/alice',{fields:{}}),403);
await check('wrong actor',pair('editor',draft,'alice','bad','admin'),403);
await check('cross-batch target',pair('editor',draft,'other','wrongbatch'),403);
await check('ordinary teacher',pair('teacher',draft,'alice','no'),403);
await check('published write',pair('editor',live,'alice','no'),403);
await check('student write',pair('alice',draft,'alice','no'),403);
await check('admin reads audit',read('admin',draft+'/history/first'));
console.log(passed+' Firestore emulator checks passed');
