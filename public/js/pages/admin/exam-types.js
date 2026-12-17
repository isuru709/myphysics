import { confirmRemoval } from './delete-exam.js';
import { display } from '../../services/results.js';
import { renderMarkup } from '../../services/render.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog } from '../../utils.js';
import { ExamService } from '../../services/exam-service.js';

export async function renderAdminExamTypes(container) {
  renderMarkup(container, renderDashboardLayout('Manage Exam Types', `
    <div class="page-header">
      <div>
        <h1>📑 Exam Types</h1>
        <p class="page-header-subtitle">Manage reusable types for tests and exams.</p>
      </div>
      <button class="btn btn-primary" id="create-type-btn">+ New Type</button>
    </div>
    <div id="types-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="type-modal-container"></div>
  `));
  attachLayoutListeners();

  let types = [];

  async function loadTypes() {
    try {
      types = await ExamService.getAllExamTypes();
      renderTypes();
    } catch (err) {
      console.error(err);
      document.getElementById('types-list').innerHTML = `<div class="empty-state">Failed to load types.</div>`;
    }
  }

  function renderTypes() {
    const el = document.getElementById('types-list');
    if (types.length === 0) {
      el.innerHTML = `<div class="empty-state">No exam types found.</div>`;
      return;
    }
    
    renderMarkup(el, types.map(t => `
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;overflow-wrap:anywhere;gap:1rem;">
        <div>
          <h4 style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">
            ${display(t.name)}
            ${t.active ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-secondary">Inactive</span>'}
          </h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">
            Canonical: ${display(t.canonicalName)}
          </p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          ${store.get('role')==='admin'?`<button class="btn btn-danger btn-sm erase-type" data-id="${display(t.id)}">${t.deleting?'Resume deletion':'Delete permanently'}</button>`:''}
          <button class="btn btn-secondary btn-sm rename-type" data-id="${display(t.id)}" data-name="${display(t.name)}">Rename</button>
          <button class="btn ${t.active ? 'btn-secondary' : 'btn-success'} btn-sm toggle-active" data-id="${display(t.id)}" data-active="${t.active}">
            ${t.active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      </div>
    `).join(''));

    el.querySelectorAll('.erase-type').forEach(button=>{
      const type=types.find(t=>t.id===button.dataset.id);
      if(type.deleting)button.parentElement.querySelectorAll('.rename-type,.toggle-active').forEach(b=>b.remove());
      button.onclick=()=>confirmRemoval(button,{id:type.id,name:type.name},loadTypes);
    });

    el.querySelectorAll('.rename-type').forEach(btn => {
      btn.addEventListener('click', () => showRenameModal(btn.dataset.id, btn.dataset.name));
    });

    el.querySelectorAll('.toggle-active').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const isActive = btn.dataset.active === 'true';
        try {
          if (isActive) {
             if (await confirmDialog('Deactivating this type will hide it from new exam creation menus. Existing exams will remain unaffected. Proceed?')) {
                 await ExamService.deactivateExamType(id);
                 showToast('Type deactivated.', 'success');
             }
          } else {
             await ExamService.activateExamType(id);
             showToast('Type activated.', 'success');
          }
          loadTypes();
        } catch (e) {
          showToast(e.message, 'error');
        }
      });
    });
  }

  function showRenameModal(id, currentName) {
    const mc = document.getElementById('type-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="rename-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Rename Exam Type</h3>
            <button class="modal-close" id="close-rename">✕</button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-input" id="rename-input" value="${display(currentName)}" />
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-rename">Cancel</button>
            <button class="btn btn-primary" id="save-rename">Save</button>
          </div>
        </div>
      </div>
    `);
    const closeModal = () => mc.innerHTML = '';
    document.getElementById('close-rename').onclick = closeModal;
    document.getElementById('cancel-rename').onclick = closeModal;

    document.getElementById('save-rename').onclick = async () => {
      const newName = document.getElementById('rename-input').value;
      try {
        await ExamService.renameExamType(id, currentName, newName);
        showToast('Renamed successfully', 'success');
        closeModal();
        loadTypes();
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
  }

  document.getElementById('create-type-btn').addEventListener('click', () => {
    const mc = document.getElementById('type-modal-container');
    mc.innerHTML = `
      <div class="modal-overlay" id="create-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>New Exam Type</h3>
            <button class="modal-close" id="close-create">✕</button>
          </div>
          <div class="modal-body">
            <input type="text" class="form-input" id="create-input" placeholder="e.g., Weekly Quiz" />
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-create">Cancel</button>
            <button class="btn btn-primary" id="save-create">Create</button>
          </div>
        </div>
      </div>
    `;
    const closeModal = () => mc.innerHTML = '';
    document.getElementById('close-create').onclick = closeModal;
    document.getElementById('cancel-create').onclick = closeModal;

    document.getElementById('save-create').onclick = async () => {
      const name = document.getElementById('create-input').value;
      try {
        await ExamService.createExamType(name);
        showToast('Created successfully', 'success');
        closeModal();
        loadTypes();
      } catch (err) {
        if (err.message.includes('already exists') || err.code === 'permission-denied' || err.code === 'already-exists') {
           showToast('An exam type with this name already exists.', 'error');
        } else {
           showToast(err.message, 'error');
        }
      }
    };
  });

  await loadTypes();
}

