// ================================================
// Verify Email Page - Physics LMS
// ================================================
import { auth } from '../firebase-config.js';
import { store } from '../store.js';
import { router } from '../router.js';
import { logout, sendVerificationEmail, promotePendingRegistration, cancelRegistration } from '../auth.js';
import { showToast, confirmDialog } from '../utils.js';

export function renderVerifyEmailPage(container, params = {}) {
    const user = auth.currentUser;
    const email = user?.email || store.get('userProfile')?.email || '';

    if (params.mode === 'verifyEmail' && params.oobCode) {
        container.innerHTML = `
          <div class="pending-screen">
            <div class="pending-card" style="max-width: 480px; text-align: center;">
              <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">🔄</div>
              <h2 style="margin-bottom:0.5rem;">Verifying Email...</h2>
              <p style="color:var(--neutral-400);font-size:var(--fs-sm);">Please wait while we verify your email address.</p>
              <div class="spinner" style="margin: 2rem auto; width: 40px; height: 40px; border-width: 4px; border-color: var(--accent-400) transparent transparent transparent;"></div>
            </div>
          </div>
        `;
        
        auth.applyActionCode(params.oobCode)
            .then(async () => {
                showToast('Email successfully verified!', 'success');
                if (user) {
                    await user.reload();
                    try {
                        const profile = await promotePendingRegistration(user);
                        store.set('userProfile', profile);
                        store.set('role', 'pending');
                    } catch (e) {
                        store.set('role', 'pending');
                    }
                    router.navigate('/pending');
                } else {
                    container.innerHTML = `
                      <div class="pending-screen">
                        <div class="pending-card" style="max-width: 480px; text-align: center;">
                          <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">✅</div>
                          <h2 style="margin-bottom:0.5rem;">Email Verified!</h2>
                          <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
                            Your email has been successfully verified. You can now sign in.
                          </p>
                          <a href="#/login" class="btn btn-primary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">Go to Sign In</a>
                        </div>
                      </div>
                    `;
                }
            })
            .catch((error) => {
                const message = (error.code === 'auth/invalid-action-code' || error.code === 'auth/expired-action-code') 
                    ? 'The verification link is invalid, expired, or has already been used.'
                    : error.message;
                
                container.innerHTML = `
                  <div class="pending-screen">
                    <div class="pending-card" style="max-width: 480px; text-align: center;">
                      <div class="pending-icon" style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
                      <h2 style="margin-bottom:0.5rem;">Verification Failed</h2>
                      <p style="color:var(--error-400);font-size:var(--fs-sm);margin-bottom:2rem;">
                        ${message}
                      </p>
                      <a href="#/login" class="btn btn-secondary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">Go to Sign In</a>
                    </div>
                  </div>
                `;
            });
            
        return;
    }

    // If user is NOT signed in (e.g. came back later after closing browser)
    // show a static message with a link to login
    if (!user) {
        container.innerHTML = `
        <div class="pending-screen">
          <div class="pending-card" style="max-width: 480px;">
            <div class="pending-icon">📧</div>
            <h2 style="margin-bottom:0.5rem;">Verify Your Email</h2>
            <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:1.5rem;">
              A verification link has been sent to your email address. Please check your inbox (and spam folder) and click the link to verify your account.
            </p>
            <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
              Once verified, sign in to complete your registration. Your account will then need admin approval.
            </p>
            <a href="#/login" class="btn btn-primary" style="width:100%;max-width:280px;display:inline-block;text-align:center;text-decoration:none;">
              Go to Sign In
            </a>
          </div>
        </div>
      `;
        return;
    }

    // User IS signed in but email is not verified
    container.innerHTML = `
    <div class="pending-screen">
      <div class="pending-card" style="max-width: 480px;">
        <div class="pending-icon">📧</div>
        <h2 style="margin-bottom:0.5rem;">Verify Your Email</h2>
        <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:0.25rem;">
          We sent a verification link to:
        </p>
        <p style="color:var(--accent-400);font-size:var(--fs-base);font-weight:600;margin-bottom:1.5rem;word-break:break-all;">
          ${email}
        </p>
        <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:2rem;">
          Please check your inbox (and spam folder) and click the verification link before continuing.
        </p>
        <div style="display:flex;flex-direction:column;gap:0.75rem;align-items:center;">
          <button class="btn btn-primary" id="check-verified-btn" style="width:100%;max-width:280px;">
            ✅ I've Verified — Check Again
          </button>
          <button class="btn btn-secondary" id="resend-verify-btn" style="width:100%;max-width:280px;">
            📨 Resend Verification Email
          </button>
          <button class="btn btn-ghost" id="verify-logout-btn" style="width:100%;max-width:280px;margin-top:0.5rem;">
            Sign Out
          </button>
          <button class="btn btn-ghost" id="cancel-reg-btn" style="width:100%;max-width:280px;color:var(--error-400);font-size:var(--fs-sm);">
            ✕ Cancel Registration / Use Different Email
          </button>
        </div>
        <p id="resend-cooldown" style="color:var(--neutral-500);font-size:var(--fs-xs);margin-top:1rem;display:none;"></p>
      </div>
    </div>
  `;

    let cooldownTimer = null;
    let cooldownSeconds = 0;

    // Check if verified
    document.getElementById('check-verified-btn').addEventListener('click', async () => {
        const btn = document.getElementById('check-verified-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Checking...';

        try {
            // Reload the user to get fresh emailVerified status
            await user.reload();

            if (user.emailVerified) {
                // Promote pending registration to real profile
                try {
                    const profile = await promotePendingRegistration(user);
                    store.set('userProfile', profile);
                    store.set('role', 'pending');
                    showToast('Email verified! Your registration is now pending admin approval.', 'success');
                    router.navigate('/pending');
                } catch (promoteErr) {
                    // Profile may already exist (e.g. already promoted)
                    console.warn('Promotion error (may already be promoted):', promoteErr.message);
                    store.set('role', 'pending');
                    showToast('Email verified!', 'success');
                    router.navigate('/pending');
                }
            } else {
                showToast('Email not yet verified. Please check your inbox and click the link.', 'warning');
                btn.disabled = false;
                btn.textContent = '✅ I\'ve Verified — Check Again';
            }
        } catch (err) {
            showToast('Error checking status: ' + err.message, 'error');
            btn.disabled = false;
            btn.textContent = '✅ I\'ve Verified — Check Again';
        }
    });

    // Resend verification email
    document.getElementById('resend-verify-btn').addEventListener('click', async () => {
        const btn = document.getElementById('resend-verify-btn');
        if (cooldownSeconds > 0) return;

        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Sending...';

        try {
            await sendVerificationEmail();
            showToast('Verification email resent! Check your inbox.', 'success');
            startCooldown(btn);
        } catch (err) {
            if (err.code === 'auth/too-many-requests') {
                showToast('Too many requests. Please wait a few minutes.', 'error');
                startCooldown(btn);
            } else {
                showToast('Failed to resend: ' + err.message, 'error');
                btn.disabled = false;
                btn.textContent = '📨 Resend Verification Email';
            }
        }
    });

    function startCooldown(btn) {
        cooldownSeconds = 60;
        const cooldownEl = document.getElementById('resend-cooldown');
        cooldownEl.style.display = 'block';

        cooldownTimer = setInterval(() => {
            cooldownSeconds--;
            if (cooldownSeconds <= 0) {
                clearInterval(cooldownTimer);
                cooldownEl.style.display = 'none';
                btn.disabled = false;
                btn.textContent = '📨 Resend Verification Email';
            } else {
                cooldownEl.textContent = `You can resend in ${cooldownSeconds}s`;
                btn.disabled = true;
                btn.textContent = `⏳ Wait ${cooldownSeconds}s`;
            }
        }, 1000);
    }

    // Sign out
    document.getElementById('verify-logout-btn').addEventListener('click', () => {
        if (cooldownTimer) clearInterval(cooldownTimer);
        logout();
    });

    // Cancel registration — self-delete account + pending data
    document.getElementById('cancel-reg-btn').addEventListener('click', async () => {
        const confirmed = await confirmDialog(
            'This will permanently delete your account and registration data. You can register again with the same or a different email. Continue?'
        );
        if (!confirmed) return;

        const btn = document.getElementById('cancel-reg-btn');
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Cancelling...';

        try {
            if (cooldownTimer) clearInterval(cooldownTimer);
            await cancelRegistration();
            showToast('Registration cancelled. You can register again with any email.', 'success');
            router.navigate('/register');
        } catch (err) {
            showToast('Failed to cancel: ' + err.message, 'error');
            btn.disabled = false;
            btn.textContent = '✕ Cancel Registration / Use Different Email';
        }
    });
}
