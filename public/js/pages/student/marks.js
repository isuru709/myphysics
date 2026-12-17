import { summary, percentRows } from '../../services/rankings.js';
import { fullPaper, hasScoring } from '../../services/scoring.js';
import { renderMarkup } from '../../services/render.js';
import { published, myResult, display } from '../../services/results.js';
// ================================================
// Student Marks - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';

const CATEGORIES = [
  { id: 'all', label: 'All results', icon: '📝' },
  { id: 'main', label: 'Main Tests', icon: '📄' },
  { id: 'mock', label: 'Mock Tests', icon: '📋' },
  { id: 'unit_paper', label: 'Unit Paper', icon: '📑' },
  { id: 'full_paper', label: 'Full Paper', icon: '📚' },
];

function progress(rows) {
  const scored = rows.filter(r=>Number.isFinite(r.percent));
  const stats = summary(scored.map(r=>r.percent));
  if (!stats) return '';
  const change = scored.length>1 ? scored[0].percent - scored[1].percent : null;
  return `<section class="card mb-4">
    <h3>My progress</h3>
    <p>${stats.count} completed · Average ${stats.mean.toFixed(2)}% · Best ${stats.best.toFixed(2)}%</p>
    ${change===null ? '' : '<p>Latest change ' + (change>0?'+':'') + change.toFixed(2) + ' percentage points</p>'}
    <p class="text-muted">Up to six recent results, newest first</p>
    ${scored.slice(0,6).map(r=>`<div style="display:grid;grid-template-columns:minmax(0,1fr) 2fr auto;gap:1rem;align-items:center;margin-top:.65rem">
      <span style="overflow-wrap:anywhere">${r.name}</span>
      <progress aria-label="${r.name}" style="width:100%;accent-color:var(--accent-400)" value="${r.percent}" max="100"></progress>
      <b>${r.percent.toFixed(2)}%</b></div>`).join('')}
  </section>`;
}

export async function renderStudentMarks(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear;
  renderMarkup(container, renderDashboardLayout('My Marks', `
    <div class="page-header">
      <h1>📝 My Marks</h1>
    </div>
    <div class="tabs mb-6" id="marks-tabs">
      ${CATEGORIES.map((c, i) => `<button class="tab ${i === 0 ? 'active' : ''}" data-cat="${c.id}">${c.icon} ${c.label}</button>`).join('')}
    </div>
    <div id="marks-content">
      <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
  `));
  attachLayoutListeners();

  let currentCategory = 'all';
  let version = 0;

  async function loadMarks() {
    const el = document.getElementById('marks-content');
    el.innerHTML = '<div class="skeleton skeleton-card" style="height:200px;"></div>';

    try {
      const request = ++version;
      const category = currentCategory;
      const allSnap = await published(db.collection('batches').doc(batch)).get();
      const unlocked = allSnap.docs
        .map(d => ({ ...d.data(), id: d.id, ref: d.ref }))
        .filter(t => category === 'all' || (category === 'full_paper' && fullPaper(t)) || (t.category || t.typeId) === category)
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });

      if (request !== version) return;
      if (unlocked.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No results available</div><div class="empty-state-text">Results will appear here once your teacher releases them</div></div>';
        return;
      }

      let rows = [];
      for (const test of unlocked) {
        const result = await myResult(test, profile.uid);
        const percent = percentRows(test,[{score:result.score}])[0]?.score;
        rows.push({percent,name:display(test.name),marks:result.score,percentage:hasScoring(test),detail:display(result.detail)});
      }
      if (request !== version) return;
      renderMarkup(el, `
      ${progress(rows)}
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>#</th><th>Test Name</th><th>Marks</th></tr></thead>
          <tbody>
            ${rows.map((r, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${r.name}</td>
                <td style="font-weight:700;color:${r.marks !== null ? 'var(--accent-400)' : 'var(--neutral-500)'};">
                  ${r.marks !== null ? (r.percentage ? r.marks.toFixed(2) + '%' : r.marks) : (r.detail || '—')}
                  ${r.marks !== null && r.detail ? '<div style="font-size:var(--fs-xs);font-weight:400;white-space:normal;">' + r.detail + '</div>' : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `);
    } catch (err) {
      console.error('Load marks error:', err);
      el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">❌</div><div class="empty-state-title">Failed to load marks</div></div>';
    }
  }

  document.querySelectorAll('#marks-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#marks-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentCategory = tab.dataset.cat;
      loadMarks();
    });
  });

  await loadMarks();
}
