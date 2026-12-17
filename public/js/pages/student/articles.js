import { renderMarkup } from '../../services/render.js';
// ================================================
// Student Articles - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { formatDate, truncate } from '../../utils.js';

export async function renderStudentArticles(container) {
    const profile = store.get('userProfile');
    const batch = profile?.alYear;
    renderMarkup(container, renderDashboardLayout('Articles', `
    <div class="page-header"><h1>📰 Physics Articles</h1></div>
    <div class="grid-2" id="s-articles-grid"><div class="skeleton skeleton-card"></div></div>
    <div id="article-reader-modal"></div>
  `));
    attachLayoutListeners();

    const snap = await db.collection('batches').doc(batch).collection('articles')
        .orderBy('createdAt', 'desc').get();
    const articles = snap.docs.map(d => ({ id: d.id, ...d.data() }));

    const el = document.getElementById('s-articles-grid');
    if (articles.length === 0) {
        el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">📰</div><div class="empty-state-title">No articles yet</div></div>';
        return;
    }

    renderMarkup(el, articles.map(a => `
    <div class="article-card" data-id="${a.id}">
      <div class="article-card-title">${a.title}</div>
      <div class="article-card-excerpt">${truncate(a.content, 200)}</div>
      <div class="article-card-meta">${formatDate(a.createdAt)}</div>
    </div>
  `).join(''));

    el.querySelectorAll('.article-card').forEach(card => {
        card.addEventListener('click', () => {
            const a = articles.find(x => x.id === card.dataset.id);
            if (!a) return;
            const mc = document.getElementById('article-reader-modal');
            renderMarkup(mc, `
        <div class="modal-overlay" id="article-overlay">
          <div class="modal modal-lg">
            <div class="modal-header">
              <h3>${a.title}</h3>
              <button class="modal-close" id="close-article-reader">✕</button>
            </div>
            <div class="modal-body">
              <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:1rem;">${formatDate(a.createdAt)}</div>
              <div style="line-height:1.8;color:var(--neutral-200);white-space:pre-wrap;font-size:var(--fs-base);">${a.content}</div>
            </div>
            <div class="modal-footer"><button class="btn btn-secondary" id="close-article-2">Close</button></div>
          </div>
        </div>`);
            document.getElementById('close-article-reader').onclick = () => mc.innerHTML = '';
            document.getElementById('close-article-2').onclick = () => mc.innerHTML = '';
            document.getElementById('article-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
        });
    });
}
