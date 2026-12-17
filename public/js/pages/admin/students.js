import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
import { manageStudent } from '../../services/roster.js';
// ================================================
// Admin - Student Management - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate, getInitials, debounce } from '../../utils.js';

export async function renderAdminStudents(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Students', `
    <div class="page-header">
      <div>
        <h1>👥 Student Management</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch</p>
      </div>
    </div>
    <div class="tabs mb-6" id="student-tabs">
      <button class="tab active" data-tab="approved">✅ Approved</button>
      <button class="tab" data-tab="pending">⏳ Pending</button>
      <button class="tab" data-tab="rejected">❌ Rejected</button>
    </div>
    <div style="display:flex;align-items:center;gap:1rem;margin-bottom:1.5rem;flex-wrap:wrap;">
      <div class="search-bar" style="flex:1;min-width:200px;">
        <span class="search-icon">🔍</span>
        <input type="text" placeholder="Search by name, registration no, or NIC..." id="student-search" />
      </div>
      <select class="form-select" id="filter-stream" style="width:auto;min-width:140px;">
        <option value="">All Streams</option>
        <option value="Mathematics">Mathematics</option>
        <option value="Biology">Biology</option>
      </select>
      <select class="form-select" id="filter-district" style="width:auto;min-width:160px;">
        <option value="">All Districts</option>
        <option value="Matara">Matara</option>
        <option value="Hambantota/Tangalle">Hambantota/Tangalle</option>
      </select>
    </div>
    <div class="table-container">
      <table class="data-table" id="students-table">
        <thead>
          <tr>
            <th>Student</th>
            <th>Reg. No</th>
            <th>Stream</th>
            <th>District</th>
            <th>School</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="students-tbody">
          <tr><td colspan="7" style="text-align:center;padding:2rem;"><div class="skeleton skeleton-text" style="width:200px;margin:0 auto;"></div></td></tr>
        </tbody>
      </table>
    </div>
    <div id="student-modal-container"></div>
  `));
  attachLayoutListeners();

  let allStudents = [];
  let currentTab = 'approved';

  // Load students
  async function loadStudents() {
    try {
      const snap = await db.collection('users')
        .where('role', '==', 'student')
        .where('alYear', '==', batch)
        .get();
      allStudents = snap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
      renderStudentTable();
    } catch (err) {
      console.error('Students load error:', err);
      const isPermission = err.message?.includes('permission');
      const tbody = document.getElementById('students-tbody');
      renderMarkup(tbody, `<tr><td colspan="7"><div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load students'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Check the signed-in administrator and the deployed security rules.</p>' : ''}
            </div></td></tr>`);
    }
  }

  function renderStudentTable() {
    const search = document.getElementById('student-search')?.value?.toLowerCase() || '';
    const streamFilter = document.getElementById('filter-stream')?.value || '';
    const districtFilter = document.getElementById('filter-district')?.value || '';

    let filtered = allStudents.filter(s => s.status === currentTab);
    if (search) filtered = filtered.filter(s =>
      (s.fullName || '').toLowerCase().includes(search) ||
      (s.registrationNo || '').toLowerCase().includes(search) ||
      (s.nic || '').toLowerCase().includes(search)
    );
    if (streamFilter) filtered = filtered.filter(s => s.stream === streamFilter);
    if (districtFilter) filtered = filtered.filter(s => s.district === districtFilter);

    const tbody = document.getElementById('students-tbody');
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-title">No students found</div></div></td></tr>`;
      return;
    }

    renderMarkup(tbody, filtered.map(s => {
      const statusClass = s.status === 'approved' ? 'badge-success' : s.status === 'pending' ? 'badge-warning' : 'badge-error';
      return `<tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:36px;height:36px;font-size:0.7rem;">
              ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}">` : getInitials(s.fullName)}
            </div>
            <div>
              <div style="font-weight:500;display:flex;align-items:center;gap:6px;">
                ${display(s.fullName)}
                ${s.banned ? '<span class="badge badge-error" style="font-size:0.6rem;padding:2px 6px;">Banned</span>' : ''}
              </div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${display(s.email)}</div>
            </div>
          </div>
        </td>
        <td><span style="font-family:monospace;color:var(--cyan-400);">${display(s.registrationNo || '—')}</span></td>
        <td>${display(s.stream || '—')}</td>
        <td>${display(s.district || '—')}</td>
        <td>${display(s.school || '—')}</td>
        <td><span class="badge ${statusClass}">${s.status}</span></td>
        <td>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-ghost btn-sm view-student" data-uid="${s.uid}" title="View Details">👁️</button>
            ${s.status === 'pending' ? `
              <button class="btn btn-sm btn-success approve-student" data-uid="${s.uid}" title="Approve">✓</button>
              <button class="btn btn-sm btn-danger reject-student" data-uid="${s.uid}" title="Reject">✕</button>
            ` : ''}
            ${s.status === 'rejected' ? `<button class="btn btn-sm btn-success approve-student" data-uid="${s.uid}" title="Approve">✓</button>` : ''}
            ${s.status === 'approved' ? `
              <button class="btn btn-sm ${s.banned ? 'btn-success' : 'btn-warning'} toggle-ban" data-uid="${s.uid}" data-banned="${!!s.banned}" title="${s.banned ? 'Unban' : 'Ban'}">${s.banned ? '🔓' : '🔒'}</button>
            ` : ''}
            <button class="btn btn-ghost btn-sm delete-student" data-uid="${s.uid}" title="Delete">🗑️</button>
          </div>
        </td>
      </tr>`;
    }).join(''));

    // Attach action listeners
    tbody.querySelectorAll('.approve-student').forEach(btn => {
      btn.addEventListener('click', async () => {
        btn.disabled=true;
        try{await manageStudent(btn.dataset.uid, {status:'approved'})}
        catch(err){showToast(err.message,'error');return}
        finally{btn.disabled=false}
        showToast('Student approved', 'success');
        const s = allStudents.find(x => x.uid === btn.dataset.uid);
        if (s) s.status = 'approved';
        renderStudentTable();
      });
    });
    tbody.querySelectorAll('.reject-student').forEach(btn => {
      btn.addEventListener('click', async () => {
        await manageStudent(btn.dataset.uid, { status: 'rejected' });
        showToast('Student rejected', 'warning');
        const s = allStudents.find(x => x.uid === btn.dataset.uid);
        if (s) s.status = 'rejected';
        renderStudentTable();
      });
    });
    tbody.querySelectorAll('.delete-student').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (await confirmDialog('This removes the profile, roster entry, legacy scores, homework completions and doubts. Multipart marks and history may remain. Their Firebase Authentication account must be deleted manually from the Firebase Console. Continue?')) {
          const uid = btn.dataset.uid;
          const student = allStudents.find(s => s.uid === uid);
          const studentBatch = student?.alYear;

          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span>';

          try {
            // Clean up batch-related data if student has a batch
            if (studentBatch) {
              const batchRef = db.collection('batches').doc(studentBatch);

              // 1. Delete marks from all tests
              const testsSnap = await batchRef.collection('tests').get();
              for (const testDoc of testsSnap.docs) {
                const markDoc = await testDoc.ref.collection('marks').doc(uid).get();
                if (markDoc.exists) await markDoc.ref.delete();
              }

              // 2. Delete homework completions
              const hwSnap = await batchRef.collection('homework').get();
              for (const hwDoc of hwSnap.docs) {
                const compDoc = await hwDoc.ref.collection('completions').doc(uid).get();
                if (compDoc.exists) await compDoc.ref.delete();
              }

              // 3. Delete doubts and their replies
              const doubtsSnap = await batchRef.collection('doubts')
                .where('studentUid', '==', uid).get();
              for (const doubtDoc of doubtsSnap.docs) {
                // Delete replies subcollection first
                const repliesSnap = await doubtDoc.ref.collection('replies').get();
                for (const reply of repliesSnap.docs) {
                  await reply.ref.delete();
                }
                await doubtDoc.ref.delete();
              }
            }

            // 4. Delete user document
            await manageStudent(uid, null);

            // Note: Firebase Auth account can't be deleted from client-side
            // It will remain but won't have a Firestore profile, so login will fail

            showToast('Profile removed. Authentication and historical records may remain.', 'success');
            allStudents = allStudents.filter(x => x.uid !== uid);
            renderStudentTable();
          } catch (err) {
            console.error('Delete student error:', err);
            showToast('Error deleting: ' + err.message, 'error');
            btn.disabled = false;
            btn.textContent = '🗑️';
          }
        }
      });
    });
    tbody.querySelectorAll('.view-student').forEach(btn => {
      btn.addEventListener('click', () => showStudentModal(btn.dataset.uid));
    });

    // Ban / Unban toggle
    tbody.querySelectorAll('.toggle-ban').forEach(btn => {
      btn.addEventListener('click', async () => {
        const uid = btn.dataset.uid;
        const isBanned = btn.dataset.banned === 'true';
        const student = allStudents.find(s => s.uid === uid);

        if (isBanned) {
          // Unban — simple confirm
          if (await confirmDialog(`Unban ${student?.fullName || 'this student'}? They will regain access to the platform.`)) {
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span>';
            try {
              await manageStudent(uid, {
                banned: false,
                bannedAt: firebase.firestore.FieldValue.delete(),
                bannedReason: firebase.firestore.FieldValue.delete(),
              });
              showToast('Student unbanned', 'success');
              if (student) { student.banned = false; delete student.bannedAt; delete student.bannedReason; }
              renderStudentTable();
            } catch (err) {
              showToast('Failed: ' + err.message, 'error');
              btn.disabled = false;
              btn.textContent = '🔓';
            }
          }
        } else {
          // Ban — show modal with optional reason
          showBanModal(uid, student?.fullName || 'this student');
        }
      });
    });
  }

  function showStudentModal(uid) {
    const s = allStudents.find(x => x.uid === uid);
    if (!s) return;
    const mc = document.getElementById('student-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="student-modal-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Student Details</h3>
            <button class="modal-close" id="close-student-modal">✕</button>
          </div>
          <div class="modal-body">
            <div style="display:flex;gap:2rem;flex-wrap:wrap;">
              <div style="text-align:center;">
                ${s.profilePhotoUrl
        ? `<img src="${s.profilePhotoUrl}" class="avatar avatar-xl" style="margin:0 auto 1rem;">`
        : `<div class="user-avatar" style="width:80px;height:80px;font-size:1.5rem;margin:0 auto 1rem;">${getInitials(s.fullName)}</div>`}
                <h4>${display(s.fullName)}</h4>
                <p style="color:var(--neutral-400);font-size:var(--fs-sm);">${display(s.email)}</p>
              </div>
              <div style="flex:1;display:grid;grid-template-columns:repeat(2,1fr);gap:1rem;">
                ${[
        ['Registration No', s.registrationNo],
        ['A/L Year', s.alYear],
        ['Stream', s.stream],
        ['District', s.district],
        ['NIC', s.nic],
        ['School', s.school],
        ['Hometown', s.hometown],
        ['Guardian', s.guardianName],
        ['Guardian Relation', s.guardianRelation],
        ['Guardian Contact', s.guardianContact],
      ].map(([l, v]) => `<div><div style="font-size:var(--fs-xs);color:var(--neutral-500);">${l}</div><div style="font-size:var(--fs-sm);font-weight:500;">${display(v || '—')}</div></div>`).join('')}
              </div>
            </div>
          </div>
          <div class="modal-footer">
            ${s.status === 'pending' ? `
              <button class="btn btn-success" id="modal-approve">✓ Approve</button>
              <button class="btn btn-danger" id="modal-reject">✕ Reject</button>
            ` : ''}
            <button class="btn btn-secondary" id="modal-close-2">Close</button>
          </div>
        </div>
      </div>
    `);
    document.getElementById('close-student-modal').onclick = () => mc.innerHTML = '';
    document.getElementById('modal-close-2').onclick = () => mc.innerHTML = '';
    document.getElementById('student-modal-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
    const approveBtn = document.getElementById('modal-approve');
    if (approveBtn) {
      approveBtn.onclick = async () => {
        approveBtn.disabled=true;
        try{await manageStudent(uid, {status:'approved'})}
        catch(err){showToast(err.message,'error');return}
        finally{approveBtn.disabled=false}
        s.status = 'approved';
        showToast('Student approved', 'success');
        mc.innerHTML = '';
        renderStudentTable();
      };
    }
    const rejectBtn = document.getElementById('modal-reject');
    if (rejectBtn) {
      rejectBtn.onclick = async () => {
        await manageStudent(uid, { status: 'rejected' });
        s.status = 'rejected';
        showToast('Student rejected', 'warning');
        mc.innerHTML = '';
        renderStudentTable();
      };
    }
  }

  function showBanModal(uid, studentName) {
    const mc = document.getElementById('student-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="ban-modal-overlay">
        <div class="modal" style="max-width:440px;">
          <div class="modal-header">
            <h3>🔒 Ban Student</h3>
            <button class="modal-close" id="close-ban-modal">✕</button>
          </div>
          <div class="modal-body" style="padding:1.5rem;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:1rem;">
              Temporarily ban <strong>${display(studentName)}</strong>? They will be unable to log in until unbanned.
            </p>
            <div class="form-group mb-4">
              <label class="form-label">Reason (optional)</label>
              <textarea class="form-input" id="ban-reason" rows="3" placeholder="e.g. Unpaid fees, misconduct..." style="resize:vertical;"></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-ban">Cancel</button>
            <button class="btn btn-danger" id="confirm-ban">🔒 Ban Student</button>
          </div>
        </div>
      </div>
    `);
    document.getElementById('close-ban-modal').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-ban').onclick = () => mc.innerHTML = '';
    document.getElementById('ban-modal-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };

    document.getElementById('confirm-ban').addEventListener('click', async () => {
      const btn = document.getElementById('confirm-ban');
      const reason = document.getElementById('ban-reason').value.trim();
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Banning...';

      try {
        const updateData = {
          banned: true,
          bannedAt: firebase.firestore.FieldValue.serverTimestamp(),
        };
        if (reason) updateData.bannedReason = reason;

        await manageStudent(uid, updateData);
        showToast(`${display(studentName)} has been banned`, 'warning');

        const student = allStudents.find(s => s.uid === uid);
        if (student) {
          student.banned = true;
          student.bannedReason = reason || '';
        }

        mc.innerHTML = '';
        renderStudentTable();
      } catch (err) {
        showToast('Failed to ban: ' + err.message, 'error');
        btn.disabled = false;
        btn.textContent = '🔒 Ban Student';
      }
    });
  }

  // Tab switching
  document.querySelectorAll('#student-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#student-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTab = tab.dataset.tab;
      renderStudentTable();
    });
  });

  // Search & filter
  const searchFn = debounce(renderStudentTable, 300);
  document.getElementById('student-search').addEventListener('input', searchFn);
  document.getElementById('filter-stream').addEventListener('change', renderStudentTable);
  document.getElementById('filter-district').addEventListener('change', renderStudentTable);

  await loadStudents();
}

