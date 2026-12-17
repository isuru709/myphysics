// ================================================
// Teacher - Student Approvals - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, getInitials, debounce } from '../../utils.js';

export async function renderTeacherStudents(container) {
    const batch = store.get('selectedBatch');
    container.innerHTML = renderDashboardLayout('Students', `
    <div class="page-header">
      <div>
        <h1>👥 Student Approvals</h1>
        <p class="page-header-subtitle">A/L ${batch} — Approve or reject pending registrations</p>
      </div>
    </div>
    <div class="search-bar mb-6" style="max-width:400px;">
      <span class="search-icon">🔍</span>
      <input type="text" placeholder="Search students..." id="teacher-student-search" />
    </div>
    <div id="pending-list"></div>
  `);
    attachLayoutListeners();

    let students = [];

    async function load() {
        const snap = await db.collection('users')
            .where('role', '==', 'student').where('alYear', '==', batch).get();
        students = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
        render();
    }

    function render() {
        const search = document.getElementById('teacher-student-search')?.value?.toLowerCase() || '';
        // Show pending first, then approved
        let list = students.filter(s => s.status === 'pending');
        const approved = students.filter(s => s.status === 'approved');
        if (search) {
            list = list.filter(s => (s.fullName || '').toLowerCase().includes(search));
        }

        const el = document.getElementById('pending-list');
        if (list.length === 0 && !search) {
            el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-title">No pending approvals</div><div class="empty-state-text">All students have been processed</div></div>';
            return;
        }

        el.innerHTML = (list.length > 0 ? `<h4 style="margin-bottom:1rem;">⏳ Pending (${list.length})</h4>` : '') +
            list.map(s => `
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="user-avatar" style="width:44px;height:44px;">
            ${s.profilePhotoUrl ? `<img src="${s.profilePhotoUrl}">` : getInitials(s.fullName)}
          </div>
          <div>
            <div style="font-weight:600;">${s.fullName}</div>
            <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${s.registrationNo} · ${s.stream} · ${s.district}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-success btn-sm approve-btn" data-uid="${s.uid}">✓ Approve</button>
          <button class="btn btn-danger btn-sm reject-btn" data-uid="${s.uid}">✕ Reject</button>
        </div>
      </div>
    `).join('');

        el.querySelectorAll('.approve-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                await db.collection('users').doc(btn.dataset.uid).update({ status: 'approved' });
                showToast('Student approved', 'success');
                const s = students.find(x => x.uid === btn.dataset.uid);
                if (s) s.status = 'approved';
                render();
            });
        });
        el.querySelectorAll('.reject-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                await db.collection('users').doc(btn.dataset.uid).update({ status: 'rejected' });
                showToast('Student rejected', 'warning');
                const s = students.find(x => x.uid === btn.dataset.uid);
                if (s) s.status = 'rejected';
                render();
            });
        });
    }

    document.getElementById('teacher-student-search').addEventListener('input', debounce(render, 300));
    await load();
}
