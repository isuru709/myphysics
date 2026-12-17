import { renderMarkup } from '../../services/render.js';
import { secureURL } from '../../services/access.js';
// ================================================
// Admin - Flyers Management - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog } from '../../utils.js';

export async function renderAdminFlyers(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Flyers', `
    <div class="page-header">
      <div>
        <h1>📢 Dashboard Flyers</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch — Manage promotional flyers (Max 4)</p>
      </div>
      <button class="btn btn-primary" id="create-flyer-btn">+ Add Flyer</button>
    </div>
    
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th style="width: 80px;">Order</th>
            <th style="width: 120px;">Image</th>
            <th>Title</th>
            <th>Link</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="flyers-tbody">
          <tr><td colspan="5" style="text-align:center;padding:2rem;">Loading...</td></tr>
        </tbody>
      </table>
    </div>

    <div id="flyer-modal-container"></div>
  `));
  attachLayoutListeners();

  let flyers = [];

  async function loadFlyers() {
    try {
      const snap = await db.collection('batches').doc(batch).collection('flyers').orderBy('order').get();
      flyers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      
      const createBtn = document.getElementById('create-flyer-btn');
      if (flyers.length >= 4) {
        createBtn.disabled = true;
        createBtn.title = "Maximum 4 flyers reached";
      } else {
        createBtn.disabled = false;
        createBtn.title = "";
      }
      
      renderTable();
    } catch (err) {
      console.error('Load flyers error:', err);
      document.getElementById('flyers-tbody').innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--error-400);">Failed to load flyers</td></tr>`;
    }
  }

  function renderTable() {
    const tbody = document.getElementById('flyers-tbody');
    if (flyers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">📢</div><div class="empty-state-title">No flyers yet</div><div class="empty-state-text">Click "+ Add Flyer" to create one</div></div></td></tr>`;
      return;
    }
    
    renderMarkup(tbody, flyers.map((f, index) => `
      <tr>
        <td style="font-weight: bold; color: var(--accent-400);">${f.order}</td>
        <td>
          <div style="width: 80px; height: 50px; background-image: url('${secureURL(f.imageUrl)}'); background-size: cover; background-position: center; border-radius: 4px; border: 1px solid var(--glass-border);"></div>
        </td>
        <td>${f.title || '<span style="color:var(--neutral-500);font-style:italic;">None</span>'}</td>
        <td>${f.link ? `<a href="${secureURL(f.link)}" target="_blank" style="color:var(--cyan-400);text-decoration:none;">Link</a>` : '<span style="color:var(--neutral-500);font-style:italic;">None</span>'}</td>
        <td>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm move-up" data-id="${f.id}" ${index === 0 ? 'disabled' : ''}>⬆️</button>
            <button class="btn btn-ghost btn-sm move-down" data-id="${f.id}" ${index === flyers.length - 1 ? 'disabled' : ''}>⬇️</button>
            <button class="btn btn-ghost btn-sm delete-flyer" data-id="${f.id}">🗑️</button>
          </div>
        </td>
      </tr>
    `).join(''));

    // Reorder up
    tbody.querySelectorAll('.move-up').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const index = flyers.findIndex(f => f.id === id);
        if (index > 0) {
          await swapOrder(flyers[index], flyers[index - 1]);
        }
      });
    });

    // Reorder down
    tbody.querySelectorAll('.move-down').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const index = flyers.findIndex(f => f.id === id);
        if (index < flyers.length - 1) {
          await swapOrder(flyers[index], flyers[index + 1]);
        }
      });
    });

    // Delete
    tbody.querySelectorAll('.delete-flyer').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (await confirmDialog('Delete this flyer?')) {
          await db.collection('batches').doc(batch).collection('flyers').doc(btn.dataset.id).delete();
          showToast('Flyer deleted', 'success');
          loadFlyers();
        }
      });
    });
  }

  async function swapOrder(f1, f2) {
    const batchUpdate = db.batch();
    const ref1 = db.collection('batches').doc(batch).collection('flyers').doc(f1.id);
    const ref2 = db.collection('batches').doc(batch).collection('flyers').doc(f2.id);
    
    batchUpdate.update(ref1, { order: f2.order });
    batchUpdate.update(ref2, { order: f1.order });
    
    try {
      await batchUpdate.commit();
      loadFlyers();
    } catch (err) {
      showToast('Failed to reorder: ' + err.message, 'error');
    }
  }

  // Create flyer modal
  document.getElementById('create-flyer-btn').addEventListener('click', () => {
    if (flyers.length >= 4) {
      showToast('Maximum of 4 flyers allowed. Please delete one first.', 'warning');
      return;
    }
    
    const mc = document.getElementById('flyer-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay" id="flyer-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Add New Flyer</h3>
            <button class="modal-close" id="close-flyer-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Image URL <span style="color:var(--error-400);">*</span></label>
              <input type="url" class="form-input" id="f-image" placeholder="https://example.com/image.jpg" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Title (Optional)</label>
              <input type="text" class="form-input" id="f-title" placeholder="e.g., Upcoming Seminar!" />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Link (Optional)</label>
              <input type="url" class="form-input" id="f-link" placeholder="https://example.com" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-flyer">Cancel</button>
            <button class="btn btn-primary" id="save-flyer">Add Flyer</button>
          </div>
        </div>
      </div>
    `;

    const closeModal = () => mc.innerHTML = '';
    document.getElementById('close-flyer-modal').onclick = closeModal;
    document.getElementById('cancel-flyer').onclick = closeModal;
    document.getElementById('flyer-overlay').onclick = (e) => { if (e.target === e.currentTarget) closeModal(); };

    document.getElementById('save-flyer').addEventListener('click', async () => {
      const imageUrl = document.getElementById('f-image').value.trim();
      const title = document.getElementById('f-title').value.trim();
      const link = document.getElementById('f-link').value.trim();

      if (!secureURL(imageUrl) || (link && !secureURL(link))) return showToast('Use valid HTTPS links for the image and destination.', 'warning');
      if (!imageUrl) {
        showToast('Image URL is required', 'error');
        return;
      }

      const btn = document.getElementById('save-flyer');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Saving...';

      // Find highest order to place at end
      const maxOrder = flyers.length > 0 ? Math.max(...flyers.map(f => f.order)) : 0;

      try {
        await db.collection('batches').doc(batch).collection('flyers').add({
          imageUrl,
          title,
          link,
          order: maxOrder + 1,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        showToast('Flyer added!', 'success');
        closeModal();
        loadFlyers();
      } catch (err) {
        showToast('Error: ' + err.message, 'error');
        btn.disabled = false;
        btn.innerHTML = 'Add Flyer';
      }
    });
  });

  await loadFlyers();
}

