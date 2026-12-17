import { renderMarkup } from '../../services/render.js';
// ================================================
// Admin - Contact Board - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast } from '../../utils.js';

export async function renderAdminContact(container) {
    renderMarkup(container, renderDashboardLayout('Contact Board', `
    <div class="page-header">
      <div>
        <h1>📞 Contact Board</h1>
        <p class="page-header-subtitle">Manage WhatsApp numbers and hotline details</p>
      </div>
    </div>
    <div class="card" style="max-width:600px;">
      <div class="form-group mb-4">
        <label class="form-label">WhatsApp Number 1</label>
        <input type="text" class="form-input" id="whatsapp1" placeholder="+94 7X XXX XXXX" />
      </div>
      <div class="form-group mb-4">
        <label class="form-label">WhatsApp Number 2 (optional)</label>
        <input type="text" class="form-input" id="whatsapp2" placeholder="+94 7X XXX XXXX" />
      </div>
      <div class="form-group mb-4">
        <label class="form-label">Hotline Number</label>
        <input type="text" class="form-input" id="hotline" placeholder="+94 XX XXX XXXX" />
      </div>
      <div class="form-group mb-6">
        <label class="form-label">Additional Info</label>
        <textarea class="form-textarea" id="contact-info" placeholder="Class schedule, address, etc."></textarea>
      </div>
      <button class="btn btn-primary" id="save-contact">💾 Save Contact Info</button>
    </div>
  `));
    attachLayoutListeners();

    // Load existing
    try {
        const doc = await db.collection('settings').doc('contact').get();
        if (doc.exists) {
            const d = doc.data();
            document.getElementById('whatsapp1').value = d.whatsapp1 || '';
            document.getElementById('whatsapp2').value = d.whatsapp2 || '';
            document.getElementById('hotline').value = d.hotline || '';
            document.getElementById('contact-info').value = d.additionalInfo || '';
        }
    } catch (e) { }

    document.getElementById('save-contact').addEventListener('click', async () => {
        const btn = document.getElementById('save-contact');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Saving...';
        await db.collection('settings').doc('contact').set({
            whatsapp1: document.getElementById('whatsapp1').value.trim(),
            whatsapp2: document.getElementById('whatsapp2').value.trim(),
            hotline: document.getElementById('hotline').value.trim(),
            additionalInfo: document.getElementById('contact-info').value.trim(),
        });
        showToast('Contact info saved', 'success');
        btn.disabled = false;
        btn.textContent = '💾 Save Contact Info';
    });
}

