import { auth,db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { showToast } from '../../utils.js';
import { renderMarkup } from '../../services/render.js';
import { display } from '../../services/results.js';
import { previewRemoval,eraseSelection } from '../../services/exam-cleanup.js';

export async function confirmRemoval(button,target,reload) {
  const user = auth.currentUser;
  const allowed = () => user?.email && user.uid === auth.currentUser?.uid &&
    store.get('role') === 'admin' && button.isConnected;
  if (!allowed() || button.disabled) return;
  button.disabled = true;
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  try {
    const {type,tests} = await previewRemoval(db,target);
    if (!allowed()) return;
    const years = new Set(tests.map(t=>t.ref.path.split('/')[1]));
    renderMarkup(overlay,`
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="erase-title"
        style="max-width:540px;max-height:90dvh;overflow:auto;overflow-wrap:anywhere">
        <div class="modal-body">
          <h3 id="erase-title">Permanently delete ${type?'exam type':'test'} “${display(target.name)}”?</h3>
          <p style="margin:1rem 0">${type?'This affects all batches, including archived tests. ':''}${tests.length} test(s) in ${years.size} batch(es). All associated marks, edit history and rankings will be erased. <strong>This cannot be undone.</strong></p>
          <ul style="max-height:24dvh;overflow:auto;padding-left:1.2rem">
            ${tests.map(t=>`<li>${display(t.ref.path.split('/')[1])} · ${display(t.name)} · ${t.deleting?'partly deleted':t.archived?'archived':t.locked?'published':'draft'}${type&&!t.typeId?' · legacy category '+display(t.category):''}</li>`).join('')}
          </ul>
          <p style="margin:1rem 0">Export any marks you need first. Keep this tab open until the deletion finishes.</p>
          <label for="erase-password">Your administrator password</label>
          <input class="form-input" id="erase-password" type="password" autocomplete="current-password">
          <p role="status" id="erase-status" style="margin:0.75rem 0"></p>
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem">
            <button class="btn btn-secondary" id="erase-cancel">Cancel</button>
            <button class="btn btn-danger" id="erase-now" disabled>Delete permanently</button>
          </div>
        </div>
      </div>`);
    document.body.append(overlay);
    const get = id=>overlay.querySelector('#erase-'+id);
    const input=get('password'),cancel=get('cancel'),yes=get('now'),status=get('status');
    cancel.focus();
    const close = () => {input.value='';overlay.remove();button.disabled=false;button.focus()};
    cancel.onclick = close;
    overlay.onkeydown = e=>{if(e.key==='Escape' && !cancel.disabled) close()};
    input.oninput = ()=>{yes.disabled=!input.value};
    yes.onclick = async () => {
      if (!allowed() || !input.value || yes.disabled) return;
      input.disabled=cancel.disabled=yes.disabled=true;
      status.textContent='Checking password…';
      try {
        const credential=firebase.auth.EmailAuthProvider.credential(user.email,input.value);
        input.value='';
        await user.reauthenticateWithCredential(credential);
        await user.getIdToken(true);
      } catch {
        input.value='';
        status.textContent='Verification failed. Check your password and connection.';
        input.disabled=cancel.disabled=false;
        input.focus();
        return;
      }
      if (!allowed() || !overlay.isConnected) return close();
      status.textContent='Checking affected tests…';
      try {
        await eraseSelection(db,{type,tests},(n,total)=>{
          status.textContent=`Removing test ${n} of ${total}…`;
        });
        showToast(type?'Exam type and linked tests deleted.':'Test deleted.','success');
        close();
        if(button.isConnected) await reload();
      } catch {
        status.textContent='Deletion stopped. Some records may already be gone. Refresh and review the remaining items. Use Resume deletion in Exam Types or Archived tests.';
        cancel.disabled=false;
        cancel.textContent='Refresh';
        cancel.onclick=()=>{close();if(button.isConnected)reload()};
      }
    };
  } catch {
    button.disabled=false;
    overlay.remove();
    showToast('Cannot verify the selection. Refresh and check your connection and admin permissions.','error');
  }
}
