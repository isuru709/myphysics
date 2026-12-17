import { headersFor } from './marks-csv.js';

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function groups(fields) {
  const result = new Map();
  for (const key of Object.keys(fields)) {
    const q = key.split('_')[0];
    if (!result.has(q)) result.set(q, []);
    result.get(q).push(key);
  }
  return result;
}

export function validatePlan(parts) {
  check(parts && Object.keys(parts).length, 'Choose at least one part.');
  for (const [id, part] of Object.entries(parts)) {
    headersFor(id, part.fields);
    for (const [key, field] of Object.entries(part.fields)) {
      check(Number.isFinite(field.max) && field.max > 0, key + ' needs a positive maximum.');
    }
    if (id === 'mcq') {
      check(Number.isInteger(part.count) && part.count >= 1 && part.count <= 200, 'Use 1–200 MCQs.');
      check(Number.isInteger(part.choices) && part.choices >= 2 && part.choices <= 9, 'Use 2–9 choices.');
    }
    if (id === 'essay') {
      const questions = groups(part.fields);
      check(Number.isInteger(part.selectionCount) && part.selectionCount >= 1 &&
        part.selectionCount <= questions.size, 'Choose between 1 and ' + questions.size + ' essays.');
      for (const [q, keys] of questions) {
        if (['Q9','Q10'].includes(q)) {
          check(keys.length === 2, q + ' requires maxima for A and B.');
          check(['either','both'].includes(part.mode), 'Choose the rule for Q9 and Q10.');
        }
      }
    }
  }
}

export function combine(previous, patch) {
  const merged = {...previous};
  for (const [key, cell] of Object.entries(patch)) {
    if (cell.status !== 'preserve') merged[key] = {status:cell.status, mark:cell.mark};
  }
  return merged;
}

// Zero is a deliberate attempt. Blank optional alternatives never consume a choice.
export function validatePart(id, part, fields, final = false) {
  const keys = Object.keys(part.fields);
  const scored = new Set();
  let absent = 0;
  for (const [key, cell] of Object.entries(fields)) {
    check(keys.includes(key), 'Unexpected question ' + key);
    if (cell.status === 'scored') {
      check(Number.isFinite(cell.mark) && cell.mark >= 0 && cell.mark <= part.fields[key].max,
        'Invalid mark for ' + key);
      scored.add(key);
    } else {
      check(['absent','pending'].includes(cell.status) && cell.mark === null, 'Invalid status for ' + key);
      if (cell.status === 'absent') absent++;
    }
  }
  if (absent) {
    check(!scored.size && (!final || absent === keys.length), 'Use AB for every field of an absent section.');
    return;
  }
  if (id !== 'essay') {
    if (final) check(scored.size === keys.length, 'Missing ' + keys.filter(k => !scored.has(k)).join(', '));
    return;
  }
  let attempts = 0;
  for (const [q, options] of groups(part.fields)) {
    const count = options.filter(k => scored.has(k)).length;
    if (!count) continue;
    attempts++;
    if (part.mode === 'both') {
      if (final) check(count === options.length, q + ' needs both A and B.');
    } else check(count === 1, q + ' accepts A or B. Clear the other mark.');
  }
  check(attempts <= part.selectionCount && (!final || attempts === part.selectionCount),
    'Expected ' + part.selectionCount + ' essays, found ' + attempts + '.');
}

export function answerHeaders(part) {
  validatePlan({mcq:part});
  return ['index_number', ...Array.from({length:part.count}, (_,i) => 'MCQ' + (i+1))];
}

// The answer key and raw responses stay in the current page.
export function gradeSheet(rows, part, input, onStats) {
  const headers = answerHeaders(part);
  check(rows[0]?.length === headers.length && headers.every((h,i) => h === String(rows[0][i]).trim()),
    'Use the answer template with MCQ columns in order.');
  const valid = v => /^[1-9]$/.test(v) && Number(v) <= part.choices;
  const key = input.trim().split(/[\s,]+/);
  check(key.length === part.count && key.every(valid),
    'Enter ' + part.count + ' answers from 1 to ' + part.choices + ' separated by spaces or commas.');
  const result = [['index_number','mcq_marks']];
  const stats=key.map((_,i)=>({question:i+1,correct:0,blank:0,total:0}));
  rows.slice(1).forEach((row, i) => {
    if (row.every(v => !String(v).trim())) return;
    check(row.length === headers.length, 'Check column count in row ' + (i+2));
    const values = row.slice(1).map(v => String(v).trim().toUpperCase());
    let score = '';
    if (values[0] === 'AB' && values.slice(1).every(v => !v || v === 'AB')) score = 'AB';
    else if (values.some(Boolean)) {
      const bad = values.findIndex(v => v && v !== '-' && !valid(v));
      check(bad === -1, 'Invalid choice in row ' + (i+2) + ', MCQ' + (bad+1));
      values.forEach((v,j)=>{
        stats[j].total++;
        if(v===key[j])stats[j].correct++;
        if(!v||v==='-')stats[j].blank++;
      });
      const correct = values.filter((v,j) => v === key[j]).length;
      score = Number((correct / part.count * part.fields.mcq_marks.max).toFixed(4));
      if (correct === part.count) score = part.fields.mcq_marks.max;
    }
    result.push([row[0], score]);
  });
  onStats?.(stats);
  return result;
}

export function validateResults(parts, records) {
  validatePlan(parts);
  const ids = new Set(Object.values(records).flatMap(map => [...map.keys()]));
  check(ids.size, 'Import results before publishing.');
  for (const uid of ids) {
    const label = Object.values(records).find(map => map.has(uid)).get(uid).studentId;
    for (const [id, part] of Object.entries(parts)) {
      try { validatePart(id, part, records[id].get(uid)?.fields || {}, true); }
      catch (error) { throw new Error('Index ' + label + ' · ' + id.toUpperCase() + ' · ' + error.message); }
    }
  }
  return ids.size;
}
