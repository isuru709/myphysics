import { renderMarkup } from '../../services/render.js';
import { published, aliasFor, standings } from '../../services/results.js';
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
  renderMarkup(container, renderDashboardLayout('Leaderboard', `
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
      <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:0;">Published single-score tests only. Names are replaced with class aliases.</p>
      <div class="swing-bar-container" id="lb-swing-bar"></div>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Stream</th><th>District</th><th>Marks / Avg</th></tr></thead>
        <tbody id="lb-tbody"><tr><td colspan="5" style="text-align:center;padding:2rem;">Select filters and click Apply</td></tr></tbody>
      </table>
    </div>
  `));
  attachLayoutListeners();

  let allTests = [];
  let version = 0;
  let myAlias;
  const category = document.getElementById('lb-category');
  const testSelect = document.getElementById('lb-test');
  const tbody = document.getElementById('lb-tbody');

  async function loadTestOptions(cat) {
    const request = ++version;
    allTests = [];
    testSelect.replaceChildren(new Option('Cumulative Average', '__cumulative__'));
    const snap = await published(db.collection('batches').doc(batch)).get();
    if (request !== version) return;
    allTests = snap.docs.map(d => ({...d.data(),id:d.id,ref:d.ref}))
      .filter(t => !t.parts && (t.category || t.typeId) === cat);
    for (const test of allTests) testSelect.add(new Option(test.name, test.id));
    await calculate();
  }

  function failed() {
    renderSwingBar([]);
    tbody.innerHTML = '<tr><td colspan="5">Unable to load published rankings. Refresh and retry.</td></tr>';
  }

  async function calculate() {
    const request = ++version;
    const chosen = allTests.filter(t => testSelect.value === '__cumulative__' || testSelect.value === t.id);
    renderSwingBar([]);
    tbody.innerHTML = '<tr><td colspan="5">Loading published rankings…</td></tr>';
    const snapshots = await Promise.all(chosen.map(async test => {
      const doc = await test.ref.collection('rankings').doc('published').get();
      return doc.exists ? doc.data().rows : [];
    }));
    if (request !== version) return;
    const ranked = standings(snapshots, document.getElementById('lb-district').value,
      document.getElementById('lb-stream').value);
    // Swing bar: Top 3 (with filters)
    renderSwingBar(ranked.slice(0, 3));


    if (ranked.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No published leaderboard for these filters.</p></div></td></tr>';
      return;
    }
    renderMarkup(tbody, ranked.map((s, i) => {
      const isMe = s.uid === myAlias;
      return `<tr class="${isMe ? 'highlight' : ''}">
        <td><span style="font-weight:700;${i === 0 ? 'color:var(--gold)' : i === 1 ? 'color:var(--silver)' : i === 2 ? 'color:var(--bronze)' : ''}">${s.rank <= 3 ? ['🥇', '🥈', '🥉'][s.rank-1] : '#' + s.rank}</span></td>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="user-avatar" style="width:32px;height:32px;font-size:0.65rem;">${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}">` : getInitials(s.fullName)}</div>
          <span style="font-weight:${isMe ? '700' : '500'};${isMe ? 'color:var(--cyan-400);' : ''}">${s.fullName} ${isMe ? '(You)' : ''}</span>
        </div></td>
        <td>${s.stream}</td>
        <td>${s.district}</td>
        <td style="font-weight:700;color:var(--white);">${s.avgMarks}</td>
      </tr>`;
    }).join(''));
  }

  function renderSwingBar(top3) {
    const el = document.getElementById('lb-swing-bar');
    if (top3.length === 0) { el.innerHTML = '<p style="color:var(--neutral-500);padding:2rem;">No data</p>'; return; }
    // For 1 student: just show as 1st
    if (top3.length === 1) {
      const s = top3[0];
      renderMarkup(el, `
            <div class="swing-bar-item gold" style="--delay:0.1s">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:0.1s">` : `<div class="swing-bar-avatar" style="--delay:0.1s;display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:0.1s">${s.fullName}</div>
              <div class="swing-bar-rank" style="--delay:0.1s">${s.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:0.1s">📍 ${s.district || ''}</div>
              <div class="swing-bar-bar" style="--delay:0.1s"><span class="swing-bar-crown">👑</span>#${s.rank}</div>
            </div>`);
      return;
    }
    // For 2 students: show gold then silver
    if (top3.length === 2) {
      const order = [top3[1], top3[0]]; // silver, gold
      const cls = ['silver', 'gold'];

      const delays = ['0.3s', '0.1s'];
      renderMarkup(el, order.map((s, i) => `
            <div class="swing-bar-item ${cls[i]}" style="--delay:${delays[i]}">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">` : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
              <div class="swing-bar-name" style="--delay:${delays[i]}">${s.fullName}</div>
              <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
              <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${s.district || ''}</div>
              <div class="swing-bar-bar" style="--delay:${delays[i]}">${cls[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}#${s.rank}</div>
            </div>
            `).join(''));
      return;
    }
    // For 3 students: podium layout (2nd, 1st, 3rd)
    const order = [top3[1], top3[0], top3[2]];
    const cls = ['silver', 'gold', 'bronze'];

    const delays = ['0.3s', '0.1s', '0.5s'];
    renderMarkup(el, order.map((s, i) => `
        <div class="swing-bar-item ${cls[i]}" style="--delay:${delays[i]}">
          ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}" class="swing-bar-avatar" style="--delay:${delays[i]}">` : `<div class="swing-bar-avatar" style="--delay:${delays[i]};display:flex;align-items:center;justify-content:center;background:var(--gradient-primary);font-weight:700;font-size:1.2rem;">${getInitials(s.fullName)}</div>`}
          <div class="swing-bar-name" style="--delay:${delays[i]}">${s.fullName}</div>
          <div class="swing-bar-rank" style="--delay:${delays[i]}">${s.avgMarks} marks</div>
          <div style="font-size:0.7rem;color:var(--neutral-400);--delay:${delays[i]}">📍 ${s.district || ''}</div>
          <div class="swing-bar-bar" style="--delay:${delays[i]}">${cls[i] === 'gold' ? '<span class="swing-bar-crown">👑</span>' : ''}#${s.rank}</div>
        </div>
        `).join(''));
  }

  const refresh = () => calculate().catch(failed);
  category.onchange = () => loadTestOptions(category.value).catch(failed);
  testSelect.onchange = refresh;
  document.getElementById('lb-apply').onclick = refresh;
  document.getElementById('lb-district').onchange = refresh;
  document.getElementById('lb-stream').onchange = refresh;
  try {
    myAlias = await aliasFor(batch,profile.uid);
    await loadTestOptions(category.value);
  } catch { failed(); }
}
