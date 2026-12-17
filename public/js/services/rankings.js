import { sections } from './analytics.js';
import { hasScoring, calculateScore, fullPaper } from './scoring.js';
import { visibleBoard } from './competition.js';
import { rankingRows } from './results.js';

export const rankable = exam => !exam.parts || hasScoring(exam);

export function matchesGroup(exam,group) {
  return group === '*' || (group === 'full' && fullPaper(exam)) ||
    group === 'type:' + (exam.typeId || exam.category || 'other');
}

export function percentRows(exam,rows) {
  const max = exam.parts ? 100 : exam.maxMarks ?? exam.totalMarks ?? 100;
  if (!Number.isFinite(max) || max <= 0) return [];
  return rows.filter(r => r && Number.isFinite(r.score) && r.score >= 0 && r.score <= max)
    .map(r => ({...r,score:Math.round((r.score / max * 100 + 1e-10)*100)/100}));
}

export async function weightedRows(exam,records,batch,students) {
  return buildRows(exam,records,batch,students,false);
}

async function buildRows(exam,records,batch,students,privateView) {
  if (!hasScoring(exam)) throw new Error('This exam has no weighted scoring scheme.');
  const marks = [];
  for (const student of students) {
    const cells = Object.fromEntries(Object.keys(exam.parts).map(part =>
      [part,records[part].get(student.uid)?.fields]));
    if (!Object.values(cells).some(Boolean)) continue;
    const result=calculateScore(exam.parts,cells);
    const {score}=result;
    if (score !== null) marks.push({id:student.uid,data:()=>({marks:score}),result});
  }
  const rows=await rankingRows(batch,students,marks);
  if(!privateView)return rows;
  const details=new Map(marks.map(m=>[m.id,sections(m.result)]));
  return rows.map(row=>({...row,sections:details.get(privateView.get(row.alias))}));

}

export async function readParts(ref,parts) {
  const records = {};
  for (const id of Object.keys(parts)) {
    const snap = await ref.collection('parts').doc(id).collection('marks').get({source:'server'});
    records[id] = new Map(snap.docs.map(doc => [doc.id,doc.data()]));
  }
  return records;
}

export async function adminRows(exam,batch,students,aliases) {
  if (exam.parts) return buildRows(exam,await readParts(exam.ref,exam.parts),batch,students,aliases);
  const marks = await exam.ref.collection('marks').get({source:'server'});
  return percentRows(exam,await rankingRows(batch,students,marks.docs));
}

export async function sharedRows(exam) {
  if (!visibleBoard(exam)) return [];
  const board = await exam.ref.collection('rankings').doc('published').get({source:'server'});
  if(!board.exists || !Array.isArray(board.data().rows))return null;
  return percentRows(exam,board.data().rows);
}

export function summary(scores) {
  const values = scores.filter(Number.isFinite).sort((a,b) => a-b);
  const n = values.length;
  if (!n) return null;
  const mid = Math.floor(n/2);
  return {count:n,mean:values.reduce((a,b)=>a+b,0)/n,
    median:n%2 ? values[mid] : (values[mid-1]+values[mid])/2, best:values[n-1]};
}
