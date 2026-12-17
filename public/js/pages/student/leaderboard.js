// ================================================
// Student Leaderboard - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { getInitials } from '../../utils.js';

const CATEGORIES = [
  { id: 'main', label: 'Main Tests' },
  { id: 'mock', label: 'Mock Tests' },
  { id: 'unit_paper', label: 'Unit Paper Tests' },
  { id: 'full_paper', label: 'Full Paper Tests' },
];

export async function renderStudentLeaderboard(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear;
  container.innerHTML = renderDashboardLayout('Leaderboard', `
    <div class="page-header"><h1>🏆 Leaderboard</h1></div>
    <div class="filter-bar">
      <div class="form-group">
        <label>Category *</label>
        <select class="form-select" id="lb-category">
          ${CATEGORIES.map((c, i) => `<option value="${c.id}" ${i === 0 ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Test</label>
        <select class="form-select" id="lb-test"><option value="__cumulative__">Cumulative Average</option></select>
      </div>
      <div class="form-group">
        <label>District</label>
        <select class="form-select" id="lb-district"><option value="">All Districts</option><option value="Matara">Matara</option><option value="Hambantota/Tangalle">Hambantota/Tangalle</option></select>
      </div>
      <div class="form-group">
        <label>Stream</label>
        <select class="form-select" id="lb-stream"><option value="">All Streams</option><option value="Mathematics">Mathematics</option><option value="Biology">Biology</option></select>
      </div>
      <button class="btn btn-primary" id="lb-apply" style="align-self:flex-end;">Apply</button>
    </div>
    <div class="card mb-6" style="text-align:center;" id="swing-bar-card">
      <h4 style="margin-bottom:0;">🏆 Top 3</h4>
      <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:0;">Top performers based on selected filters</p>
      <div class="swing-bar-container" id="lb-swing-bar"></div>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Stream</th><th>District</th><th>Marks / Avg</th></tr></thead>
        <tbody id="lb-tbody"><tr><td colspan="5" style="text-align:center;padding:2rem;">Select filters and click Apply</td></tr></tbody>
      </table>
    </div>
  `);
  attachLayoutListeners();

  let students = [];
  let allTests = [];

  async function loadStudents() {
    const snap = await db.collection('users')
      .where('role', '==', 'student').where('alYear', '==', batch).where('status', '==', 'approved').get();
    students = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
  }

  async function loadTestOptions(cat) {
    // Fetch all tests, filter client-side to avoid composite index
    const snap = await db.collection('batches').doc(batch).collection('tests').get();
    // Students see only locked (finalized) tests
    allTests = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(t => t.category === cat && t.locked === true);
    const testSelect = document.getElementById('lb-test');
    const currentVal = testSelect.value; // preserve current selection
    testSelect.innerHTML = `<option value="__cumulative__">Cumulative Average</option>` +
      allTests.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    // Restore selection if still valid
    if ([...testSelect.options].some(o => o.value === currentVal)) {
      testSelect.value = currentVal;
    }
  }

  async function calculate() {
    const cat = document.getElementById('lb-category').value;
    const testId = document.getElementById('lb-test').value;
    const district = document.getElementById('lb-district').value;
    const stream = document.getElementById('lb-stream').value;

    // Load tests for category if not already loaded
    if (allTests.length === 0 || allTests[0]?.category !== cat) {
      await loadTestOptions(cat);
    }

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
      const snap = await db.collection('batches').doc(batch).collection('tests').doc(testId).collection('marks').get();
      snap.docs.forEach(d => {
        studentMarks[d.id] = { total: d.data().marks || 0, count: 1, avg: d.data().marks || 0, uid: d.id };
      });
    }

    let ranked = Object.values(studentMarks).map(sm => {
      const student = students.find(s => s.uid === sm.uid);
      if (!student) return null;
      return { ...student, avgMarks: Math.round(sm.avg * 100) / 100 };
    }).filter(Boolean);

    ranked.sort((a, b) => b.avgMarks - a.avgMarks);

    // Apply filters to everything
    if (district) ranked = ranked.filter(s => s.district === district);
    if (stream) ranked = ranked.filter(s => s.stream === stream);

    // Swing bar: Top 3 (with filters)
    renderSwingBar(ranked.slice(0, 3));

    const tbody = document.getElementById('lb-tbody');
    if (ranked.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No rankings available</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = ranked.map((s, i) => {
      const isMe = s.uid === profile.uid;
      return `<tr class="${isMe ? 'highlight' : ''}">
        <td><span style="font-weight:700;${i === 0 ? 'color:var(--gold)' : i === 1 ? 'color:var(--silver)' : i === 2 ? 'color:var(--bronze)' : ''}">${i < 3 ? ['🥇', '🥈', '🥉'][i] : '#' + (i + 1)}</span></td>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="user-avatar" style="width:32px;height:32px;font-size:0.65rem;">${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}">` : getInitials(s.fullName)}</div>
          <span style="font-weight:${isMe ? '700' : '500'};${isMe ? 'color:var(--cyan-400);' : ''}">${s.fullName} ${isMe ? '(You)' : ''}</span>
        </div></td>
        <td>${s.stream}</td>
        <td>${s.district}</td>
        <td style="font-weight:700;color:var(--white);">${s.avgMarks}</td>
      </tr>`;
    }).join('');
  }

  function renderSwingBar(top3) {
    const el = document.getElementById('lb-swing-bar');
    if (top3.length === 0) { el.innerHTML = '<p style="color:var(--neutral-500);padding:2rem;">No data</p>'; return; }
    // For 1 student: just show as 1st
    if (top3.length === 1) {
      const s = top3[0];
      el.innerHTML = `
            <div class="swing-bar-item gold" style="--delay:0.1s">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:0.1s">` : `<div class="swing-bar-avatar" style="--delay:0.1s;display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:0.1s">${s.fullName}</div>
              <div class="swing-bar-rank" style="--delay:0.1s">${s.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:0.1s">📍 ${s.district || ''}</div>
              <div class="swing-bar-bar" style="--delay:0.1s"><span class="swing-bar-crown">👑</span>1st</div>
            </div>`;
      return;
    }
    // For 2 students: show gold then silver
    if (top3.length === 2) {
      const order = [top3[1], top3[0]]; // silver, gold
      const cls = ['silver', 'gold'];
      const labels = ['2nd', '1st'];
      const delays = ['0.3s', '0.1s'];
      el.innerHTML = order.map((s, i) => `
            <div class="swing-bar-item ${cls[i]}" style="--delay:${delays[i]}">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">` : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:${delays[i]}">${s.fullName}</div>
              <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${s.district || ''}</div>
              <div class="swing-bar-bar" style="--delay:${delays[i]}">${cls[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}${labels[i]}</div>
            </div>
            `).join('');
      return;
    }
    // For 3 students: podium layout (2nd, 1st, 3rd)
    const order = [top3[1], top3[0], top3[2]];
    const cls = ['silver', 'gold', 'bronze'];
    const labels = ['2nd', '1st', '3rd'];
    const delays = ['0.3s', '0.1s', '0.5s'];
    el.innerHTML = order.map((s, i) => `
        <div class="swing-bar-item ${cls[i]}" style="--delay:${delays[i]}">
          ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">` : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:${delays[i]}">${s.fullName}</div>
          <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${s.district || ''}</div>
          <div class="swing-bar-bar" style="--delay:${delays[i]}">${cls[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}${labels[i]}</div>
        </div>
        `).join('');
  }

  // Auto-filter on any change
  document.getElementById('lb-apply').addEventListener('click', calculate);
  document.getElementById('lb-category').addEventListener('change', async (e) => {
    await loadTestOptions(e.target.value);
    calculate();
  });
  document.getElementById('lb-test').addEventListener('change', calculate);
  document.getElementById('lb-district').addEventListener('change', calculate);
  document.getElementById('lb-stream').addEventListener('change', calculate);

  await loadStudents();
  await loadTestOptions('main');
  calculate();
}
