// ================================================
// Student Dashboard - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { formatDate } from '../../utils.js';

export async function renderStudentDashboard(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear || store.get('selectedBatch');
  store.set('selectedBatch', batch);

  container.innerHTML = renderDashboardLayout('Dashboard', `
    <div class="page-header">
      <div>
        <h1>🏠 Welcome, ${profile?.fullName?.split(' ').pop() || 'Student'}</h1>
        <p class="page-header-subtitle">A/L ${batch} · ${profile?.stream || ''} · ${profile?.district || ''}</p>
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
        <h4 style="margin-bottom:1rem;">📚 Upcoming Homework</h4>
        <div id="s-recent-hw"><p class="text-muted" style="font-size:var(--fs-sm);">Loading...</p></div>
      </div>
    </div>
    <div style="margin-top:2rem;display:flex;gap:1rem;flex-wrap:wrap;">
      <a href="#/student/leaderboard" class="btn btn-primary">🏆 Leaderboard</a>
      <a href="#/student/videos" class="btn btn-secondary">🎬 Videos</a>
      <a href="#/student/doubts" class="btn btn-secondary">❓ Ask a Doubt</a>
    </div>
  `);
  attachLayoutListeners();

  try {
    // Reminder
    const reminderDoc = await db.collection('batches').doc(batch).collection('settings').doc('reminder').get();
    if (reminderDoc.exists && reminderDoc.data().active) {
      document.getElementById('student-reminder').innerHTML = `
        <div class="reminder-banner">
          <span class="reminder-banner-icon">📢</span>
          <span class="reminder-banner-text">${reminderDoc.data().text}</span>
        </div>`;
    }

    // Flyers banner
    const flyersSnap = await db.collection('batches').doc(batch).collection('flyers').orderBy('order').get();
    const flyers = flyersSnap.docs.map(d => d.data());
    const flyersContainer = document.getElementById('student-flyers');
    
    if (flyers.length > 0) {
      flyersContainer.innerHTML = `
        <div class="flyer-banner-container" id="flyer-carousel">
          ${flyers.map((f, i) => `
            <div class="flyer-slide ${i === 0 ? 'active' : ''}" style="background-image: url('${f.imageUrl}');">
              ${(f.title || f.link) ? `
                <div class="flyer-slide-content">
                  ${f.title ? `<div class="flyer-slide-title">${f.title}</div>` : ''}
                  ${f.link ? `<a href="${f.link}" target="_blank" class="flyer-slide-link">Learn More</a>` : ''}
                </div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      `;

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

    // Stats — fetch all tests, filter client-side
    const testsSnap = await db.collection('batches').doc(batch).collection('tests').get();
    const allTests = testsSnap.docs.map(d => ({ id: d.id, ref: d.ref, ...d.data() }));
    const lockedTests = allTests.filter(t => t.locked === true);

    let testCount = 0;
    for (const test of lockedTests) {
      const markDoc = await test.ref.collection('marks').doc(profile.uid).get();
      if (markDoc.exists) testCount++;
    }
    document.getElementById('s-tests').textContent = testCount;

    const hwSnap = await db.collection('batches').doc(batch).collection('homework').get();
    document.getElementById('s-hw').textContent = hwSnap.size;

    const videosSnap = await db.collection('batches').doc(batch).collection('videos').get();
    document.getElementById('s-videos').textContent = videosSnap.size;

    const doubtsSnap = await db.collection('batches').doc(batch).collection('doubts')
      .where('studentUid', '==', profile.uid).get();
    document.getElementById('s-doubts').textContent = doubtsSnap.size;

    // Recent marks — only from locked tests with valid names
    const recentMarksEl = document.getElementById('s-recent-marks');
    let recentMarks = [];
    for (const test of lockedTests) {
      if (!test.name) continue; // skip tests without names
      const markDoc = await test.ref.collection('marks').doc(profile.uid).get();
      if (markDoc.exists) {
        recentMarks.push({ testName: test.name, marks: markDoc.data().marks });
      }
    }
    recentMarks = recentMarks.slice(0, 5);
    recentMarksEl.innerHTML = recentMarks.length === 0
      ? '<p class="text-muted" style="font-size:var(--fs-sm);">No marks yet</p>'
      : recentMarks.map(m => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${m.testName}</span>
          <span style="font-weight:600;color:var(--accent-400);">${m.marks}</span>
        </div>`).join('');

    // Recent homework
    const recentHwEl = document.getElementById('s-recent-hw');
    const hw = hwSnap.docs.slice(0, 5).map(d => ({ id: d.id, ...d.data() }));
    recentHwEl.innerHTML = hw.length === 0
      ? '<p class="text-muted" style="font-size:var(--fs-sm);">No homework assigned</p>'
      : hw.map(h => `
        <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--glass-border);">
          <span style="font-size:var(--fs-sm);">${h.title}</span>
          <span style="font-size:var(--fs-xs);color:var(--neutral-500);">Due: ${formatDate(h.dueDate)}</span>
        </div>`).join('');
  } catch (e) { console.error(e); }
}
