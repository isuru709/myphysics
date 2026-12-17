import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Rankings - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, getInitials } from '../../utils.js';

const CATEGORIES = [
  { id: 'main', label: 'Main Tests' },
  { id: 'mock', label: 'Mock Tests' },
  { id: 'unit_paper', label: 'Unit Paper Tests' },
  { id: 'full_paper', label: 'Full Paper Tests' },
];

export async function renderAdminRankings(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Rankings', `
    <div class="page-header">
      <div>
        <h1>🏆 Rankings & Leaderboard</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch</p>
      </div>
    </div>
    <div class="filter-bar">
      <div class="form-group">
        <label>Category *</label>
        <select class="form-select" id="rank-category">
          ${CATEGORIES.map((c, i) => `<option value="${c.id}" ${i === 0 ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Test</label>
        <select class="form-select" id="rank-test">
          <option value="__cumulative__">Cumulative Average</option>
        </select>
      </div>
      <div class="form-group">
        <label>District</label>
        <select class="form-select" id="rank-district">
          <option value="">All Districts</option>
          <option value="Matara">Matara</option>
          <option value="Hambantota/Tangalle">Hambantota/Tangalle</option>
        </select>
      </div>
      <div class="form-group">
        <label>Stream</label>
        <select class="form-select" id="rank-stream">
          <option value="">All Streams</option>
          <option value="Mathematics">Mathematics</option>
          <option value="Biology">Biology</option>
        </select>
      </div>
      <button class="btn btn-primary" id="apply-filters" style="align-self:flex-end;">Apply</button>
    </div>
    <div id="swing-bar-section" class="card mb-6" style="text-align:center;">
      <h4 style="margin-bottom:0.5rem;">🏆 Top 3</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:1rem;">Top performers based on selected filters</p>
      <div class="swing-bar-container" id="swing-bar"></div>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Reg. No</th><th>Stream</th><th>District</th><th>Marks / Avg</th></tr></thead>
        <tbody id="ranking-tbody"><tr><td colspan="6" style="text-align:center;padding:2rem;">Select filters and click Apply</td></tr></tbody>
      </table>
    </div>
  `));
  attachLayoutListeners();

  let students = [];
  let allTests = [];

  async function loadStudents() {
    try {
      const snap = await db.collection('users')
        .where('role', '==', 'student').where('alYear', '==', batch).where('status', '==', 'approved').get();
      students = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (err) {
      console.error('Rankings load error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('ranking-tbody'), `<tr><td colspan="6"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load data'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div></td></tr>`);
    }
  }

  async function loadTestsForCategory(category) {
    try {
      // Fetch all tests, filter client-side to avoid composite index
      const snap = await db.collection('batches').doc(batch).collection('tests').get();
      // Admin sees ALL tests (locked and unlocked)
      allTests = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .filter(t => t.category === category);
      const testSelect = document.getElementById('rank-test');
      const currentVal = testSelect.value; // preserve current selection
      renderMarkup(testSelect, `<option value="__cumulative__">Cumulative Average</option>` +
        allTests.map(t => `<option value="${t.id}">${t.name}</option>`).join(''));
      // Restore selection if still valid
      if ([...testSelect.options].some(o => o.value === currentVal)) {
        testSelect.value = currentVal;
      }
    } catch (err) {
      console.error('Rankings load tests error:', err);
    }
  }

  async function calculateRankings() {
    const category = document.getElementById('rank-category').value;
    const testId = document.getElementById('rank-test').value;
    const district = document.getElementById('rank-district').value;
    const stream = document.getElementById('rank-stream').value;

    await loadTestsForCategory(category);

    // Get marks
    let studentMarks = {};

    if (testId === '__cumulative__') {
      // Fetch ALL test marks in parallel (fast!)
      const marksSnapshots = await Promise.all(
        allTests.map(t => db.collection('batches').doc(batch).collection('tests').doc(t.id).collection('marks').get())
      );
      marksSnapshots.forEach(snap => {
        snap.docs.forEach(d => {
          const data = d.data();
          if (!studentMarks[d.id]) studentMarks[d.id] = { total: 0, count: 0, uid: d.id };
          studentMarks[d.id].total += data.marks || 0;
          studentMarks[d.id].count += 1;
        });
      });
      Object.values(studentMarks).forEach(sm => { sm.avg = sm.count > 0 ? sm.total / sm.count : 0; });
    } else {
      // Single test marks
      const snap = await db.collection('batches').doc(batch).collection('tests').doc(testId).collection('marks').get();
      snap.docs.forEach(d => {
        const data = d.data();
        studentMarks[d.id] = { total: data.marks || 0, count: 1, avg: data.marks || 0, uid: d.id };
      });
    }

    // Merge with student data
    let ranked = Object.values(studentMarks).map(sm => {
      const student = students.find(s => s.uid === sm.uid);
      if (!student) return null;
      return { ...student, avgMarks: Math.round(sm.avg * 100) / 100 };
    }).filter(Boolean);

    // Apply filters
    if (district) ranked = ranked.filter(s => s.district === district);
    if (stream) ranked = ranked.filter(s => s.stream === stream);

    // Sort by marks descending
    ranked.sort((a, b) => b.avgMarks - a.avgMarks);

    // Render Swing Bar (Top 3 with filters applied)
    renderSwingBar(ranked.slice(0, 3));

    // Render ranking table
    renderRankingTable(ranked);
  }

  function renderSwingBar(top3) {
    const swingBar = document.getElementById('swing-bar');
    if (top3.length === 0) {
      swingBar.innerHTML = '<p style="color:var(--neutral-500);padding:2rem;">No data available</p>';
      return;
    }

    // For 1 student: just show as 1st
    if (top3.length === 1) {
      const s = top3[0];
      renderMarkup(swingBar, `
        <div class="swing-bar-item gold" style="--delay: 0.1s;">
          ${s.profilePhotoUrl
          ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:0.1s">`
          : `<div class="swing-bar-avatar" style="--delay:0.1s;display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:0.1s">${display(s.fullName)}</div>
          <div class="swing-bar-rank" style="--delay:0.1s">${s.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:0.1s">📍 ${display(s.district || '')}</div>
          <div class="swing-bar-bar" style="--delay:0.1s"><span class="swing-bar-crown">👑</span>1st</div>
        </div>`);
      return;
    }

    // For 2 students: gold then silver
    if (top3.length === 2) {
      const order = [top3[1], top3[0]]; // silver, gold
      const cls = ['silver', 'gold'];
      const labels = ['2nd', '1st'];
      const delays = ['0.3s', '0.1s'];
      renderMarkup(swingBar, order.map((s, i) => `
        <div class="swing-bar-item ${cls[i]}" style="--delay: ${delays[i]};">
          ${s.profilePhotoUrl
          ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">`
          : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:${delays[i]}">${display(s.fullName)}</div>
          <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${display(s.district || '')}</div>
          <div class="swing-bar-bar" style="--delay:${delays[i]}">${cls[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}${labels[i]}</div>
        </div>
      `).join(''));
      return;
    }

    // For 3 students: podium layout (2nd, 1st, 3rd)
    const order = [top3[1], top3[0], top3[2]];
    const classes = ['silver', 'gold', 'bronze'];
    const labels = ['2nd', '1st', '3rd'];
    const delays = ['0.3s', '0.1s', '0.5s'];

    renderMarkup(swingBar, order.map((s, i) => `
      <div class="swing-bar-item ${classes[i]}" style="--delay: ${delays[i]};">
        ${s.profilePhotoUrl
        ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">`
        : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
        <div class="swing-bar-name" style="--delay:${delays[i]}">${display(s.fullName)}</div>
        <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
        <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${display(s.district || '')}</div>
        <div class="swing-bar-bar" style="--delay:${delays[i]}">
          ${classes[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}
          ${labels[i]}
        </div>
      </div>
    `).join(''));
  }

  function renderRankingTable(ranked) {
    const tbody = document.getElementById('ranking-tbody');
    if (ranked.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No rankings available</p></div></td></tr>';
      return;
    }
    renderMarkup(tbody, ranked.map((s, i) => `
      <tr>
        <td>
          <span style="font-weight:700;font-size:var(--fs-lg);${i === 0 ? 'color:var(--gold)' : i === 1 ? 'color:var(--silver)' : i === 2 ? 'color:var(--bronze)' : 'color:var(--neutral-300)'}">
            ${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}
          </span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}">` : getInitials(s.fullName)}
            </div>
            <span style="font-weight:500;">${display(s.fullName)}</span>
          </div>
        </td>
        <td style="font-family:monospace;color:var(--cyan-400);">${display(s.registrationNo)}</td>
        <td>${display(s.stream)}</td>
        <td>${display(s.district)}</td>
        <td style="font-weight:700;color:var(--white);font-size:var(--fs-lg);">${s.avgMarks}</td>
      </tr>
    `).join(''));
  }

  // Event listeners — auto-filter on any change
  document.getElementById('apply-filters').addEventListener('click', calculateRankings);
  document.getElementById('rank-category').addEventListener('change', async (e) => {
    await loadTestsForCategory(e.target.value);
    calculateRankings();
  });
  document.getElementById('rank-test').addEventListener('change', calculateRankings);
  document.getElementById('rank-district').addEventListener('change', calculateRankings);
  document.getElementById('rank-stream').addEventListener('change', calculateRankings);

  await loadStudents();
  await loadTestsForCategory('main');
  calculateRankings();
}

