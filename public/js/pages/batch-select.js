import {display} from '../services/results.js';
import { renderMarkup } from '../services/render.js';
import { logout } from '../auth.js';
import { allowedYears } from '../services/access.js';
// ================================================
// Batch Selection Page - Physics LMS
// Admin can manage A/L year batches
// ================================================
import { db } from '../firebase-config.js';
import { store } from '../store.js';
import { router } from '../router.js';
import { showToast, confirmDialog } from '../utils.js';

export async function renderBatchSelectPage(container) {
  const role = store.get('role');
  const name = store.get('userProfile')?.fullName || '';
  const roleLabel = role === 'admin' ? 'Super Admin' : 'Instructor';
  const isAdmin = role === 'admin';

  renderMarkup(container, `
    <div class="batch-select-page">
      <div style="text-align:center;animation:fadeInUp 0.5s ease;">
        <div style="font-size:3rem;margin-bottom:1rem;">⚛️</div>
        <h1 style="font-size:var(--fs-3xl);margin-bottom:0.5rem;">Welcome, ${display(name)}</h1>
        <p style="color:var(--neutral-400);font-size:var(--fs-base);margin-bottom:0.5rem;">Logged in as <span class="badge badge-info">${roleLabel}</span></p>
        <p style="color:var(--neutral-500);font-size:var(--fs-sm);">Select an A/L Year batch to continue</p>
      </div>
      ${isAdmin ? '<a class="btn btn-secondary" href="#/admin/settings">Account settings &amp; maintenance</a>' : ''}
      <button id="batch-exit" class="btn btn-secondary">Sign out</button>
      <div class="batch-cards" id="batch-cards">
        <div style="grid-column:1/-1;text-align:center;padding:2rem;">
          <span class="spinner"></span> Loading batches...
        </div>
      </div>
    </div>
  `);

  document.getElementById('batch-exit').onclick=logout;
  // Load batches from Firestore
  const root=document.getElementById('batch-cards');
  const closed=new Set();
  let batches = [];
  try {
    const snap = await db.collection('batches').get({source:'server'});
    if(!root.isConnected)return;
    for(const d of snap.docs)if(d.data().registrationClosed===true)closed.add(d.id);
    batches = allowedYears(store.get('userProfile'), snap.docs.map(d => d.id).filter(y=>/^\d{4}$/.test(y)).sort());
  } catch (err) {
    root.textContent='Cannot load batches. Check your connection. ';
    const retry=document.createElement('button');
    retry.className='btn btn-secondary';retry.textContent='Retry';retry.onclick=()=>location.reload();root.append(retry);return;
  }

  // Fallback defaults if no batches exist
  if (batches.length === 0 && !isAdmin) {
    document.getElementById('batch-cards').innerHTML = '<p>No batch is assigned. Contact your administrator.</p>';

    return;
  }
  renderBatchCards(batches);

  function renderBatchCards(batchList) {
    const el = document.getElementById('batch-cards');
    renderMarkup(el, batchList.map(b => `
        <div class="batch-card" data-batch="${b}" style="position:relative;">
          <span class="batch-year">${b}</span>
          <span class="batch-label">A/L Batch</span>
          ${isAdmin ? `<button class="btn btn-secondary enrol" data-batch="${b}" style="min-height:44px;margin-top:12px">${closed.has(b)?'Reopen registration':'Close registration'}</button>` : ''}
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
        if (e.target.closest('.enrol')) return;
        const batch = card.dataset.batch;
        store.set('selectedBatch', batch);
        sessionStorage.setItem('selectedBatch', batch);
        const home = role === 'admin' ? '/admin/dashboard' : '/teacher/dashboard';
        router.navigate(home);
      });
    });

    el.querySelectorAll('.enrol').forEach(btn=>{
      btn.onclick=async event=>{
        event.stopPropagation();
        const year=btn.dataset.batch,close=!closed.has(year);
        if(!await confirmDialog((close?'Close':'Reopen')+' registration for '+year+'? Existing students keep access.') || !btn.isConnected)return;
        btn.disabled=true;
        try{
          await db.collection('batches').doc(year).update({registrationClosed:close});
          if(close)closed.add(year);else closed.delete(year);
          if(root.isConnected)renderBatchCards(batches);
        }catch{showToast('Could not update registration. Retry.','error');btn.disabled=false}
      };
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
          await db.runTransaction(async tx=>{
            const ref=db.collection('batches').doc(y);
            if((await tx.get(ref)).exists)throw Error('Batch already exists. Refresh the list.');
            tx.set(ref,{createdAt:firebase.firestore.FieldValue.serverTimestamp()});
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
