import { rosterByIndex } from './marks-csv.js';

export function legacyRows(raw,students,exam){
  const roster=rosterByIndex(students);
  const max=Number(exam?.maxMarks??exam?.totalMarks??100);
  if(!exam || exam.parts || !Number.isFinite(max) || max<=0)throw Error('Check the test maximum.');
  const [header=[],...rows]=raw;
  const names=header.map(v=>String(v??'').trim().toLowerCase().replace(/[\s_-]/g,''));
  if(!['studentid','indexnumber','registrationno'].includes(names[0]) || !['marks','mark'].includes(names[1]) || names.slice(2).some(Boolean))
    throw Error('Use the two-column student_ID and Marks template.');
  const seen=new Set(),out=[];
  for(const [i,row] of rows.entries()){
    const id=String(row[0]??'').trim(),value=String(row[1]??'').trim();
    const fail=reason=>{throw Error('Row '+(i+2)+' — '+reason)};
    if(row.slice(2).some(v=>String(v??'').trim()))fail('Unexpected extra columns.');
    if(!id&&!value)continue;
    if(!id||!roster.has(id))fail('Unknown or missing student ID. Check leading zeros.');
    if(seen.has(id))fail('Duplicate student ID.');
    seen.add(id);
    if(!value)continue;
    if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)||Number(value)>max)fail('Enter a score from 0 to '+max+'.');
    const student=roster.get(id);
    out.push({studentId:id,marks:Number(value),studentUid:student.uid,studentName:student.fullName,valid:true});
  }
  if(!out.length)throw Error('Enter at least one score. Blank marks keep existing results.');
  return out;
}

export function checkVersion(current,expected){
  if(!current || !!current.archived!==!!expected.archived || !!current.locked!==!!expected.locked ||
    (current.marksRevision??0)!==(expected.marksRevision??0) || current.reviewToken)
    throw Error('This exam changed or is under review. Refresh and retry.');
}

// A single commit prevents an interrupted upload from leaving partial marks.
export async function saveLegacy(db,ref,expected,rows){
  if(!rows.length)throw Error('No marks to save.');
  await db.runTransaction(async tx=>{
    const current=(await tx.get(ref)).data();
    checkVersion(current,expected);
    if(current.parts||current.archived||current.locked)throw Error('Only hidden, active legacy tests can be edited.');
    for(const {studentUid,studentId,studentName,marks} of rows){
      tx.set(ref.collection('marks').doc(studentUid),{studentId,studentName,marks});
    }
    tx.delete(ref.collection('rankings').doc('published'));
    tx.update(ref,{marksRevision:(current.marksRevision??0)+1,ranksShared:false,lastImportCount:rows.length});
  });
}

export async function changeArchive(db,ref,expected){
  await db.runTransaction(async tx=>{
    const current=(await tx.get(ref)).data();
    checkVersion(current,expected);
    tx.delete(ref.collection('rankings').doc('published'));
    tx.update(ref,{archived:!current.archived,locked:false,ranksShared:false,marksRevision:(current.marksRevision??0)+1});
  });
}
