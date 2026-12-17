const columns = {
  mcq: ['mcq_marks'],
  se: ['Q1', 'Q2', 'Q3', 'Q4'],
  essay: ['Q5', 'Q6', 'Q7', 'Q8', 'Q9_A', 'Q9_B', 'Q10_A', 'Q10_B']
};

export function headersFor(part, fields) {
  const names = columns[part]?.filter(k => Object.hasOwn(fields || {}, k));
  if (!names?.length || names.length !== Object.keys(fields).length) {
    throw new Error('Check the question configuration for this part.');
  }
  return ['index_number', ...names];
}

export function rosterByIndex(roster) {
  const result = new Map();
  for (const student of roster) {
    const id = String(student.registrationNo ?? '').trim();
    if (!id || /^[=+@-]|[\x00-\x1f]/.test(id)) {
      throw new Error('Correct missing or unsafe registration numbers before importing.');
    }
    if (result.has(id)) throw new Error('Resolve duplicate registration numbers in this batch first.');
    result.set(id, student);
  }
  return result;
}

export function templateRows(headers, roster) {
  return [headers, ...Array.from(rosterByIndex(roster).keys(), id =>
    [id, ...Array(headers.length - 1).fill('')])];
}

export function encodeCsv(rows) {
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  return '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';
}

export function downloadCsv(rows, name) {
  const blob = new Blob([encodeCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name + '.csv';
  document.body.append(link);
  try { link.click(); }
  finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
}

// Parse comma-separated text without converting student IDs into numbers.
export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], value = '', quoted = false, closed = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') value += ch;
      else if (text[i + 1] === '"') { value += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (ch === ',' || ch === '\n' || ch === '\r') {
      row.push(value);
      value = '';
      closed = false;
      if (ch !== ',') {
        rows.push(row);
        row = [];
        if (ch === '\r' && text[i + 1] === '\n') i++;
      }
    } else if (closed) throw new Error('Unexpected text after closing quote.');
    else if (ch === '"') {
      if (value) throw new Error('Unexpected quote in CSV.');
      quoted = true;
    } else value += ch;
  }
  if (quoted) throw new Error('Unclosed CSV quote.');
  if (row.length || value || closed) rows.push([...row, value]);
  return rows;
}
