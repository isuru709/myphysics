import { renderMarkup } from '../services/render.js';
// ================================================
// Banned/Suspended Screen - Physics LMS
// ================================================
import { logout } from '../auth.js';
import { store } from '../store.js';

export function renderBannedPage(container) {
    const profile = store.get('userProfile');
    const reason = profile?.bannedReason;

    renderMarkup(container, `
    <div class="pending-screen">
      <div class="pending-card" style="max-width: 480px;">
        <div class="pending-icon">🚫</div>
        <h2 style="margin-bottom:0.5rem;color:var(--error-400);">Account Suspended</h2>
        <p style="color:var(--neutral-300);font-size:var(--fs-sm);margin-bottom:1rem;">
          Your account has been temporarily suspended by the administrator.
        </p>
        ${reason ? `
        <div style="background:var(--glass-bg);border:1px solid var(--glass-border);border-radius:var(--radius-md);padding:1rem;margin-bottom:1.5rem;">
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-bottom:0.25rem;">Reason</p>
          <p style="font-size:var(--fs-sm);color:var(--neutral-300);">${reason}</p>
        </div>
        ` : ''}
        <p style="color:var(--neutral-500);font-size:var(--fs-xs);margin-bottom:2rem;">
          Please contact your instructor or admin for more details.
        </p>
        <button class="btn btn-secondary" id="banned-logout">Sign Out</button>
      </div>
    </div>
  `);
    document.getElementById('banned-logout').addEventListener('click', logout);
}
