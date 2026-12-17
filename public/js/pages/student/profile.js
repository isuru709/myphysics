import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
// ================================================
// Student Profile (Editable) - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, getInitials, formatFileSize } from '../../utils.js';
import { updateStudentProfile, changePassword } from '../../auth.js';

export function renderStudentProfile(container) {
  const p = store.get('userProfile');
  renderMarkup(container, renderDashboardLayout('My Profile', `
    <div class="page-header">
      <div>
        <h1>👤 My Profile</h1>
        <p class="page-header-subtitle">View and edit your information</p>
      </div>
    </div>
    <div class="grid-2" style="gap:2rem;">
      <!-- Profile Card -->
      <div class="card">
        <div style="text-align:center;margin-bottom:1.5rem;">
          <div style="position:relative;display:inline-block;">
            <div class="user-avatar" style="width:100px;height:100px;font-size:2rem;margin:0 auto 0.5rem;">${getInitials(p?.fullName)}</div>
          </div>
          <h3 style="margin-top:0.5rem;">${p?.fullName || '—'}</h3>
          <p style="font-size:var(--fs-sm);color:var(--neutral-400);">${display(p?.email || '')}</p>
          <span class="badge badge-success" style="margin-top:0.5rem;">Active Student</span>
        </div>
        <hr style="border-color:var(--glass-border);margin:1rem 0;">
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;">
          ${[
      ['Registration No', p?.registrationNo],
      ['A/L Year', p?.alYear],
      ['Stream', p?.stream],
      ['District', p?.district],
      ['NIC', p?.nic],
    ].map(([l, v]) => `
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${l}</div>
              <div style="font-size:var(--fs-sm);font-weight:600;color:var(--white);">${display(v || '—')}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Edit Form -->
      <div>
        <div class="card mb-4">
          <h4 style="margin-bottom:1rem;">✏️ Edit Personal Info</h4>
          <div class="form-group mb-3">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-input" id="edit-name" value="${display(p?.fullName || '')}" />
          </div>
          <div class="form-row mb-3">
            <div class="form-group">
              <label class="form-label">School</label>
              <input type="text" class="form-input" id="edit-school" value="${display(p?.school || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Hometown</label>
              <input type="text" class="form-input" id="edit-hometown" value="${display(p?.hometown || '')}" />
            </div>
          </div>
          <div class="form-row mb-3">
            <div class="form-group">
              <label class="form-label">Guardian Name</label>
              <input type="text" class="form-input" id="edit-guardian" value="${display(p?.guardianName || '')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Relation</label>
              <input type="text" class="form-input" id="edit-relation" value="${display(p?.guardianRelation || '')}" />
            </div>
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Guardian Contact</label>
            <input type="tel" class="form-input" id="edit-contact" value="${display(p?.guardianContact || '')}" />
          </div>
          <button class="btn btn-primary" id="save-profile">💾 Save Changes</button>
        </div>

        <div class="card">
          <h4 style="margin-bottom:1rem;">🔒 Change Password</h4>
          <div class="form-group mb-3">
            <label class="form-label">Current Password</label>
            <input type="password" class="form-input" id="current-pw" placeholder="Enter current password" />
          </div>
          <div class="form-group mb-3">
            <label class="form-label">New Password</label>
            <input type="password" class="form-input" id="new-pw" placeholder="Min 6 characters" minlength="6" />
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Confirm New Password</label>
            <input type="password" class="form-input" id="confirm-pw" placeholder="Re-enter new password" />
          </div>
          <button class="btn btn-secondary" id="change-pw-btn">🔑 Update Password</button>
        </div>
      </div>
    </div>
  `));
  attachLayoutListeners();

  // ------ Save Profile Changes ------
  document.getElementById('save-profile').addEventListener('click', async () => {
    const btn = document.getElementById('save-profile');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Saving...';

    try {
      const updates = {
        fullName: document.getElementById('edit-name').value.trim(),
        school: document.getElementById('edit-school').value.trim(),
        hometown: document.getElementById('edit-hometown').value.trim(),
        guardianName: document.getElementById('edit-guardian').value.trim(),
        guardianRelation: document.getElementById('edit-relation').value.trim(),
        guardianContact: document.getElementById('edit-contact').value.trim(),
      };

      if (!updates.fullName) { showToast('Name cannot be empty', 'error'); btn.disabled = false; btn.textContent = '💾 Save Changes'; return; }

      await updateStudentProfile(p.uid, updates);
      showToast('Profile updated successfully!', 'success');
      // Re-render with fresh data
      renderStudentProfile(container);
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = '💾 Save Changes';
    }
  });

  // ------ Change Password ------
  document.getElementById('change-pw-btn').addEventListener('click', async () => {
    const currentPw = document.getElementById('current-pw').value;
    const newPw = document.getElementById('new-pw').value;
    const confirmPw = document.getElementById('confirm-pw').value;

    if (!currentPw || !newPw) { showToast('Please fill all password fields', 'error'); return; }
    if (newPw.length < 6) { showToast('New password must be at least 6 characters', 'error'); return; }
    if (newPw !== confirmPw) { showToast('New passwords do not match', 'error'); return; }

    const btn = document.getElementById('change-pw-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Updating...';

    try {
      await changePassword(currentPw, newPw);
      showToast('Password changed successfully!', 'success');
      document.getElementById('current-pw').value = '';
      document.getElementById('new-pw').value = '';
      document.getElementById('confirm-pw').value = '';
      btn.disabled = false;
      btn.textContent = '🔑 Update Password';
    } catch (err) {
      showToast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = '🔑 Update Password';
    }
  });
}
