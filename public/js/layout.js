import { renderMarkup } from './services/render.js';
import { allowedYears } from './services/access.js';
// ================================================
// Layout Components - Physics LMS
// ================================================
import { display } from './services/results.js';
import { store } from './store.js';
import { db } from './firebase-config.js';
import { router } from './router.js';
import { logout } from './auth.js';
import { getInitials } from './utils.js';

// Admin sidebar menu
const adminMenu = [
    {
        section: 'Overview', items: [
            { icon: '📊', label: 'Dashboard', path: '/admin/dashboard' },
        ]
    },
    {
        section: 'Management', items: [
            { icon: '👥', label: 'Students', path: '/admin/students' },
            { icon: '👨‍🏫', label: 'Instructors', path: '/admin/instructors' },
        ]
    },
    {
        section: 'Academics', items: [
            { icon: '📝', label: 'Tests & Marks', path: '/admin/tests' },
            { icon: '📑', label: 'Exam Types', path: '/admin/exam-types' },
            { icon: '🏆', label: 'Rankings', path: '/admin/rankings' },
            { icon: '📚', label: 'Homework', path: '/admin/homework' },
        ]
    },
    {
        section: 'Content', items: [
            { icon: '🎬', label: 'Video Lessons', path: '/admin/videos' },
            { icon: '📰', label: 'Articles', path: '/admin/articles' },
            { icon: '📁', label: 'Course Materials', path: '/admin/materials' },
            { icon: '❓', label: 'Q&A Oversight', path: '/admin/qa' },
            { icon: '📢', label: 'Flyers', path: '/admin/flyers' },
            { icon: '📞', label: 'Contact Board', path: '/admin/contact' },
        ]
    },
    {
        section: 'System', items: [
            { icon: '⚙️', label: 'Settings', path: '/admin/settings' },
        ]
    },
];

const teacherMenu = [
    {
        section: 'Overview', items: [
            { icon: '📊', label: 'Dashboard', path: '/teacher/dashboard' },
        ]
    },
    {
        section: 'Students', items: [
            { icon: '👥', label: 'Class Roster', path: '/teacher/students' },
            { icon: '📚', label: 'Homework', path: '/teacher/homework' },
            { icon: '📁', label: 'Course Materials', path: '/teacher/materials' },
            { icon: '🎬', label: 'Video Lessons', path: '/teacher/videos' },
        ]
    },
    {
        section: 'Support', items: [
            { icon: '❓', label: 'Doubt Inbox', path: '/teacher/doubts' },
        ]
    },
];

const studentMenu = [
    {
        section: 'Overview', items: [
            { icon: '🏠', label: 'Dashboard', path: '/student/dashboard' },
            { icon: '👤', label: 'My Profile', path: '/student/profile' },
        ]
    },
    {
        section: 'Academics', items: [
            { icon: '📝', label: 'My Marks', path: '/student/marks' },
            { icon: '🏆', label: 'Leaderboard', path: '/student/leaderboard' },
            { icon: '📚', label: 'Homework', path: '/student/homework' },
        ]
    },
    {
        section: 'Resources', items: [
            { icon: '🎬', label: 'Video Lessons', path: '/student/videos' },
            { icon: '📰', label: 'Articles', path: '/student/articles' },
            { icon: '📁', label: 'Course Materials', path: '/student/materials' },
        ]
    },
    {
        section: 'Support', items: [
            { icon: '❓', label: 'Ask a Doubt', path: '/student/doubts' },
            { icon: '📞', label: 'Contact', path: '/student/contact' },
        ]
    },
];

export function getMenuForRole(role) {
    if (role === 'admin') return adminMenu;
    if (role === 'sub-teacher' || role === 'instructor') {
        const canEditMarks = store.get('userProfile')?.canEditMarks;
        if (canEditMarks === true) {
            return [
                teacherMenu[0],
                teacherMenu[1],
                {
                    section: 'Academics', items: [
                        { icon: '📝', label: 'Tests & Marks', path: '/admin/tests' }
                    ]
                },
                teacherMenu[2]
            ];
        }
        return teacherMenu;
    }
    return studentMenu;
}

export function renderSidebar() {
    const role = store.get('role');
    const menu = getMenuForRole(role);
    const currentPath = router.getCurrentPath();
    const collapsed = store.get('sidebarCollapsed');

    let menuHTML = '';
    menu.forEach(section => {
        menuHTML += `<div class="nav-section">
      <div class="nav-section-title">${section.section}</div>
      ${section.items.map(item => `
        <button type="button" aria-label="${item.label}" class="nav-item ${currentPath === item.path ? 'active' : ''}" data-path="${item.path}">
          <span class="nav-icon">${item.icon}</span>
          <span class="nav-text">${item.label}</span>
        </button>
      `).join('')}
    </div>`;
    });

    const roleLabel = role === 'admin' ? 'Super Admin' : (role === 'sub-teacher' || role === 'instructor') ? 'Instructor' : 'Student';

    return `
    <aside class="sidebar ${collapsed ? 'collapsed' : ''}" id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">⚛️</div>
        <span class="sidebar-brand">My Physics</span>
        <button type="button" id="drawer-close" aria-label="Close navigation">✕</button>
      </div>
      <nav class="sidebar-nav" aria-label="Main navigation">${menuHTML}</nav>
      <div class="sidebar-footer">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;padding:0 4px;">
          <div class="user-avatar" style="width:32px;height:32px;font-size:0.7rem;">
            ${store.get('userProfile')?.profilePhotoUrl
            ? `<img src="${display(store.get('userProfile').profilePhotoUrl)}" alt="">`
            : display(getInitials(store.get('userProfile')?.fullName))}
          </div>
          <div class="nav-text" style="overflow:hidden;">
            <div style="font-size:0.8rem;font-weight:600;color:var(--white);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${display(store.get('userProfile')?.fullName)}</div>
            <div style="font-size:0.65rem;color:var(--neutral-500);">${roleLabel}</div>
          </div>
        </div>
        <div class="nav-text" style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px;">
          ${(role === 'admin' || role === 'sub-teacher' || role === 'instructor') ? '<button class="btn btn-ghost btn-sm" id="sidebar-switch-batch" style="width:100%;justify-content:flex-start;font-size:0.75rem;">🔄 Switch Batch</button>' : ''}
          <button class="btn btn-ghost btn-sm" id="sidebar-logout-btn" style="width:100%;justify-content:flex-start;font-size:0.75rem;color:var(--error-400);">🚪 Sign Out</button>
        </div>
        <button class="sidebar-toggle" id="sidebar-toggle" title="Toggle sidebar">☰</button>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `;
}

export function renderTopbar(title = '') {
    const role = store.get('role');
    const batch = store.get('selectedBatch');
    const collapsed = store.get('sidebarCollapsed');

    const batchSelector = (role === 'admin' || role === 'sub-teacher' || role === 'instructor') ? `
    <div class="batch-selector">
      <span>📅 A/L Year:</span>
      <select id="batch-selector" aria-label="A/L year">
        <option value="${batch}" selected>${batch}</option>
      </select>
    </div>
  ` : '';

    return `
    <header class="topbar ${collapsed ? 'expanded' : ''}" id="topbar">
      <div class="topbar-left">
        <button class="mobile-menu-btn" id="mobile-menu-btn" aria-expanded="false" aria-label="Open navigation" aria-controls="sidebar">☰</button>
        <h2 class="topbar-title">${title}</h2>
      </div>
      <div class="topbar-right">
        ${batchSelector}
      </div>
    </header>
  `;
}

export function renderDashboardLayout(title, content) {
    return `
    ${renderSidebar()}
    ${renderTopbar(title)}
    <main class="main-content ${store.get('sidebarCollapsed') ? 'expanded' : ''}">
      <div class="page-wrapper">${content}</div>
    </main>
  `;
}

let stopDrawerWatch;
export function attachLayoutListeners() {
    const drawer = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const opener = document.getElementById('mobile-menu-btn');
    const closer = document.getElementById('drawer-close');
    const main = document.querySelector('.main-content');
    const bar = document.getElementById('topbar');
    function setDrawer(open, restore = false) {
        drawer.classList.toggle('mobile-open',open);
        backdrop.classList.toggle('visible',open);
        opener.setAttribute('aria-expanded',String(open));
        main.inert = bar.inert = open;
        if (open) closer.focus({preventScroll:true});
        else if (restore) opener.focus({preventScroll:true});
    }
    opener.onclick = () => setDrawer(true);
    closer.onclick = backdrop.onclick = () => setDrawer(false,true);
    drawer.onkeydown = event => {
        if (event.key === 'Escape' && drawer.classList.contains('mobile-open')) setDrawer(false,true);
    };
    // Replace the previous page's media listener on every route.
    if (window.matchMedia) {
        const media = window.matchMedia('(max-width: 1024px)');
        stopDrawerWatch?.();
        const reset = () => setDrawer(false);
        media.addEventListener?.('change',reset);
        stopDrawerWatch = () => media.removeEventListener?.('change',reset);
    }
    drawer.querySelectorAll('.nav-item').forEach(item => {
        item.onclick = () => {
            setDrawer(false);
            router.navigate(item.dataset.path);
        };
    });

    // Sidebar toggle
    const toggleBtn = document.getElementById('sidebar-toggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const collapsed = !store.get('sidebarCollapsed');
            store.set('sidebarCollapsed', collapsed);
            document.getElementById('sidebar')?.classList.toggle('collapsed', collapsed);
            document.getElementById('topbar')?.classList.toggle('expanded', collapsed);
            document.querySelector('.main-content')?.classList.toggle('expanded', collapsed);
        });
    }

    // Batch selector
    const batchSelect = document.getElementById('batch-selector');
    if (batchSelect) {
        db.collection('batches').get().then(snap => {
            const currentBatch = store.get('selectedBatch');
            const batches = allowedYears(store.get('userProfile'), snap.docs.map(doc => doc.id).sort());
            renderMarkup(batchSelect, batches.map(b => `<option value="${b}" ${b === currentBatch ? 'selected' : ''}>${b}</option>`).join(''));
        }).catch(err => console.error('Failed to load batch options for topbar', err));

        batchSelect.addEventListener('change', (e) => {
            store.set('selectedBatch', e.target.value);
            sessionStorage.setItem('selectedBatch', e.target.value);
            // Re-render current page
            router.resolve();
        });
    }

    // Sidebar: Switch Batch
    const sidebarSwitchBtn = document.getElementById('sidebar-switch-batch');
    if (sidebarSwitchBtn) {
        sidebarSwitchBtn.addEventListener('click', () => {
            setDrawer(false);
            router.navigate('/batch-select');
        });
    }

    // Sidebar: Logout
    const sidebarLogoutBtn = document.getElementById('sidebar-logout-btn');
    if (sidebarLogoutBtn) {
        sidebarLogoutBtn.addEventListener('click', logout);
    }
}
