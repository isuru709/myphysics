const fs = require('fs');
const path = require('path');

const fixturesDir = path.join(__dirname, '..', 'fixtures');
if (!fs.existsSync(fixturesDir)) fs.mkdirSync(fixturesDir);

// Fixture 1: MCQ (Normal, decimal marks, zero, pending, absent, invalid)
const mcqCsv = `index_number,mcq_marks,extra_col
00123,45.5,ignore me
00124,0,
00125,,
00126,absent,
00127,8abc,
00127,10,
unknown_999,10,`;
fs.writeFileSync(path.join(fixturesDir, 'fixture_mcq.csv'), mcqCsv);

// Fixture 2: SE (Missing/reordered columns)
const seCsv = `Q2,Q1,index_number,Q3,Q4
10,5,00124,15,20
5,5,00123,10,AB`;
fs.writeFileSync(path.join(fixturesDir, 'fixture_se_reordered.csv'), seCsv);

// Fixture 3: Essay (Missing columns, negative values, excess values)
const essayCsv = `index_number,Q5,Q6,Q7
00123,10,-5,2000`;
fs.writeFileSync(path.join(fixturesDir, 'fixture_essay_invalid.csv'), essayCsv);

console.log('CSV Fixtures generated in fixtures/ directory.');
