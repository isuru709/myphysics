import { renderMarkup } from '../../services/render.js';
import { secureURL } from '../../services/access.js';
// ================================================
// Admin - Video Lessons - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate } from '../../utils.js';

export async function renderAdminVideos(container) {
  const batch = store.get('selectedBatch');
  renderMarkup(container, renderDashboardLayout('Video Lessons', `
    <div class="page-header">
      <div>
        <h1>🎬 Video Lessons</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch — Manage video content</p>
      </div>
      <button class="btn btn-primary" id="add-video-btn">+ Add Video</button>
    </div>
    <div class="grid-3" id="videos-grid">
      <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
    <div id="video-modal-container"></div>
  `));
  attachLayoutListeners();

  let videos = [];

  async function loadVideos() {
    try {
      const snap = await db.collection('batches').doc(batch).collection('videos')
        .orderBy('createdAt', 'desc').get();
      videos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      renderVideos();
    } catch (err) {
      console.error('Videos load error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('videos-grid'), `<div style="grid-column:1/-1;padding:2rem;text-align:center;">
        <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
        <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load videos'}</div>
        ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
      </div>`);
    }
  }

  function renderVideos() {
    const el = document.getElementById('videos-grid');
    if (videos.length === 0) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🎬</div><div class="empty-state-title">No videos yet</div></div>';
      return;
    }
    renderMarkup(el, videos.map(v => {
      // Get YouTube thumbnail
      let thumb = null;
      const url = v.videoUrl || '';
      let vid = null;
      if (url.includes('youtube.com/watch')) { try { vid = new URL(url).searchParams.get('v'); } catch (e) { } }
      else if (url.includes('youtu.be/')) { vid = url.split('youtu.be/')[1]?.split('?')[0]; }
      else if (url.includes('youtube.com/embed/')) { vid = url.split('youtube.com/embed/')[1]?.split('?')[0]; }
      else if (url.includes('youtube.com/shorts/')) { vid = url.split('youtube.com/shorts/')[1]?.split('?')[0]; }
      else if (url.includes('youtube.com/live/')) { vid = url.split('youtube.com/live/')[1]?.split('?')[0]; }
      if (vid) thumb = `https://img.youtube.com/vi/${vid}/mqdefault.jpg`;

      return `
      <div class="video-card" data-id="${v.id}">
        <div class="video-card-thumb" style="${thumb ? `background-image:url('${secureURL(thumb)}');background-size:cover;background-position:center;` : ''}">
          ${!thumb ? '🎬' : ''}
          <div class="video-card-play">▶</div>
        </div>
        <div class="video-card-info">
          <div class="video-card-title">${v.title}</div>
          <div class="video-card-desc">${v.description || ''}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);">${v.category ? `📂 ${v.category} · ` : ''}${formatDate(v.createdAt)}</span>
            <div style="display:flex;gap:4px;">
              <button class="btn btn-ghost btn-sm delete-video" data-id="${v.id}">🗑️</button>
            </div>
          </div>
        </div>
      </div>`;
    }).join(''));

    // Delete video
    el.querySelectorAll('.delete-video').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (await confirmDialog('Delete this video?')) {
          await db.collection('batches').doc(batch).collection('videos').doc(btn.dataset.id).delete();
          showToast('Video deleted', 'success');
          loadVideos();
        }
      });
    });

    // Click to play video
    el.querySelectorAll('.video-card').forEach(card => {
      card.addEventListener('click', () => {
        const v = videos.find(x => x.id === card.dataset.id);
        if (!v) return;
        const mc = document.getElementById('video-modal-container');

        // Extract video ID
        let videoId = null;
        const url = v.videoUrl || '';
        if (url.includes('youtube.com/watch')) { try { videoId = new URL(url).searchParams.get('v'); } catch (e) { } }
        else if (url.includes('youtu.be/')) { videoId = url.split('youtu.be/')[1]?.split('?')[0]?.split('/')[0]; }
        else if (url.includes('youtube.com/embed/')) { videoId = url.split('youtube.com/embed/')[1]?.split('?')[0]?.split('/')[0]; }
        else if (url.includes('youtube.com/shorts/')) { videoId = url.split('youtube.com/shorts/')[1]?.split('?')[0]?.split('/')[0]; }
        else if (url.includes('youtube.com/live/')) { videoId = url.split('youtube.com/live/')[1]?.split('?')[0]?.split('/')[0]; }

        let embedSrc;
        if (videoId) {
          embedSrc = `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=1&fs=1`;
        } else {
          // Google Drive
          if (url.includes('drive.google.com')) {
            const m = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
            if (m) { embedSrc = `https://drive.google.com/file/d/${m[1]}/preview`; }
            else { embedSrc = url; }
          } else if (url.includes('vimeo.com')) {
            const m = url.match(/vimeo\.com\/(\d+)/);
            if (m) { embedSrc = `https://player.vimeo.com/video/${m[1]}?autoplay=1`; }
            else { embedSrc = url; }
          } else if (url.includes('dailymotion.com') || url.includes('dai.ly')) {
            const m = url.match(/(?:video\/|dai\.ly\/)([a-zA-Z0-9]+)/);
            if (m) { embedSrc = `https://www.dailymotion.com/embed/video/${m[1]}?autoplay=1`; }
            else { embedSrc = url; }
          } else {
            embedSrc = url;
          }
        }

        renderMarkup(mc, `
        <div class="modal-overlay" id="admin-video-overlay">
          <div class="modal modal-lg" style="max-width:960px;">
            <div class="modal-header">
              <h3>▶ ${v.title}</h3>
              <a href="${secureURL(v.videoUrl)}" target="_blank" rel="noopener noreferrer">Open lesson</a>
              <button class="modal-close" id="close-admin-video">✕</button>
            </div>
            <div class="modal-body" style="padding:0;">
              <div style="position:relative;width:100%;padding-bottom:56.25%;background:#000;overflow:hidden;">
                <iframe
                  src="${secureURL(embedSrc)}"
                  style="position:absolute;inset:0;width:100%;height:100%;border:none;"
                  allowfullscreen
                  allow="autoplay; encrypted-media; fullscreen"
                ></iframe>
              </div>
            </div>
            <div class="modal-footer" style="justify-content:center;">
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);">📺 My Physics · Admin Preview</span>
            </div>
          </div>
        </div>`);

        document.getElementById('close-admin-video').onclick = () => mc.innerHTML = '';
        document.getElementById('admin-video-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
      });
    });
  }

  // Add video modal
  document.getElementById('add-video-btn').addEventListener('click', () => {
    const mc = document.getElementById('video-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Add Video Lesson</h3>
            <button class="modal-close" id="close-video">✕</button>
          </div>
          <div class="modal-body">
            <div class="form-group mb-4">
              <label class="form-label">Title</label>
              <input type="text" class="form-input" id="video-title" placeholder="e.g., Mechanics — Newton's Laws" required />
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Description</label>
              <textarea class="form-textarea" id="video-desc" placeholder="Brief description"></textarea>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Video URL</label>
              <input type="url" class="form-input" id="video-url" placeholder="Paste YouTube link here" required />
              <span style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;display:block;">✅ Supported: YouTube, Google Drive, Vimeo, Dailymotion, any embed URL</span>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Category</label>
              <input type="text" class="form-input" id="video-category" placeholder="e.g., Mechanics, Waves, Electricity" />
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-video">Cancel</button>
            <button class="btn btn-primary" id="save-video">Add Video</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('close-video').onclick = () => mc.innerHTML = '';
    document.getElementById('cancel-video').onclick = () => mc.innerHTML = '';
    document.getElementById('save-video').onclick = async () => {
      const title = document.getElementById('video-title').value.trim();
      const url = document.getElementById('video-url').value.trim();
      if (!secureURL(url)) return showToast('Use a valid HTTPS lesson link.', 'warning');
      if (!title || !url) { showToast('Please fill title and URL', 'error'); return; }
      await db.collection('batches').doc(batch).collection('videos').add({
        title,
        description: document.getElementById('video-desc').value.trim(),
        videoUrl: url,
        category: document.getElementById('video-category').value.trim(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      });
      showToast('Video added!', 'success');
      mc.innerHTML = '';
      loadVideos();
    };
  });

  await loadVideos();
}

