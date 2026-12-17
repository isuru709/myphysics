import { calculateScore, hasScoring } from './scoring.js';
export const published = batch => batch.collection('tests').where('locked', '==', true);
export function canImport(role, permission, test) {
  if(test?.archived)return false;
  if (test?.parts && (test.locked || test.reviewToken)) return false;
  return role === 'admin' || (['instructor','sub-teacher'].includes(role) &&
    permission === true && test?.locked === false && !!test.parts);
}
export function display(value) {
  return String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
export async function myResult(test, uid) {
  if (!test.parts) {
    const doc = await test.ref.collection('marks').doc(uid).get();
    const score = doc.exists ? doc.data().marks : null;
    return { score: Number.isFinite(score) ? score : null, detail: '' };
  }
  const lines = [];
  const records = {};
  for (const key of ['mcq','se','essay']) {
    const part = test.parts[key];
    if (!part || part.enabled === false) continue;
    const doc = await test.ref.collection('parts').doc(key).collection('marks').doc(uid).get();
    if (!doc.exists) continue;
    const fields = doc.data().fields || {};
    records[key] = fields;
    const values = Object.keys(part.fields || {}).map(question => {
      const cell = fields[question];
      const value = cell?.status === 'absent' ? 'AB' :
        cell?.status === 'scored' && Number.isFinite(cell.mark) ? cell.mark : '—';
      return (question === 'mcq_marks' ? 'MCQ' : question) + ' ' + value;
    });
    if (values.length) lines.push(values.join(' · '));
  }
  if (hasScoring(test) && lines.length) {
    const result = calculateScore(test.parts,records);
    const summary = result.score === null ? [result.state, ...result.lines] : result.lines;
    return {score:result.score, detail:[...summary,...lines.filter(line => !line.startsWith('MCQ '))].join(' · ')};
  }
  return { score: null, detail: lines.join(' / ') };
}

// Keep raw IDs and contact information out of the published leaderboard.
export async function aliasFor(batch, uid) {
  const bytes = new TextEncoder().encode(JSON.stringify([batch, uid]));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash).slice(0, 12)].map(b => b.toString(16).padStart(2,'0')).join('');
}
export async function rankingRows(batch, students, marks) {
  const roster = new Map(students.filter(s => s.status === 'approved' && !s.banned &&
    s.role === 'student' && s.alYear === batch).map(s => [s.uid, s]));
  const rows = [];
  for (const doc of marks) {
    const student = roster.get(doc.id);
    const score = doc.data().marks;
    if (!student || !Number.isFinite(score) || score < 0) continue;
    rows.push({ alias: await aliasFor(batch, doc.id), score,
      district: ['Matara','Hambantota/Tangalle'].includes(student.district) ? student.district : '',
      stream: ['Mathematics','Biology'].includes(student.stream) ? student.stream : '' });
  }
  return rows;
}
export function standings(snapshots, district, stream) {
  const totals = new Map();
  for (const rows of snapshots) {
    const seen = new Set();
    for (const r of rows) {
      if (seen.has(r.alias)) continue;
      if (!/^[0-9a-f]{24}$/.test(r.alias) || !Number.isFinite(r.score)) continue;
      const s = totals.get(r.alias) || {uid:r.alias, fullName:'Student ' + r.alias.slice(0,6),
        district:display(r.district), stream:display(r.stream), sum:0, count:0};
      seen.add(r.alias);
      s.sum += Math.round((r.score + 1e-10)*100);
      s.count++;
      totals.set(r.alias,s);
    }
  }
  const list = [...totals.values()].filter(s => (!district || district === s.district) && (!stream || stream === s.stream));
  list.forEach(s => s.avgMarks = Math.round(s.sum / s.count) / 100);
  list.sort((a,b) => b.avgMarks - a.avgMarks || a.uid.localeCompare(b.uid));
  list.forEach((s,i) => s.rank = i && list[i-1].avgMarks === s.avgMarks ? list[i-1].rank : i+1);
  return list;
}
