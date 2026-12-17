import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Homework Management - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate, starRatingHTML, debounce } from '../../utils.js';

export async function renderAdminHomework(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Homework', `
    <div class="page-header">
      <div>
        <h1>📚 Homework Management</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch</p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-secondary" id="set-reminder-btn">📢 Set Reminder</button>
        <button class="btn btn-primary" id="create-hw-btn">+ Create Homework</button>
      </div>
    </div>
    <div class="card mb-6" id="reminder-section" style="display:none;">
      <div class="reminder-banner">
        <span class="reminder-banner-icon">📢</span>
        <span class="reminder-banner-text" id="reminder-text"></span>
        <button class="btn btn-ghost btn-sm" id="clear-reminder" style="margin-left:auto;">✕ Clear</button>
      </div>
    </div>
    <div id="homework-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <hr style="border-color:var(--glass-border);margin:2rem 0;">
    <h3 style="margin-bottom:1rem;">✅ Mark Homework Completion</h3>
    <div class="card">
      <div class="filter-bar" style="margin-bottom:1.5rem;">
        <div class="form-group" style="flex:1;min-width:200px;">
          <label class="form-label">Search Student by Index</label>
          <input type="text" class="form-input" id="hw-student-search" placeholder="Enter registration number..." />
        </div>
        <div class="form-group" style="min-width:200px;">
          <label class="form-label">Homework</label>
          <select class="form-select" id="hw-select"></select>
        </div>
        <button class="btn btn-primary" id="hw-search-btn" style="align-self:flex-end;">Search</button>
      </div>
      <div id="hw-student-result"></div>
    </div>
    <div id="hw-modal-container"></div>
  `));
  attachLayoutListeners();

  let homeworks = [];

  async function loadHomeworks() {
    try {
      const snap = await db.collection('batches').doc(batch).collection('homework')
        .orderBy('createdAt', 'desc').get();
      homeworks = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderHomeworks();
      // Populate homework select
      const select = document.getElementById('hw-select');
      renderMarkup(select, homeworks.map(h => `<option value="${h.id}">${display(h.title)}</option>`).join(''));
    } catch (err) {
      console.error('Homework load error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('homework-list'), `<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load homework'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div>`);
    }
  }

  function renderHomeworks() {
    const el = document.getElementById('homework-list');
    if (homeworks.length === 0) {
      el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-title">No homework created</div></div>';
      return;
    }
    renderMarkup(el, homeworks.map(h => `
      <div class="homework-card mb-4">
        <div class="homework-status-icon pending">📚</div>
        <div style="flex:1;">
          <h4 style="font-size:var(--fs-base);">${display(h.title)}</h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;">${h.description || ''}</p>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">Due: ${formatDate(h.dueDate)} · Created: ${formatDate(h.createdAt)}</p>
        </div>
        <button class="btn btn-ghost btn-sm delete-hw" data-id="${h.id}">🗑️</button>
      </div>
    `).join(''));

    el.querySelectorAll('.delete-hw').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (await confirmDialog('Delete this homework?')) {
          await db.collection('batches').doc(batch).collection('homework').doc(btn.dataset.id).delete();
          showToast('Homework deleted', 'success');
          loadHomeworks();
        }
      });
    });
  }

  // Load reminder
  async function loadReminder() {
    try {
      const doc = await db.collection('batches').doc(batch).collection('settings').doc('reminder').get();
      if (doc.exists && doc.data().active) {
        document.getElementById('reminder-section').style.display = 'block';
        document.getElementById('reminder-text').textContent = doc.data().text;
      }
    } catch (e) { }
  }

  // Set reminder
  document.getElementById('set-reminder-btn').addEventListener('click', () => {
    const mc = document.getElementById('hw-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay" id="reminder-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>📢 Set Reminder Notice</h3>
            <button class="modal-close" id="close-reminder">✕</button>
          </div>
          <div class="modal-body">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">This notice will appear on all student dashboards.</p>
            <div class="form-group">
              <label class="form-label">Reminder Message</label>
              <textarea class="form-textarea" id="reminder-input" placeholder='e.g., "Submit Thermodynamics Tute by Friday"'></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-reminder">Cancel</button>
            <button class="btn btn-primary" id="save-reminder">Set Reminder</button>
          </div>
        </div>
      </div>`;
    document.getElementById('close-reminder').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-reminder').onclick = () => mc.innerHTML = '';
    document.getElementById('save-reminder').onclick = async () => {
      const text = document.getElementById('reminder-input').value.trim();
      if (!text) { showToast('Enter a message', 'error'); return; }
      await db.collection('batches').doc(batch).collection('settings').doc('reminder').set({ text, active: true });
      showToast('Reminder set', 'success');
      mc.innerHTML = '';
      loadReminder();
    };
  });

  document.getElementById('clear-reminder').addEventListener('click', async () => {
    await db.collection('batches').doc(batch).collection('settings').doc('reminder').set({ text: '', active: false });
    document.getElementById('reminder-section').style.display = 'none';
    showToast('Reminder cleared', 'success');
  });

  // Create homework
  document.getElementById('create-hw-btn').addEventListener('click', () => {
    const mc = document.getElementById('hw-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Create Homework</h3>
            <button class="modal-close" id="close-hw-create">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="hw-title" placeholder="e.g., Mechanics Problem Set 3" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="hw-desc" placeholder="Details about the homework..."></textarea>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Due Date</label>
              <input type="date" class="form-input" id="hw-due" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-hw">Cancel</button>
            <button class="btn btn-primary" id="save-hw">Create</button>
          </div>
        </div>
      </div>`;
    document.getElementById('close-hw-create').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-hw').onclick = () => mc.innerHTML = '';
    document.getElementById('save-hw').onclick = async () => {
      const title = document.getElementById('hw-title').value.trim();
      if (!title) { showToast('Enter a title', 'error'); return; }
      await db.collection('batches').doc(batch).collection('homework').add({
        title,
        description: document.getElementById('hw-desc').value.trim(),
        dueDate: document.getElementById('hw-due').value || null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      showToast('Homework created', 'success');
      mc.innerHTML = '';
      loadHomeworks();
    };
  });

  // Search student & mark completion
  async function searchStudent() {
    const regNo = document.getElementById('hw-student-search').value.trim();
    const hwId = document.getElementById('hw-select').value;
    if (!regNo || !hwId) return;

    const resultEl = document.getElementById('hw-student-result');
    resultEl.innerHTML = '<p style="color:var(--neutral-400);font-size:var(--fs-sm);">Searching...</p>';

    const snap = await db.collection('users')
      .where('registrationNo', '==', regNo).where('alYear', '==', batch).limit(1).get();
    if (snap.empty) {
      resultEl.innerHTML = '<p style="color:var(--error-400);font-size:var(--fs-sm);">Student not found</p>';
      return;
    }

    const student = { uid: snap.docs[0].id, ...snap.docs[0].data() };
    const compDoc = await db.collection('batches').doc(batch).collection('homework').doc(hwId).collection('completions').doc(student.uid).get();
    const completion = compDoc.exists ? compDoc.data() : null;

    renderMarkup(resultEl, `
      <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:var(--glass-bg);border-radius:var(--radius-md);border:1px solid var(--glass-border);">
        <div class="user-avatar" style="width:44px;height:44px;">${student.profilePhotoUrl ? `<img src="${student.profilePhotoUrl}">` : (student.fullName || '?')[0]}</div>
        <div style="flex:1;">
          <div style="font-weight:600;">${display(student.fullName)}</div>
          <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${display(student.registrationNo)} · ${display(student.stream)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:1rem;">
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:var(--fs-sm);">
            <input type="checkbox" id="hw-completed" ${completion?.completed ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--success-500);">
            Completed
          </label>
          <div id="hw-stars">${starRatingHTML(completion?.rating || 0, false, 'hw-rating')}</div>
          <button class="btn btn-primary btn-sm" id="save-completion">Save</button>
        </div>
      </div>`);

    // Star rating interaction
    document.querySelectorAll('#hw-stars .star').forEach(star => {
      star.addEventListener('click', () => {
        const val = parseInt(star.dataset.value);
        document.querySelectorAll('#hw-stars .star').forEach((s, i) => {
          s.classList.toggle('filled', i < val);
        });
      });
    });

    document.getElementById('save-completion').addEventListener('click', async () => {
      const completed = document.getElementById('hw-completed').checked;
      const filledStars = document.querySelectorAll('#hw-stars .star.filled').length;
      await db.collection('batches').doc(batch).collection('homework').doc(hwId).collection('completions').doc(student.uid).set({
        completed, rating: filledStars, updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      showToast('Completion saved', 'success');
    });
  }

  // Auto-search: button click + debounced input + dropdown change
  document.getElementById('hw-search-btn').addEventListener('click', searchStudent);
  let hwSearchTimer;
  document.getElementById('hw-student-search').addEventListener('input', () => {
    clearTimeout(hwSearchTimer);
    hwSearchTimer = setTimeout(searchStudent, 500);
  });
  document.getElementById('hw-select').addEventListener('change', searchStudent);

  await loadReminder();
  await loadHomeworks();
}

