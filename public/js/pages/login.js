// ================================================
// Login Page - Physics LMS
// ================================================
import { login, sendPasswordReset } from '../auth.js';
import { router } from '../router.js';
import { store } from '../store.js';
import { bindPasswordVisibility, showToast } from '../utils.js';

export function renderLoginPage(container) {
    container.innerHTML = `
    <div class="login-page">
      <div class="login-bg-orb login-bg-orb-1"></div>
      <div class="login-bg-orb login-bg-orb-2"></div>
      <div class="login-card">
        <div class="login-logo">⚛️</div>
        <h1>Welcome Back</h1>
        <p class="login-sub">Sri Lankan A/L Physics Excellence Platform</p>
        <form id="login-form">
          <div class="form-group mb-4">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-input" id="login-email" placeholder="Enter your email" required autocomplete="email" />
          </div>
          <div class="form-group mb-4">
            <label class="form-label">Password</label>
            <div class="password-field">
              <input type="password" class="form-input" id="login-password" placeholder="Enter your password" required autocomplete="current-password" />
              <button type="button" class="password-toggle" aria-label="Show password" aria-pressed="false">👁</button>
            </div>
          </div>
          <div style="text-align:right;margin-bottom:1.5rem;">
            <a href="#" id="forgot-password-link" style="font-size:var(--fs-sm);color:var(--accent-400);font-weight:500;text-decoration:none;">Forgot password?</a>
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" id="login-btn">
            Sign In
          </button>
        </form>
        <p style="text-align:center;margin-top:1.5rem;font-size:var(--fs-sm);color:var(--neutral-400);">
          New student? <a href="#/register" style="color:var(--accent-400);font-weight:600;">Register Here</a>
        </p>
      </div>
    </div>
    <div id="forgot-password-modal"></div>
  `;

    bindPasswordVisibility(container);

    // ── Login Form ──
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('login-btn');
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Signing In...';

        try {
            const profile = await login(email, password);

            // Handle unverified student
            if (profile.role === 'unverified') {
                router.navigate('/verify-email');
                return;
            }

            // Handle pending approval
            if (profile.role === 'pending') {
                showToast('Your registration is pending admin approval.', 'info');
                router.navigate('/pending');
                return;
            }

            showToast(`Welcome back, ${profile.fullName}!`, 'success');

            if (profile.role === 'student') {
                // Students don't need batch selection — they belong to one batch
                store.set('selectedBatch', profile.alYear);
                router.navigate('/student/dashboard');
            } else {
                router.navigate('/batch-select');
            }
        } catch (error) {
            showToast(error.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Sign In';
        }
    });

    // ── Forgot Password ──
    document.getElementById('forgot-password-link').addEventListener('click', (e) => {
        e.preventDefault();
        const mc = document.getElementById('forgot-password-modal');
        mc.innerHTML = `
      <div class="modal-overlay" id="forgot-overlay">
        <div class="modal" style="max-width: 420px;">
          <div class="modal-header">
            <h3>🔑 Reset Password</h3>
            <button class="modal-close" id="close-forgot">✕</button>
          </div>
          <div class="modal-body" style="padding: 1.5rem;">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1.25rem;">
              Enter your email address and we'll send you a link to reset your password.
            </p>
            <div class="form-group mb-4">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-input" id="forgot-email" placeholder="your@email.com" required />
            </div>
            <button class="btn btn-primary btn-block" id="send-reset-btn">Send Reset Link</button>
            <div id="forgot-success" style="display:none;margin-top:1rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">✉️</div>
              <p style="font-size:var(--fs-sm);color:var(--success-400);font-weight:500;">If an account exists with that email, a password reset link has been sent.</p>
              <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:0.5rem;">Please check your inbox and spam folder.</p>
            </div>
          </div>
        </div>
      </div>
    `;

        // Close handlers
        document.getElementById('close-forgot').onclick = () => mc.innerHTML = '';
        document.getElementById('forgot-overlay').onclick = (e) => {
            if (e.target === e.currentTarget) mc.innerHTML = '';
        };

        // Pre-fill email if already typed in login form
        const loginEmail = document.getElementById('login-email').value.trim();
        if (loginEmail) document.getElementById('forgot-email').value = loginEmail;

        // Send reset
        document.getElementById('send-reset-btn').addEventListener('click', async () => {
            const emailInput = document.getElementById('forgot-email');
            const resetEmail = emailInput.value.trim();
            if (!resetEmail) { showToast('Please enter your email address', 'warning'); return; }

            const btn = document.getElementById('send-reset-btn');
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner"></span> Sending...';

            try {
                await sendPasswordReset(resetEmail);
            } catch (err) {
                showToast(err.message, 'error');
                btn.disabled = false;
                btn.textContent = 'Send Reset Link';
                return;
            }

            // Show success (always, for security — even if account doesn't exist)
            btn.style.display = 'none';
            emailInput.closest('.form-group').style.display = 'none';
            document.querySelector('#forgot-password-modal .modal-body p:first-child').style.display = 'none';
            document.getElementById('forgot-success').style.display = 'block';
        });
    });
}

