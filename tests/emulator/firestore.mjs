// Run only against the Firestore Emulator with demo-myphysics. No production hostname or credentials.
import assert from 'node:assert/strict';
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host || '', /^(127\.0\.0\.1|localhost):\d+$/);
const project = 'demo-myphysics';
const root = 'projects/'+project+'/databases/(default)/documents';
const base = 'http://'+host+'/v1/'+root;
const enc = data => Buffer.from(JSON.stringify(data)).toString('base64url');
function identity(uid) {
  const stale = uid === "stale";
  if (stale) uid = "admin";
  const now = Math.floor(Date.now()/1000);
  return enc({alg:'none',typ:'JWT'})+'.'+enc({sub:uid,user_id:uid,iat:now,auth_time:now-(stale?600:0),
    exp:now+3600,aud:project,iss:'https://securetoken.google.com/'+project,
    email:uid+'@example.invalid',email_verified:uid!=='unverified',
    firebase:{sign_in_provider:'password',identities:{}}})+'.';
}
function value(v) {
  if (v===null) return {nullValue:null};
  if (Array.isArray(v)) return {arrayValue:{values:v.map(value)}};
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
const student={fullName:'Sample',role:'student',status:'approved',alYear:'2027',registrationNo:'00123'};
const plan={parts:{se:{fields:{Q1:{max:20}}},essay:{fields:Object.fromEntries(['Q5','Q6','Q7','Q8','Q9_A','Q9_B','Q10_A','Q10_B'].map(k=>[k,{max:25}]))},mcq:{fields:{mcq_marks:{max:50}}}}};
const docs={
  'users/admin':{role:'admin',status:'approved'},
  'users/editor':{role:'instructor',assignedBatches:['2027'],status:'approved',canEditMarks:true},
  'users/teacher':{role:'instructor',assignedBatches:['2027'],status:'approved'},
  'users/alice':student,'users/bob':student,'users/unverified':student,
  'users/other':{...student,alYear:'2028'},'users/blocked':{...student,banned:true},
  'users/wait':{...student,status:'pending'},
  [batch]:{},[batch+'/roster/alice']:{fullName:'Sample',registrationNo:'00123'},
  'batches/2028/roster/other':{fullName:'Other',registrationNo:'007'},
  'batches/2028/videos/v':{},'users/none':{role:'instructor',status:'approved'},[draft]:{...plan,locked:false},[live]:{...plan,locked:true,ranksShared:true},
  [test+'private']:{locked:true,ranksShared:false},[test+'private/rankings/published']:{},
  [test+'old']:{locked:true},[test+'old/rankings/published']:{},
  [test+'noshares']:{locked:true,...plan},[test+'noshares/rankings/published']:{},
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
await check('no self-staff',put('stranger','users/stranger',{role:'instructor',assignedBatches:['2027'],status:'approved'}),403);
await check('pending registration',put('new','pendingRegistrations/new',{email:'new@example.invalid',alYear:'2027',fullName:'Sample',registrationNo:'002'}));
await check('verified pending',put('new','users/new',{...student,status:'pending',email:'new@example.invalid'}));
await check('approval',put('admin','users/new',student));
await check('private draft',read('alice',draft),403);
await check('own draft mark',read('alice',draft+'/marks/alice'),403);
await check('published',read('alice',live));
await check('legacy score',read('alice',live+'/marks/alice'));
await check('own part',read('alice',live+'/parts/mcq/marks/alice'));
await check('other part',read('bob',live+'/parts/mcq/marks/alice'),403);
await check('stale disabled board denied',read('alice',test+'private/rankings/published'),403);
await check('unshared multipart board denied',read('alice',test+'noshares/rankings/published'),403);
await check('old published legacy board',read('alice',test+'old/rankings/published'));
await check('admin can review hidden board',read('admin',test+'private/rankings/published'));
const boardPath = live+'/rankings/published';
const entry = {alias:'a'.repeat(24),score:80,district:'Matara',stream:'Biology'};
await check('admin shares board',put('admin',boardPath,{rows:[entry]}));
await check('student cannot change rank',put('bob',boardPath,{rows:[]}),403);
await check('editor cannot change rank',put('editor',boardPath,{rows:[]}),403);
for (const uid of [null,'blocked','wait','unverified']) {
  await check('restricted leaderboard '+uid,read(uid,boardPath),403);
}
await check('draft board private',read('alice',draft+'/rankings/published'),403);
await check('unpublished board path private',read('alice',live+'/rankings/private'),403);
await check('published board',read('bob',live+'/rankings/published'));
await check('wrong batch board',read('other',live+'/rankings/published'),403);
await check('staff publication blocked',put('editor',draft,{...plan,locked:true}),403);
const query = (uid,parent,collectionId,key,data) => request(uid,parent+':runQuery','POST',{structuredQuery:{
  from:[{collectionId}], ...(key?{where:{fieldFilter:{field:{fieldPath:key},op:'EQUAL',value:value(data)}}}:{})}});
await check('published query',query('alice','/'+batch,'tests','locked',true));
await check('all tests denied',query('alice','/'+batch,'tests'),403);
await check('all users denied',query('alice','','users'),403);
await check('no private profile query',query('teacher','','users','role','student'),403);
await check('assigned roster',query('teacher','/'+batch,'roster'));
await check('no unassigned roster',read('teacher','batches/2028/roster/other'),403);
await check('unassigned video',read('teacher','batches/2028/videos/v'),403);
await check('assigned video',read('teacher',batch+'/videos/v'));
await check('no assignments',read('none',batch+'/videos/v'),403);
await check('private student profile',read('teacher','users/alice'),403);
await check('other year private profile',read('teacher','users/other'),403);
await check('no invented roster field',put('admin',batch+'/roster/alice',{fullName:'S',registrationNo:'01',nic:'private'}),403);
await check('numeric name',put('alice','users/alice',{...student,fullName:123}),403);
await check('ordinary correction',put('alice','users/alice',{...student,fullName:'Edited'}));
await check('bad guardian',put('alice','users/alice',{...student,guardianContact:123}),403);
await check('invalid markup',put('alice','users/alice',{...student,fullName:'<b>Test</b>'}),403);
await check('teacher user list denied',query('teacher','','users'),403);
function pair(uid,exam,studentUid,id,actorUid=uid,mark=30,part='mcq',key='mcq_marks',status='scored',different=false) {
  const fields=key==='all'?Object.fromEntries(Object.keys(plan.parts.essay.fields).map(k=>[k,{status,mark}])):{[key]:{status,mark}};
  const write=(path,data,fieldPath)=>({update:{name:root+'/'+path,fields:map(data)},
    updateTransforms:[{fieldPath,setToServerValue:'REQUEST_TIME'}]});
  const writes=[write(exam+'/parts/'+part+'/marks/'+studentUid,{studentId:'00123',studentName:'Sample',fields,historyId:id},'updatedAt'),
    write(exam+'/history/'+id,{actorUid,studentUid,partId:part,changes:different?{}:fields,action:'import'},'timestamp')];
  return request(uid,':commit','POST',{writes});
}
const full = test+'full';
const fullParts = structuredClone(plan.parts);
fullParts.se.fields.Q1.max = 100;
for (const item of Object.values(fullParts.essay.fields)) item.max = 150;
await check('full paper draft',put('admin',full,{engine:3,locked:false,parts:fullParts,scoringVersion:'physics-equal-papers-v1'}));
for (const [part,k,limit] of [['se','Q1',100],['essay','Q9_A',150],['essay','Q10_B',150]]) {
  await check(k+' at limit', pair('editor',full,'alice',k+'limit','editor',limit,part,k));
  await check(k+' above limit',pair('editor',full,'alice',k+'over','editor',limit+1,part,k),403);
}
await check('published admin blocked',pair('admin',live,'alice','pubAdmin'),403);
await check('freeze review',put('admin',draft,{...plan,locked:false,reviewToken:'checking'}));
await check('frozen instructor',pair('editor',draft,'alice','freezeTeacher'),403);
await check('frozen admin',pair('admin',draft,'alice','freezeAdmin'),403);
await check('release review',put('admin',draft,{...plan,locked:false,reviewToken:null}));
await check('editor import',pair('editor',draft,'alice','first'));
await check('editor correction',pair('editor',draft,'alice','second'));
await check('standalone overwrite blocked',put('editor',draft+'/parts/mcq/marks/alice',{fields:{}}),403);
await check('wrong actor',pair('editor',draft,'alice','bad','admin'),403);
await check('cross-batch target',pair('editor',draft,'other','wrongbatch'),403);
await check('ordinary teacher',pair('teacher',draft,'alice','no'),403);
await check('published write',pair('editor',live,'alice','no'),403);
await check('student write',pair('alice',draft,'alice','no'),403);
await check('admin reads audit',read('admin',draft+'/history/first'));
for (const [id,score,part,key,status,response] of [
  ['over',51,'mcq','mcq_marks','scored',403],['negative',-1,'mcq','mcq_marks','scored',403],
  ['zero',0,'mcq','mcq_marks','scored',200],['max',50,'mcq','mcq_marks','scored',200],
  ['string','20','mcq','mcq_marks','scored',403],['se',20,'se','Q1','scored',200],
  ['seOver',21,'se','Q1','scored',403],['essay',25,'essay','Q9_A','scored',200],
  ['allEssayFields',10,'essay','all','scored',200],['allEssayUpdate',14,'essay','all','scored',200],['allEssayOver',26,'essay','all','scored',403],['allEssayPending',null,'essay','all','pending',200],['essayOver',26,'essay','Q9_A','scored',403],['absent',null,'se','Q1','absent',200],
  ['pending',null,'se','Q1','pending',200],['badAbsent',2,'se','Q1','absent',403],
  ['unexpected',2,'se','Q2','scored',403],['invalidStatus',0,'se','Q1','unknown',403]
]) await check(id,pair('editor',draft,'alice',id,'editor',score,part,key,status),response);
await check('admin over max',pair('admin',draft,'alice','a-over','admin',51),403);
await check('admin valid',pair('admin',draft,'alice','a-ok','admin',50));
await check('mismatched history',pair('editor',draft,'alice','fake','editor',5,'mcq','mcq_marks','scored',true),403);
await check('name sync',put('alice',batch+'/roster/alice',{fullName:'Edited',registrationNo:'00123'}));
await check('cannot spoof registration',put('alice',batch+'/roster/alice',{fullName:'Edited',registrationNo:'00999'}),403);
await check('students cannot list roster',query('alice','/'+batch,'roster'),403);
await check('staff cannot change assignments',put('teacher','users/teacher',{role:'instructor',status:'approved',assignedBatches:['2028']}),403);
await check('create doubt',put('alice',batch+'/doubts/physics',{studentUid:'alice',studentName:'Edited',text:'Is x < y?',status:'open',imageUrl:''}));
await check('wrong author',put('teacher',batch+'/doubts/physics/replies/test',{authorUid:'admin',authorRole:'admin',text:'hello',imageUrl:''}),403);
await check('reply',put('teacher',batch+'/doubts/physics/replies/test',{authorUid:'teacher',authorRole:'instructor',text:'hello',imageUrl:''}));
function stamped(actor,path,data,fields=['createdAt','updatedAt']) {
  return request(actor,':commit','POST',{writes:[{
    update:{name:root+'/'+path,fields:map(data)},
    updateTransforms:fields.map(fieldPath=>({fieldPath,setToServerValue:'REQUEST_TIME'}))
  }]});
}
const handout=batch+'/materials/lesson1', task=batch+'/homework/lesson1';
const notes={name:'Waves',month:'January',description:'Notes',url:'https://example.org/file?a=1&b=2',createdBy:'teacher'};
const assignment={title:'Motion',description:'Solve the questions',dueDate:'2026-12-20',url:'',createdBy:'admin'};
await check('assigned teacher posts notes',stamped('teacher',handout,notes));
await check('admin posts homework',stamped('admin',task,assignment));
await check('instructor posts homework',stamped('teacher',task+'t',{...assignment,createdBy:'teacher'}));
await check('read own batch notes',read('alice',handout));
await check('other batch cannot read',read('other',task),403);
await check('student post denied',stamped('alice',task+'s',{...assignment,createdBy:'alice'}),403);
await check('teacher wrong year',stamped('teacher','batches/2028/materials/other',notes),403);
await check('author spoof',stamped('teacher',handout+'bad',{...notes,createdBy:'admin'}),403);
await check('bad date',stamped('admin',task+'bad',{...assignment,dueDate:'2026-17-09'}),403);
for(const [i,url] of ['http://example.org','javascript:alert(1)','https://u:p@example.org'].entries())
  await check('reject link '+i,stamped('teacher',handout+i,{...notes,url}),403);
const target=task+'/completions/alice';
const review={completed:true,rating:5,feedback:'Good work'};
const mark=(actor,post,record)=>stamped(actor,post,record,['updatedAt']);
await check('teacher gives feedback',mark('teacher',target,review));
await check('private feedback',read('alice',target));
await check('peer cannot read',read('bob',target),403);
await check('student cannot mark',mark('alice',target,review),403);
await check('bad rating',mark('admin',target,{...review,rating:6}),403);
await check('pending has no rating',mark('teacher',target,{...review,completed:false}),403);
await check('wrong batch student',mark('teacher',task+'/completions/other',review),403);
await check('cannot mark missing assignment',mark('admin',task+'missing/completions/alice',review),403);
await check('old homework can be edited by admin',stamped('admin',batch+'/homework/h',assignment));
await check('admin reads archive',read('admin',batch+'/homeworkArchive/lesson1'),404);
await check('student cannot read archive',read('alice',batch+'/homeworkArchive/lesson1'),403);
await check('teacher cannot archive',request('teacher','/'+task,'DELETE'),403);
const move=async(from,to)=>{
 const original=JSON.parse((await read('admin',from)).text);
 return request('admin',':commit','POST',{writes:[{update:{name:root+'/'+to,fields:original.fields}},{delete:root+'/'+from}]});
};
await check('admin archives',move(task,batch+'/homeworkArchive/lesson1'));
await check('private archived feedback',read('alice',target),403);
await check('restore original',move(batch+'/homeworkArchive/lesson1',task));
await check('restored feedback',read('alice',target));
const original=JSON.parse((await read('admin',handout)).text);
const change=actor=>request(actor,':commit','POST',{writes:[{update:{name:root+'/'+handout,fields:{...original.fields,name:value('Edited')}},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}]});
await check('other assigned teacher cannot edit',change('editor'),403);
await check('author edit',change('teacher'));
await check('admin edit',change('admin'));
const movie=batch+'/videos/lesson';
const video={title:'Waves',description:'',category:'Physics',videoUrl:'https://example.org/file.mp4',playback:'auto'};
const instructor={role:'instructor',assignedBatches:['2027'],status:'approved',canPostVideos:true};
const publish=(who,path=movie,patch={})=>stamped(who,path,{...video,createdBy:who,...patch});
await check('enable video author',put('admin','users/vstaff',instructor));
await check('student cannot publish video',publish('alice'),403);
await check('marks permission alone denied',publish('editor'),403);
await check('wrong batch publish denied',publish('vstaff','batches/2028/videos/lesson'),403);
await check('video author spoof denied',publish('vstaff',movie,{createdBy:'admin'}),403);
await check('invalid video URL denied',publish('admin',movie,{videoUrl:'javascript:alert(1)'}),403);
await check('invalid playback denied',publish('admin',movie,{playback:'iframe'}),403);
await check('no arbitrary video metadata',publish('admin',movie,{html:'extra'}),403);
await check('assigned instructor publishes',publish('vstaff'));
await check('admin publishes',publish('admin',movie+'admin'));
await check('legacy video edit',stamped('admin',batch+'/videos/v',video,['updatedAt']));
const film=JSON.parse((await read('admin',movie)).text);
const editFilm=(actor,patch={})=>request(actor,':commit','POST',{writes:[{update:{name:root+'/'+movie,fields:{...film.fields,title:value('Edited'),...patch}},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}]});
await check('video author edit',editFilm('vstaff'));
await check('video author cannot transfer',editFilm('vstaff',{createdBy:value('admin')}),403);
await check('enable second publisher',put('admin','users/vother',instructor));
await check('other publisher edit denied',editFilm('vother'),403);
await check('publisher delete denied',request('vstaff','/'+movie,'DELETE'),403);
await check('revoke video permission',put('admin','users/vstaff',{...instructor,canPostVideos:false}));
await check('revoked video edit denied',editFilm('vstaff'),403);
await check('admin video edit',editFilm('admin'));
await check('admin video delete',request('admin','/'+movie,'DELETE'));
const across=uid=>request(uid,':runQuery','POST',{structuredQuery:{from:[{collectionId:'tests',allDescendants:true}]}});
await check('admin preview across years',across('admin'));
await check('instructor cannot preview across years',across('editor'),403);
await check('student cannot preview across years',across('alice'),403);
const trash=test+'remove', typePath='examTypes/temp';
const meta={name:'Quiz',active:true};
const sample={name:'Test',typeId:'temp',locked:true};
const frozen={...sample,locked:false,ranksShared:false,archived:true,deleting:true};
const remove=(uid,path)=>request(uid,'/'+path,'DELETE');
await check('create type',put('admin',typePath,meta));
await check('create linked exam',put('admin',trash,sample));
await check('no parent shortcut',remove('admin',typePath),403);
await check('no stale lock',put('stale',trash,frozen),403);
await check('no editor lock',put('editor',trash,frozen),403);
await check('lock type',put('admin',typePath,{...meta,active:false,deleting:true}));
await check('block new exam during cleanup',put('admin',trash+'2',sample),403);
await check('cannot reactivate',put('admin',typePath,meta),403);
await check('hide before cleanup',put('admin',trash,frozen));
const bulk=Array.from({length:150},(_,i)=>root+'/'+trash+'/history/r'+i);
await check('create history page',request('seed',':commit','POST',{writes:bulk.map(name=>({update:{name,fields:{}}}))}));
await check('delete complete history page',request('admin',':commit','POST',{writes:bulk.map(path=>({delete:path}))}));
await check('cannot republish',put('admin',trash,sample),403);
await check('no late board',put('admin',trash+'/rankings/published',{rows:[]}),403);
for(const suffix of ['/marks/a','/parts/se/marks/a','/parts/se','/history/a','/rankings/published','','TYPE']){
 const path=suffix==='TYPE'?typePath:trash+suffix;
 if(suffix && suffix!=='TYPE')await check('seed '+suffix,put('seed',path,{}));
 for(const u of ['alice','editor','stale'])await check('deny deletion '+u+path,remove(u,path),403);
 await check('recent admin cleanup '+path,remove('admin',path));
}
await check('deleted type rejected',put('admin',trash,sample),403);
const mode='system/maintenance';
await check('no initial maintenance document',read(null,mode),404);
await check('visitor cannot switch on',put(null,mode,{enabled:true}),403);
await check('student cannot switch on',put('alice',mode,{enabled:true}),403);
await check('instructor cannot switch on',put('editor',mode,{enabled:true}),403);
await check('flag must be boolean',put('admin',mode,{enabled:'true'}),403);
await check('no metadata in public flag',put('admin',mode,{enabled:true,uid:'admin'}),403);
await check('admin starts maintenance',put('admin',mode,{enabled:true}));
await check('public status',read(null,mode));
await check('no system listing',query(null,'','system'),403);
await check('visitor years hidden',read(null,batch),403);
await check('block signups',put('joining','pendingRegistrations/joining',{email:'joining@example.invalid',alYear:'2027',fullName:'Example',registrationNo:'759'}),403);
await check('block direct profile creation',put('joining','users/joining',{...student,status:'pending',email:'joining@example.invalid'}),403);
for(const actor of ['alice','teacher','editor']){
 await check('no bypass '+actor,put(actor,mode,{enabled:false}),403);
 await check('no profile '+actor,read(actor,'users/'+actor),403);
 for(const path of [batch,live,live+'/parts/mcq/marks/alice',boardPath,batch+'/videos/v',batch+'/homework/h',batch+'/materials/m',batch+'/doubts/d',batch+'/roster/alice']){
  await check('maintenance '+actor+' '+path,read(actor,path),403);
 }
 await check('no exam types '+actor,query(actor,'','examTypes'),403);
}
await check('no profile change',put('alice','users/alice',{...student,fullName:'Test'}),403);
await check('block assigned marks editor',pair('editor',draft,'alice','paused'),403);
await check('block instructor material',stamped('teacher',handout+'maintenance',notes),403);
await check('block video publisher',publish('vother',movie+'maintenance'),403);
await check('no flag deletion',request('admin','/'+mode,'DELETE'),403);
await check('admin profile during maintenance',read('admin','users/admin'));
await check('admin batches during maintenance',query('admin','','batches'));
await check('admin roster during maintenance',read('admin',batch+'/roster/alice'));
await check('admin reads marks',read('admin',live+'/parts/mcq/marks/alice'));
await check('admin can maintain marks',pair('admin',draft,'alice','duringMaintenance'));
await check('admin stops maintenance',put('admin',mode,{enabled:false}));
await check('public batches restored',read(null,batch));
await check('student marks restored',read('alice',live+'/parts/mcq/marks/alice'));
await check('teacher restored',read('teacher',batch+'/videos/v'));
await check('editor restored',pair('editor',draft,'alice','resumed'));
await check('revoke staff',put('admin','users/editor',{role:'instructor',status:'approved',assignedBatches:[],canEditMarks:true}));
await check('revoked editor',pair('editor',draft,'alice','revoked'),403);
await check('legacy test',put('admin',test+'legacy',{locked:false,maxMarks:75}));
await check('legacy score',put('admin',test+'legacy/marks/alice',{marks:75}));
await check('legacy invalid score',put('admin',test+'legacy/marks/alice',{marks:76}),403);
await check('publish old test',put('admin',test+'legacy',{locked:true,maxMarks:75}));
await check('published old score protected',put('admin',test+'legacy/marks/alice',{marks:10}),403);
await check('parent-only test deletion blocked',request('admin','/'+live,'DELETE'),403);
await check('multipart record deletion blocked',request('admin','/'+live+'/parts/mcq/marks/alice','DELETE'),403);
await check('archive requires hidden',put('admin',test+'arch',{...plan,archived:true,locked:true,ranksShared:false}),403);
await check('archive hidden exam',put('admin',test+'arch',{...plan,archived:true,locked:false,ranksShared:false}));
await check('archived import blocked',pair('admin',test+'arch','alice','noarchive'),403);
await check('archived paper private',read('alice',test+'arch'),403);
await check('claim created',put('admin',batch+'/registrationClaims/00123',{uid:'alice'}));
await check('student cannot claim index',put('alice',batch+'/registrationClaims/00123',{uid:'alice'}),403);
await check('teacher cannot read index claims',read('teacher',batch+'/registrationClaims/00123'),403);
await check('student with another index',put('admin','users/newindex',{...student,registrationNo:'00999'}));
await check('wrong index rejected',pair('admin',draft,'newindex','badindex'),403);
await check('batch removal blocked',request('admin','/'+batch,'DELETE'),403);
await check('close registration',put('admin',batch,{registrationClosed:true}));
await check('closed year denies signup',put('late','pendingRegistrations/late',{email:'late@example.invalid',alYear:'2027',fullName:'Late',registrationNo:'777'}),403);
await check('closed year denies direct profile',put('late','users/late',{...student,status:'pending',email:'late@example.invalid'}),403);
await check('closed year retains marks',read('alice',live+'/marks/alice'));
await check('reopen registration',put('admin',batch,{registrationClosed:false}));
console.log(passed+' Firestore emulator checks passed');
