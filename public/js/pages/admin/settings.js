import { ExamService } from '../../services/exam-service.js';
import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Settings (Email & Password Change) - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast } from '../../utils.js';
import { sendVerificationEmail } from '../../auth.js';

export async function renderAdminSettings(container) {
  const user = store.get('user');
  const profile = store.get('userProfile');

  renderMarkup(container, renderDashboardLayout('Settings', `
    <div class="page-header">
      <div>
        <h1>⚙️ Account Settings</h1>
        <p class="page-header-subtitle">Manage your admin account credentials</p>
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

      <!-- System Operations -->
      <div class="card" style="grid-column: 1 / -1;">
        <h4 style="margin-bottom:1rem;">🛠️ System Operations (Stage 2)</h4>
        <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
          Migrate legacy tests to the new dynamic Exam Types system. This will preserve historical totals-only records.
        </p>
        <div style="display:flex; gap:1rem;">
           <button class="btn btn-secondary" id="migration-dry-run">🔍 Dry Run Migration</button>
           <button class="btn btn-primary" id="migration-execute">🚀 Execute Migration</button>
        </div>
        <div id="migration-log" style="margin-top:1rem; font-family:monospace; font-size:12px; background:var(--neutral-800); padding:1rem; border-radius:4px; max-height:200px; overflow-y:auto; display:none;"></div>
      </div>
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

  // Migration logic
  const logEl = document.getElementById('migration-log');
  function logMsg(msg) {
     logEl.style.display = 'block';
     renderMarkup(logEl, `<div>${new Date().toLocaleTimeString()} - ${msg}</div>`, true);
     logEl.scrollTop = logEl.scrollHeight;
  }

  async function runMigration(isDryRun) {
    logEl.innerHTML = '';
    logMsg(`Starting ${isDryRun ? 'DRY RUN' : 'LIVE'} migration...`);
    
    try {
      const LEGACY_TYPES = {
         'main': 'Main Tests',
         'mock': 'Mock Tests',
         'unit_paper': 'Unit Paper Tests',
         'full_paper': 'Full Paper Tests'
      };

      // 1. Ensure canonical exam types exist
      logMsg('Step 1: Discovering and mapping exam types...');
      const typeMap = {};

      const existingTypes = await ExamService.getAllExamTypes();

      for (const [key, label] of Object.entries(LEGACY_TYPES)) {
         let type = existingTypes.find(t => t.canonicalName === label.toLowerCase().trim() || t.canonicalName === key);
         if (!type) {
            logMsg(`Missing type '${label}'. ${isDryRun ? 'Would create' : 'Creating'}...`);
            if (!isDryRun) {
               const newId = await ExamService.createExamType(label);
               typeMap[key] = newId;
            } else {
               typeMap[key] = 'dry_run_id_' + key;
            }
         } else {
            typeMap[key] = type.id;
         }
      }

      // 2. Scan all batches and tests
      logMsg('Step 2: Scanning all legacy tests...');
      const batchesSnap = await db.collection('batches').get();
      let touchedRecords = [];
      let counts = { total: 0, needsMigration: 0, migrated: 0 };

      for (const batchDoc of batchesSnap.docs) {
         const testsSnap = await db.collection('batches').doc(batchDoc.id).collection('tests').get();
         for (const testDoc of testsSnap.docs) {
            counts.total++;
            const data = testDoc.data();
            if (data.category && !data.typeId) {
               counts.needsMigration++;
               touchedRecords.push({
                  path: `batches/${batchDoc.id}/tests/${testDoc.id}`,
                  oldData: data,
                  newTypeId: typeMap[data.category] || data.category
               });
            }
         }
      }

      logMsg(`Found ${counts.total} total tests. ${counts.needsMigration} need migration.`);

      if (counts.needsMigration > 0) {
         // Generate JSON backup
         logMsg('Generating JSON backup of touched records...');
         const blob = new Blob([JSON.stringify(touchedRecords, null, 2)], { type: 'application/json' });
         const url = URL.createObjectURL(blob);
         const a = document.createElement('a');
         a.href = url;
         a.download = `myphysics_tests_migration_backup_${Date.now()}.json`;
         a.click();
         URL.revokeObjectURL(url);
         
         if (!isDryRun) {
            logMsg('Step 3: Updating records...');
            const batch = db.batch();
            let opCount = 0;
            for (const record of touchedRecords) {
               const ref = db.doc(record.path);
               // Update test to link to stable type ID and preserve legacy status explicitly
               batch.update(ref, { 
                   typeId: record.newTypeId,
                   legacyTotalsOnly: true,
                   status: 'unconfirmed' 
               });
               opCount++;
               counts.migrated++;
               if (opCount >= 400) {
                  await batch.commit();
                  opCount = 0;
               }
            }
            if (opCount > 0) await batch.commit();
            logMsg(`Successfully migrated ${counts.migrated} records.`);
         } else {
            logMsg(`Dry run complete. Would have migrated ${counts.needsMigration} records.`);
         }
      } else {
         logMsg('No records need migration.');
      }
    } catch (err) {
      logMsg('ERROR: ' + err.message);
    }
  }

  document.getElementById('migration-dry-run').addEventListener('click', () => runMigration(true));
  document.getElementById('migration-execute').addEventListener('click', () => runMigration(false));
}

