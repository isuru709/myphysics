import { maintenance, monitorMaintenance } from './services/maintenance.js';
import { renderMarkup } from './services/render.js';
import { cacheReady, db } from './firebase-config.js';
// ================================================
// Main App Entry - Physics LMS
// ================================================
import { router } from './router.js';
import { store } from './store.js';
import { initAuthListener } from './auth.js';

// Import pages
import { renderLoginPage } from './pages/login.js';
import { renderRegisterPage } from './pages/register.js';
import { renderVerifyEmailPage } from './pages/verify-email.js';
import { renderBatchSelectPage } from './pages/batch-select.js';
import { renderPendingPage } from './pages/pending.js';
import { renderBannedPage } from './pages/banned.js';

import { renderAdminDashboard } from './pages/admin/dashboard.js';
import { renderAdminStudents } from './pages/admin/students.js';
import { renderAdminInstructors } from './pages/admin/instructors.js';
import { renderAdminTests } from './pages/admin/tests.js';
import { renderExamImport } from './pages/admin/exam-import.js';
import { renderExamAnalysis } from './pages/admin/exam-analysis.js';
import { renderAdminExamTypes } from './pages/admin/exam-types.js';
import { renderAdminRankings } from './pages/admin/rankings.js';
import { renderAdminHomework } from './pages/admin/homework.js';
import { renderAdminVideos } from './pages/admin/videos.js';
import { renderAdminArticles } from './pages/admin/articles.js';
import { renderAdminQA } from './pages/admin/qa.js';
import { renderAdminContact } from './pages/admin/contact.js';
import { renderAdminFlyers } from './pages/admin/flyers.js';
import { renderAdminSettings, syncMaintenanceControls } from './pages/admin/settings.js';

import { renderTeacherDashboard } from './pages/teacher/dashboard.js';
import { renderTeacherStudents } from './pages/teacher/students.js';
import { renderTeacherDoubts } from './pages/teacher/doubts.js';
import { renderTeacherHomework } from './pages/teacher/homework.js';

// Shared
import { renderMaterialsManage } from './pages/shared/materials-manage.js';

import { renderStudentDashboard } from './pages/student/dashboard.js';
import { renderStudentProfile } from './pages/student/profile.js';
import { renderStudentMarks } from './pages/student/marks.js';
import { renderStudentLeaderboard } from './pages/student/leaderboard.js';
import { renderStudentHomework } from './pages/student/homework.js';
import { renderStudentVideos } from './pages/student/videos.js';
import { renderStudentArticles } from './pages/student/articles.js';
import { renderStudentDoubts } from './pages/student/doubts.js';
import { renderStudentMaterials } from './pages/student/materials.js';
import { renderStudentContact } from './pages/student/contact.js';

// Root render target
const app = document.getElementById('app');

let pageVersion=0;
async function renderPage(renderFn,params){
    const version=++pageVersion;
    const scroll=app.querySelector('.sidebar-nav')?.scrollTop??0;
    const page=document.createElement('div');
    page.style.display='contents';
    app.replaceChildren(page);
    try{
        const done=renderFn(page,params);
        const restore=()=>{const nav=page.querySelector('.sidebar-nav');if(nav)nav.scrollTop=scroll};
        restore();
        await done;
        if(version===pageVersion && page.isConnected && scroll && !page.querySelector('.sidebar-nav')?.scrollTop)restore();
    }catch{
        if(version!==pageVersion||!page.isConnected)return;
        const message=document.createElement('p');
        message.textContent='This page could not load. Check your connection or access.';
        const retry=document.createElement('button');
        retry.className='btn btn-primary';retry.textContent='Reload';
        retry.onclick=()=>location.reload();
        const back=document.createElement('button');
        back.className='btn btn-secondary';back.textContent='Back';back.onclick=()=>history.back();
        page.replaceChildren(message,retry,back);
    }
}

// Setup routes
router.addRoute('/login', (p) => renderPage(renderLoginPage, p));
router.addRoute('/register', (p) => renderPage(renderRegisterPage, p));
router.addRoute('/verify-email', (p) => renderPage(renderVerifyEmailPage, p));
router.addRoute('/batch-select', (p) => renderPage(renderBatchSelectPage, p));
router.addRoute('/pending', (p) => renderPage(renderPendingPage, p));
router.addRoute('/banned', (p) => renderPage(renderBannedPage, p));

// Admin routes
router.addRoute('/admin/dashboard', (p) => renderPage(renderAdminDashboard, p));
router.addRoute('/admin/students', (p) => renderPage(renderAdminStudents, p));
router.addRoute('/admin/instructors', (p) => renderPage(renderAdminInstructors, p));
router.addRoute('/admin/tests', (p) => renderPage(renderAdminTests, p));
router.addRoute('/admin/exam-import', (p) => renderPage(renderExamImport, p));
router.addRoute('/admin/exam-analysis', (p) => renderPage(renderExamAnalysis, p));
router.addRoute('/admin/exam-types', (p) => renderPage(renderAdminExamTypes, p));
router.addRoute('/admin/rankings', (p) => renderPage(renderAdminRankings, p));
router.addRoute('/admin/homework', (p) => renderPage(renderAdminHomework, p));
router.addRoute('/admin/videos', (p) => renderPage(renderAdminVideos, p));
router.addRoute('/admin/articles', (p) => renderPage(renderAdminArticles, p));
router.addRoute('/admin/qa', (p) => renderPage(renderAdminQA, p));
router.addRoute('/admin/flyers', (p) => renderPage(renderAdminFlyers, p));
router.addRoute('/admin/contact', (p) => renderPage(renderAdminContact, p));
router.addRoute('/admin/settings', (p) => renderPage(renderAdminSettings, p));
router.addRoute('/admin/materials', (p) => renderPage(renderMaterialsManage, p));

// Teacher routes
router.addRoute('/teacher/dashboard', (p) => renderPage(renderTeacherDashboard, p));
router.addRoute('/teacher/students', (p) => renderPage(renderTeacherStudents, p));
router.addRoute('/teacher/doubts', (p) => renderPage(renderTeacherDoubts, p));
router.addRoute('/teacher/homework', (p) => renderPage(renderTeacherHomework, p));
router.addRoute('/teacher/videos', (p) => renderPage(renderAdminVideos, p));
router.addRoute('/teacher/materials', (p) => renderPage(renderMaterialsManage, p));

// Student routes
router.addRoute('/student/dashboard', (p) => renderPage(renderStudentDashboard, p));
router.addRoute('/student/profile', (p) => renderPage(renderStudentProfile, p));
router.addRoute('/student/marks', (p) => renderPage(renderStudentMarks, p));
router.addRoute('/student/leaderboard', (p) => renderPage(renderStudentLeaderboard, p));
router.addRoute('/student/homework', (p) => renderPage(renderStudentHomework, p));
router.addRoute('/student/videos', (p) => renderPage(renderStudentVideos, p));
router.addRoute('/student/articles', (p) => renderPage(renderStudentArticles, p));
router.addRoute('/student/doubts', (p) => renderPage(renderStudentDoubts, p));
router.addRoute('/student/materials', (p) => renderPage(renderStudentMaterials, p));
router.addRoute('/student/contact', (p) => renderPage(renderStudentContact, p));

let ready = false;

function showMaintenance() {
    document.querySelectorAll('.modal-overlay').forEach(node => node.remove());
    renderPage(page => {
        const unavailable = maintenance === null;
        renderMarkup(page, `
          <main class="login-page">
            <section class="login-card" role="status">
              <div class="login-logo">⚛️</div>
              <h1>${unavailable ? 'Unable to check site status' : 'MyPhysics is under maintenance'}</h1>
              <p class="login-sub">${unavailable ? 'Check your connection and try again.' :
                  'All classes are temporarily offline. This page will refresh when the site reopens.'}</p>
              <button class="btn btn-primary btn-block btn-lg" id="maintenance-action">
                ${unavailable ? 'Retry' : 'Administrator sign in'}
              </button>
            </section>
          </main>`);
        page.querySelector('#maintenance-action').onclick = () => {
            if (unavailable) return location.reload();
            renderPage(form => {
                renderLoginPage(form);
                form.querySelector('h1').textContent = 'Administrator sign in';
                form.querySelector('.login-sub').textContent = 'Only approved administrators can enter during maintenance.';
                form.querySelector('a[href="#/register"]')?.closest('p')?.remove();
                const back = document.createElement('button');
                back.className = 'btn btn-secondary btn-block';
                back.textContent = 'Back';
                back.onclick = showMaintenance;
                form.querySelector('.login-card').append(back);
            });
        };
    });
}

function restricted() {
    return maintenance === null || (maintenance && store.get('role') !== 'admin');
}

function siteChanged(value, previous) {
    if (!ready) return;
    if (restricted()) showMaintenance();
    else if (previous === null || store.get('role') !== 'admin') location.reload();
    else syncMaintenanceControls();
}

// Route guards
router.beforeEach = (path) => {
    if (!ready) return false;
    if (restricted()) {
        showMaintenance();
        return false;
    }
    const role = store.get('role');
    const user = store.get('user');
    const batch = store.get('selectedBatch');

    // Public routes
    if (['/login', '/register', '/verify-email', '/banned'].includes(path)) {
        if (user && role && role !== 'pending' && role !== 'unverified' && role !== 'banned') {
            if (batch || role === 'student') {
                const home = role === 'admin' ? '/admin/dashboard' : (role === 'sub-teacher' || role === 'instructor') ? '/teacher/dashboard' : '/student/dashboard';
                router.navigate(home);
                return false;
            }
        }
        return true;
    }

    // Not logged in
    if (!user) {
        router.navigate('/login');
        return false;
    }

    // Banned
    if (role === 'banned') {
        if (path !== '/banned') {
            router.navigate('/banned');
            return false;
        }
        return true;
    }

    // Pending approval
    if (role === 'pending') {
        if (path !== '/pending') {
            router.navigate('/pending');
            return false;
        }
        return true;
    }

    // Unverified email
    if (role === 'unverified') {
        if (path !== '/verify-email') {
            router.navigate('/verify-email');
            return false;
        }
        return true;
    }

    if (role === 'admin' && path === '/admin/settings') return true;
    // Batch selection required for admin/sub-teacher
    if ((role === 'admin' || role === 'sub-teacher' || role === 'instructor') && !batch && path !== '/batch-select') {
        router.navigate('/batch-select');
        return false;
    }

    if (role === 'student' && path === '/batch-select') {
        router.navigate('/student/dashboard');
        return false;
    }
    if (role !== 'student' && path.startsWith('/student/')) {
        router.navigate(role === 'admin' ? '/admin/dashboard' : '/teacher/dashboard');
        return false;
    }
    if (path === '/pending') {
        router.navigate(role === 'student' ? '/student/dashboard' : '/batch-select');
        return false;
    }
    // Role-based access
    if (path.startsWith('/admin')) {
        if (role === 'admin') {
            return true;
        } else if ((role === 'instructor' || role === 'sub-teacher') && ['/admin/tests', '/admin/exam-import'].includes(path) && store.get('userProfile')?.canEditMarks === true) {
            return true;
        } else {
            router.navigate((role === 'sub-teacher' || role === 'instructor') ? '/teacher/dashboard' : '/student/dashboard');
            return false;
        }
    }
    if (path.startsWith('/teacher') && role !== 'sub-teacher' && role !== 'instructor' && role !== 'admin') {
        router.navigate('/student/dashboard');
        return false;
    }

    return true;
};

// Initialize
async function init() {
    // Intercept Firebase auth action URL parameters
    const searchParams = new URLSearchParams(window.location.search);
    const urlMode = searchParams.get('mode');
    const urlOobCode = searchParams.get('oobCode');

    if (urlMode && urlOobCode) {
        window.history.replaceState({}, document.title, window.location.pathname);
        if (urlMode === 'verifyEmail') {
            window.history.replaceState({}, document.title, `#/verify-email?mode=verifyEmail&oobCode=${encodeURIComponent(urlOobCode)}`);
        } else {
            // Preserve other actions like resetPassword and safely route to login for now
            window.location.hash = `#/login?mode=${urlMode}&oobCode=${urlOobCode}`;
        }
    }

    await cacheReady;
    await monitorMaintenance(db, siteChanged);
    if (maintenance !== null) await initAuthListener();
    ready = true;

    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) loadingScreen.classList.add('hidden');

    if (restricted()) return showMaintenance();

    // Resolve initial route
    const role = store.get('role');
    const user = store.get('user');
    const hash = window.location.hash.slice(1);
    const path = hash.split('?')[0];
    const query = hash.split('?')[1] || '';

    // If handling a specific action, process it directly instead of default role redirects
    if (path === '/verify-email' && query.includes('mode=verifyEmail')) {
        router.resolve();
        return;
    }

    if (!user) {
        if (role === 'banned') {
            router.navigate('/banned');
        } else if (!hash || hash === '/') router.navigate('/login');
        else router.resolve();
    } else if (role === 'banned') {
        router.navigate('/banned');
    } else if (role === 'pending') {
        router.navigate('/pending');
    } else if (role === 'unverified') {
        router.navigate('/verify-email');
    } else if ((role === 'admin' || role === 'sub-teacher' || role === 'instructor') && !store.get('selectedBatch') && !(role === 'admin' && path === '/admin/settings')) {
        router.navigate('/batch-select');
    } else {
        if (!hash || hash === '/' || hash === '/login') {
            const home = role === 'admin' ? '/admin/dashboard' : (role === 'sub-teacher' || role === 'instructor') ? '/teacher/dashboard' : '/student/dashboard';
            router.navigate(home);
        } else {
            router.resolve();
        }
    }
}

init();
