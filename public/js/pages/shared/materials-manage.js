import { renderMarkup } from '../../services/render.js';
// ================================================
// Course Materials Management (Admin/Instructor)
// ================================================
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { showToast } from '../../utils.js';

export function renderMaterialsManage(container) {
  const content = `
    <div class="card" style="margin-bottom: 2rem;">
      <div class="card-header">
        <h3>Add Course Material</h3>
      </div>
      <div class="card-body">
        <form id="add-material-form" style="display:flex;gap:1rem;align-items:flex-end;flex-wrap:wrap;">
          <div class="form-group" style="flex:1;min-width:200px;">
            <label class="form-label">Material Name</label>
            <input type="text" id="mat-name" class="form-input" placeholder="e.g. Kinematics Notes Part 1" required>
          </div>
          <div class="form-group" style="flex:1;min-width:200px;">
            <label class="form-label">Month</label>
            <input type="text" id="mat-month" class="form-input" placeholder="e.g. January 2026" required>
          </div>
          <button type="submit" class="btn btn-primary" id="add-mat-btn">Add Material</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Existing Materials</h3>
      </div>
      <div class="card-body">
        <div id="materials-list">
          <div class="text-center" style="padding:2rem;"><span class="spinner"></span> Loading...</div>
        </div>
      </div>
    </div>
  `;

  renderMarkup(container, renderDashboardLayout('Manage Course Materials', content));
  attachLayoutListeners();
  
  document.getElementById('add-material-form').addEventListener('submit', handleAddMaterial);
  loadMaterials();
}

async function handleAddMaterial(e) {
  e.preventDefault();
  const name = document.getElementById('mat-name').value.trim();
  const month = document.getElementById('mat-month').value.trim();
  const btn = document.getElementById('add-mat-btn');
  const batch = store.get('selectedBatch');
  const profile = store.get('userProfile');

  if (!batch) {
    showToast('Please select a batch first', 'error');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Adding...';

  try {
    await db.collection('batches').doc(batch).collection('materials').add({
      name,
      month,
      createdBy: profile.uid,
      creatorName: profile.fullName,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    document.getElementById('add-material-form').reset();
    showToast('Material added successfully', 'success');
    loadMaterials();
  } catch (err) {
    showToast('Failed to add: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add Material';
  }
}

async function loadMaterials() {
  const container = document.getElementById('materials-list');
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
      container.innerHTML = `<div class="empty-state">No materials found for this batch.</div>`;
      return;
    }

    const grouped = {};
    snapshot.forEach(doc => {
      const data = doc.data();
      const month = data.month || 'Other';
      if (!grouped[month]) grouped[month] = [];
      grouped[month].push({ id: doc.id, ...data });
    });

    let html = '<div style="display:flex;flex-direction:column;gap:1.5rem;">';
    for (const [month, items] of Object.entries(grouped)) {
      html += `
        <div style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1rem;">
          <h4 style="color:var(--primary-400);margin-bottom:0.75rem;border-bottom:1px solid var(--glass-border);padding-bottom:0.5rem;">${month}</h4>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${items.map(item => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:0.5rem;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);">
                <div>
                  <div style="font-weight:500;font-size:var(--fs-sm);">${item.name}</div>
                  <div style="font-size:var(--fs-xs);color:var(--neutral-500);">Added by ${item.creatorName || 'Unknown'}</div>
                </div>
                <button class="btn btn-sm btn-danger delete-mat" data-id="${item.id}" title="Delete">🗑️</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    html += '</div>';
    
    renderMarkup(container, html);

    // Attach delete listeners
    container.querySelectorAll('.delete-mat').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (confirm('Delete this material entry?')) {
          const id = btn.dataset.id;
          btn.disabled = true;
          try {
            await db.collection('batches').doc(batch).collection('materials').doc(id).delete();
            showToast('Deleted successfully', 'success');
            loadMaterials();
          } catch (err) {
            showToast('Failed to delete: ' + err.message, 'error');
            btn.disabled = false;
          }
        }
      });
    });

  } catch (err) {
    renderMarkup(container, `<div class="empty-state" style="color:var(--error-400);">Failed to load: ${err.message}</div>`);
  }
}
