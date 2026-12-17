import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
import { classRoster } from '../../services/roster.js';
// ================================================
// Teacher - Homework Completion - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, starRatingHTML } from '../../utils.js';

export async function renderTeacherHomework(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Homework', `
    <div class="page-header">
      <div>
        <h1>📚 Homework Completion</h1>
        <p class="page-header-subtitle">Search student and mark homework as completed</p>
      </div>
    </div>
    <div class="card">
      <div class="filter-bar" style="margin-bottom:1.5rem;">
        <div class="form-group" style="flex:1;min-width:200px;">
          <label class="form-label">Student Registration No</label>
          <input type="text" class="form-input" id="t-hw-search" placeholder="Enter registration number..." />
        </div>
        <div class="form-group" style="min-width:200px;">
          <label class="form-label">Homework</label>
          <select class="form-select" id="t-hw-select"></select>
        </div>
        <button class="btn btn-primary" id="t-hw-search-btn" style="align-self:flex-end;">Search</button>
      </div>
      <div id="t-hw-result"></div>
    </div>
  `));
  attachLayoutListeners();

  // Load homework list
  const hwSnap = await db.collection('batches').doc(batch).collection('homework')
    .orderBy('createdAt', 'desc').get();
  const homeworks = hwSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  renderMarkup(document.getElementById('t-hw-select'), homeworks.map(h => `<option value="${h.id}">${display(h.title)}</option>`).join(''));

  async function searchStudent() {
    const regNo = document.getElementById('t-hw-search').value.trim();
    const hwId = document.getElementById('t-hw-select').value;
    if (!regNo || !hwId) return;

    const resultEl = document.getElementById('t-hw-result');
    resultEl.innerHTML = '<p class="text-muted" style="font-size:var(--fs-sm);">Searching...</p>';

    const snap = await classRoster(batch).where('registrationNo','==',regNo).limit(2).get();
    if (snap.size > 1) {
      resultEl.textContent = 'Duplicate registration number. Contact the administrator.';
      return;
    }
    if (snap.empty) {
      resultEl.innerHTML = '<p style="color:var(--error-400);">Student not found</p>';
      return;
    }
    const student = { uid: snap.docs[0].id, ...snap.docs[0].data() };
    const compDoc = await db.collection('batches').doc(batch).collection('homework').doc(hwId)
      .collection('completions').doc(student.uid).get();
    const comp = compDoc.exists ? compDoc.data() : null;

    renderMarkup(resultEl, `
      <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);">
        <div class="user-avatar" style="width:44px;height:44px;">${student.profilePhotoUrl ? `<img src="${student.profilePhotoUrl}">` : (student.fullName || '?')[0]}</div>
        <div style="flex:1;">
          <div style="font-weight:600;">${display(student.fullName)}</div>
          <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${display(student.registrationNo)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:1rem;">
          <label style="display:flex;align-items:center;gap:6px;font-size:var(--fs-sm);cursor:pointer;">
            <input type="checkbox" id="t-hw-done" ${comp?.completed ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--success-500);">
            Done
          </label>
          <div id="t-hw-stars">${starRatingHTML(comp?.rating || 0, false)}</div>
          <button class="btn btn-primary btn-sm" id="t-hw-save">Save</button>
        </div>
      </div>`);

    document.querySelectorAll('#t-hw-stars .star').forEach(star => {
      star.addEventListener('click', () => {
        const val = parseInt(star.dataset.value);
        document.querySelectorAll('#t-hw-stars .star').forEach((s, i) => s.classList.toggle('filled', i < val));
      });
    });

    document.getElementById('t-hw-save').addEventListener('click', async () => {
      const completed = document.getElementById('t-hw-done').checked;
      const rating = document.querySelectorAll('#t-hw-stars .star.filled').length;
      await db.collection('batches').doc(batch).collection('homework').doc(hwId)
        .collection('completions').doc(student.uid).set({
          completed, rating, updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
      showToast('Saved!', 'success');
    });
  }

  // Auto-search: button click + debounced input + dropdown change
  document.getElementById('t-hw-search-btn').addEventListener('click', searchStudent);
  let tHwSearchTimer;
  document.getElementById('t-hw-search').addEventListener('input', () => {
    clearTimeout(tHwSearchTimer);
    tHwSearchTimer = setTimeout(searchStudent, 500);
  });
  document.getElementById('t-hw-select').addEventListener('change', searchStudent);
}
