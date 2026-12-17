import { renderMarkup } from '../../services/render.js';
import { classRoster } from '../../services/roster.js';
import { display } from '../../services/results.js';
// ================================================
// Teacher - Class Roster - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { getInitials, debounce } from '../../utils.js';

export async function renderTeacherStudents(container) {
    const batch = store.get('selectedBatch');
    renderMarkup(container, renderDashboardLayout('Students', `
    <div class="page-header">
      <div>
        <h1>👥 Class Roster</h1>
        <p class="page-header-subtitle">A/L ${batch} — Approved students in this batch</p>
      </div>
    </div>
    <div class="search-bar mb-6" style="max-width:400px;">
      <span class="search-icon">🔍</span>
      <input type="text" placeholder="Search students..." id="teacher-student-search" />
    </div>
    <div id="pending-list"></div>
  `));
    attachLayoutListeners();

    let students = [];

    async function load() {
        const snap = await classRoster(batch).get();
        students = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
        render();
    }

    function render() {
        const search = document.getElementById('teacher-student-search')?.value?.toLowerCase() || '';
        let list = students;

        if (search) {
            list = list.filter(s => (s.fullName || '').toLowerCase().includes(search));
        }

        const el = document.getElementById('pending-list');
        if (list.length === 0 && !search) {
            el.innerHTML = '<div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-title">No active students</div><div class="empty-state-text">Ask the administrator to refresh the roster.</div></div>';
            return;
        }

        renderMarkup(el, (list.length > 0 ? `<h4 style="margin-bottom:1rem;">Students (${list.length})</h4>` : '') +
            list.map(s => `
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="user-avatar" style="width:44px;height:44px;">
            ${display(getInitials(s.fullName))}</div>
          <div>
            <div style="font-weight:600;">${display(s.fullName)}</div>
            <div style="font-size:var(--fs-xs);color:var(--neutral-400);">${display(s.registrationNo)}</div>
          </div>
        </div>
        <span class="badge">Approved</span>
      </div>
    `).join(''));

    }

    document.getElementById('teacher-student-search').addEventListener('input', debounce(render, 300));
    await load();
}
