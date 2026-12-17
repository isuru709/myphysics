// ================================================
// Student Marks - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';

const CATEGORIES = [
  { id: 'main', label: 'Main Tests', icon: '📄' },
  { id: 'mock', label: 'Mock Tests', icon: '📋' },
  { id: 'unit_paper', label: 'Unit Paper', icon: '📑' },
  { id: 'full_paper', label: 'Full Paper', icon: '📚' },
];

export async function renderStudentMarks(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear;
  container.innerHTML = renderDashboardLayout('My Marks', `
    <div class="page-header">
      <h1>📝 My Marks</h1>
    </div>
    <div class="tabs mb-6" id="marks-tabs">
      ${CATEGORIES.map((c, i) => `<button class="tab ${i === 0 ? 'active' : ''}" data-cat="${c.id}">${c.icon} ${c.label}</button>`).join('')}
    </div>
    <div id="marks-content">
      <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
  `);
  attachLayoutListeners();

  let currentCategory = 'main';

  async function loadMarks() {
    const el = document.getElementById('marks-content');
    el.innerHTML = '<div class="skeleton skeleton-card" style="height:200px;"></div>';

    try {
      // Fetch all tests, filter client-side to avoid composite index
      const allSnap = await db.collection('batches').doc(batch).collection('tests').get();
      const unlocked = allSnap.docs
        .map(d => ({ id: d.id, ref: d.ref, ...d.data() }))
        .filter(t => t.category === currentCategory && t.locked === true)
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });

      if (unlocked.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No results available</div><div class="empty-state-text">Results will appear here once your teacher releases them</div></div>';
        return;
      }

      let rows = [];
      for (const test of unlocked) {
        const markDoc = await db.collection('batches').doc(batch).collection('tests').doc(test.id).collection('marks').doc(profile.uid).get();
        rows.push({
          name: test.name,
          marks: markDoc.exists ? markDoc.data().marks : null,
        });
      }

      el.innerHTML = `
      <div class="table-container">
        <table class="data-table">
          <thead><tr><th>#</th><th>Test Name</th><th>Marks</th></tr></thead>
          <tbody>
            ${rows.map((r, i) => `
              <tr>
                <td>${i + 1}</td>
                <td>${r.name}</td>
                <td style="font-weight:700;color:${r.marks !== null ? 'var(--accent-400)' : 'var(--neutral-500)'};">
                  ${r.marks !== null ? r.marks : '—'}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${rows.some(r => r.marks !== null) ? `
        <div class="card mt-4" style="display:flex;gap:2rem;justify-content:center;">
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Average</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--accent-400);">
              ${(rows.filter(r => r.marks !== null).reduce((a, r) => a + r.marks, 0) / rows.filter(r => r.marks !== null).length).toFixed(1)}
            </div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Highest</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--success-400);">
              ${Math.max(...rows.filter(r => r.marks !== null).map(r => r.marks))}
            </div>
          </div>
          <div style="text-align:center;">
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Tests</div>
            <div style="font-size:var(--fs-2xl);font-weight:700;color:var(--cyan-500);">
              ${rows.filter(r => r.marks !== null).length}
            </div>
          </div>
        </div>
      ` : ''}
    `;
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
