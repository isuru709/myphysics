import { canImport } from '../../services/results.js';
import { headersFor, templateRows, downloadCsv, parseCsv, rosterByIndex } from '../../services/marks-csv.js';

function escapeText(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { showToast, confirmDialog, formatDate } from '../../utils.js';

let testDoc = null;
let currentPartId = null;
let roster = [];
let existingMarks = {}; // partId -> studentUid -> record

export async function renderExamImport(container, params) {
  const testId = params.testId || new URLSearchParams(window.location.hash.split('?')[1]).get('testId');
  if (!testId) { window.location.hash = '#/admin/tests'; return; }
  
  const batch = store.get('selectedBatch');
  container.innerHTML = renderDashboardLayout('Exam Import', `
    <div class="page-header">
      <div>
        <h1>📊 Exam Import</h1>
        <p class="page-header-subtitle">Loading test details...</p>
      </div>
      <button class="btn btn-secondary" onclick="window.history.back()">Back</button>
    </div>
    <div id="import-content">
       <div class="skeleton skeleton-card" style="height:200px;"></div>
    </div>
  `);
  attachLayoutListeners();

  try {
    const snap = await db.collection('batches').doc(batch).collection('tests').doc(testId).get();
    if (!snap.exists) throw new Error('Test not found');
    testDoc = { ...snap.data(), id: snap.id };
    
    if (!canImport(store.get('role'), store.get('userProfile')?.canEditMarks, testDoc)) {
      throw new Error('Only assigned staff can edit hidden multipart exams.');
    }
    // Load roster
    const usersSnap = await db.collection('users').where('role', '==', 'student').where('alYear', '==', batch).get();
    roster = usersSnap.docs.map(d => ({ uid: d.id, ...d.data() })).filter(s => s.status === 'approved' && !s.banned);

    renderImportUI();
  } catch(e) {
    document.getElementById('import-content').innerHTML = `<div class="card"><p class="text-error">${escapeText(e.message)}</p></div>`;
  }
}

function renderImportUI() {
  const el = document.getElementById('import-content');
  const parts = Object.keys(testDoc.parts || {});
  
  if (parts.length === 0) {
    el.innerHTML = `<div class="card"><p>This test does not have Stage 2 explicit parts.</p></div>`;
    return;
  }

  el.innerHTML = `
    <div class="card mb-4">
      <h3>${escapeText(testDoc.name)}</h3>
      <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">Select a part to import marks or perform manual corrections.</p>
      <div class="tabs mb-4" id="part-tabs">
         ${parts.map((p, i) => `<button class="tab ${i === 0 ? 'active' : ''}" data-part="${p}">${p.toUpperCase()}</button>`).join('')}
      </div>
    </div>
    <div id="part-workspace"></div>
  `;
  
  document.querySelectorAll('#part-tabs .tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#part-tabs .tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentPartId = tab.dataset.part;
      loadPartWorkspace();
    });
  });

  currentPartId = parts[0];
  loadPartWorkspace();
}

async function loadPartWorkspace() {
  const ws = document.getElementById('part-workspace');
  ws.innerHTML = `<div class="skeleton skeleton-card" style="height:300px;"></div>`;
  
  const batch = store.get('selectedBatch');
  const part = currentPartId;
  const test = testDoc;
  const loading = ws.firstElementChild;
  currentPreviewData = null;
  try {
    const snap = await db.collection('batches').doc(batch).collection('tests').doc(test.id)
      .collection('parts').doc(part).collection('marks').get();
    if (!loading.isConnected) return;
    existingMarks[part] = Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
    renderWorkspaceContent();
  } catch (error) {
    if (loading.isConnected) ws.textContent = 'Unable to load marks. ' + error.message;
  }
}

function getExpectedHeaders() {
  return headersFor(currentPartId, testDoc.parts[currentPartId].fields);
}

function renderWorkspaceContent() {
  const ws = document.getElementById('part-workspace');
  const partConfig = testDoc.parts[currentPartId];
  
  ws.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;">
      <div class="card">
         <h4 style="margin-bottom:1rem;">📥 Import via Spreadsheet</h4>
         <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
            Headers required: <code>${getExpectedHeaders().join(', ')}</code>
         </p>
         <div style="display:flex;gap:8px;margin-bottom:1rem;">
            <button class="btn btn-secondary btn-sm" id="btn-download-tpl">Download Template (XLSX)</button>
            <button class="btn btn-secondary btn-sm" id="btn-download-csv">Download Template (CSV)</button>
         </div>
         <div class="file-dropzone" id="import-dropzone">
            <div class="file-dropzone-icon">📊</div>
            <div class="file-dropzone-text">Drop your XLSX/CSV file here or click to browse</div>
         </div>
         <input type="file" id="import-file" accept=".xlsx,.xls,.csv" style="display:none" />
      </div>
      <div class="card" style="max-height:600px;overflow-y:auto;">
         <h4 style="margin-bottom:1rem;">📝 Manual Corrections & Review</h4>
         <p style="font-size:var(--fs-sm);color:var(--neutral-400);margin-bottom:1rem;">
            Existing records for ${currentPartId.toUpperCase()}.
         </p>
         <table class="data-table" style="font-size:12px;">
            <thead><tr>
               <th>Index</th><th>Name</th>
               ${Object.keys(partConfig.fields).map(f => `<th>${f}</th>`).join('')}
               <th>Action</th>
            </tr></thead>
            <tbody>
               ${roster.map(s => {
                  const r = existingMarks[currentPartId][s.uid] || { fields: {} };
                  return `<tr>
                     <td style="font-family:monospace;">${escapeText(s.registrationNo)}</td>
                     <td>${escapeText(s.fullName)}</td>
                     ${Object.keys(partConfig.fields).map(f => {
                         const val = r.fields[f];
                         let display = '<span style="color:var(--neutral-500)">Pending</span>';
                         if (val && val.status === 'scored') display = `<strong>${val.mark}</strong>`;
                         else if (val && val.status === 'absent') display = `<span style="color:var(--warning-400)">Absent</span>`;
                         return `<td>${display}</td>`;
                     }).join('')}
                     <td><button class="btn btn-ghost btn-sm btn-edit" data-uid="${s.uid}">Edit</button></td>
                  </tr>`;
               }).join('')}
            </tbody>
         </table>
      </div>
    </div>
    
    <div id="preview-section" class="card" style="display:none;margin-top:1.5rem;">
      <h4 style="margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;">
        <span>🔍 Import Preview</span>
        <button class="btn btn-ghost btn-sm" id="close-preview">✕</button>
      </h4>
      <div id="preview-errors" style="margin-bottom:1rem;"></div>
      <div class="table-container" style="max-height:400px;overflow-y:auto;margin-bottom:1rem;">
         <table class="data-table" id="preview-table" style="font-size:12px;"></table>
      </div>
      <button class="btn btn-primary" id="btn-confirm-import" disabled>Commit Import</button>
    </div>
  `;

  document.getElementById('btn-download-tpl').onclick = () => downloadTemplate(false);
  document.getElementById('btn-download-csv').onclick = () => downloadTemplate(true);
  
  const dropzone = document.getElementById('import-dropzone');
  const fileInput = document.getElementById('import-file');
  dropzone.onclick = () => fileInput.click();
  dropzone.ondragover = (e) => { e.preventDefault(); dropzone.classList.add('dragover'); };
  dropzone.ondragleave = () => dropzone.classList.remove('dragover');
  dropzone.ondrop = (e) => { e.preventDefault(); dropzone.classList.remove('dragover'); parseFile(e.dataTransfer.files[0]); };
  fileInput.onchange = (e) => parseFile(e.target.files[0]);
  
  document.getElementById('close-preview').onclick = () => {
     document.getElementById('preview-section').style.display = 'none';
     fileInput.value = '';
  };
  
  document.querySelectorAll('.btn-edit').forEach(btn => {
     btn.onclick = () => showEditModal(btn.dataset.uid);
  });
}

function downloadTemplate(isCsv) {
  try {
    const data = templateRows(getExpectedHeaders(), roster);
    const name = String(testDoc.name || 'exam').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').slice(0, 90)
      + '_' + currentPartId + '_template';
    if (isCsv) return downloadCsv(data, name);
    if (!window.XLSX) throw new Error('Excel support unavailable. Choose CSV instead.');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(data), 'Marks');
    XLSX.writeFile(wb, name + '.xlsx');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

let currentPreviewData = null;
let readVersion = 0;
let saving = false;

async function parseFile(file) {
  if (!file || saving) return;
  const version = ++readVersion;
  const button = document.getElementById('btn-confirm-import');
  button.disabled = true;
  currentPreviewData = null;
  document.getElementById('preview-section').style.display = 'none';
  document.getElementById('import-file').value = '';
  try {
      const csv = /\.csv$/i.test(file.name);
      const input = csv ? await file.text() : await file.arrayBuffer();
      if (!button.isConnected || version !== readVersion) return;
      let raw;
      if (csv) raw = parseCsv(input);
      else {
        if (!window.XLSX) throw new Error('Excel support unavailable. Choose CSV instead.');
        const wb = XLSX.read(input, { type: 'array' });
        raw = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      }

      const headersRow = raw[0] || [];
      const dataRows = raw.slice(1);
      
      const expectedHeaders = getExpectedHeaders();
      const headerMap = Object.create(null);
      
      // Verify headers
      const missingHeaders = [];
      const extraHeaders = [];
      const dupHeaders = [];
      
      const seen = new Set();
      headersRow.forEach((h, idx) => {
         const sh = String(h).trim();
         if (seen.has(sh)) dupHeaders.push(sh);
         seen.add(sh);
         if (expectedHeaders.includes(sh)) headerMap[sh] = idx;
         else extraHeaders.push(sh || '(blank)');
      });
      
      expectedHeaders.forEach(h => {
         if (headerMap[h] === undefined) missingHeaders.push(h);
      });
      
      const errors = [];
      if (missingHeaders.length) errors.push(`Missing required headers: ${missingHeaders.join(', ')}`);
      if (dupHeaders.length) errors.push(`Duplicated headers: ${dupHeaders.join(', ')}`);
      // Extraneous columns without explicit ignore logic are blocked as per rules
      if (extraHeaders.length) errors.push(`Extra unrecognized columns found (delete or exclude them): ${extraHeaders.join(', ')}`);
      
      if (errors.length > 0) {
         showPreviewErrors(errors, [], []);
         return;
      }
      
      const partConfig = testDoc.parts[currentPartId];
      const rosterMap = rosterByIndex(roster);
      
      const processedRows = [];
      const indexSeen = new Set();
      const rowErrors = [];
      
      dataRows.forEach((row, rowIdx) => {
         const rowNum = rowIdx + 2; // +1 for 0-index, +1 for header
         const rawIndex = String(row[headerMap['index_number']]).trim();
         if (row.every(cell => !String(cell).trim())) return;
         if (!rawIndex || row.length !== headersRow.length) {
           rowErrors.push('Row ' + rowNum + ': missing index or incorrect column count.');
           return;
         }
         
         const sErrors = [];
         const student = rosterMap.get(rawIndex);
         
         if (!student) sErrors.push(`Unknown index '${rawIndex}'`);
         if (indexSeen.has(rawIndex)) sErrors.push(`Duplicate index in file '${rawIndex}'`);
         indexSeen.add(rawIndex);
         
         const newFields = {};
         
         expectedHeaders.filter(h => h !== 'index_number').forEach(h => {
             const rawVal = String(row[headerMap[h]]).trim();
             const max = partConfig.fields[h]?.max;
             
             if (rawVal === '') {
                 // Blank means pending/preserve, we will resolve this during merge
                 newFields[h] = { raw: '', status: 'preserve', mark: null };
             } else if (rawVal.toLowerCase() === 'ab' || rawVal.toLowerCase() === 'absent') {
                 newFields[h] = { raw: rawVal, status: 'absent', mark: null };
             } else {
                 const num = Number(rawVal);
                 // Strict numeric check
                 if (!/^-?\d+(\.\d+)?$/.test(rawVal) || isNaN(num) || !isFinite(num)) {
                     sErrors.push(`[${h}] Invalid numeric value: '${rawVal}'`);
                 } else if (num < 0) {
                     sErrors.push(`[${h}] Negative marks not allowed: '${rawVal}'`);
                 } else if (max && num > max) {
                     sErrors.push(`[${h}] Exceeds max (${max}): '${rawVal}'`);
                 } else {
                     newFields[h] = { raw: rawVal, status: 'scored', mark: num };
                 }
             }
         });
         
         if (sErrors.length > 0) {
             rowErrors.push(`Row ${rowNum}: ${sErrors.join(' | ')}`);
         }
         
         if (student) {
             processedRows.push({
                 rowNum, student, newFields
             });
         }
      });
      
      if (!processedRows.length && !rowErrors.length) rowErrors.push('No student rows found.');
      showPreviewErrors([], rowErrors, processedRows);
      
    } catch(err) {
      if (button.isConnected && version === readVersion) showPreviewErrors([err.message], [], []);
    }
}

function showPreviewErrors(globalErrors, rowErrors, data) {
  document.getElementById('preview-section').style.display = 'block';
  const errContainer = document.getElementById('preview-errors');
  
  const allErrs = [...globalErrors, ...rowErrors];
  
  if (allErrs.length > 0) {
      errContainer.innerHTML = `<div style="background:var(--error-bg);padding:1rem;border-radius:4px;color:var(--error-400);font-size:13px;max-height:200px;overflow-y:auto;">
         <strong style="display:block;margin-bottom:8px;">Validation Failed (${allErrs.length} errors)</strong>
         <ul style="margin:0;padding-left:1rem;">${allErrs.map(e => `<li>${escapeText(e)}</li>`).join('')}</ul>
      </div>`;
      document.getElementById('preview-table').innerHTML = '';
      document.getElementById('btn-confirm-import').disabled = true;
      currentPreviewData = null;
  } else {
      errContainer.innerHTML = `<div style="background:var(--success-bg);padding:1rem;border-radius:4px;color:var(--success-400);font-size:13px;">
         <strong>✅ Validation Passed. ${data.length} rows processed.</strong>
      </div>`;
      
      // Build preview table
      const expectedHeaders = getExpectedHeaders().filter(h => h !== 'index_number');
      
      let html = `<thead><tr><th>Row</th><th>Index</th><th>Name</th>`;
      expectedHeaders.forEach(h => html += `<th>${h} (Old ➔ New)</th>`);
      html += `</tr></thead><tbody>`;
      
      data.forEach(d => {
         html += `<tr>
            <td>${d.rowNum}</td>
            <td style="font-family:monospace;">${escapeText(d.student.registrationNo)}</td>
            <td>${escapeText(d.student.fullName)}</td>`;
            
         const existing = existingMarks[currentPartId][d.student.uid]?.fields || {};
            
         expectedHeaders.forEach(h => {
            const oldVal = existing[h];
            let oldStr = '<span style="color:var(--neutral-500)">[Pending]</span>';
            if (oldVal && oldVal.status === 'scored') oldStr = oldVal.mark;
            else if (oldVal && oldVal.status === 'absent') oldStr = 'AB';
            
            const newVal = d.newFields[h];
            let newStr = '';
            if (newVal.status === 'preserve') {
                newStr = '<span style="color:var(--neutral-500)">[Preserve]</span>';
            } else if (newVal.status === 'scored') {
                newStr = `<strong style="color:var(--success-400)">${newVal.mark}</strong>`;
            } else if (newVal.status === 'absent') {
                newStr = `<strong style="color:var(--warning-400)">AB</strong>`;
            }
            
            html += `<td>${oldStr} ➔ ${newStr}</td>`;
         });
         html += `</tr>`;
      });
      
      html += `</tbody>`;
      document.getElementById('preview-table').innerHTML = html;
      document.getElementById('btn-confirm-import').disabled = false;
      currentPreviewData = data;
  }
}

document.addEventListener('click', async (e) => {
  if (e.target.id === 'btn-confirm-import') {
      if (saving || !currentPreviewData || e.target.disabled) return;
      const preview = currentPreviewData;
      const rows = preview.filter(d => Object.values(d.newFields).some(f => f.status !== 'preserve'));
      if (!rows.length) return showToast('No marks to import.', 'warning');
      saving = true;
      const testId = testDoc.id;
      const partId = currentPartId;
      const previous = existingMarks[partId];
      const btn = e.target;
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Saving...';
      
      let savedCount = 0;
      try {
          const batch = store.get('selectedBatch');
          // Each chunk commits independently.
          // The instructor rule checks the target student and both linked writes.
          const batchSize = store.get('role') === 'admin' ? 200 : 1;

          
          for (let i = 0; i < rows.length; i += batchSize) {
              if (!btn.isConnected || preview !== currentPreviewData || batch !== store.get('selectedBatch')) {
                throw new Error('The active exam, batch or page changed.');
              }
              const chunk = rows.slice(i, i + batchSize);
              const writeBatch = db.batch();
              
              chunk.forEach(d => {
                  const sUid = d.student.uid;
                  const ref = db.collection('batches').doc(batch).collection('tests').doc(testId)
                              .collection('parts').doc(partId).collection('marks').doc(sUid);
                  
                  const existing = previous[sUid] || { fields: {} };
                  const mergedFields = { ...existing.fields };
                  
                  let hasChanges = false;
                  
                  Object.keys(d.newFields).forEach(h => {
                      const nf = d.newFields[h];
                      if (nf.status !== 'preserve') {
                          mergedFields[h] = { status: nf.status, mark: nf.mark };
                          hasChanges = true;
                      }
                  });
                  
                  if (hasChanges) {
                      const histRef = db.collection('batches').doc(batch).collection('tests').doc(testId).collection('history').doc();
                      writeBatch.set(ref, {
                         historyId: histRef.id,
                         studentId: d.student.registrationNo,
                         studentName: d.student.fullName,
                         fields: mergedFields,
                         updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                      }, { merge: true });
                      
                      // Add history record
                      writeBatch.set(histRef, {
                          timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                          actorUid: store.get('user').uid,
                          action: 'import',
                          studentUid: sUid,
                          partId,
                          changes: d.newFields
                      });
                  }
              });
              
              await writeBatch.commit();
              savedCount += chunk.length;
          }
          
          if (!btn.isConnected || currentPreviewData !== preview) return;
          showToast(`Imported ${savedCount} rows successfully!`, 'success');
          document.getElementById('preview-section').style.display = 'none';
          document.getElementById('import-file').value = '';
          currentPreviewData = null;
          await loadPartWorkspace(); // reload existing marks
      } catch (err) {
          showToast('Saved ' + savedCount + ' rows before the import stopped. Refresh before retrying. ' + err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Commit Import';
      } finally {
          saving = false;
      }
  }
});

function showEditModal(studentUid) {
  const page = document.getElementById('part-workspace');
  const editing = { batch: store.get('selectedBatch'), test: testDoc, part: currentPartId };
  const s = roster.find(x => x.uid === studentUid);
  if(!s) return;
  const partConfig = testDoc.parts[currentPartId];
  const r = existingMarks[currentPartId][studentUid] || { fields: {} };
  
  const formHtml = Object.keys(partConfig.fields).map(f => {
      const v = r.fields[f];
      const max = partConfig.fields[f].max;
      return `
        <div class="form-group mb-4">
          <label class="form-label">${f} (Max: ${max})</label>
          <div style="display:flex;gap:8px;">
             <select class="form-select status-sel" data-field="${f}" style="width:120px;">
                <option value="pending" ${!v || v.status==='pending'?'selected':''}>Pending</option>
                <option value="scored" ${v && v.status==='scored'?'selected':''}>Scored</option>
                <option value="absent" ${v && v.status==='absent'?'selected':''}>Absent</option>
             </select>
             <input type="number" step="0.1" class="form-input mark-val" data-field="${f}" value="${v && v.status==='scored'?v.mark:''}" placeholder="Mark" ${(!v || v.status!=='scored')?'disabled':''} />
          </div>
        </div>
      `;
  }).join('');
  
  const mc = document.createElement('div');
  mc.id = 'edit-modal-wrapper';
  mc.innerHTML = `
      <div class="modal-overlay" id="edit-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Manual Correction - ${escapeText(s.fullName)}</h3>
            <button class="modal-close" onclick="document.getElementById('edit-modal-wrapper').remove()">✕</button>
          </div>
          <div class="modal-body">
             <div class="alert alert-warning mb-4" style="font-size:12px;">This action will be explicitly recorded in history.</div>
             ${formHtml}
          </div>
          <div class="modal-footer" style="justify-content:space-between;">
            <button class="btn btn-secondary" onclick="document.getElementById('edit-modal-wrapper').remove()">Cancel</button>
            <button class="btn btn-primary" id="btn-save-correction">Save Correction</button>
          </div>
        </div>
      </div>
  `;
  document.body.appendChild(mc);
  
  mc.querySelectorAll('.status-sel').forEach(sel => {
     sel.onchange = () => {
        const inp = mc.querySelector(`.mark-val[data-field="${sel.dataset.field}"]`);
        if (sel.value === 'scored') {
           inp.disabled = false;
        } else {
           inp.disabled = true;
           inp.value = '';
        }
     };
  });
  
  document.getElementById('btn-save-correction').onclick = async () => {
      if (!page.isConnected || testDoc !== editing.test || currentPartId !== editing.part ||
          editing.batch !== store.get('selectedBatch') || saving) {
        mc.remove();
        return showToast('Reopen the correct exam before saving.', 'warning');
      }
      const btn = document.getElementById('btn-save-correction');
      btn.disabled = true;
      btn.textContent = 'Saving...';
      
      const newFields = {};
      let hasErrors = false;
      
      mc.querySelectorAll('.status-sel').forEach(sel => {
          const f = sel.dataset.field;
          const status = sel.value;
          const inp = mc.querySelector(`.mark-val[data-field="${f}"]`);
          
          if (status === 'scored') {
              const mark = parseFloat(inp.value);
              const max = partConfig.fields[f].max;
              if (isNaN(mark) || mark < 0 || mark > max) {
                  showToast(`Invalid mark for ${f}. Must be 0 to ${max}.`, 'error');
                  hasErrors = true;
              }
              newFields[f] = { status, mark };
          } else {
              newFields[f] = { status, mark: null };
          }
      });
      
      if (hasErrors) {
         btn.disabled = false;
         btn.textContent = 'Save Correction';
         return;
      }
      
      try {
          const batch = store.get('selectedBatch');
          const writeBatch = db.batch();
          const ref = db.collection('batches').doc(batch).collection('tests').doc(testDoc.id)
                      .collection('parts').doc(currentPartId).collection('marks').doc(studentUid);
          
          const histRef = db.collection('batches').doc(batch).collection('tests').doc(testDoc.id).collection('history').doc();
          writeBatch.set(ref, {
             historyId: histRef.id,
             studentId: s.registrationNo,
             studentName: s.fullName,
             fields: newFields,
             updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          
          writeBatch.set(histRef, {
              timestamp: firebase.firestore.FieldValue.serverTimestamp(),
              actorUid: store.get('user').uid,
              action: 'manual_correction',
              studentUid: studentUid,
              partId: currentPartId,
              changes: newFields
          });
          
          await writeBatch.commit();
          showToast('Correction saved', 'success');
          mc.remove();
          await loadPartWorkspace();
      } catch (err) {
          showToast(err.message, 'error');
          btn.disabled = false;
          btn.textContent = 'Save Correction';
      }
  };
}

