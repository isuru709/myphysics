import { renderMarkup } from '../services/render.js';
// ================================================
// Student Registration Page - Physics LMS
// ================================================
import { registerStudent } from '../auth.js';
import { db } from '../firebase-config.js';
import { router } from '../router.js';
import { bindPasswordVisibility, showToast, formatFileSize } from '../utils.js';

export async function renderRegisterPage(container) {
  let batchOptions = '<option value="">Select Year</option>';
  try {
    const snap = await db.collection('batches').get();
    const batches = snap.docs.filter(doc=>/^\d{4}$/.test(doc.id)&&doc.data().registrationClosed!==true).map(doc => doc.id).sort();
    if(!batches.length)batchOptions='<option value="">No open batches</option>';
    batchOptions += batches.map(b => `<option value="${b}">${b}</option>`).join('');
  } catch (err) {
    batchOptions='<option value="">Cannot load years. Reload to retry.</option>';
  }

  renderMarkup(container, `
    <div class="login-page" style="padding: 2rem;">
      <div class="login-bg-orb login-bg-orb-1"></div>
      <div class="login-bg-orb login-bg-orb-2"></div>
      <div class="login-card" style="width:600px;max-height:90vh;overflow-y:auto;">
        <div class="login-logo">⚛️</div>
        <h1 style="font-size:var(--fs-xl);">Student Registration</h1>
        <p class="login-sub">Join the Physics Excellence Platform</p>
        <form id="register-form">
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Full Name (with Initials) *</label>
              <input type="text" class="form-input" id="reg-name" placeholder="e.g., K.A.I.S. Perera" required />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address *</label>
              <input type="email" class="form-input" id="reg-email" placeholder="your@email.com" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Password *</label>
              <div class="password-field">
                <input type="password" class="form-input" id="reg-password" placeholder="Min 6 characters" required minlength="6" />
                <button type="button" class="password-toggle" aria-label="Show password" aria-pressed="false">👁</button>
              </div>
              <div class="password-strength" id="pw-strength"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Confirm Password *</label>
              <div class="password-field">
                <input type="password" class="form-input" id="reg-confirm" placeholder="Re-enter password" required />
                <button type="button" class="password-toggle" aria-label="Show password" aria-pressed="false">👁</button>
              </div>
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">A/L Year *</label>
              <select class="form-select" id="reg-alyear" required>
                ${batchOptions}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Stream *</label>
              <select class="form-select" id="reg-stream" required>
                <option value="">Select Stream</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Biology">Biology</option>
              </select>
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">District *</label>
              <select class="form-select" id="reg-district" required>
                <option value="">Select District</option>
                <option value="Matara">Matara</option>
                <option value="Hambantota/Tangalle">Hambantota / Tangalle</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Registration No *</label>
              <input type="text" class="form-input" id="reg-regnum" placeholder="Unique ID" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">NIC Number *</label>
              <input type="text" class="form-input" id="reg-nic" placeholder="National ID" required />
            </div>
            <div class="form-group">
              <label class="form-label">School *</label>
              <input type="text" class="form-input" id="reg-school" placeholder="Your school name" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Hometown *</label>
              <input type="text" class="form-input" id="reg-hometown" placeholder="Your hometown" required />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Name *</label>
              <input type="text" class="form-input" id="reg-guardian" placeholder="Guardian's full name" required />
            </div>
          </div>
          <div class="form-row mb-4">
            <div class="form-group">
              <label class="form-label">Guardian Relation *</label>
              <input type="text" class="form-input" id="reg-relation" placeholder="e.g., Father, Mother" required />
            </div>
            <div class="form-group">
              <label class="form-label">Guardian Contact *</label>
              <input type="tel" class="form-input" id="reg-contact" placeholder="07X XXXXXXX" required />
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" id="register-btn">
            Submit Registration
          </button>
        </form>
        <p style="text-align:center;margin-top:1.5rem;font-size:var(--fs-sm);color:var(--neutral-400);">
          Already registered? <a href="#/login" style="color:var(--accent-400);font-weight:600;">Sign In</a>
        </p>
      </div>
    </div>
  `);

  bindPasswordVisibility(container);

  // Form submit
  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (password !== confirm) { showToast('Passwords do not match', 'error'); return; }

    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Registering...';

    try {
      await registerStudent({
        email: document.getElementById('reg-email').value.trim(),
        fullName: document.getElementById('reg-name').value.trim(),
        alYear: document.getElementById('reg-alyear').value,
        stream: document.getElementById('reg-stream').value,
        district: document.getElementById('reg-district').value,
        registrationNo: document.getElementById('reg-regnum').value.trim(),
        nic: document.getElementById('reg-nic').value.trim(),
        school: document.getElementById('reg-school').value.trim(),
        hometown: document.getElementById('reg-hometown').value.trim(),
        guardianName: document.getElementById('reg-guardian').value.trim(),
        guardianRelation: document.getElementById('reg-relation').value.trim(),
        guardianContact: document.getElementById('reg-contact').value.trim(),
      }, password);

      showToast('Account created! Please verify your email.', 'success', 6000);
      router.navigate('/verify-email');
    } catch (error) {
      showToast(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Submit Registration';
    }
  });
}
