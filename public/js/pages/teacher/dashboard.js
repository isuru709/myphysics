// ================================================
// Teacher Dashboard - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';

export async function renderTeacherDashboard(container) {
    const batch = store.get('selectedBatch');
    container.innerHTML = renderDashboardLayout('Dashboard', `
    <div class="page-header">
      <div>
        <h1>📊 Instructor Dashboard</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch</p>
      </div>
    </div>
    <div class="grid-3 mb-8">
      <div class="stat-card"><div class="stat-icon orange">⏳</div><div><div class="stat-value" id="stat-pending">—</div><div class="stat-label">Pending Approvals</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">❓</div><div><div class="stat-value" id="stat-doubts">—</div><div class="stat-label">Open Doubts</div></div></div>
      <div class="stat-card"><div class="stat-icon green">📚</div><div><div class="stat-value" id="stat-hw">—</div><div class="stat-label">Active Homework</div></div></div>
    </div>
    <div class="card">
      <h4 style="margin-bottom:1rem;">🔗 Quick Actions</h4>
      <div style="display:flex;gap:1rem;flex-wrap:wrap;">
        <a href="#/teacher/doubts" class="btn btn-primary">❓ View Doubts</a>
        <a href="#/teacher/students" class="btn btn-secondary">👥 Student Approvals</a>
        <a href="#/teacher/homework" class="btn btn-secondary">📚 Homework</a>
      </div>
    </div>
  `);
    attachLayoutListeners();

    try {
        const pendingSnap = await db.collection('users')
            .where('role', '==', 'student').where('alYear', '==', batch).where('status', '==', 'pending').get();
        document.getElementById('stat-pending').textContent = pendingSnap.size;

        const doubtsSnap = await db.collection('batches').doc(batch).collection('doubts')
            .where('status', '==', 'open').get();
        document.getElementById('stat-doubts').textContent = doubtsSnap.size;

        const hwSnap = await db.collection('batches').doc(batch).collection('homework').get();
        document.getElementById('stat-hw').textContent = hwSnap.size;
    } catch (e) { console.error(e); }
}
