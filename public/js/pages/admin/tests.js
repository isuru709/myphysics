import { confirmRemoval } from './delete-exam.js';
import { examCatalog } from '../../services/competition.js';
import { legacyRows, saveLegacy, checkVersion, changeArchive } from '../../services/legacy-import.js';
import { rosterByIndex } from '../../services/marks-csv.js';
import { loadWorkbook } from '../../services/workbook.js';
import { scoringVersion, hasScoring } from '../../services/scoring.js';
import { validatePlan } from '../../services/physics.js';
import { publishPhysics } from '../../services/publish.js';
import { renderMarkup } from '../../services/render.js';
import { approvedStudents } from '../../services/roster.js';
import { canImport, rankingRows, display } from '../../services/results.js';
// ================================================
// Admin - Tests & Marks Management - Physics LMS
// ================================================
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate } from '../../utils.js';
import { ExamService } from '../../services/exam-service.js';



export async function renderAdminTests(container) {
  const batch = store.get('selectedBatch');
  
  const isAdmin = store.get('role') === 'admin';
  const CATEGORIES = await ExamService.getAllExamTypes();
  if(!container.isConnected)return;
  let currentCategory = CATEGORIES.length > 0 ? CATEGORIES[0].id : '';

  renderMarkup(container, renderDashboardLayout('Tests & Marks', `
    <div class="page-header">
      <div>
        <h1>📝 Tests & Marks</h1>
        <p class="page-header-subtitle">A/L ${batch} Batch — Manage tests and upload marks</p>
      </div>
      ${isAdmin?'<button class="btn btn-secondary" id="show-archive">Archived tests</button>':''}
      <button class="btn btn-primary" id="create-test-btn">+ Create Test</button>
    </div>
    <div class="tabs mb-6" id="category-tabs" style="overflow-x: auto; white-space: nowrap;">
    </div>
    <div id="tests-list">
      <div class="skeleton skeleton-card mb-4"></div>
    </div>
    <div id="test-modal-container"></div>
  `));
  attachLayoutListeners();
  if (!isAdmin) document.getElementById('create-test-btn').remove();

  const list=document.getElementById('tests-list');
  const archive=document.getElementById('show-archive');
  const tabs=container.querySelector('#category-tabs');
  let catalog,archived=false,cached=null,request=0;
  function refreshTabs(){
    catalog=examCatalog(CATEGORIES,cached.filter(t=>!t.archived));
    if(!catalog.labels.has(currentCategory))currentCategory=catalog.labels.keys().next().value||'';
    tabs.replaceChildren();
    for(const [id,name] of catalog.labels){
      const tab=document.createElement('button');
      tab.className='tab'+(currentCategory===id?' active':'');
      tab.dataset.cat=id;
      tab.textContent=name;
      tab.onclick=()=>{
        currentCategory=id;
        for(const node of tabs.children)node.classList.toggle('active',node===tab);
        loadTests(false);
      };
      tabs.append(tab);
    }
  }
  if(archive)archive.onclick=()=>{
    archived=!archived;
    archive.textContent=archived?'Active tests':'Archived tests';
    document.getElementById('create-test-btn').hidden=archived;
    document.getElementById('category-tabs').style.display=archived?'none':'';
    loadTests();
  };
  let tests = [];
  let students = [];

  // Load students for mark sheet
  async function loadStudents() {
    try {
      students = await approvedStudents(batch);
    } catch (err) {
      console.error('Load students error:', err);
    }
  }

  async function loadTests(refresh=true) {
    if(!list.isConnected)return;
    const version=++request;
    try {
      if(refresh||!cached){
        const snap=await db.collection('batches').doc(batch).collection('tests').get({source:'server'});
        if(version!==request||!list.isConnected)return;
        cached=snap.docs.map(d=>({...d.data(),id:d.id}));
        refreshTabs();
      }
      tests = cached.filter(t=>archived ? t.archived===true :
        !t.archived && catalog.type(t)===currentCategory)
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });
      renderTests();
    } catch (err) {
      if(!list.isConnected||version!==request)return;
      cached=null;
      console.error('Load tests error:', err);
      const isPermission = err.message?.includes('permission');
      renderMarkup(document.getElementById('tests-list'), `<div style="padding:2rem;text-align:center;">
              <div style="font-size:2rem;margin-bottom:0.5rem;">${isPermission ? '🔒' : '❌'}</div>
              <div style="font-size:var(--fs-sm);color:var(--error-400);font-weight:600;">${isPermission ? 'Firestore Permission Denied' : 'Failed to load tests'}</div>
              ${isPermission ? '<p style="font-size:var(--fs-xs);color:var(--neutral-400);margin-top:0.5rem;">Access Denied. Ensure your session is valid.</p>' : ''}
            </div>`);
    }
  }

  function renderTests() {
    const el = document.getElementById('tests-list');
    if(archived && !tests.length){el.textContent='No archived tests.';return}
    if(!archived && !catalog.labels.size){
      if(isAdmin)renderMarkup(el,'<div class="card">No exam types yet. <a class="btn btn-secondary" href="#/admin/exam-types">Manage exam types</a></div>');
      else el.textContent='No tests available yet.';
      return;
    }
    if (tests.length === 0) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No tests in this category</div><div class="empty-state-text">Create a test to get started</div></div>`;
      return;
    }
    renderMarkup(el, tests.map(t => `
      <div class="card mb-4" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem;">
        <div>
          <h4 style="display:flex;align-items:center;gap:8px;">
            ${display(t.name)}
            ${t.locked && t.ranksShared ? '<span class="badge badge-success">Leaderboard shared</span>' : ''}
            ${t.locked ? '<span class="badge badge-success">✅ Published</span>' : '<span class="badge badge-error">🔒 Hidden</span>'}
          </h4>
          <p style="font-size:var(--fs-xs);color:var(--neutral-500);margin-top:4px;">
            Created ${formatDate(t.createdAt)} · ${t.engine === 3 && !t.locked ? (t.reviewToken ? 'Checking results · retry Publish to resume' : 'Draft') : t.lastImportCount ? t.lastImportCount + ' scores in last upload' : (t.marksCount || 0) + ' marks entered'}
          </p>
        </div>
        <div class="test-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm download-template" data-id="${t.id}" data-name="${display(t.name)}">${t.parts ? 'Choose part & template' : '⬇️ Template (XLSX)'}</button>
          <button class="btn btn-primary btn-sm upload-marks" data-id="${t.id}" data-name="${display(t.name)}">⬆️ Upload Marks</button>
          ${isAdmin && !t.locked && (!t.parts || hasScoring(t)) ? '<label><input type="checkbox" class="include-ranks"> Share batch leaderboard (alias, score, district, stream)</label>' : ''}
          <button class="btn btn-sm ${t.locked ? 'btn-secondary' : 'btn-success'} toggle-lock" data-id="${t.id}" data-locked="${t.locked}">
            ${t.locked ? '🔒 Hide' : '🔓 Publish'}
          </button>
          <button class="btn btn-ghost btn-sm view-marks-btn" data-id="${t.id}" data-name="${display(t.name)}">👁️ Marks</button>
          ${isAdmin ? `<button class="btn btn-danger btn-sm erase-test" data-id="${display(t.id)}">${t.deleting?'Resume deletion':'Delete permanently'}</button>` : ''}
          <button class="btn btn-ghost btn-sm delete-test" data-id="${t.id}">${archived?"Restore as draft":"Archive"}</button>
        </div>
      </div>
    `).join(''));

    if(archived)el.querySelectorAll('.test-actions > :not(.delete-test):not(.erase-test)').forEach(b=>b.remove());
    if (!isAdmin) {
      el.querySelectorAll('.toggle-lock,.delete-test,.view-marks-btn').forEach(b => b.remove());
      el.querySelectorAll('.download-template,.upload-marks').forEach(b => {
        const test = tests.find(t => t.id === b.dataset.id);
        if (!canImport(store.get('role'),store.get('userProfile')?.canEditMarks,test)) {
          b.disabled = true;
          b.title = 'Only hidden multipart exams are editable by instructors.';
        }
      });
    }
    for (const b of el.querySelectorAll('.download-template,.upload-marks')) {
      const exam = tests.find(t => t.id === b.dataset.id);
      if ((exam?.parts || b.classList.contains('upload-marks')) && (exam.locked || exam.reviewToken)) {
        b.disabled = true;
        b.title = 'Hide results before editing. Retry Publish if a review was interrupted.';
      }
    }
    // Download template
    el.querySelectorAll('.download-template').forEach(btn => {
      btn.addEventListener('click', async () => {
        const test = tests.find(t => t.id === btn.dataset.id);
        if (test?.parts) {
          window.location.hash = '#/admin/exam-import?testId=' + encodeURIComponent(test.id);
          return;
        }
        btn.disabled = true;
        try {
          const XLSX = await loadWorkbook();
          if (btn.isConnected) downloadTemplate(btn.dataset.name, XLSX);
        } catch (err) { showToast(err.message,'error'); }
        finally { btn.disabled = false; }
      });
    });

    // Upload marks
    el.querySelectorAll('.upload-marks').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = tests.find(x => x.id === btn.dataset.id);
        if (t && t.parts) {
          window.location.hash = `#/admin/exam-import?testId=${t.id}`;
        } else {
          showUploadModal(btn.dataset.id, btn.dataset.name);
        }
      });
    });

    if (isAdmin) el.querySelectorAll('.erase-test').forEach(button=>{
      const test = tests.find(t=>t.id===button.dataset.id);
      if (test.deleting) button.parentElement.querySelector('.delete-test')?.remove();
      button.onclick=()=>confirmRemoval(button,{batch,id:test.id,name:test.name},()=>loadTests());
    });

    // Toggle lock
    el.querySelectorAll('.toggle-lock').forEach(btn => {
      btn.addEventListener('click', async () => {
        const locked = btn.dataset.locked === 'true';
        const test = tests.find(t => t.id === btn.dataset.id);
        if (!isAdmin || !test) return;
        btn.disabled = true;
        try {
          const ref = db.collection('batches').doc(batch).collection('tests').doc(test.id);
          const share = !locked && !!btn.parentElement.querySelector('.include-ranks')?.checked;
          if (!locked && test.engine === 3) {
            await publishPhysics(db, ref, share ? batch : null);
            showToast('Results checked and published', 'success');
            await loadTests();
            return;
          }
          const board = ref.collection('rankings').doc('published');
          let rows;
          if (share && !test.parts) {
            const users = await db.collection('users').where('role','==','student').where('alYear','==',batch).get({source:'server'});
            const marks = await ref.collection('marks').get({source:'server'});
            rows = await rankingRows(batch, users.docs.map(d => ({...d.data(),uid:d.id})), marks.docs);
          }
          await db.runTransaction(async tx=>{
            const current=(await tx.get(ref)).data();
            checkVersion(current,test);
            if(current.archived)throw Error('Restore this exam before publishing.');
            if(rows)tx.set(board,{rows});else tx.delete(board);
            tx.update(ref,{locked:!locked,ranksShared:!!rows,marksRevision:(current.marksRevision??0)+1});
          });
          showToast(locked ? 'Results hidden' : 'Results published', 'success');
          await loadTests();
        } catch (err) {
          showToast(err.message || 'Could not update publication. Refresh and try again.', 'error', 8500);
          await loadTests();
        } finally { btn.disabled = false; }
      });
    });

    // View marks / Exam Analysis
    el.querySelectorAll('.view-marks-btn').forEach(btn => {
      btn.addEventListener('click', () => {
         const t = tests.find(x => x.id === btn.dataset.id);
         if (t && t.parts) {
            window.location.hash = `#/admin/exam-analysis?testId=${t.id}`;
         } else {
            showViewMarksModal(btn.dataset.id, btn.dataset.name);
         }
      });
    });

    el.querySelectorAll('.delete-test').forEach(btn=>{
      btn.onclick=async()=>{
        const test=tests.find(t=>t.id===btn.dataset.id);
        if(!test || !await confirmDialog(archived?'Restore this exam as a hidden draft?':'Archive this test and hide its leaderboard? Marks and history will be kept.') || !btn.isConnected)return;
        btn.disabled=true;
        try{
          await changeArchive(db,db.collection('batches').doc(batch).collection('tests').doc(test.id),test);
          showToast(test.archived?'Draft restored':'Test archived','success');
        }catch(e){showToast(e.message,'error')}
        finally{await loadTests()}
      };
    });
  }

  // Download Excel template with student_ID column
  function downloadTemplate(testName,XLSX) {
    if (students.length === 0) { showToast('No approved students in this batch', 'warning'); return; }
    rosterByIndex(students);
    const data = [['student_ID', 'Marks'], ...students.map(s => [s.registrationNo, ''])];
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = [{ wch: 20 }, { wch: 12 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Marks');
    XLSX.writeFile(wb, `${testName}_marks_template.xlsx`);
    showToast('Template downloaded', 'success');
  }

  // Upload marks modal
  function showUploadModal(testId, testName) {
    const mc = document.getElementById('test-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="upload-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Upload Marks — ${display(testName)}</h3>
            <button class="modal-close" id="close-upload">✕</button>
          </div>
          <div class="modal-body">
            <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
              Upload a 2-column Excel file: <strong>student_ID</strong> and <strong>Marks</strong>.
              Blank marks keep existing results. Fix all errors before saving.
            </p>
            <div class="file-dropzone" id="marks-dropzone">
              <div class="file-dropzone-icon">📊</div>
              <div class="file-dropzone-text">Drop your Excel file here or click to browse</div>
              <div class="file-dropzone-hint">.xlsx or .xls files only</div>
            </div>
            <input type="file" id="marks-file" accept=".xlsx,.xls" style="display:none" />
            <div id="marks-preview" style="display:none;margin-top:1rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;">
                <h4>Preview</h4>
                <div id="marks-summary" style="font-size:var(--fs-sm);"></div>
              </div>
              <div class="table-container" style="max-height:300px;overflow-y:auto;">
                <table class="data-table" id="marks-preview-table"></table>
              </div>
            </div>
            <div id="upload-progress" style="display:none;margin-top:1rem;">
              <p style="font-size:var(--fs-sm);color:var(--neutral-300);margin-bottom:0.5rem;">Saving marks...</p>
              <div class="progress-bar"><div class="progress-fill" id="progress-fill" style="width:0%"></div></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-upload">Cancel</button>
            <button class="btn btn-primary" id="confirm-upload" disabled>Confirm & Save</button>
          </div>
        </div>
      </div>
    `);

    const expected=tests.find(t=>t.id===testId);
    let busy=false;
    const closeModal = () => {if(!busy)mc.replaceChildren()};

    document.getElementById('close-upload').onclick = closeModal;
    document.getElementById('cancel-upload').onclick = closeModal;
    document.getElementById('upload-overlay').onclick = (e) => { if (e.target === e.currentTarget) closeModal(); };

    const dropzone = document.getElementById('marks-dropzone');
    const fileInput = document.getElementById('marks-file');
    let parsedData = [];

    dropzone.onclick = () => fileInput.click();
    dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add('dragover'); };
    dropzone.ondragleave = () => dropzone.classList.remove('dragover');
    dropzone.ondrop = (e) => { e.preventDefault(); dropzone.classList.remove('dragover'); parseFile(e.dataTransfer.files[0]); };
    fileInput.onchange = (e) => parseFile(e.target.files[0]);

    let sequence = 0;
    function parseFile(file) {
      if (!file||busy) return;
      const request = ++sequence;
      parsedData = [];
      document.getElementById("confirm-upload").disabled = true;
      document.getElementById('marks-preview').style.display='none';
      document.getElementById('marks-preview-table').replaceChildren();
      const reader = new FileReader();
      reader.onerror=()=>showToast('Could not read the workbook. Try again.','error');
      reader.onload = async (e) => {
        try {
          const XLSX = await loadWorkbook();
          if (!dropzone.isConnected || request !== sequence) return;
          const wb = XLSX.read(e.target.result, { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const raw = XLSX.utils.sheet_to_json(ws, { header: 1 });

          parsedData=legacyRows(raw,students,expected);

          // Show preview
          dropzone.querySelector('.file-dropzone-text').textContent='Choose a different workbook';
          const previewEl = document.getElementById('marks-preview');
          previewEl.style.display = 'block';

          const validCount = parsedData.filter(d => d.valid).length;
          const errorCount = parsedData.filter(d => !d.valid).length;
          renderMarkup(document.getElementById('marks-summary'), `
            <span class="badge badge-success">${validCount} valid</span>
            ${errorCount > 0 ? `<span class="badge badge-error" style="margin-left:4px;">${errorCount} errors</span>` : ''}
          `);

          renderMarkup(document.getElementById('marks-preview-table'), `
            <thead><tr><th>Student ID</th><th>Name</th><th>Marks</th><th>Status</th></tr></thead>
            <tbody>
              ${parsedData.map(d => `
                <tr style="${d.valid ? '' : 'background:var(--error-bg);'}">
                  <td style="font-family:monospace;">${display(d.studentId)}</td>
                  <td>${display(d.studentName) || '<span style="color:var(--error-400);">Unknown ID</span>'}</td>
                  <td>${d.marks !== null ? d.marks : '<span style="color:var(--error-400);">Invalid</span>'}</td>
                  <td>${d.valid ? '<span class="badge badge-success">✓</span>' : '<span class="badge badge-error">✕</span>'}</td>
                </tr>
              `).join('')}
            </tbody>
          `);

          document.getElementById('confirm-upload').disabled = validCount === 0;
        } catch (err) {
          if(!dropzone.isConnected||request!==sequence)return;
          showToast('Failed to parse Excel file: ' + err.message, 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    }

    // Confirm & save marks
    document.getElementById('confirm-upload').addEventListener('click', async () => {
      if(busy)return;
      const validData = parsedData.filter(d => d.valid);
      if (validData.length === 0) return;

      const btn = document.getElementById('confirm-upload');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Saving...';
      document.getElementById('upload-progress').style.display = 'block';
      const progressFill = document.getElementById('progress-fill');

      try {
        busy=true;
        const exam=db.collection('batches').doc(batch).collection('tests').doc(testId);
        const index=rosterByIndex(await approvedStudents(batch));
        if(validData.some(r=>index.get(r.studentId)?.uid!==r.studentUid))throw Error('Roster changed. Refresh and retry.');
        if(!btn.isConnected||store.get('selectedBatch')!==batch)return;
        await saveLegacy(db,exam,expected,validData);
        const saved=validData.length;
        progressFill.style.width='100%';
        busy=false;
        showToast(`${saved} marks saved successfully!`, 'success');
        closeModal();
        loadTests();
      } catch (err) {
        busy=false;
        showToast('Failed to save marks: ' + err.message, 'error');
        btn.disabled = false;
        btn.textContent = 'Confirm & Save';
      }
    });
  }

  // View marks modal
  async function showViewMarksModal(testId, testName) {
    const mc = document.getElementById('test-modal-container');
    renderMarkup(mc, `
      <div class="modal-overlay" id="view-marks-overlay">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h3>Marks — ${display(testName)}</h3>
            <button class="modal-close" id="close-view-marks">✕</button>
          </div>
          <div class="modal-body">
            <div class="table-container" style="max-height:400px;overflow-y:auto;">
              <table class="data-table">
                <thead><tr><th>#</th><th>Student ID</th><th>Name</th><th>Marks</th></tr></thead>
                <tbody id="view-marks-tbody"><tr><td colspan="4" style="text-align:center;padding:2rem;">Loading...</td></tr></tbody>
              </table>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="close-view-marks-2">Close</button>
          </div>
        </div>
      </div>
    `);
    const closeModal = () => mc.innerHTML = '';
    document.getElementById('close-view-marks').onclick = closeModal;
    document.getElementById('close-view-marks-2').onclick = closeModal;
    document.getElementById('view-marks-overlay').onclick = (e) => { if (e.target === e.currentTarget) closeModal(); };

    const snap = await db.collection('batches').doc(batch).collection('tests').doc(testId).collection('marks').get();
    const marks = snap.docs.map(d => d.data()).sort((a, b) => (b.marks || 0) - (a.marks || 0));
    renderMarkup(document.getElementById('view-marks-tbody'), marks.length === 0
      ? '<tr><td colspan="4"><div class="empty-state" style="padding:1rem;"><p class="text-muted">No marks uploaded yet</p></div></td></tr>'
      : marks.map((m, i) => `
        <tr>
          <td>${i + 1}</td>
          <td style="font-family:monospace;color:var(--cyan-400);">${display(m.studentId)}</td>
          <td>${display(m.studentName || '—')}</td>
          <td style="font-weight:600;color:var(--white);">${m.marks}</td>
        </tr>
      `).join(''));
  }

  // Create test modal
  document.getElementById('create-test-btn')?.addEventListener('click', () => {
    const mc = document.getElementById('test-modal-container');
    const activeCategories = CATEGORIES.filter(c => c.active);
    
    if (!activeCategories.length) return showToast('Create or activate an exam type first.', 'warning');
    renderMarkup(mc, `
      <div class="modal-overlay" id="create-test-overlay">
        <div class="modal" style="max-width: 600px;">
          <div class="modal-header">
            <h3>Create New Test</h3>
            <button class="modal-close" id="close-create">✕</button>
          </div>
          <div class="modal-body" style="max-height: 70vh; overflow-y: auto;">
            <div class="form-group mb-4">
              <label class="form-label">Exam Type</label>
              <select class="form-select" id="new-test-category">
                ${activeCategories.map(c => `<option value="${c.id}" ${c.id === currentCategory ? 'selected' : ''}>${display(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group mb-4">
              <label class="form-label">Test Name</label>
              <input type="text" class="form-input" id="new-test-name" placeholder="e.g., Main Test 01 — Mechanics" required />
            </div>
            
            <h4 style="margin-top: 1.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid var(--neutral-800); padding-bottom: 0.5rem;">Exam Parts</h4>
            
            <button type="button" class="btn btn-secondary mb-4" id="physics-preset">Use A/L Physics preset</button>
            <p class="mb-4">The preset gives 50 points to Paper I and 50 to Paper II. Structured questions are worth 100 each. Choose four essays worth 150 each. For Q9 and Q10, choose A or B per question. For a shorter test, disable sections or clear unused question maxima. A single paper scales to 100%. With both papers, each contributes 50%. The written maximum uses the chosen questions.</p>
            <!-- MCQ -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-mcq" /> Multiple Choice (MCQ)
              </label>
              <div id="mcq-config" style="display:none; padding-left:1.5rem; gap:1rem; align-items:center;">
                <label>Questions<input type="number" class="form-input" id="mcq-count" min="1" max="200" value="50" /></label>
                <label>Choices<input type="number" class="form-input" id="mcq-choices" min="2" max="9" value="5" /></label>
                <label>Total marks<input type="number" id="mcq-max" value="50" class="form-input" placeholder="Max Marks (e.g. 50)" step="0.1" style="width:100%;" /></label>
              </div>
            </div>

            <!-- Structured Essay -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-se" /> Structured Essay
              </label>
              <div id="se-config" style="display:none; padding-left:1.5rem; grid-template-columns:1fr 1fr; gap:0.5rem;">
                <input type="number" id="se-q1" class="form-input" placeholder="Q1 Max Marks" step="0.1" />
                <input type="number" id="se-q2" class="form-input" placeholder="Q2 Max Marks" step="0.1" />
                <input type="number" id="se-q3" class="form-input" placeholder="Q3 Max Marks" step="0.1" />
                <input type="number" id="se-q4" class="form-input" placeholder="Q4 Max Marks" step="0.1" />
              </div>
            </div>

            <!-- Essay -->
            <div style="margin-bottom: 1rem;">
              <label style="display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:0.5rem;">
                <input type="checkbox" id="has-essay" /> Essay
              </label>
              <div id="essay-config" style="display:none; padding-left:1.5rem;">
                <label>When Q9 or Q10 is chosen
                  <select id="essay-mode" class="form-select">
                    <option value="either">Require A or B</option>
                    <option value="both">Require both A and B</option>
                  </select>
                  <small>For both, split the question maximum between A and B.</small>
                </label>
                <div style="margin-bottom:0.5rem;">
                  <label class="form-label" style="font-size:0.8rem;">Essays required (Q9 and Q10 each count once)</label>
                  <input type="number" id="essay-select" value="4" class="form-input" placeholder="e.g. 2" step="1" style="width:120px;" />
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                  <input type="number" id="essay-q5" class="form-input" placeholder="Q5 Max Marks" step="0.1" />
                  <input type="number" id="essay-q6" class="form-input" placeholder="Q6 Max Marks" step="0.1" />
                  <input type="number" id="essay-q7" class="form-input" placeholder="Q7 Max Marks" step="0.1" />
                  <input type="number" id="essay-q8" class="form-input" placeholder="Q8 Max Marks" step="0.1" />
                  <input type="number" id="essay-q9a" class="form-input" placeholder="Q9(A) Max Marks" step="0.1" />
                  <input type="number" id="essay-q9b" class="form-input" placeholder="Q9(B) Max Marks" step="0.1" />
                  <input type="number" id="essay-q10a" class="form-input" placeholder="Q10(A) Max Marks" step="0.1" />
                  <input type="number" id="essay-q10b" class="form-input" placeholder="Q10(B) Max Marks" step="0.1" />
                </div>
              </div>
            </div>
            
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="cancel-create">Cancel</button>
            <button class="btn btn-primary" id="save-test">Create Test</button>
          </div>
        </div>
      </div>
    `);
    const closeModal = () => mc.innerHTML = '';
    document.getElementById('close-create').onclick = closeModal;
    document.getElementById('cancel-create').onclick = closeModal;
    document.getElementById('create-test-overlay').onclick = (e) => { if (e.target === e.currentTarget) closeModal(); };

    for (const input of mc.querySelectorAll('#se-config input, #essay-config input:not(#essay-select)')) {
      const label = document.createElement('label');
      label.textContent = input.placeholder;
      input.before(label);
      label.append(input);
    }
    document.getElementById('physics-preset').onclick = () => {
      for (const part of ['mcq','se','essay']) {
        const toggle = document.getElementById('has-' + part);
        toggle.checked = true;
        toggle.dispatchEvent(new Event('change'));
      }
      for (const [id,value] of Object.entries({'mcq-count':50,'mcq-choices':5,'mcq-max':50,'essay-select':4,'essay-mode':'either'})) {
        document.getElementById(id).value = value;
      }
      mc.querySelectorAll('#se-config input').forEach(el => el.value = 100);
      mc.querySelectorAll('#essay-config input:not(#essay-select)').forEach(el => el.value = 150);
    };
    // Toggle parts config
    document.getElementById('has-mcq').onchange = (e) => {
      document.getElementById('mcq-config').style.display = e.target.checked ? 'flex' : 'none';
    };
    document.getElementById('has-se').onchange = (e) => {
      document.getElementById('se-config').style.display = e.target.checked ? 'grid' : 'none';
    };
    document.getElementById('has-essay').onchange = (e) => {
      document.getElementById('essay-config').style.display = e.target.checked ? 'block' : 'none';
    };

    document.getElementById('save-test').addEventListener('click', async () => {
      const name = document.getElementById('new-test-name').value.trim();
      const typeId = document.getElementById('new-test-category').value;
      if (!name) { showToast('Please enter a test name', 'error'); return; }

      const hasMcq = document.getElementById('has-mcq').checked;
      const hasSe = document.getElementById('has-se').checked;
      const hasEssay = document.getElementById('has-essay').checked;

      if (!hasMcq && !hasSe && !hasEssay) {
        showToast('Please select at least one exam part.', 'error');
        return;
      }

      const parts = {};
      const getNum = (id) => {
        const input = document.getElementById(id);
        if (!input.value && !input.validity.badInput) return null;
        const num = input.valueAsNumber;
        if (!Number.isFinite(num) || num <= 0) throw new Error('Use a positive number for ' + id);
        return num;
      };

      try {
        if (hasMcq) {
          const m = getNum('mcq-max');
          if (!m) throw new Error('MCQ marks must be a positive number.');
          parts.mcq = { enabled: true, count:getNum('mcq-count'), choices:getNum('mcq-choices'), fields: { mcq_marks: { max: m, compulsory: true } } };
        }
        if (hasSe) {
          const q1 = getNum('se-q1'), q2 = getNum('se-q2'), q3 = getNum('se-q3'), q4 = getNum('se-q4');
          if (!q1 && !q2 && !q3 && !q4) throw new Error('Structured Essay must have at least one positive question max mark.');
          parts.se = { enabled: true, fields: {} };
          if (q1) parts.se.fields.Q1 = { max: q1, compulsory: true };
          if (q2) parts.se.fields.Q2 = { max: q2, compulsory: true };
          if (q3) parts.se.fields.Q3 = { max: q3, compulsory: true };
          if (q4) parts.se.fields.Q4 = { max: q4, compulsory: true };
        }
        if (hasEssay) {
          const selStr = document.getElementById('essay-select').value;
          const selectionCount = Number(selStr);
          
          parts.essay = { enabled: true, selectionCount, mode:document.getElementById('essay-mode').value, fields: {} };
          const fmap = {
             'essay-q5': 'Q5', 'essay-q6': 'Q6', 'essay-q7': 'Q7', 'essay-q8': 'Q8',
             'essay-q9a': 'Q9_A', 'essay-q9b': 'Q9_B', 'essay-q10a': 'Q10_A', 'essay-q10b': 'Q10_B'
          };
          let hasAny = false;
          for (let id in fmap) {
             const v = getNum(id);
             if (v) {
                parts.essay.fields[fmap[id]] = { max: v, compulsory: false };
                hasAny = true;
             }
          }
          if (!hasAny) throw new Error('Essay must have at least one positive question max mark.');
        }

        validatePlan(parts);
        const btn = document.getElementById('save-test');
        btn.disabled = true;
        btn.textContent = 'Creating...';

        await db.collection('batches').doc(batch).collection('tests').add({
          name, 
          typeId, 
          locked: false, 
          marksCount: 0,
          status: 'confirmed',
          scoringVersion,
          engine: 3,
          parts,
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });
        showToast('Test created!', 'success');
        closeModal();
        currentCategory = typeId;
        document.querySelectorAll('#category-tabs .tab').forEach(t => { t.classList.toggle('active', t.dataset.cat === typeId); });
        loadTests();
      } catch (e) {
        showToast(e.message, 'error');
        document.getElementById('save-test').disabled = false;
        document.getElementById('save-test').textContent = 'Create Test';
      }
    });
  });

  await loadStudents();
  await loadTests();
}

