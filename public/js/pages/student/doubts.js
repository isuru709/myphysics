import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
// ================================================
// Student Doubts (Q&A) - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, formatDateTime, timeAgo } from '../../utils.js';

export async function renderStudentDoubts(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear;
  renderMarkup(container, renderDashboardLayout('Ask a Doubt', `
    <div class="page-header">
      <div>
        <h1>❓ Ask a Doubt</h1>
        <p class="page-header-subtitle">Submit your questions and view replies from instructors</p>
      </div>
    </div>
    <div class="card mb-6">
      <h4 style="margin-bottom:1rem;">📝 Submit New Doubt</h4>
      <div class="form-group mb-4">
        <textarea class="form-textarea" id="doubt-text" placeholder="Type your question or doubt here..."></textarea>
      </div>
      <div style="display:flex;align-items:center;gap:1rem;">
        <button class="btn btn-primary" id="submit-doubt" style="margin-left:auto;">Submit Doubt</button>
      </div>
    </div>
    <h4 style="margin-bottom:1rem;">📜 My Doubt History</h4>
    <div id="doubts-history"><div class="skeleton skeleton-card mb-4"></div></div>
    <div id="doubt-thread-modal"></div>
  `));
  attachLayoutListeners();

  // Submit doubt
  document.getElementById('submit-doubt').addEventListener('click', async () => {
    const text = document.getElementById('doubt-text').value.trim();
    if (text.length > 5000) return showToast('Use at most 5000 characters.', 'warning');
      if (!text) { showToast('Enter your question', 'warning'); return; }

    const btn = document.getElementById('submit-doubt');
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Submitting...';

    try {
      await db.collection('batches').doc(batch).collection('doubts').add({
        studentUid: profile.uid,
        studentName: profile.fullName,
        text,
        imageUrl: '',
        status: 'open',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });

      showToast('Doubt submitted! Your instructor will reply soon.', 'success');
      document.getElementById('doubt-text').value = '';
      btn.disabled = false;
      btn.textContent = 'Submit Doubt';
      loadHistory();
    } catch (err) {
      showToast('Failed to submit: ' + err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Submit Doubt';
    }
  });

  // Load history
  let doubts = [];
  async function loadHistory() {
    try {
      // Fetch only the student's doubts to pass security rules, sort client-side to avoid composite index
      const snap = await db.collection('batches').doc(batch).collection('doubts')
        .where('studentUid', '==', profile.uid).get();
      doubts = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });

      const el = document.getElementById('doubts-history');
      if (doubts.length === 0) {
        el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">💬</div><div class="empty-state-title">No doubts submitted yet</div></div>';
        return;
      }

      renderMarkup(el, doubts.map(d => `
      <div class="card mb-4" style="cursor:pointer;" data-id="${d.id}">
        <div style="display:flex;justify-content:space-between;align-items:start;">
          <div style="flex:1;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-200);">${display(d.text || '')}</p>
            ${d.imageUrl ? '<span style="font-size:var(--fs-xs);color:var(--cyan-400);">📎 Attachment</span>' : ''}
          </div>
          <div style="text-align:right;margin-left:1rem;">
            <span class="badge ${d.status === 'open' ? 'badge-warning' : 'badge-success'}">${d.status}</span>
            <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">${timeAgo(d.createdAt)}</div>
          </div>
        </div>
      </div>
    `).join(''));

      el.querySelectorAll('.card[data-id]').forEach(card => {
        card.addEventListener('click', () => showThread(card.dataset.id));
      });
    } catch (err) {
      console.error('Load doubt history error:', err);
      const el = document.getElementById('doubts-history');
      el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">❌</div><div class="empty-state-title">Failed to load doubts</div></div>';
    }
  }

  async function showThread(doubtId) {
    const doubt = doubts.find(d => d.id === doubtId);
    if (!doubt) return;

    const repliesSnap = await db.collection('batches').doc(batch).collection('doubts').doc(doubtId).collection('replies')
      .orderBy('createdAt', 'asc').get();
    const replies = repliesSnap.docs.map(d => d.data());

    const mc = document.getElementById('doubt-thread-modal');
    renderMarkup(mc, `
      <div class="modal-overlay" id="thread-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>💬 Doubt Thread</h3>
            <button class="modal-close" id="close-thread">✕</button>
          </div>
          <div class="modal-body" style="max-height:60vh;overflow-y:auto;">
            <div class="qa-thread">
              <div class="qa-message student">
                <p>${display(doubt.text)}</p>
                ${doubt.imageUrl ? `<img src="${doubt.imageUrl}">` : ''}
                <div class="qa-message-meta">You · ${formatDateTime(doubt.createdAt)}</div>
              </div>
              ${replies.map(r => `
                <div class="qa-message ${r.authorRole === 'student' ? 'student' : 'teacher'}">
                  <p>${display(r.text || '')}</p>
                  ${r.imageUrl ? `<img src="${r.imageUrl}">` : ''}
                  <div class="qa-message-meta">${r.authorRole === 'student' ? 'You' : '👨‍🏫 Instructor'} · ${formatDateTime(r.createdAt)}</div>
                </div>
              `).join('')}
              ${replies.length === 0 && doubt.status === 'open' ? '<p style="text-align:center;color:var(--neutral-500);font-size:var(--fs-sm);padding:1rem;">Awaiting instructor reply...</p>' : ''}
            </div>
          </div>
          <div class="modal-footer">
            <span class="badge ${doubt.status === 'open' ? 'badge-warning' : 'badge-success'}" style="margin-right:auto;">${doubt.status}</span>
            <button class="btn btn-secondary" id="close-thread-2">Close</button>
          </div>
        </div>
      </div>`);
    document.getElementById('close-thread').onclick = () => mc.innerHTML = '';
    document.getElementById('close-thread-2').onclick = () => mc.innerHTML = '';
    document.getElementById('thread-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
  }

  await loadHistory();
}
