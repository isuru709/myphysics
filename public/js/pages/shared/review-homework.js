import { store } from '../../store.js';
import { db } from '../../firebase-config.js';
import { renderMarkup } from '../../services/render.js';
import { display as esc } from '../../services/results.js';
import { feedback, findStudent } from '../../services/learning.js';
import { classRoster } from '../../services/roster.js';
import { showToast } from '../../utils.js';

export function reviewTask({item,batch,open,editor,active}) {
  open(`<div class="card lesson-form"><h3>${esc(item.title)}</h3>
    <form class="lesson-actions">
      <label>Registration number<input class="form-input" type="text" required autocomplete="off"></label>
      <button class="btn btn-primary">Find student</button>
      <button class="btn btn-secondary" type="button" data-close>Close</button>
    </form><div id="review-student"></div></div>`);
  const form=editor.querySelector('form'), input=form.querySelector('input');
  const panel=editor.querySelector('#review-student');
  let version=0;
  input.oninput=()=>{version++;panel.replaceChildren();};
  form.onsubmit=async event=>{
    event.preventDefault();
    const current=++version, index=input.value.trim();
    if(!index || !active()) return;
    panel.textContent='Looking up student…';
    try {
      const admin = store.get('role')==='admin';
      const query=admin ? db.collection('users').where('role','==','student').where('alYear','==',batch)
        : classRoster(batch);
      const snap=await query.where('registrationNo','==',index).get();
      const students=snap.docs.map(d=>({...d.data(),uid:d.id})).filter(s=>!admin || (s.status==='approved' && !s.banned));
      const student=findStudent(students,index);
      const ref=item.ref.collection('completions').doc(student.uid);
      const original=await ref.get();
      if(!active() || current!==version || !form.isConnected) return;
      const record=original.data()||{};
      renderMarkup(panel,`<form class="lesson-form">
        <strong>${esc(student.fullName)} · ${esc(index)}</strong>
        <label class="lesson-check"><input type="checkbox" id="review-done"> Completed</label>
        <label>Quality<select class="form-select" id="review-rating"><option value="0">No rating</option>
          ${[1,2,3,4,5].map(n=>'<option value="'+n+'">'+n+' / 5</option>').join('')}</select></label>
        <label>Private feedback<textarea class="form-textarea" maxlength="500"></textarea></label>
        <button class="btn btn-primary">Save review</button>
      </form>`);
      const done=panel.querySelector('input'), rating=panel.querySelector('select'), note=panel.querySelector('textarea');
      done.checked=record.completed===true;
      rating.value=String(done.checked ? record.rating||0 : 0);
      rating.disabled=!done.checked;
      note.value=record.feedback||'';
      done.onchange=()=>{rating.disabled=!done.checked;if(!done.checked)rating.value='0';};
      panel.querySelector('form').onsubmit=async e=>{
        e.preventDefault();
        if(!active() || current!==version || !form.isConnected) return;
        const button=e.currentTarget.querySelector('button');
        button.disabled=true;
        try {
          const changes=feedback(done.checked,Number(rating.value),note.value);
          await db.runTransaction(async tx=>{
            const latest=await tx.get(ref);
            if(!active() || current!==version || !form.isConnected) throw Error('The selection changed. Reopen the student.');
            if(latest.exists!==original.exists || (latest.exists && !latest.data().updatedAt?.isEqual(original.data().updatedAt)))
              throw Error('Another review was saved. Find the student again.');
            tx.set(ref,{...changes,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
          });
          if(current===version && form.isConnected) {
            panel.replaceChildren();input.value='';input.focus();
            showToast('Review saved for '+index,'success');
          }
        } catch(err) {showToast(err.message,'error');}
        finally {button.disabled=false;}
      };
    } catch(err) {if(current===version)panel.textContent=err.message;}
  };
}
