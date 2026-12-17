import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
// ================================================
// Teacher - Doubt Inbox - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDateTime, timeAgo } from '../../utils.js';

export async function renderTeacherDoubts(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Doubt Inbox', `
    <div class="page-header">
      <div>
        <h1>❓ Doubt Inbox</h1>
        <p class="page-header-subtitle">A/L ${batch} — View and respond to student doubts</p>
      </div>
    </div>
    <div class="tabs mb-6" id="doubt-tabs">
      <button class="tab active" data-tab="open">🟡 Open</button>
      <button class="tab" data-tab="resolved">🟢 Resolved</button>
    </div>
    <div id="doubts-list"></div>
    <div id="doubt-modal-container"></div>
  `));
  attachLayoutListeners();

  let doubts = [];
  let currentFilter = 'open';

  async function loadDoubts() {
    const snap = await db.collection('batches').doc(batch).collection('doubts')
      .orderBy('createdAt', 'desc').get();
    doubts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderDoubts();
  }

  function renderDoubts() {
    const filtered = doubts.filter(d => d.status === currentFilter);
    const el = document.getElementById('doubts-list');
    if (filtered.length === 0) {
      renderMarkup(el, `<div class="empty-state"><div class="empty-state-icon">${currentFilter === 'open' ? '🎉' : '📭'}</div><div class="empty-state-title">${currentFilter === 'open' ? 'No open doubts!' : 'No resolved doubts yet'}</div></div>`);
      return;
    }
    renderMarkup(el, filtered.map(d => `
      <div class="card mb-4" style="cursor:pointer;" data-id="${d.id}">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span style="font-weight:600;">${display(d.studentName || 'Student')}</span>
              <span class="badge ${d.status === 'open' ? 'badge-warning' : 'badge-success'}">${d.status}</span>
            </div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-300);">${display(d.text || '')}</p>
            ${d.imageUrl ? '<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Attachment</span>' : ''}
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);white-space:nowrap;">${timeAgo(d.createdAt)}</span>
            <button class="btn btn-ghost btn-sm delete-doubt" data-id="${d.id}" title="Delete doubt" style="padding:4px 8px;">🗑️</button>
          </div>
        </div>
      </div>
    `).join(''));

    el.querySelectorAll('.card[data-id]').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.delete-doubt')) return;
        openDoubt(card.dataset.id);
      });
    });

    // Delete doubt
    el.querySelectorAll('.delete-doubt').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (await confirmDialog('Delete this doubt and all its replies?')) {
          try {
            const repliesSnap = await db.collection('batches').doc(batch).collection('doubts').doc(btn.dataset.id).collection('replies').get();
            const delBatch = db.batch();
            repliesSnap.docs.forEach(d => delBatch.delete(d.ref));
            if (repliesSnap.docs.length > 0) await delBatch.commit();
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

  async function openDoubt(doubtId) {
    const doubt = doubts.find(d => d.id === doubtId);
    if (!doubt) return;

    const repliesSnap = await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).collection('replies')
      .orderBy('createdAt', 'asc').get();
    const replies = repliesSnap.docs.map(d => d.data());

    const mc = document.getElementById('doubt-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="doubt-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>💬 ${display(doubt.studentName || 'Student')}'s Doubt</h3>
            <button class="modal-close" id="close-doubt">✕</button>
          </div>
          <div class="modal-body" style="max-height:50vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${display(doubt.text)}</p>
                ${doubt.imageUrl ? `<img src="${doubt.imageUrl}" alt="attachment">` : ''}
                <div class="qa-message-meta">🧑‍🎓 ${display(doubt.studentName)} · ${formatDateTime(doubt.createdAt)}</div>
              </div>
              ${replies.map(r => `
                <div class="qa-message ${r.authorRole === 'student' ? 'student' : 'teacher'}">
                  <p>${display(r.text || '')}</p>
                  ${r.imageUrl ? `<img src="${r.imageUrl}" alt="attachment">` : ''}
                  <div class="qa-message-meta">${r.authorRole === 'student' ? '🧑‍🎓' : '👨‍🏫'} · ${formatDateTime(r.createdAt)}</div>
                </div>
              `).join('')}
            </div>
          </div>
          <div style="padding:1rem 1.5rem;border-top:1px solid var(--glass-border);">
            <div class="form-group mb-3">
              <textarea class="form-textarea" id="reply-text" placeholder="Type your reply..." style="min-height:80px;"></textarea>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                📎 Attach Image
                <input type="file" id="reply-image" accept="image/*" style="display:none;" />
              </label>
              <span id="reply-image-name" style="font-size:var(--fs-xs);color:var(--neutral-400);"></span>
              <div style="margin-left:auto;display:flex;gap:8px;">
                ${doubt.status === 'open' ? `<button class="btn btn-success btn-sm" id="resolve-doubt">✓ Mark Resolved</button>` : ''}
                <button class="btn btn-primary btn-sm" id="send-reply">Send Reply</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `);

    let replyImage = null;
    document.getElementById('close-doubt').onclick = () => mc.innerHTML = '';
    document.getElementById('doubt-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
    document.getElementById('reply-image').onchange = (e) => {
      replyImage = e.target.files[0];
      document.getElementById('reply-image-name').textContent = replyImage?.name || '';
    };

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
      openDoubt(doubtId); // Refresh
    });

    // Resolve
    const resolveBtn = document.getElementById('resolve-doubt');
    if (resolveBtn) {
      resolveBtn.addEventListener('click', async () => {
        await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).update({ status: 'resolved' });
        doubt.status = 'resolved';
        showToast('Doubt marked as resolved', 'success');
        mc.innerHTML = '';
        renderDoubts();
      });
    }
  }

  // Tabs
  document.querySelectorAll('#doubt-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#doubt-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.tab;
      renderDoubts();
    });
  });

  await loadDoubts();
}
