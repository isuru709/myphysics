import {validatePlan, validatePart} from './physics.js';

export const scoringVersion = 'physics-equal-papers-v1';
export const hasScoring = exam => exam.engine === 3 && exam.scoringVersion === scoringVersion;
export const fullPaper = exam => !!(hasScoring(exam) && exam.parts?.mcq && exam.parts.se && exam.parts.essay);
export const scoreText = result => result.score === null ? result.state : result.score.toFixed(2) + '%';

const labels = {mcq:'MCQ', se:'Structured', essay:'Essays'};
const fmt = n => Number(n.toFixed(4));
export function calculateScore(parts, records) {
  validatePlan(parts);
  const raw = {};
  const lines = [];
  let missing = false;
  let absent = false;
  for (const id of ['mcq','se','essay']) {
    const part = parts[id];
    if (!part) continue;
    const fields = records[id] || {};
    try { validatePart(id,part,fields,true); }
    catch (error) {
      missing = true;
      lines.push(labels[id] + ' · ' + error.message);
      continue;
    }
    const cells = Object.entries(fields);
    if (cells.some(([,v]) => v.status === 'absent')) {
      absent = true;
      lines.push(labels[id] + ' AB');
      continue;
    }
    // The denominator includes only the selected alternatives, even for a zero.
    let earned = 0, max = 0;
    for (const [key,v] of cells) {
      if (v.status !== 'scored') continue;
      earned += v.mark;
      max += part.fields[key].max;
    }
    if (!Number.isFinite(max) || max <= 0) throw new Error('Invalid total maximum.');
    raw[id] = {earned,max};
    lines.push(labels[id] + ' ' + fmt(earned) + '/' + fmt(max));
  }
  if (missing || absent) return {state:missing ? 'Incomplete' : 'Absent',score:null,raw,lines};

  const written = ['se','essay'].filter(id => raw[id]);
  const weight = raw.mcq && written.length ? 50 : 100;
  let total = 0;
  if (raw.mcq) {
    total = raw.mcq.earned / raw.mcq.max * weight;
    if (written.length) lines.push('Paper I ' + fmt(total) + '/50');
  }
  if (written.length) {
    const earned = written.reduce((sum,k) => sum + raw[k].earned,0);
    const max = written.reduce((sum,k) => sum + raw[k].max,0);
    if (!Number.isFinite(max)) throw new Error('Invalid written maximum.');
    const points = earned / max * weight;
    raw.written = {earned,max};
    lines.push('Paper II ' + fmt(earned) + '/' + fmt(max) + ' → ' + fmt(points) + '/' + weight);
    total += points;
  }
  // Keep full precision until the final percentage.
  return {state:'Complete',score:Math.round((total + 1e-10) * 100) / 100,raw,lines};
}
