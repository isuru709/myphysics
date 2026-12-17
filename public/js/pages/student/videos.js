import { renderMarkup } from '../../services/render.js';
import { secureURL } from '../../services/access.js';
// ================================================
// Student Videos - My Physics
// Protected video player — any URL, full security
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { formatDate } from '../../utils.js';

// Extract YouTube video ID from any URL format
function getVideoId(url) {
  if (!url) return null;
  let id = null;
  if (url.includes('youtube.com/watch')) {
    try { id = new URL(url).searchParams.get('v'); } catch (e) { }
  } else if (url.includes('youtu.be/')) {
    id = url.split('youtu.be/')[1]?.split('?')[0]?.split('/')[0];
  } else if (url.includes('youtube.com/embed/')) {
    id = url.split('youtube.com/embed/')[1]?.split('?')[0]?.split('/')[0];
  } else if (url.includes('youtube.com/shorts/')) {
    id = url.split('youtube.com/shorts/')[1]?.split('?')[0]?.split('/')[0];
  } else if (url.includes('youtube.com/live/')) {
    id = url.split('youtube.com/live/')[1]?.split('?')[0]?.split('/')[0];
  }
  return id;
}

// Build embed URL for YouTube
function getEmbedUrl(videoId) {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    showinfo: '0',
    fs: '1',
    disablekb: '0',
    iv_load_policy: '3',
    cc_load_policy: '0',
    playsinline: '1',
    autoplay: '1',
    controls: '1',
  });
  // Use youtube.com (not nocookie) — nocookie causes bot checks on mobile
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`;
}

// Build embed URL for any video service (Google Drive, Vimeo, Dailymotion, etc.)
function getGenericEmbedUrl(url) {
  // Google Drive
  if (url.includes('drive.google.com')) {
    const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
  }
  // Vimeo
  if (url.includes('vimeo.com')) {
    const match = url.match(/vimeo\.com\/(\d+)/);
    if (match) return `https://player.vimeo.com/video/${match[1]}?autoplay=1`;
  }
  // Dailymotion
  if (url.includes('dailymotion.com') || url.includes('dai.ly')) {
    const match = url.match(/(?:video\/|dai\.ly\/)([a-zA-Z0-9]+)/);
    if (match) return `https://www.dailymotion.com/embed/video/${match[1]}?autoplay=1`;
  }
  // Already an embed/iframe URL — use directly
  return url;
}

// Get thumbnail
function getThumbnail(url) {
  const ytId = getVideoId(url);
  if (ytId) return `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
  // Vimeo, Drive etc. don't have easy thumbnail APIs — return null
  return null;
}

export async function renderStudentVideos(container) {
  const profile = store.get('userProfile');
  const batch = profile?.alYear;
  renderMarkup(container, renderDashboardLayout('Video Lessons', `
    <div class="page-header"><h1>🎬 Video Lessons</h1></div>
    <div class="grid-3" id="s-videos-grid"><div class="skeleton skeleton-card" style="height:200px;"></div></div>
    <div id="video-player-modal"></div>
    <style>
      /* Watermark — covers full video, rotated text */
      .video-watermark {
        position: absolute; inset: 0; z-index: 5; pointer-events: none;
        display: flex; align-items: center; justify-content: center;
        font-size: 1.1rem; color: rgba(255,255,255,0.07); font-weight: 700;
        text-transform: uppercase; letter-spacing: 4px;
        transform: rotate(-25deg); user-select: none;
        overflow: hidden; white-space: nowrap;
      }
      /* Repeating watermark tiles for full coverage */
      .video-watermark-tiled {
        position: absolute; inset: -50%; z-index: 5; pointer-events: none;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
        gap: 40px; transform: rotate(-30deg); user-select: none; overflow: hidden;
      }
      .video-watermark-tiled span {
        font-size: 0.75rem; color: rgba(255,255,255,0.05); font-weight: 700;
        text-transform: uppercase; letter-spacing: 3px; white-space: nowrap;
      }
      /* Block selection / drag */
      .video-protected {
        -webkit-user-select: none; user-select: none;
        -webkit-touch-callout: none;
        -webkit-user-drag: none;
      }
      .video-protected iframe { pointer-events: auto; }
      /* Cover YouTube "Watch on YouTube" at top-right */
      .yt-block-top {
        position: absolute; top: 0; right: 0; z-index: 10;
        width: 200px; height: 45px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Cover Share / Copy link at bottom-right */
      .yt-block-share {
        position: absolute; bottom: 0; right: 0; z-index: 10;
        width: 130px; height: 55px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Cover YouTube logo at bottom-left */
      .yt-block-logo {
        position: absolute; bottom: 0; left: 0; z-index: 10;
        width: 130px; height: 40px;
        background: transparent; pointer-events: auto; cursor: default;
      }
      /* Screen record deterrent — flashing warning on visibility loss */
      .sr-warning {
        position: fixed; inset: 0; z-index: 99999;
        background: rgba(0,0,0,0.95);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        color: #ff4444; font-size: 1.5rem; font-weight: 700; text-align: center;
      }
      /* Print block */
      @media print { body { display: none !important; } }
    </style>
  `));
  attachLayoutListeners();

  const snap = await db.collection('batches').doc(batch).collection('videos')
    .orderBy('createdAt', 'desc').get();
  const videos = snap.docs.map(d => ({ id: d.id, ...d.data() }));

  const el = document.getElementById('s-videos-grid');
  if (videos.length === 0) {
    el.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-state-icon">🎬</div><div class="empty-state-title">No videos available</div></div>';
    return;
  }

  // Render video cards
  renderMarkup(el, videos.map(v => {
    const thumb = getThumbnail(v.videoUrl);
    const duration = v.duration || '';
    return `
    <div class="video-card" data-id="${v.id}">
      <div class="video-card-thumb" style="${thumb ? `background-image:url('${secureURL(thumb)}');background-size:cover;background-position:center;` : ''}">
        ${!thumb ? '🎬' : ''}
        <div class="video-card-play">▶</div>
        ${duration ? `<span style="position:absolute;bottom:6px;right:6px;background:rgba(0,0,0,0.8);color:#fff;padding:2px 6px;border-radius:4px;font-size:0.7rem;font-weight:600;">${duration}</span>` : ''}
      </div>
      <div class="video-card-info">
        <div class="video-card-title">${v.title}</div>
        <div class="video-card-desc">${v.description || ''}</div>
        <div style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:6px;">${v.category ? `📂 ${v.category} · ` : ''}${formatDate(v.createdAt)}</div>
      </div>
    </div>`;
  }).join(''));

  // Generate tiled watermark text (repeating pattern for full video coverage)
  function buildWatermarkTiles(text) {
    let tiles = '';
    for (let i = 0; i < 50; i++) {
      tiles += `<span>${text}</span>`;
    }
    return tiles;
  }

  // Video click — open protected player
  el.querySelectorAll('.video-card').forEach(card => {
    card.addEventListener('click', () => {
      const v = videos.find(x => x.id === card.dataset.id);
      if (!v) return;
      const mc = document.getElementById('video-player-modal');
      const videoId = getVideoId(v.videoUrl);
      const watermarkText = (profile.fullName || '') + ' · ' + (profile.registrationNo || '');

      let embedSrc;
      let isYouTube = false;
      if (videoId) {
        embedSrc = getEmbedUrl(videoId);
        isYouTube = true;
      } else {
        embedSrc = getGenericEmbedUrl(v.videoUrl);
      }

      renderMarkup(mc, `
      <div class="modal-overlay" id="video-overlay">
        <div class="modal modal-lg" style="max-width:960px;">
          <div class="modal-header">
            <h3>▶ ${v.title}</h3>
            <a href="${secureURL(v.videoUrl)}" target="_blank" rel="noopener noreferrer">Open lesson</a>
            <button class="modal-close" id="close-video-player">✕</button>
          </div>
          <div class="modal-body" style="padding:0;">
            <div class="video-protected" style="position:relative;width:100%;padding-bottom:56.25%;background:#000;overflow:hidden;">
              <iframe
                src="${secureURL(embedSrc)}"
                style="position:absolute;inset:0;width:100%;height:100%;border:none;"
                allowfullscreen
                allow="autoplay; encrypted-media; fullscreen"
              ></iframe>
              <div class="video-watermark">${watermarkText}</div>
              <div class="video-watermark-tiled">${buildWatermarkTiles(watermarkText)}</div>
              ${isYouTube ? `
              <div class="yt-block-top"></div>
              <div class="yt-block-share"></div>
              <div class="yt-block-logo"></div>
              ` : ''}
            </div>
          </div>
          <div class="modal-footer" style="justify-content:center;">
            <span style="font-size:var(--fs-xs);color:var(--neutral-500);">📺 My Physics · Protected Stream</span>
          </div>
        </div>
      </div>`);

      document.getElementById('close-video-player').onclick = () => mc.innerHTML = '';
      document.getElementById('video-overlay').onclick = (e) => { if (e.target === e.currentTarget) mc.innerHTML = ''; };
    });
  });

  // === SECURITY: Block right-click everywhere ===
  container.addEventListener('contextmenu', (e) => e.preventDefault());

  // === SECURITY: Block keyboard shortcuts ===
  const keyHandler = (e) => {
    // Block Ctrl+S, Ctrl+U, Ctrl+Shift+I/J, F12, PrintScreen
    if ((e.ctrlKey && (e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) ||
      (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j')) ||
      e.key === 'F12' || e.key === 'PrintScreen') {
      e.preventDefault();
      return false;
    }
  };
  document.addEventListener('keydown', keyHandler);

  // === SECURITY: Detect screen recording / tab switching ===
  // When user switches away (screen recorder typically causes this), blur the video
  let warningEl = null;
  const handleVisibility = () => {
    const mc = document.getElementById('video-player-modal');
    if (!mc || !mc.innerHTML) return; // No video playing
    if (document.hidden) {
      // Tab hidden while video is playing — could be screen recording
      if (!warningEl) {
        warningEl = document.createElement('div');
        warningEl.className = 'sr-warning';
        warningEl.innerHTML = `
          <div style="font-size:3rem;margin-bottom:1rem;">🚫</div>
          <div>Screen Recording Detected</div>
          <div style="font-size:0.9rem;color:#aaa;margin-top:0.5rem;">Video playback paused for security</div>
        `;
        document.body.appendChild(warningEl);
      }
    } else {
      if (warningEl) {
        warningEl.remove();
        warningEl = null;
      }
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  // === SECURITY: Block print ===
  window.addEventListener('beforeprint', (e) => e.preventDefault());
}
