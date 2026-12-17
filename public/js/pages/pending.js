// ================================================
// Pending Approval Page - Physics LMS
// ================================================
import { logout } from '../auth.js';

export function renderPendingPage(container) {
    container.innerHTML = `
    <div class="pending-screen">
      <div class="pending-card">
        <div class="pending-icon">⏳</div>
        <h2 style="margin-bottom:0.5rem;">Registration Pending</h2>
        <p style="color:var(--neutral-400);font-size:var(--fs-sm);margin-bottom:1.5rem;">
          Your account is awaiting approval from the admin. You'll be able to access the platform once approved.
        </p>
        <p style="color:var(--neutral-500);font-size:var(--fs-xs);margin-bottom:2rem;">
          Please contact your teacher if you haven't been approved yet.
        </p>
        <button class="btn btn-secondary" id="pending-logout">Sign Out</button>
      </div>
    </div>
  `;
    document.getElementById('pending-logout').addEventListener('click', logout);
}
