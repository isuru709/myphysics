// ================================================
// Admin - Instructor Management - Physics LMS
// ================================================
import { db, auth } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate, getInitials } from '../../utils.js';

export async function renderAdminInstructors(container) {
  container.innerHTML = renderDashboardLayout('Instructors', `
    <div class="page-header">
      <div>
        <h1>👨‍🏫 Instructor Management</h1>
        <p class="page-header-subtitle">Only the Super Admin can register instructors</p>
      </div>
      <button class="btn btn-primary" id="add-teacher-btn">+ Add Instructor</button>
    </div>
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr><th>Name</th><th>Email</th><th>Marks Access</th><th>Joined</th><th>Actions</th></tr>
        </thead>
        <tbody id="teachers-tbody">
          <tr><td colspan="5" style="text-align:center;padding:2rem;"><div class="skeleton skeleton-text" style="width:200px;margin:0 auto;"></div></td></tr>
        </tbody>
      </table>
    </div>
    <div id="teacher-modal-container"></div>
  `);
  attachLayoutListeners();

  let teachers = [];

  async function loadTeachers() {
    try {
      const snap = await db.collection('users').where('role', 'in', ['sub-teacher', 'instructor']).get();
      teachers = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
      renderTable();
    } catch (err) {
      console.error('Instructors load error:', err);
      const isPermission = err.message?.includes('permission');
      document.getElementById('teachers-tbody').innerHTML = `<tr><td colspan="5"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load data'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div></td></tr>`;
    }
  }

  function renderTable() {
    const tbody = document.getElementById('teachers-tbody');
    if (teachers.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">👨‍🏫</div><div class="empty-state-title">No instructors yet</div><div class="empty-state-text">Click "+ Add Instructor" to register one</div></div></td></tr>`;
      return;
    }
    tbody.innerHTML = teachers.map(t => `
      <tr>
        <td><div style="display:flex;align-items:center;gap:10px;">
          <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">${getInitials(t.fullName)}</div>
          <span style="font-weight:500;">${t.fullName}</span>
        </div></td>
        <td style="color:var(--neutral-400);">${t.email}</td>
        <td>
          <button class="btn btn-sm ${t.canEditMarks ? 'btn-success' : 'btn-secondary'} toggle-marks" data-uid="${t.uid}" data-can-edit="${!!t.canEditMarks}">
            ${t.canEditMarks ? '✅ Yes' : '❌ No'}
          </button>
        </td>
        <td style="color:var(--neutral-400);font-size:var(--fs-sm);">${formatDate(t.createdAt)}</td>
        <td><button class="btn btn-ghost btn-sm delete-teacher" data-uid="${t.uid}" title="Remove">🗑️</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.delete-teacher').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (await confirmDialog('Remove this instructor? They will lose all access.')) {
          const uid = btn.dataset.uid;
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span>';

          try {
            // Delete user document from Firestore
            await db.collection('users').doc(uid).delete();

            // Note: Firebase Auth account can't be deleted from client-side
            // The account will remain in Auth but won't have a profile, so login will show error

            showToast('Instructor removed from system', 'success');
            teachers = teachers.filter(t => t.uid !== uid);
            renderTable();
          } catch (err) {
            console.error('Delete teacher error:', err);
            showToast('Error removing: ' + err.message, 'error');
            btn.disabled = false;
            btn.textContent = '🗑️';
          }
        }
      });
    });

    tbody.querySelectorAll('.toggle-marks').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.uid;
        const current = btn.dataset.canEdit === 'true';
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>';
        try {
          await db.collection('users').doc(uid).update({ canEditMarks: !current });
          showToast(`Marks access ${!current ? 'granted' : 'revoked'}`, 'success');
          const t = teachers.find(x => x.uid === uid);
          if (t) t.canEditMarks = !current;
          renderTable();
        } catch (err) {
          showToast('Failed to update: ' + err.message, 'error');
          btn.disabled = false;
          btn.innerHTML = current ? '✅ Yes' : '❌ No';
        }
      });
    });
  }

  // Add teacher modal
  document.getElementById('add-teacher-btn').addEventListener('click', () => {
    const mc = document.getElementById('teacher-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay" id="teacher-modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Register Instructor</h3>
            <button class="modal-close" id="close-teacher-modal">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Full Name</label>
              <input type="text" class="form-input" id="teacher-name" placeholder="Teacher's full name" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-input" id="teacher-email" placeholder="teacher@email.com" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Password</label>
              <input type="password" class="form-input" id="teacher-password" placeholder="Min 6 characters" required minlength="6" />
            </div>
            <div class="form-group mb-4" style="display:flex;align-items:center;gap:8px;">
              <input type="checkbox" id="teacher-can-edit-marks" style="width:16px;height:16px;accent-color:var(--primary-500);" />
              <label class="form-label" style="margin:0;cursor:pointer;" for="teacher-can-edit-marks">Can edit marks (access Tests & Marks)</label>
            </div>
            <div style="background:var(--warning-bg);border:1px solid rgba(245,158,11,0.2);border-radius:var(--radius-md);padding:0.75rem;margin-bottom:1rem;">
              <p style="font-size:var(--fs-xs);color:var(--warning-400);">⚠️ Important: Creating an instructor account will briefly sign you out. You will need to log back in.</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-teacher">Cancel</button>
            <button class="btn btn-primary" id="save-teacher">Register Teacher</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('close-teacher-modal').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-teacher').onclick = () => mc.innerHTML = '';
    document.getElementById('teacher-modal-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };

    document.getElementById('save-teacher').addEventListener('click', async () => {
      const name = document.getElementById('teacher-name').value.trim();
      const email = document.getElementById('teacher-email').value.trim();
      const password = document.getElementById('teacher-password').value;
      const canEditMarks = document.getElementById('teacher-can-edit-marks').checked;
      if (!name || !email || password.length < 6) { showToast('Please fill all fields correctly', 'error'); return; }

      const btn = document.getElementById('save-teacher');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Creating...';

      try {
        // Save current admin info
        const adminEmail = store.get('userProfile')?.email;

        // Create instructor account
        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await db.collection('users').doc(cred.user.uid).set({
          role: 'instructor',
          status: 'approved',
          email: email,
          fullName: name,
          canEditMarks: canEditMarks,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });

        showToast('Instructor registered! Please log back in.', 'success', 5000);
        mc.innerHTML = '';
        // The admin gets signed out — redirect to login
        setTimeout(() => { window.location.hash = '#/login'; window.location.reload(); }, 1500);
      } catch (error) {
        showToast(error.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Register Teacher';
      }
    });
  });

  await loadTeachers();
}

