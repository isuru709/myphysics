import { renderMarkup } from '../../services/render.js';
// ================================================
// Student Homework - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { formatDate, starRatingHTML } from '../../utils.js';

export async function renderStudentHomework(container) {
    const profile = store.get('userProfile');
    const batch = profile?.alYear;
    renderMarkup(container, renderDashboardLayout('Homework', `
    <div class="page-header"><h1>📚 My Homework</h1></div>
    <div id="s-hw-reminder"></div>
    <div id="hw-list"><div class="skeleton skeleton-card mb-4"></div></div>
  `));
    attachLayoutListeners();

    try {
        // Reminder
        const rDoc = await db.collection('batches').doc(batch).collection('settings').doc('reminder').get();
        if (rDoc.exists && rDoc.data().active) {
            renderMarkup(document.getElementById('s-hw-reminder'), `
        <div class="reminder-banner"><span class="reminder-banner-icon">📢</span><span class="reminder-banner-text">${rDoc.data().text}</span></div>`);
        }

        const snap = await db.collection('batches').doc(batch).collection('homework')
            .orderBy('createdAt', 'desc').get();
        const el = document.getElementById('hw-list');

        if (snap.empty) {
            el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-title">No homework assigned</div></div>';
            return;
        }

        let html = '';
        for (const doc of snap.docs) {
            const hw = doc.data();
            const compDoc = await doc.ref.collection('completions').doc(profile.uid).get();
            const comp = compDoc.exists ? compDoc.data() : null;
            const done = comp?.completed;
            const rating = comp?.rating || 0;

            html += `
        <div class="homework-card mb-4">
          <div class="homework-status-icon ${done ? 'done' : 'pending'}">${done ? '✅' : '⏳'}</div>
          <div style="flex:1;">
            <h4 style="font-size:var(--fs-base);">${hw.title}</h4>
            <p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:2px;">${hw.description || ''}</p>
            <div style="display:flex;align-items:center;gap:1rem;margin-top:6px;">
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);">Due: ${formatDate(hw.dueDate)}</span>
              ${rating > 0 ? `<span style="font-size:var(--fs-xs);">Quality: ${starRatingHTML(rating, true)}</span>` : ''}
            </div>
          </div>
          <span class="badge ${done ? 'badge-success' : 'badge-warning'}">${done ? 'Completed' : 'Pending'}</span>
        </div>`;
        }
        renderMarkup(el, html);
    } catch (e) { console.error(e); }
}
