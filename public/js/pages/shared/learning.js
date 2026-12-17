import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { renderMarkup } from '../../services/render.js';
import { display as esc } from '../../services/results.js';
import { postData, dateKey, linkFor, dueLabel, stateFor, todayLK } from '../../services/learning.js';
import { showToast, confirmDialog } from '../../utils.js';
import { reviewTask } from './review-homework.js';

const stamp = () => firebase.firestore.FieldValue.serverTimestamp();
const modified = data => (data.updatedAt || data.createdAt)?.toMillis?.() || 0;

export async function learningPage(container,kind) {
  const role=store.get('role'), admin=role==='admin', student=role==='student';
  const batch=student ? store.get('userProfile').alYear : store.get('selectedBatch');
  const uid=store.get('user')?.uid || store.get('userProfile').uid;
  const hw=kind==='homework', title=hw?'Homework':'Course Materials';
  const root=db.collection('batches').doc(batch);
  const live=root.collection(kind), archive=root.collection(kind+'Archive');
  const reminder=root.collection('settings').doc('reminder');
  renderMarkup(container,renderDashboardLayout(title,`
    <section class="learning">
      <div class="page-header">
        <div><h1>${hw?'📚 Homework':'📁 Course Materials'}</h1>
          <p class="page-header-subtitle">A/L ${esc(batch)} · ${hw?'Due dates follow Sri Lanka time':'Notes and lesson resources'}</p></div>
        <div class="lesson-actions">
          ${!student?'<button class="btn btn-primary" id="new-post">+ '+(hw?'Post homework':'Add material')+'</button>':''}
          ${admin?'<button class="btn btn-secondary" id="archive-view">Archive</button>':''}
        </div>
      </div>
      ${hw?'<div id="lesson-notice"></div>':''}
      <div id="lesson-editor"></div>
      <div class="lesson-filters">
        <label>Search<input type="search" class="form-input" id="lesson-search" placeholder="Search titles and notes"></label>
        <label>${hw?'Status':'Month or topic'}<select id="lesson-filter" class="form-select"></select></label>
        <button class="btn btn-secondary" id="lesson-reload">Refresh</button>
      </div>
      <div id="lesson-list" aria-live="polite"></div>
    </section>`));
  attachLayoutListeners();
  const page=container.querySelector('.learning'), get=id=>page.querySelector('#'+id);
  const list=get('lesson-list'), editor=get('lesson-editor'), search=get('lesson-search'), filter=get('lesson-filter');
  let items=[], archived=false, version=0, noticeText='';
  const active=()=>page.isConnected && store.get('role')===role &&
    (student || store.get('selectedBatch')===batch);
  const error=e=>showToast(e.message || 'Unable to save. Please retry.','error');
  const label=item=>String((hw?item.title:item.name)||'Untitled');
  const group=item=>String(item.month||'Other');
  const clear=()=>editor.replaceChildren();
  function open(html) {
    renderMarkup(editor,html);
    editor.querySelector('[data-close]').onclick=clear;
    editor.scrollIntoView({block:'start'});
  }

  function edit(item) {
    open(`<form class="card lesson-form">
      <h3>${item?'Edit':'New'} ${hw?'homework':'material'}</h3>
      <label>Title<input id="post-title" class="form-input" required maxlength="160"></label>
      ${hw?'<label>Due date (optional)<input id="post-date" class="form-input" type="date"></label>':
        '<label>Month or topic<input id="post-month" class="form-input" maxlength="60" required placeholder="January 2027 or Mechanics"></label>'}
      <label>${hw?'Instructions':'Notes'}<textarea id="post-description" class="form-textarea" maxlength="4000" rows="4"></textarea></label>
      <label>Resource link (optional)<input type="url" class="form-input" id="post-url" maxlength="2048" placeholder="https://…"></label>
      <p class="text-muted">Use an HTTPS link to a worksheet, PDF or shared folder. Check student access with the file provider.</p>
      <div class="lesson-actions"><button class="btn btn-primary">${item?'Save changes':'Post to batch'}</button>
        <button type="button" class="btn btn-secondary" data-close>Cancel</button></div>
    </form>`);
    get('post-title').value=item?label(item):'';
    if(hw) get('post-date').value=dateKey(item?.dueDate);
    else get('post-month').value=item?group(item):'';
    get('post-description').value=item?.description||'';
    get('post-url').value=item?.url||'';
    const form=editor.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();
      if(!active() || archived) return;
      const btn=form.querySelector('.btn-primary');
      btn.disabled=true;
      try {
        const data=postData(hw,{title:get('post-title').value,month:get('post-month')?.value,
          date:get('post-date')?.value,description:get('post-description').value,url:get('post-url').value});
        if(item) {
          await db.runTransaction(async tx=>{
            const snap=await tx.get(item.ref);
            if(!snap.exists || modified(snap.data())!==modified(item)) throw Error('This post changed. Refresh and reopen it.');
            const old=snap.data();
            tx.update(item.ref,{...data,createdBy:old.createdBy??uid,createdAt:old.createdAt??stamp(),updatedAt:stamp()});
          });
        } else await live.add({...data,createdAt:stamp(),updatedAt:stamp(),createdBy:uid});
        if(!active() || !form.isConnected) return;
        clear(); search.value=''; filter.value='';
        showToast('Saved for A/L '+batch,'success');
        await load();
      } catch(e) {error(e);}
      finally {btn.disabled=false;}
    };
  }

  function showNotice() {
    const section=get('lesson-notice');
    renderMarkup(section,`${noticeText?'<p class="card lesson-copy mb-4">📢 '+esc(noticeText)+'</p>':''}
      ${admin?'<button class="btn btn-secondary mb-4" id="notice-edit">Manage reminder</button>':''}`);
    if(admin) get('notice-edit').onclick=()=>{
      open(`<form class="card lesson-form"><label>Batch reminder (leave blank to clear)
        <textarea class="form-textarea" id="notice-text" maxlength="1000"></textarea></label>
        <div class="lesson-actions"><button class="btn btn-primary">Save reminder</button>
        <button type="button" class="btn btn-secondary" data-close>Cancel</button></div></form>`);
      get('notice-text').value=noticeText;
      const form=editor.querySelector('form');
      form.onsubmit=async event=>{
        event.preventDefault();
        const text=get('notice-text').value.trim();
        try {
          await reminder.set({text,active:!!text});
          if(!form.isConnected) return;
          noticeText=text; clear(); showNotice();
        } catch(e) {error(e);}
      };
    };
  }

  async function move(item,button) {
    const restore=archived;
    if(!await confirmDialog((restore?'Restore ':'Archive ')+esc(label(item))+'?') || !active() || !button.isConnected) return;
    button.disabled=true;
    try {
      const target=(restore?live:archive).doc(item.id);
      await db.runTransaction(async tx=>{
        const from=await tx.get(item.ref), to=await tx.get(target);
        if(!from.exists || to.exists || modified(from.data())!==modified(item)) throw Error('Post changed. Refresh and retry.');
        tx.set(target,from.data());
        tx.delete(item.ref);
      });
      if(active()) {clear(); await load();}
    } catch(e) {error(e);}
    finally {button.disabled=false;}
  }

  function status(item,today) {
    if(!hw) return group(item);
    if(student) return stateFor(item,today);
    const day=dateKey(item.dueDate);
    return day && day<today?'Past deadline':'Open';
  }
  function draw() {
    const today=todayLK(), term=search.value.trim().toLowerCase();
    const shown=items.filter(item=>(!filter.value||status(item,today)===filter.value) &&
      [label(item),item.description,hw?'':group(item)].join(' ').toLowerCase().includes(term));
    if(!shown.length) {
      list.textContent=items.length?'No matching posts.':archived?'Archive is empty.':'No posts yet.';
      return;
    }
    const groups=new Map();
    for(const item of shown) {
      const key=hw?'':group(item);
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(item);
    }
    renderMarkup(list,[...groups].map(([key,posts])=>`${key?'<h3>'+esc(key)+'</h3>':''}
      ${posts.map(item=>{
        const url=linkFor(item.url), review=item.completion;
        const canEdit=!student && !archived && (admin || item.createdBy===uid);
        const tag=status(item,today);
        return `<article class="card lesson-card" data-row="${esc(item.id)}">
          ${hw?`<div class="lesson-actions"><span class="badge ${tag==='Completed'?'badge-success':tag==='Overdue'||tag==='Past deadline'?'badge-error':'badge-warning'}">${tag}</span>
            <span>${dueLabel(item.dueDate,today)}</span></div>`:''}
          <h3>${esc(label(item))}</h3>
          ${item.description?'<p class="lesson-copy">'+esc(item.description)+'</p>':''}
          ${review?.completed && review.rating?'<strong>Rating '+esc(review.rating)+'/5</strong>':''}
          ${review?.feedback?'<p class="lesson-copy">Teacher feedback · '+esc(review.feedback)+'</p>':''}
          <div class="lesson-actions">
            ${url?`<a class="btn btn-primary" target="_blank" rel="noopener noreferrer" href="${esc(url)}">Open resource ↗</a>`:''}
            ${hw && !student && !archived?'<button class="btn btn-secondary" data-action="review">Mark completion</button>':''}
            ${canEdit?'<button class="btn btn-secondary" data-action="edit">Edit</button>':''}
            ${admin?'<button class="btn btn-ghost" data-action="move">'+(archived?'Restore':'Archive')+'</button>':''}
          </div>
        </article>`;
      }).join('')}`).join(''));
  }
  list.onclick=e=>{
    const button=e.target.closest('[data-action]');
    if(!button || !active()) return;
    const item=items.find(i=>i.id===button.closest('[data-row]').dataset.row);
    if(!item) return;
    if(button.dataset.action==='edit') edit(item);
    if(button.dataset.action==='move') move(item,button);
    if(button.dataset.action==='review') reviewTask({item,batch,open,editor,active});
  };

  async function load() {
    const current=++version;
    list.textContent='Loading…'; items=[];
    try {
      const snap=await (archived?archive:live).get();
      const rows=snap.docs.map(d=>({...d.data(),id:d.id,ref:d.ref}));
      if(hw && student) {
        for(let i=0;i<rows.length;i+=6) {
          if(current!==version || !active()) return;
          await Promise.all(rows.slice(i,i+6).map(async row=>{
            const doc=await row.ref.collection('completions').doc(uid).get();
            row.completion=doc.exists?doc.data():null;
          }));
        }
      }
      if(current!==version || !active()) return;
      items=rows.sort((a,b)=>{
        if(hw) {
          const order=Number(a.completion?.completed===true)-Number(b.completion?.completed===true);
          const due=(dateKey(a.dueDate)||'9999').localeCompare(dateKey(b.dueDate)||'9999');
          if(order||due) return order||due;
        }
        return modified(b)-modified(a);
      });
      const previous=filter.value;
      const choices=hw ? (student?['Pending','Overdue','Completed']:['Open','Past deadline']):[...new Set(items.map(group))];
      filter.replaceChildren(new Option('All',''),...choices.map(name=>new Option(name,name)));
      if(choices.includes(previous)) filter.value=previous;
      draw();
    } catch(e) {
      if(current===version) list.textContent='Could not load this batch. Refresh and retry.';
    }
  }
  if(!student) get('new-post').onclick=()=>edit(null);
  if(admin) get('archive-view').onclick=()=>{
    clear(); archived=!archived;
    get('new-post').hidden=archived;
    get('archive-view').textContent=archived?'Back to posts':'Archive';
    search.value='';filter.value='';load();
  };
  get('lesson-reload').onclick=load;
  search.oninput=filter.onchange=draw;
  if(hw) {
    try {
      const doc=await reminder.get();
      if(doc.exists && doc.data().active) noticeText=doc.data().text;
      showNotice();
    } catch {get('lesson-notice').textContent='Reminder unavailable.';}
  }
  await load();
}
