import { maintenance, changeMaintenance } from '../../services/maintenance.js';
import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Settings (Email & Password Change) - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog } from '../../utils.js';
import { sendVerificationEmail } from '../../auth.js';

export async function renderAdminSettings(container) {
  const user = store.get('user');

  renderMarkup(container, renderDashboardLayout('Settings', `
    <div class="page-header">
      <div>
        <h1>⚙️ Account Settings</h1>
        <p class="page-header-subtitle">Manage your account and site availability</p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:1.5rem;">
      <!-- Change Email -->
      <div class="card">
        <h4 style="margin-bottom:1rem;">📧 Change Email</h4>
        <div class="form-group mb-4">
          <label class="form-label">Current Email</label>
          <div style="display:flex;align-items:center;gap:8px;">
            <input type="email" class="form-input" value="${user?.email || ''}" disabled style="opacity:0.6;flex:1;" />
            <span style="font-size:var(--fs-xs);padding:4px 10px;border-radius:var(--radius-full);${user?.emailVerified ? 'background:var(--success-bg);color:var(--success-400);' : 'background:var(--warning-bg);color:var(--warning-400);'}">${user?.emailVerified ? '✅ Verified' : '⚠️ Not Verified'}</span>
          </div>
        </div>
        ${!user?.emailVerified ? `
        <div style="background:var(--warning-bg);border:1px solid rgba(245,158,11,0.2);border-radius:var(--radius-md);padding:0.75rem;margin-bottom:1rem;">
          <p style="font-size:var(--fs-xs);color:var(--warning-400);">⚠️ You must verify your current email before changing it. Click the button below to receive a verification link.</p>
        </div>
        <button class="btn btn-primary" id="verify-email-btn">📧 Send Verification Email</button>
        ` : `
        <div class="form-group mb-4">
          <label class="form-label">New Email</label>
          <input type="email" class="form-input" id="new-email" placeholder="Enter new email address" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">Current Password (to confirm)</label>
          <input type="password" class="form-input" id="email-confirm-password" placeholder="Enter current password" />
        </div>
        <button class="btn btn-primary" id="save-email-btn">Update Email</button>
        `}
      </div>

      <!-- Change Password -->
      <div class="card">
        <h4 style="margin-bottom:1rem;">🔒 Change Password</h4>
        <div class="form-group mb-4">
          <label class="form-label">Current Password</label>
          <input type="password" class="form-input" id="current-password" placeholder="Enter current password" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">New Password</label>
          <input type="password" class="form-input" id="new-password" placeholder="Enter new password (min 6 characters)" />
        </div>
        <div class="form-group mb-4">
          <label class="form-label">Confirm New Password</label>
          <input type="password" class="form-input" id="confirm-password" placeholder="Re-enter new password" />
        </div>
        <button class="btn btn-primary" id="save-password-btn">Update Password</button>
      </div>

      <section class="card" style="grid-column:1/-1">
        <h3>Maintenance mode</h3>
        <p id="maintenance-status" role="status" style="font-weight:600;margin:1rem 0"></p>
        <p style="margin-bottom:1rem">During maintenance, students and instructors in every batch see a maintenance notice. Registration pauses. Approved administrators keep access.</p>
        <button type="button" class="btn btn-primary" style="min-height:44px;white-space:normal" id="maintenance-toggle" disabled>Checking availability…</button>
      </section>
    </div>
  `));
  attachLayoutListeners();

  // Verify current email button (shown when not verified)
  const verifyBtn = document.getElementById('verify-email-btn');
  if (verifyBtn) {
    verifyBtn.addEventListener('click', async () => {
      verifyBtn.disabled = true;
      verifyBtn.innerHTML = '<span class="spinner"></span> Sending...';
      try {
        await sendVerificationEmail();
        showToast('✅ Verification email sent to ' + user.email + '. Check your inbox and click the link, then refresh this page.', 'success');
      } catch (err) {
        showToast('Error: ' + err.message, 'error');
      }
      verifyBtn.disabled = false;
      verifyBtn.textContent = '📧 Send Verification Email';
    });
  }

  // Change Email (shown only when current email is verified)
  const saveEmailBtn = document.getElementById('save-email-btn');
  if (saveEmailBtn) {
    saveEmailBtn.addEventListener('click', async () => {
      const newEmail = document.getElementById('new-email').value.trim();
      const password = document.getElementById('email-confirm-password').value;

      if (!newEmail) { showToast('Please enter a new email', 'error'); return; }
      if (!password) { showToast('Please enter your current password to confirm', 'error'); return; }

      saveEmailBtn.disabled = true;
      saveEmailBtn.innerHTML = '<span class="spinner"></span> Updating...';

      try {
        // Re-authenticate first
        const credential = firebase.auth.EmailAuthProvider.credential(user.email, password);
        await user.reauthenticateWithCredential(credential);

        // Send verification to new email first (Firebase requirement)
        await user.verifyBeforeUpdateEmail(newEmail);

        showToast('✅ Verification email sent to ' + newEmail + '. Check your inbox and click the link to complete the change.', 'success');
        document.getElementById('new-email').value = '';
        document.getElementById('email-confirm-password').value = '';
      } catch (err) {
        let msg = err.message;
        if (err.code === 'auth/wrong-password') msg = 'Current password is incorrect';
        if (err.code === 'auth/invalid-email') msg = 'Invalid email address';
        if (err.code === 'auth/email-already-in-use') msg = 'This email is already in use';
        if (err.code === 'auth/requires-recent-login') msg = 'Please sign out and sign in again before changing email';
        showToast(msg, 'error');
      }
      saveEmailBtn.disabled = false;
      saveEmailBtn.textContent = 'Update Email';
    });
  }

  // Change Password
  document.getElementById('save-password-btn').addEventListener('click', async () => {
    const currentPwd = document.getElementById('current-password').value;
    const newPwd = document.getElementById('new-password').value;
    const confirmPwd = document.getElementById('confirm-password').value;

    if (!currentPwd) { showToast('Please enter your current password', 'error'); return; }
    if (!newPwd || newPwd.length < 6) { showToast('New password must be at least 6 characters', 'error'); return; }
    if (newPwd !== confirmPwd) { showToast('New passwords do not match', 'error'); return; }

    const btn = document.getElementById('save-password-btn');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Updating...';

    try {
      // Re-authenticate first
      const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPwd);
      await user.reauthenticateWithCredential(credential);

      // Update password
      await user.updatePassword(newPwd);

      showToast('Password updated successfully!', 'success');
      document.getElementById('current-password').value = '';
      document.getElementById('new-password').value = '';
      document.getElementById('confirm-password').value = '';
    } catch (err) {
      let msg = err.message;
      if (err.code === 'auth/wrong-password') msg = 'Current password is incorrect';
      if (err.code === 'auth/weak-password') msg = 'New password is too weak (min 6 characters)';
      if (err.code === 'auth/requires-recent-login') msg = 'Please sign out and sign in again before changing password';
      showToast(msg, 'error');
    }
    btn.disabled = false;
    btn.textContent = 'Update Password';
  });


  const toggle = container.querySelector('#maintenance-toggle');
  syncMaintenanceControls();
  toggle.onclick = async () => {
    if (toggle.disabled || maintenance === null) return;
    const expected = maintenance;
    toggle.dataset.saving = 'true';
    syncMaintenanceControls();
    try {
      const question = expected ? 'Reopen MyPhysics for all classes?' :
        'Pause all classes now? Students and instructors may lose unsaved work.';
      if (!await confirmDialog(question) || !toggle.isConnected) return;
      const saved = await changeMaintenance(db, expected);
      if (!saved) showToast('Another administrator changed the setting. Check the current status.', 'info');
      else showToast(expected ? 'MyPhysics is open.' : 'Maintenance is on.', 'success');
    } catch {
      showToast('Could not update maintenance. Check your connection and admin access.', 'error');
    } finally {
      delete toggle.dataset.saving;
      syncMaintenanceControls();
    }
  };
}

export function syncMaintenanceControls() {
  const button = document.getElementById('maintenance-toggle');
  if (!button) return;
  document.getElementById('maintenance-status').textContent = maintenance === null
    ? 'Checking site status…' : maintenance ? 'On · Admin access only' : 'Off · Site open';
  button.disabled = maintenance === null || !!button.dataset.saving;
  button.className = maintenance === false ? 'btn btn-danger' : 'btn btn-primary';
  button.textContent = maintenance === null ? 'Please wait…' :
    maintenance ? 'Reopen site' : 'Turn on maintenance';
}
