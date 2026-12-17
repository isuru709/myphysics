import { renderMarkup } from '../../services/render.js';
// ================================================
// Course Materials (Student View)
// ================================================
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';

export function renderStudentMaterials(container) {
  const content = `
    <div class="card">
      <div class="card-header" style="display:flex;justify-content:space-between;align-items:center;">
        <h3>Course Materials</h3>
      </div>
      <div class="card-body">
        <div id="materials-container" style="display:flex;flex-direction:column;gap:1.5rem;">
          <div class="text-center" style="padding:2rem;"><span class="spinner"></span> Loading materials...</div>
        </div>
      </div>
    </div>
  `;

  renderMarkup(container, renderDashboardLayout('Course Materials', content));
  attachLayoutListeners();
  loadMaterials();
}

async function loadMaterials() {
  const container = document.getElementById('materials-container');
  const batch = store.get('selectedBatch');

  if (!batch) {
    container.innerHTML = `<div class="empty-state">No batch selected.</div>`;
    return;
  }

  try {
    const snapshot = await db.collection('batches').doc(batch).collection('materials')
      .orderBy('createdAt', 'desc')
      .get();

    if (snapshot.empty) {
      container.innerHTML = `
        <div class="empty-state" style="text-align:center;padding:3rem 1rem;background:var(--glass-bg);border:1px dashed var(--glass-border);border-radius:var(--radius-lg);">
          <div style="font-size:3rem;margin-bottom:1rem;opacity:0.5;">📁</div>
          <h3 style="color:var(--neutral-300);">No materials yet</h3>
          <p style="color:var(--neutral-500);font-size:var(--fs-sm);">Check back later for course materials and notes.</p>
        </div>
      `;
      return;
    }

    const grouped = {};
    snapshot.forEach(doc => {
      const data = doc.data();
      const month = data.month || 'Other';
      if (!grouped[month]) grouped[month] = [];
      grouped[month].push(data.name);
    });

    let html = '';
    for (const [month, items] of Object.entries(grouped)) {
      html += `
        <div class="material-group" style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1.5rem;">
          <h4 style="color:var(--primary-400);margin-bottom:1rem;font-size:var(--fs-md);border-bottom:1px solid var(--glass-border);padding-bottom:0.5rem;">${month}</h4>
          <ul style="list-style-type:disc;padding-left:1.5rem;display:flex;flex-direction:column;gap:0.5rem;">
            ${items.map(item => `
              <li style="color:var(--neutral-200);font-size:var(--fs-sm);">${item}</li>
            `).join('')}
          </ul>
        </div>
      `;
    }

    renderMarkup(container, html);
  } catch (err) {
    renderMarkup(container, `<div class="empty-state" style="color:var(--error-400);">Failed to load materials: ${err.message}</div>`);
  }
}
