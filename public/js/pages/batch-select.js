import { renderMarkup } from '../services/render.js';
import { logout } from '../auth.js';
import { allowedYears } from '../services/access.js';
// ================================================
// Batch Selection Page - Physics LMS
// Admin can create/delete A/L year batches
// ================================================
import { db } from '../firebase-config.js';
import { store } from '../store.js';
import { router } from '../router.js';
import { showToast, confirmDialog, passwordConfirmDialog } from '../utils.js';

export async function renderBatchSelectPage(container) {
  const role = store.get('role');
  const name = store.get('userProfile')?.fullName || '';
  const roleLabel = role === 'admin' ? 'Super Admin' : 'Instructor';
  const isAdmin = role === 'admin';

  renderMarkup(container, `
    <div class="batch-select-page">
      <div style="text-align:center;animation:fadeInUp 0.5s ease;">
        <div style="font-size:3rem;margin-bottom:1rem;">⚛️</div>
        <h1 style="font-size:var(--fs-3xl);margin-bottom:0.5rem;">Welcome, ${name}</h1>
        <p style="color:var(--neutral-400);font-size:var(--fs-base);margin-bottom:0.5rem;">Logged in as <span class="badge badge-info">${roleLabel}</span></p>
        <p style="color:var(--neutral-500);font-size:var(--fs-sm);">Select an A/L Year batch to continue</p>
      </div>
      <div class="batch-cards" id="batch-cards">
        <div style="grid-column:1/-1;text-align:center;padding:2rem;">
          <span class="spinner"></span> Loading batches...
        </div>
      </div>
    </div>
  `);

  // Load batches from Firestore
  let batches = [];
  try {
    const snap = await db.collection('batches').get();
    batches = allowedYears(store.get('userProfile'), snap.docs.map(d => d.id).sort());
  } catch (err) {
    console.warn('Failed to load batches from Firestore:', err);
  }

  // Fallback defaults if no batches exist
  if (batches.length === 0 && !isAdmin) {
    document.getElementById('batch-cards').innerHTML = '<p>No batch is assigned. Contact your administrator.</p><button id="leave-batches" class="btn btn-secondary">Sign out</button>';
    document.getElementById('leave-batches').onclick = logout;
    return;
  }
  if (batches.length === 0) {
    batches = ['2026', '2027', '2028'];
    // Initialize batch docs in Firestore
    for (const b of batches) {
      try { await db.collection('batches').doc(b).set({ createdAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }); }
      catch (e) { console.warn('Could not initialize batch:', b, e); }
    }
  }

  renderBatchCards(batches);

  function renderBatchCards(batchList) {
    const el = document.getElementById('batch-cards');
    renderMarkup(el, batchList.map(b => `
        <div class="batch-card" data-batch="${b}" style="position:relative;">
          <span class="batch-year">${b}</span>
          <span class="batch-label">A/L Batch</span>
          ${isAdmin ? `<button class="btn btn-ghost btn-sm delete-batch" data-batch="${b}" style="position:absolute;top:8px;right:8px;font-size:0.75rem;padding:4px 8px;opacity:0.6;" title="Delete this batch">🗑️</button>` : ''}
        </div>
      `).join('') + (isAdmin ? `
        <div class="batch-card" id="add-batch-card" style="border:2px dashed var(--glass-border);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0.7;">
          <span style="font-size:2rem;">➕</span>
          <span class="batch-label" style="margin-top:0.5rem;">Create New Batch</span>
        </div>
      ` : ''));

    // Batch selection
    el.querySelectorAll('.batch-card:not(#add-batch-card)').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.delete-batch')) return;
        const batch = card.dataset.batch;
        store.set('selectedBatch', batch);
        sessionStorage.setItem('selectedBatch', batch);
        const home = role === 'admin' ? '/admin/dashboard' : '/teacher/dashboard';
        router.navigate(home);
      });
    });

    // Delete batch (admin only)
    el.querySelectorAll('.delete-batch').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const b = btn.dataset.batch;
        if (await confirmDialog(`Delete A/L ${b} batch and ALL its data (including all registered students)? This cannot be undone!`)) {
          const password = await passwordConfirmDialog('Please enter your admin password to confirm batch deletion.');
          if (!password) return; // Cancelled
          
          try {
            // Verify password
            const user = store.get('user');
            const credential = firebase.auth.EmailAuthProvider.credential(user.email, password);
            await user.reauthenticateWithCredential(credential);
          } catch (authErr) {
            showToast('Incorrect password. Batch deletion cancelled.', 'error');
            return;
          }

          try {
            btn.innerHTML = '<span class="spinner"></span>';
            btn.disabled = true;

            // 1. Delete all students registered for this batch year
            const studentsSnap = await db.collection('users')
              .where('alYear', '==', b).get();
            if (studentsSnap.docs.length > 0) {
              for (let i = 0; i < studentsSnap.docs.length; i += 500) {
                const chunk = studentsSnap.docs.slice(i, i + 500);
                const wb = db.batch();
                chunk.forEach(d => wb.delete(d.ref));
                await wb.commit();
              }
            }

            // 2. Delete batch subcollections
            const subs = ['roster','tests', 'homework', 'videos', 'articles', 'doubts', 'settings'];
            for (const sub of subs) {
              const subSnap = await db.collection('batches').doc(b).collection(sub).get();
              if (subSnap.docs.length > 0) {
                for (let i = 0; i < subSnap.docs.length; i += 500) {
                  const chunk = subSnap.docs.slice(i, i + 500);
                  const wb = db.batch();
                  chunk.forEach(d => wb.delete(d.ref));
                  await wb.commit();
                }
              }
            }

            // 3. Delete the batch document itself
            await db.collection('batches').doc(b).delete();
            batches = batches.filter(x => x !== b);
            renderBatchCards(batches);
            showToast(`A/L ${b} batch and all its students/data deleted`, 'success');
          } catch (err) {
            showToast('Failed to delete: ' + err.message, 'error');
          }
        }
      });
    });

    // Add new batch (admin only)
    const addCard = document.getElementById('add-batch-card');
    if (addCard) {
      addCard.addEventListener('click', async () => {
        const year = prompt('Enter A/L Year (e.g., 2029):');
        if (!year || !/^\d{4}$/.test(year.trim())) {
          if (year !== null) showToast('Please enter a valid 4-digit year', 'error');
          return;
        }
        const y = year.trim();
        if (batches.includes(y)) {
          showToast(`Batch ${y} already exists`, 'warning');
          return;
        }
        try {
          await db.collection('batches').doc(y).set({
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          });
          batches.push(y);
          batches.sort();
          renderBatchCards(batches);
          showToast(`A/L ${y} batch created!`, 'success');
        } catch (err) {
          showToast('Failed to create: ' + err.message, 'error');
        }
      });
    }
  }
}
