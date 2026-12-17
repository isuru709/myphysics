import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Articles Board - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate, truncate } from '../../utils.js';

export async function renderAdminArticles(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Articles', `
    <div class="page-header">
      <div>
        <h1>📰 Article Board</h1>
        <p class="page-header-subtitle">Physics articles & "Best Answers" — A/L ${batch}</p>
      </div>
      <button class="btn btn-primary" id="create-article-btn">+ New Article</button>
    </div>
    <div class="grid-2" id="articles-grid">
      <div class="skeleton skeleton-card"></div>
    </div>
    <div id="article-modal-container"></div>
  `));
  attachLayoutListeners();

  let articles = [];

  async function loadArticles() {
    try {
      const snap = await db.collection('batches').doc(batch).collection('articles')
        .orderBy('createdAt', 'desc').get();
      articles = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderArticles();
    } catch (err) {
      console.error('Articles load error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('articles-grid'), `<div style="grid-column:1/-1;padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load articles'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div>`);
    }
  }

  function renderArticles() {
    const el = document.getElementById('articles-grid');
    if (articles.length === 0) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📰</div><div class="empty-state-title">No articles yet</div></div>';
      return;
    }
    renderMarkup(el, articles.map(a => `
      <div class="article-card" data-id="${a.id}">
        <div class="article-card-title">${a.title}</div>
        <div class="article-card-excerpt">${truncate(a.content, 200)}</div>
        <div class="article-card-meta" style="display:flex;justify-content:space-between;align-items:center;">
          <span>${formatDate(a.createdAt)}</span>
          <div style="display:flex;gap:4px;">
            <button class="btn btn-ghost btn-sm edit-article" data-id="${a.id}">✏️</button>
            <button class="btn btn-ghost btn-sm delete-article" data-id="${a.id}">🗑️</button>
          </div>
        </div>
      </div>
    `).join(''));

    el.querySelectorAll('.delete-article').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (await confirmDialog('Delete this article?')) {
          await db.collection('batches').doc(batch).collection('articles').doc(btn.dataset.id).delete();
          showToast('Article deleted', 'success');
          loadArticles();
        }
      });
    });

    el.querySelectorAll('.edit-article').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        showArticleModal(btn.dataset.id);
      });
    });
  }

  function showArticleModal(editId = null) {
    const article = editId ? articles.find(a => a.id === editId) : null;
    const mc = document.getElementById('article-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>${article ? 'Edit Article' : 'Create Article'}</h3>
            <button class="modal-close" id="close-article">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="article-title" value="${article?.title || ''}" placeholder="Article title..." required />
            </div>
            <div class="form-group">
              <label class="form-label">Content</label>
              <textarea class="form-textarea" id="article-content" style="min-height:250px;" placeholder="Write your article content...">${article?.content || ''}</textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-article">Cancel</button>
            <button class="btn btn-primary" id="save-article">${article ? 'Update' : 'Publish'}</button>
          </div>
        </div>
      </div>`);
    document.getElementById('close-article').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-article').onclick = () => mc.innerHTML = '';
    document.getElementById('save-article').onclick = async () => {
      const title = document.getElementById('article-title').value.trim();
      const content = document.getElementById('article-content').value.trim();
      if (!title || !content) { showToast('Fill in all fields', 'error'); return; }
      if (editId) {
        await db.collection('batches').doc(batch).collection('articles').doc(editId).update({ title, content, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
        showToast('Article updated', 'success');
      } else {
        await db.collection('batches').doc(batch).collection('articles').add({ title, content, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        showToast('Article published!', 'success');
      }
      mc.innerHTML = '';
      loadArticles();
    };
  }

  document.getElementById('create-article-btn').addEventListener('click', () => showArticleModal());
  await loadArticles();
}

