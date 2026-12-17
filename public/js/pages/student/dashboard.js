import { deadlines, dueLabel } from '../../services/learning.js';
import { hasScoring } from '../../services/scoring.js';
import { renderMarkup } from '../../services/render.js';
import { secureURL } from '../../services/access.js';
import { published, myResult, display } from '../../services/results.js';
// ================================================
// Student Dashboard - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';

export async function renderStudentDashboard(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear || store.get('selectedBatch');
  store.set('selectedBatch', batch);

  renderMarkup(container, renderDashboardLayout('Dashboard', `
    <div class="page-header">
      <div>
        <h1>🏠 Welcome, ${display(profile?.fullName?.split(' ').pop() || 'Student')}</h1>
        <p class="page-header-subtitle">A/L ${batch} · ${display(profile?.stream)} · ${display(profile?.district)}</p>
      </div>
    </div>
    <div id="student-flyers"></div>
    <div id="student-reminder"></div>
    <div class="grid-4 mb-8">
      <div class="stat-card"><div class="stat-icon purple">📝</div><div><div class="stat-value" id="s-tests">—</div><div class="stat-label">Tests Taken</div></div></div>
      <div class="stat-card"><div class="stat-icon cyan">📚</div><div><div class="stat-value" id="s-hw">—</div><div class="stat-label">Homework</div></div></div>
      <div class="stat-card"><div class="stat-icon green">🎬</div><div><div class="stat-value" id="s-videos">—</div><div class="stat-label">Videos</div></div></div>
      <div class="stat-card"><div class="stat-icon orange">❓</div><div><div class="stat-value" id="s-doubts">—</div><div class="stat-label">My Doubts</div></div></div>
    </div>
    <div class="grid-2">
      <div class="card">
        <h4 style="margin-bottom:1rem;">📝 Recent Marks</h4>
        <div id="s-recent-marks"><p class="text-muted" style="font-size:var(--fs-sm);">Loading...</p></div>
      </div>
      <div class="card">
        <h4 style="margin-bottom:1rem;">📚 Upcoming deadlines</h4>
        <div id="s-recent-hw"><p class="text-muted" style="font-size:var(--fs-sm);">Loading...</p></div>
      </div>
    </div>
    <div style="margin-top:2rem;display:flex;gap:1rem;flex-wrap:wrap;">
      <a href="#/student/homework" class="btn btn-secondary">📚 Homework</a>
      <a href="#/student/materials" class="btn btn-secondary">📁 Materials</a>
      <a href="#/student/leaderboard" class="btn btn-primary">🏆 Leaderboard</a>
      <a href="#/student/videos" class="btn btn-secondary">🎬 Videos</a>
      <a href="#/student/doubts" class="btn btn-secondary">❓ Ask a Doubt</a>
    </div>
  `));
  attachLayoutListeners();

  try {
    // Reminder
    const reminderDoc = await db.collection('batches').doc(batch).collection('settings').doc('reminder').get();
    if (reminderDoc.exists && reminderDoc.data().active) {
      renderMarkup(document.getElementById('student-reminder'), `
        <div class="reminder-banner">
          <span class="reminder-banner-icon">📢</span>
          <span class="reminder-banner-text">${display(reminderDoc.data().text)}</span>
        </div>`);
    }

    // Flyers banner
    const flyersSnap = await db.collection('batches').doc(batch).collection('flyers').orderBy('order').get();
    const flyers = flyersSnap.docs.map(d => d.data());
    const flyersContainer = document.getElementById('student-flyers');
    
    if (flyers.length > 0) {
      renderMarkup(flyersContainer, `
        <div class="flyer-banner-container" id="flyer-carousel">
          ${flyers.map((f, i) => `
            <div class="flyer-slide ${i === 0 ? 'active' : ''}" style="background-image: url('${secureURL(f.imageUrl)}');">
              ${(f.title || f.link) ? `
                <div class="flyer-slide-content">
                  ${f.title ? `<div class="flyer-slide-title">${f.title}</div>` : ''}
                  ${f.link ? `<a href="${secureURL(f.link)}" target="_blank" class="flyer-slide-link">Learn More</a>` : ''}
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      `);

      if (flyers.length > 1) {
        let currentSlide = 0;
        const slides = document.querySelectorAll('#flyer-carousel .flyer-slide');
        setInterval(() => {
          slides[currentSlide].classList.remove('active');
          currentSlide = (currentSlide + 1) % slides.length;
          slides[currentSlide].classList.add('active');
        }, 5000);
      }
    }

    const exams = await published(db.collection('batches').doc(batch)).get();
    const recentMarks = [];
    const ordered = [...exams.docs].sort((a,b) => (b.data().createdAt?.toMillis?.() || 0) - (a.data().createdAt?.toMillis?.() || 0));
    for (const doc of ordered) {
      const test = {...doc.data(), ref:doc.ref};
      const result = await myResult(test, profile.uid);
      if (result.score !== null || result.detail) {
        recentMarks.push({testName:display(test.name), marks:result.score === null ? 'See My Marks' : hasScoring(test) ? result.score.toFixed(2) + '%' : result.score});
      }
    }
    document.getElementById('s-tests').textContent = recentMarks.length;

    const hwSnap = await db.collection('batches').doc(batch).collection('homework').get();
    document.getElementById('s-hw').textContent = hwSnap.size;

    const videosSnap = await db.collection('batches').doc(batch).collection('videos').get();
    document.getElementById('s-videos').textContent = videosSnap.size;

    const doubtsSnap = await db.collection('batches').doc(batch).collection('doubts')
      .where('studentUid', '==', profile.uid).get();
    document.getElementById('s-doubts').textContent = doubtsSnap.size;

    // Recent marks — only from locked tests with valid names
    const recentMarksEl = document.getElementById('s-recent-marks');
    renderMarkup(recentMarksEl, recentMarks.length === 0
      ? '<p class="text-muted" style="font-size:var(--fs-sm);">No marks yet</p>'
      : recentMarks.slice(0,5).map(m => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${m.testName}</span>
          <span style="font-weight:600;color:var(--accent-400);">${m.marks}</span>
        </div>`).join(''));

    // Recent homework
    const recentHwEl = document.getElementById('s-recent-hw');
    const hw = deadlines(hwSnap.docs.map(d=>d.data())).slice(0,5);
    renderMarkup(recentHwEl, hw.length === 0
      ? '<p class="text-muted" style="font-size:var(--fs-sm);">No upcoming deadlines</p>'
      : hw.map(h => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${display(h.title)}</span>
          <span style="font-size:var(--fs-xs);color:var(--neutral-500);">${dueLabel(h.dueDate)}</span>
        </div>`).join(''));
  } catch (e) { console.error(e); }
}
