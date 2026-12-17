import {sectionLabels,sections,supportsSection} from '../../services/analytics.js';
import { summary } from '../../services/rankings.js';
import { calculateScore, hasScoring, scoreText } from '../../services/scoring.js';
import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, formatDate } from '../../utils.js';

let analysisVersion = 0;
let testDoc = null;
let roster = [];
let allMarks = {}; // partId -> studentUid -> fields

export async function renderExamAnalysis(container, params) {
  const version = ++analysisVersion;
  const testId = params.testId || new URLSearchParams(window.location.hash.split('?')[1]).get('testId');
  if (!testId) { window.location.hash = '#/admin/tests'; return; }
  
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Exam Analysis', `
    <div class="page-header">
      <div>
        <h1>📈 Exam Analysis</h1>
        <p class="page-header-subtitle">Loading data...</p>
      </div>
      <button class="btn btn-secondary" id="exam-back">Back</button>
    </div>
    <div id="analysis-content">
       <div class="skeleton skeleton-card" style="height:300px;"></div>
    </div>
  `));
  attachLayoutListeners();
  document.getElementById('exam-back').onclick = () => window.history.back();

  try {
    const snap = await db.collection('batches').doc(batch).collection('tests').doc(testId).get();
    if (version !== analysisVersion) return;
    if (!snap.exists) throw new Error('Test not found');
    testDoc = { id: snap.id, ...snap.data() };
    
    // Load roster
    const usersSnap = await db.collection('users').where('role', '==', 'student').where('alYear', '==', batch).get();
    if (version !== analysisVersion) return;
    roster = usersSnap.docs.map(d => ({ ...d.data(), uid:d.id })).filter(s => s.status === 'approved' && !s.banned);
    allMarks = {};

    // Load marks for all parts
    const parts = Object.keys(testDoc.parts || {});
    for (const p of parts) {
       const mSnap = await db.collection('batches').doc(batch).collection('tests').doc(testId).collection('parts').doc(p).collection('marks').get();
       if (version !== analysisVersion) return;
       const m = Object.create(null);
       mSnap.forEach(d => { m[d.id] = d.data(); });
       allMarks[p] = m;
    }

    if(container.querySelector('#analysis-content')?.isConnected)renderAnalysisUI();
  } catch(e) {
    if (version !== analysisVersion || !document.getElementById('analysis-content')) return;
    renderMarkup(document.getElementById('analysis-content'), `<div class="card"><p class="text-error">${display(e.message)}</p></div>`);
  }
}

function calculateFieldStats(partId, fieldName, maxMark) {
  let scoredCount = 0;
  let sumScored = 0;
  let absentCount = 0;
  let pendingMissingCount = 0;

  roster.forEach(s => {
     const studentPart = allMarks[partId]?.[s.uid];
     const fieldData = studentPart?.fields?.[fieldName];
     
     if (!fieldData || fieldData.status === 'pending') {
         pendingMissingCount++;
     } else if (fieldData.status === 'absent') {
         absentCount++;
     } else if (fieldData.status === 'scored') {
         scoredCount++;
         sumScored += fieldData.mark;
     }
  });

  const averageRaw = scoredCount > 0 ? (sumScored / scoredCount) : 0;
  const averagePercentage = (maxMark > 0 && scoredCount > 0) ? (averageRaw / maxMark) * 100 : 0;

  return {
     scoredCount,
     absentCount,
     pendingMissingCount,
     averageRaw,
     averagePercentage,
     sumScored
  };
}

function renderAnalysisUI() {
  const el = document.getElementById('analysis-content');
  const parts = Object.keys(testDoc.parts || {});
  const subtitle=el.closest('.main-content')?.querySelector('.page-header-subtitle');
  if(subtitle)subtitle.textContent=testDoc.name||'Exam results';
  if (parts.length === 0) {
    el.innerHTML = `<div class="card"><p>Legacy single-part exam. Use original marks view.</p></div>`;
    return;
  }

  // Calculate stats for all fields
  const statsTableRows = [],questions=[];
  
  if (testDoc.parts.mcq && testDoc.parts.mcq.enabled!==false) {
     const f = testDoc.parts.mcq.fields['mcq_marks'];
     const st = calculateFieldStats('mcq', 'mcq_marks', f.max);
     statsTableRows.push(buildStatRow('MCQ Total', f.max, st));
  }
  
  // SE
  if (testDoc.parts.se && testDoc.parts.se.enabled!==false) {
     ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => {
         const f = testDoc.parts.se.fields[q];
         if (f) {
            const st = calculateFieldStats('se', q, f.max);
            if(st.scoredCount)questions.push({q,...st});
            statsTableRows.push(buildStatRow(`SE ${q}`, f.max, st));
         }
     });
  }
  
  // Essay
  if (testDoc.parts.essay && testDoc.parts.essay.enabled!==false) {
     ['Q5', 'Q6', 'Q7', 'Q8', 'Q9_A', 'Q9_B', 'Q10_A', 'Q10_B'].forEach(q => {
         const f = testDoc.parts.essay.fields[q];
         if (f) {
            const st = calculateFieldStats('essay', q, f.max);
            if(st.scoredCount)questions.push({q,...st});
            statsTableRows.push(buildStatRow(`Essay ${q}`, f.max, st));
         }
     });
  }

  renderMarkup(el, `
    <div class="card mb-4">
      <h3 style="margin-bottom:0.5rem;">${display(testDoc.name)}</h3>
      <div style="font-size:var(--fs-sm);color:var(--neutral-400);display:flex;gap:1rem;flex-wrap:wrap;">
         <span><strong>Type:</strong> ${display(testDoc.typeId)}</span>
         <span><strong>Batch:</strong> ${store.get('selectedBatch')}</span>
         <span><strong>Created:</strong> ${formatDate(testDoc.createdAt)}</span>
         <span><strong>Status:</strong> ${testDoc.status === 'confirmed' ? '<span class="badge badge-success">Confirmed</span>' : '<span class="badge badge-warning">Unconfirmed Scoring</span>'}</span>
         <span><strong>Enabled Parts:</strong> ${parts.map(p => p.toUpperCase()).join(', ')}</span>
      </div>
    </div>
    
    ${hasScoring(testDoc) ? renderTotals() : ''}
    <div class="card mb-4">
      ${questions.length?`<h4>Written questions · lowest mean first</h4>
        <p>Only attempted questions count. Compare the sample sizes before interpreting optional answers.</p>
        ${questions.sort((a,b)=>a.averagePercentage-b.averagePercentage).map(r=>bar(r.q,r.averagePercentage,r.scoredCount)).join('')}`:''}
      <h4 style="margin-bottom:1rem;">📊 Question-Level Averages (Enabled Parts)</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-bottom:1rem;">
         * Average of scored answers only. Pending, absent, and missing records are excluded from denominators. Optional questions may represent different student groups and cannot automatically be compared as difficulty measures.
      </p>
      <div class="table-container" style="overflow-x:auto;">
         <table class="data-table" style="font-size:12px; white-space:nowrap;">
            <thead>
               <tr>
                  <th>Field</th>
                  <th>Max</th>
                  <th>Avg Raw</th>
                  <th>Avg %</th>
                  <th>Scored</th>
                  <th>Absent</th>
                  <th>Pending / Not selected</th>
               </tr>
            </thead>
            <tbody>
               ${statsTableRows.join('')}
            </tbody>
         </table>
      </div>
    </div>

    <div class="card mb-4" id="scoring-config-section">
      <h4 style="margin-bottom:1rem;">⚙️ Final Scoring Configuration</h4>
      ${renderScoringConfigUI()}
    </div>
  `);
  
  if (testDoc.engine !== 3 && testDoc.status !== 'confirmed') {
     document.getElementById('btn-confirm-scoring').onclick = confirmScoring;
  }
}

function buildStatRow(label, max, st) {
  const rawStr = st.scoredCount === 0 ? '<span class="text-muted">No marks available</span>' : st.averageRaw.toFixed(2);
  const pctStr = st.scoredCount === 0 ? '-' : st.averagePercentage.toFixed(2) + '%';
  return `<tr>
    <td><strong>${label}</strong></td>
    <td>${max}</td>
    <td style="color:var(--cyan-400);font-weight:600;">${rawStr}</td>
    <td>${pctStr}</td>
    <td>${st.scoredCount}</td>
    <td>${st.absentCount}</td>
    <td>${st.pendingMissingCount}</td>
  </tr>`;
}

function bar(name,mean,n){
  return `<div class="score-bar"><span>${name}</span><progress max="100" value="${mean}"></progress>
    <span>${mean.toFixed(2)}% · n = ${n}</span></div>`;
}

function renderTotals() {
  const breakdown=Object.keys(sectionLabels).filter(k=>supportsSection(testDoc,k)).map(k=>({key:k,values:[]}));
  const scores = [];
  let absent = 0, incomplete = 0;
  const rows = roster.map(student => {
    const fields = Object.fromEntries(Object.keys(testDoc.parts).map(id =>
      [id,allMarks[id]?.[student.uid]?.fields]));
    if (!Object.values(fields).some(Boolean)) return '';
    const result = calculateScore(testDoc.parts,fields);
    if (result.score !== null) {
      scores.push(result.score);
      const points=sections(result);
      for(const item of breakdown)item.values.push(points[item.key]);
    }
    else if (result.state === 'Absent') absent++;
    else incomplete++;
    return `<tr><td>${display(student.registrationNo)}</td><td>${display(student.fullName)}</td>
      <td style="white-space:normal">${display(result.lines.join(' · '))}</td>
      <td><strong>${scoreText(result)}</strong></td></tr>`;
  }).join('');
  const stats = summary(scores);
  return `<div class="card mb-4"><h4>${testDoc.locked ? 'Published results' : 'Draft results'}</h4>
    <p>Complete ${scores.length} · Absent ${absent} · Incomplete ${incomplete} · No record ${roster.length-scores.length-absent-incomplete}</p>
    ${stats ? '<p>Average ' + stats.mean.toFixed(2) + '% · Median ' + stats.median.toFixed(2) + '% · Highest ' + stats.best.toFixed(2) + '%</p>' : ''}
    ${stats?`<h4>Class averages before weighting · completed papers</h4>
      ${breakdown.map(({key,values})=>bar(sectionLabels[key],summary(values).mean,values.length)).join('')}`:''}
    <div class="table-container"><table class="data-table">
    <thead><tr><th>Index</th><th>Student</th><th>Mark breakdown</th><th>Final</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="4">No marks yet</td></tr>'}</tbody></table></div></div>`;
}

function renderScoringConfigUI() {
  if (hasScoring(testDoc)) {
    const both = testDoc.parts.mcq && (testDoc.parts.se || testDoc.parts.essay);
    return both ? '<p>Paper I and Paper II contribute 50% each. Written marks use the combined maximum of the selected questions.</p>' :
      '<p>This paper is scaled to 100% using the maximum of its selected questions.</p>';
  }
  if (testDoc.engine === 3) return '<p>This earlier exam keeps its original question marks. Create a new exam to use weighted percentages.</p>';
  if (testDoc.status === 'confirmed') {
      return `
        <div class="alert alert-success" style="font-size:var(--fs-sm);">
          <strong>Scoring scheme is confirmed.</strong> Overall scores are activated.
        </div>
        <p style="font-size:13px;margin-top:1rem;color:var(--neutral-300);">To alter the scheme, you must create a new revision (Stage 4 constraint - UI for revision creation is pending explicit owner requirements for history diffing).</p>
      `;
  }
  
  // Provide UI to confirm standard 100-scale summing (for Spark demo purposes, we will support a simple common-scale summing logic for enabled parts)
  return `
      <div style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:1rem;">
         The exam is currently <strong>unconfirmed</strong>. Overall totals and percentages will remain pending until a schema is explicitly approved.
      </div>
      <div class="form-group mb-4">
         <label class="form-label">Total Exam Maximum (Target Scale)</label>
         <input type="number" class="form-input" id="conf-total-max" value="100" />
      </div>
      <div class="form-group mb-4">
         <label style="display:flex;align-items:center;gap:8px;font-weight:600;">
            <input type="checkbox" id="conf-strict-pending" checked /> Treat pending parts as incomplete overall
         </label>
      </div>
      <button class="btn btn-primary" id="btn-confirm-scoring">Approve & Confirm Scoring Scheme</button>
  `;
}

async function confirmScoring() {
   const totalMax = parseFloat(document.getElementById('conf-total-max').value);
   if (isNaN(totalMax) || totalMax <= 0) {
      showToast('Invalid target scale.', 'error');
      return;
   }
   
   if (!confirm('Are you sure? Once confirmed, overall results will be calculated using this schema.')) return;
   
   const btn = document.getElementById('btn-confirm-scoring');
   btn.disabled = true;
   btn.textContent = 'Saving...';
   
   try {
      const batch = store.get('selectedBatch');
      await db.collection('batches').doc(batch).collection('tests').doc(testDoc.id).update({
          status: 'confirmed',
          scoringConfig: {
             totalMax,
             strictPending: document.getElementById('conf-strict-pending').checked,
             confirmedAt: firebase.firestore.FieldValue.serverTimestamp(),
             confirmedBy: store.get('user').uid
          }
      });
      showToast('Scoring scheme confirmed!', 'success');
      testDoc.status = 'confirmed';
      if(container.querySelector('#analysis-content')?.isConnected)renderAnalysisUI();
   } catch(e) {
      showToast(e.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Approve & Confirm Scoring Scheme';
   }
}

