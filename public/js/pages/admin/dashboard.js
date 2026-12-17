import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin Dashboard - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast } from '../../utils.js';

export async function renderAdminDashboard(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Dashboard', `
    <div class="page-header">
      <div>
        <h1>📊 Dashboard</h1>
        <p class="page-header-subtitle">Overview for A/L ${batch} Batch</p>
      </div>
    </div>
    <div class="grid-4 mb-8" id="stat-cards">
      <div class="stat-card"><div class="stat-icon purple">👥</div><div><div class="stat-value" id="stat-students">—</div><div class="stat-label">Total Students</div></div></div>
      <div class="stat-card"><div class="stat-icon orange">⏳</div><div><div class="stat-value" id="stat-pending">—</div><div class="stat-label">Pending Approvals</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">📝</div><div><div class="stat-value" id="stat-tests">—</div><div class="stat-label">Active Tests</div></div></div>
      <div class="stat-card"><div class="stat-icon green">❓</div><div><div class="stat-value" id="stat-doubts">—</div><div class="stat-label">Open Doubts</div></div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h4 style="margin-bottom:1rem;">📋 Recent Registrations</h4>
        <div id="recent-students">
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:80%"></div>
          <div class="skeleton skeleton-text" style="width:60%"></div>
        </div>
      </div>
      <div class="card">
        <h4 style="margin-bottom:1rem;">❓ Recent Doubts</h4>
        <div id="recent-doubts">
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text" style="width:80%"></div>
          <div class="skeleton skeleton-text" style="width:60%"></div>
        </div>
      </div>
    </div>
  `));
  attachLayoutListeners();
  loadDashboardData(batch);
}

async function loadDashboardData(batch) {
  try {
    // Single fetch of all students for this batch (avoids composite index needs)
    const allUsersSnap = await db.collection('users')
      .where('role', '==', 'student')
      .where('alYear', '==', batch)
      .get();
    const allStudents = allUsersSnap.docs.map(d => ({ ...d.data(), uid: d.id }));

    // Client-side counting
    const approved = allStudents.filter(s => s.status === 'approved');
    const pending = allStudents.filter(s => s.status === 'pending');
    document.getElementById('stat-students').textContent = approved.length;
    document.getElementById('stat-pending').textContent = pending.length;

    // Count tests
    const testsSnap = await db.collection('batches').doc(batch).collection('tests').get();
    document.getElementById('stat-tests').textContent = testsSnap.size;

    // Count open doubts
    const doubtsSnap = await db.collection('batches').doc(batch).collection('doubts')
      .where('status', '==', 'open').get();
    document.getElementById('stat-doubts').textContent = doubtsSnap.size;

    // Recent registrations (sort client-side to avoid composite index)
    const sorted = allStudents
      .filter(s => s.createdAt)
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      })
      .slice(0, 5);

    const recentList = document.getElementById('recent-students');
    if (sorted.length === 0) {
      recentList.innerHTML = '<div class="empty-state" style="padding:1rem;"><p class="text-muted" style="font-size:var(--fs-sm);">No students yet</p></div>';
    } else {
      renderMarkup(recentList, sorted.map(d => {
        const statusClass = d.status === 'approved' ? 'badge-success' : d.status === 'pending' ? 'badge-warning' : 'badge-error';
        return `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--glass-border);">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="user-avatar" style="width:32px;height:32px;font-size:0.65rem;">
              ${(d.fullName || '?')[0]}
            </div>
            <div>
              <div style="font-size:var(--fs-sm);font-weight:500;">${display(d.fullName)}</div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);">${display(d.registrationNo || '')} · ${display(d.stream || '')}</div>
            </div>
          </div>
          <span class="badge ${statusClass}">${d.status}</span>
        </div>`;
      }).join(''));
    }

    // Recent doubts (simple fetch, no orderBy to avoid index)
    const recentDoubtsSnap = await db.collection('batches').doc(batch).collection('doubts').get();
    const allDoubts = recentDoubtsSnap.docs.map(d => d.data());
    const recentDoubts = allDoubts
      .filter(d => d.createdAt)
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tb - ta;
      })
      .slice(0, 5);

    const doubtsList = document.getElementById('recent-doubts');
    if (recentDoubts.length === 0) {
      doubtsList.innerHTML = '<div class="empty-state" style="padding:1rem;"><p class="text-muted" style="font-size:var(--fs-sm);">No doubts yet</p></div>';
    } else {
      renderMarkup(doubtsList, recentDoubts.map(d => {
        const statusClass = d.status === 'open' ? 'badge-warning' : 'badge-success';
        return `<div style="padding:8px 0;border-bottom:1px solid var(--glass-border);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:var(--fs-sm);font-weight:500;">${display(d.studentName || 'Student')}</span>
            <span class="badge ${statusClass}">${d.status}</span>
          </div>
          <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${display(d.text || '')}</p>
        </div>`;
      }).join(''));
    }
  } catch (error) {
    console.error('Dashboard load error:', error);
    // Show error state instead of infinite loading
    const isPermission = error.message?.includes('permission') || error.code === 'permission-denied';
    document.getElementById('stat-students').textContent = '0';
    document.getElementById('stat-pending').textContent = '0';
    document.getElementById('stat-tests').textContent = '0';
    document.getElementById('stat-doubts').textContent = '0';
    const recentList = document.getElementById('recent-students');
    const doubtsList = document.getElementById('recent-doubts');
    if (isPermission) {
      const errHtml = `<div style="padding:1rem;background:rgba(255,107,107,0.1);border:1px solid rgba(255,107,107,0.3);border-radius:var(--radius-md);font-size:var(--fs-sm);color:var(--error-400);">
              ⚠️ <strong>Access Denied.</strong><br>
              <span style="color:var(--neutral-400);">You do not have permission to view this data or your session has expired.</span>
            </div>`;
      if (recentList) renderMarkup(recentList, errHtml);
      if (doubtsList) renderMarkup(doubtsList, errHtml);
    } else {
      if (recentList) recentList.innerHTML = `<p class="text-muted" style="font-size:var(--fs-sm);">Failed to load data</p>`;
      if (doubtsList) doubtsList.innerHTML = `<p class="text-muted" style="font-size:var(--fs-sm);">Failed to load data</p>`;
    }
  }
}

