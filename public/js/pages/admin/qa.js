import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
// ================================================
// Admin - Q&A Oversight - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDateTime, timeAgo } from '../../utils.js';

export async function renderAdminQA(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Q&A Oversight', `
    <div class="page-header">
      <div>
        <h1>❓ Q&A Oversight</h1>
        <p class="page-header-subtitle">View all doubt threads — A/L ${batch}</p>
      </div>
    </div>
    <div class="tabs mb-6">
      <button class="tab active" data-tab="all" id="qa-tab-all">All</button>
      <button class="tab" data-tab="open" id="qa-tab-open">🟡 Open</button>
      <button class="tab" data-tab="resolved" id="qa-tab-resolved">🟢 Resolved</button>
    </div>
    <div id="qa-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="qa-modal-container"></div>
  `));
  attachLayoutListeners();

  let doubts = [];
  let currentFilter = 'all';

  async function loadDoubts() {
    try {
      const snap = await db.collection('batches').doc(batch).collection('doubts')
        .orderBy('createdAt', 'desc').get();
      doubts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderDoubts();
    } catch (err) {
      console.error('QA load error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('qa-list'), `<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load doubts'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div>`);
    }
  }

  function renderDoubts() {
    const filtered = currentFilter === 'all' ? doubts : doubts.filter(d => d.status === currentFilter);
    const el = document.getElementById('qa-list');
    if (filtered.length === 0) {
      el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">❓</div><div class="empty-state-title">No doubts found</div></div>';
      return;
    }
    renderMarkup(el, filtered.map(d => `
      <div class="card mb-4 qa-item" data-id="${d.id}" style="cursor:pointer;">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span style="font-weight:600;">${display(d.studentName || 'Student')}</span>
              <span class="badge ${d.status === 'open' ? 'badge-warning' : 'badge-success'}">${d.status}</span>
            </div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:4px;">${display(d.text || '')}</p>
            ${d.imageUrl ? '<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Has attachment</span>' : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);white-space:nowrap;">${timeAgo(d.createdAt)}</span>
            <button class="btn btn-ghost btn-sm delete-doubt" data-id="${d.id}" title="Delete doubt" style="padding:4px 8px;">🗑️</button>
          </div>
        </div>
      </div>
    `).join(''));

    el.querySelectorAll('.qa-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.delete-doubt')) return;
        showThread(item.dataset.id);
      });
    });

    // Delete doubt
    el.querySelectorAll('.delete-doubt').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (await confirmDialog('Delete this doubt and all its replies?')) {
          try {
            // Delete replies subcollection
            const repliesSnap = await db.collection('batches').doc(batch).collection('doubts').doc(btn.dataset.id).collection('replies').get();
            const delBatch = db.batch();
            repliesSnap.docs.forEach(d => delBatch.delete(d.ref));
            if (repliesSnap.docs.length > 0) await delBatch.commit();
            // Delete doubt doc
            await db.collection('batches').doc(batch).collection('doubts').doc(btn.dataset.id).delete();
            showToast('Doubt deleted', 'success');
            loadDoubts();
          } catch (err) {
            showToast('Failed to delete: ' + err.message, 'error');
          }
        }
      });
    });
  }

  async function showThread(doubtId) {
    const doubt = doubts.find(d => d.id === doubtId);
    if (!doubt) return;

    const repliesSnap = await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).collection('replies')
      .orderBy('createdAt', 'asc').get();
    const replies = repliesSnap.docs.map(d => d.data());

    const mc = document.getElementById('qa-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="qa-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Doubt Thread — ${display(doubt.studentName || 'Student')}</h3>
            <button class="modal-close" id="close-qa">✕</button>
          </div>
          <div class="modal-body" style="max-height:50vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${display(doubt.text)}</p>
                ${doubt.imageUrl ? `<img src="${doubt.imageUrl}" alt="attachment">` : ''}
                <div class="qa-message-meta">${formatDateTime(doubt.createdAt)}</div>
              </div>
              ${replies.map(r => `
                <div class="qa-message ${r.authorRole === 'student' ? 'student' : 'teacher'}">
                  <p>${display(r.text || '')}</p>
                  ${r.imageUrl ? `<img src="${r.imageUrl}" alt="attachment">` : ''}
                  <div class="qa-message-meta">${r.authorRole === 'student' ? '🧑‍🎓 Student' : r.authorRole === 'admin' ? '🛡️ Admin' : '👨‍🏫 Instructor'} · ${formatDateTime(r.createdAt)}</div>
                </div>
              `).join('')}
            </div>
          </div>
          <div style="padding:1rem 1.5rem;border-top:1px solid var(--glass-border);">
            <div class="form-group mb-3">
              <textarea class="form-textarea" id="reply-text" placeholder="Type your reply as admin..." style="min-height:80px;"></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <div style="margin-left:auto;display:flex;gap:8px;">
                ${doubt.status === 'open' ? `<button class="btn btn-success btn-sm" id="resolve-doubt">✓ Mark Resolved</button>` : ''}
                <button class="btn btn-secondary btn-sm" id="close-qa-2">Close</button>
                <button class="btn btn-primary btn-sm" id="send-reply">Send Reply</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `);
    document.getElementById('close-qa').onclick = () => mc.innerHTML = '';
    document.getElementById('close-qa-2').onclick = () => mc.innerHTML = '';
    document.getElementById('qa-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };

    // Send reply
    document.getElementById('send-reply').addEventListener('click', async () => {
      const text = document.getElementById('reply-text').value.trim();
      if (text.length > 5000) return showToast('Use at most 5000 characters.', 'warning');
      if (!text) { showToast('Enter a reply', 'warning'); return; }

      const btn = document.getElementById('send-reply');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span>';

      await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).collection('replies').add({
        text, imageUrl: '',
        authorUid: store.get('user').uid,
        authorRole: store.get('role'),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

      showToast('Reply sent', 'success');
      showThread(doubtId); // Refresh
    });

    // Resolve
    const resolveBtn = document.getElementById('resolve-doubt');
    if (resolveBtn) {
      resolveBtn.addEventListener('click', async () => {
        await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).update({ status: 'resolved' });
        doubt.status = 'resolved';
        showToast('Doubt marked as resolved', 'success');
        showThread(doubtId);
        renderDoubts();
      });
    }
  }

  // Tab filtering
  document.querySelectorAll('.tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.tab;
      renderDoubts();
    });
  });

  await loadDoubts();
}

