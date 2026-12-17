import { renderMarkup } from '../../services/render.js';
// ================================================
// Student Contact - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';

export async function renderStudentContact(container) {
    renderMarkup(container, renderDashboardLayout('Contact', `
    <div class="page-header"><h1>📞 Contact Information</h1></div>
    <div class="card" style="max-width:600px;" id="contact-content">
      <div class="skeleton skeleton-text"></div>
      <div class="skeleton skeleton-text" style="width:60%;"></div>
    </div>
  `));
    attachLayoutListeners();

    try {
        const doc = await db.collection('settings').doc('contact').get();
        const el = document.getElementById('contact-content');
        if (doc.exists) {
            const d = doc.data();
            renderMarkup(el, `
        ${d.whatsapp1 ? `
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">💬</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">WhatsApp</div>
              <a href="https://wa.me/${d.whatsapp1.replace(/[^0-9]/g, '')}" target="_blank" style="font-size:var(--fs-lg);font-weight:600;color:#25D366;">${d.whatsapp1}</a>
            </div>
          </div>
        ` : ''}
        ${d.whatsapp2 ? `
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">💬</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">WhatsApp 2</div>
              <a href="https://wa.me/${d.whatsapp2.replace(/[^0-9]/g, '')}" target="_blank" style="font-size:var(--fs-lg);font-weight:600;color:#25D366;">${d.whatsapp2}</a>
            </div>
          </div>
        ` : ''}
        ${d.hotline ? `
          <div style="display:flex;align-items:center;gap:1rem;padding:1rem;background:rgba(108,99,255,0.1);border:1px solid rgba(108,99,255,0.2);border-radius:var(--radius-md);margin-bottom:1rem;">
            <span style="font-size:2rem;">📞</span>
            <div>
              <div style="font-size:var(--fs-xs);color:var(--neutral-400);">Hotline</div>
              <a href="tel:${d.hotline}" style="font-size:var(--fs-lg);font-weight:600;color:var(--accent-400);">${d.hotline}</a>
            </div>
          </div>
        ` : ''}
        ${d.additionalInfo ? `
          <div style="padding:1rem;background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);">
            <div style="font-size:var(--fs-xs);color:var(--neutral-400);margin-bottom:0.5rem;">Additional Info</div>
            <p style="font-size:var(--fs-sm);color:var(--neutral-200);white-space:pre-wrap;">${d.additionalInfo}</p>
          </div>
        ` : ''}
        ${!d.whatsapp1 && !d.hotline ? '<p class="text-muted">No contact information set yet.</p>' : ''}
      `);
        } else {
            el.innerHTML = '<p class="text-muted">No contact information available.</p>';
        }
    } catch (e) { console.error(e); }
}
