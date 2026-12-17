import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { renderMarkup } from '../../services/render.js';
import { display as esc } from '../../services/results.js';
import { videoAccess, videoData, videoSource } from '../../services/video-source.js';
import { showToast, confirmDialog } from '../../utils.js';

function play(page,title,source) {
  const dialog=document.createElement('dialog');
  dialog.className='lesson-player';
  dialog.setAttribute('aria-labelledby','playing-title');
  renderMarkup(dialog,`<div class="lesson-actions"><h2 id="playing-title">${esc(title)}</h2>
    <button class="btn btn-secondary">Close</button></div>
    <div class="screen"></div><p role="status"></p>
    <a class="btn btn-primary" target="_blank" rel="noopener noreferrer">Open original ↗</a>`);
  const status=dialog.querySelector('p'), screen=dialog.querySelector('.screen');
  dialog.querySelector('a').href=source.url;
  dialog.querySelector('button').onclick=()=>dialog.close();
  const fallback='Open the original if playback is restricted or your browser cannot play this format.';
  status.textContent=source.type==='link'?'This website opens separately.':fallback;
  if(source.type==='video') {
    const player=document.createElement('video');
    player.controls=true;
    player.playsInline=true;
    player.preload='metadata';
    player.onerror=()=>{status.textContent='Unable to play this file. Check the link, access permissions and format.'};
    player.src=source.src;
    screen.append(player);
  } else if(source.type==='frame') {
    const frame=document.createElement('iframe');
    frame.title=title;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.src=source.src;
    screen.append(frame);
  }
  const stop=()=>{
    const video=screen.querySelector('video');
    if(video){video.pause();video.removeAttribute('src');video.load()}
    dialog.remove();
    window.removeEventListener('hashchange',stop);
    observer.disconnect();
  };
  const observer=new MutationObserver(()=>{if(!dialog.isConnected)stop()});
  dialog.onclose=stop;
  page.append(dialog);
  observer.observe(document.body,{subtree:true,childList:true});
  window.addEventListener('hashchange',stop);
  dialog.showModal();
}

export async function renderVideoLessons(container) {
  const role=store.get('role'), profile=store.get('userProfile'), admin=role==='admin';
  const batch=role==='student'?profile.alYear:store.get('selectedBatch');
  const uid=store.get('user')?.uid||profile.uid;
  const publish=videoAccess({...profile,role},batch);
  const collection=db.collection('batches').doc(batch).collection('videos');
  const stamp=()=>firebase.firestore.FieldValue.serverTimestamp();
  renderMarkup(container,renderDashboardLayout('Video Lessons',`
    <section class="learning video-library">
      <div class="page-header"><div><h1>Video Lessons</h1><p>A/L ${esc(batch)}</p></div>
      ${publish?'<button class="btn btn-primary" id="add-video">+ Add video</button>':''}</div>
      <div id="video-editor"></div>
      <div class="lesson-filters">
        <label>Search<input class="form-input" type="search" id="video-search" placeholder="Search lessons"></label>
        <label>Topic<select class="form-select" id="video-topic"><option>All topics</option></select></label>
        <button class="btn btn-secondary" id="refresh-video">Refresh</button>
      </div>
      <div id="video-list" aria-live="polite"></div>
    </section>`));
  attachLayoutListeners();
  const page=container.querySelector('.video-library'), get=id=>page.querySelector('#'+id);
  const active=()=>page.isConnected && store.get('role')===role &&
    (role==='student'||store.get('selectedBatch')===batch);
  const editor=get('video-editor'), list=get('video-list'), search=get('video-search'), topic=get('video-topic');
  let rows=[],version=0;
  function draw(){
    list.replaceChildren();
    const term=search.value.trim().toLowerCase();
    for(const item of rows){
      const d=item.data;
      if(topic.value && topic.value!==d.category)continue;
      if(![d.title,d.description,d.category].join(' ').toLowerCase().includes(term))continue;
      let source;
      try{source=videoSource(d.videoUrl,d.playback)}catch{}
      const card=document.createElement('article');
      card.className='card video-card';
      const edit=admin||(publish && uid && d.createdBy===uid);
      renderMarkup(card,`<small>${esc(source?.label||'Link needs updating')} ${d.category?' · '+esc(d.category):''} ${d.duration?' · '+esc(d.duration):''}</small>
        <h2>${esc(d.title)}</h2><p class="lesson-copy">${esc(d.description||'')}</p>
        <div class="lesson-actions">
        ${source?'<button class="btn btn-primary watch-video">'+(source.type==='link'?'View link':'Watch')+'</button>':''}
        ${edit?'<button class="btn btn-secondary edit-video">Edit</button>':''}
        ${admin?'<button class="btn btn-secondary delete-video">Delete</button>':''}</div>`);
      if(source?.thumb){
        const img=document.createElement('img');
        img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
        img.onerror=()=>img.remove();img.src=source.thumb;card.prepend(img);
      }
      if(source)card.querySelector('.watch-video').onclick=()=>play(page,d.title,source);
      if(edit)card.querySelector('.edit-video').onclick=()=>editLesson(item);
      if(admin)card.querySelector('.delete-video').onclick=async()=>{
        if(!await confirmDialog('Delete '+esc(d.title)+' from this batch?')||!active()||!card.isConnected)return;
        try{
          await collection.doc(item.id).delete();
          if(editor.dataset.editing===item.id)editor.replaceChildren();
          await refresh();
        }catch{showToast('Could not delete this lesson.','error')}
      };
      list.append(card);
    }
    if(!list.childElementCount)list.textContent=rows.length?'No matching lessons.':'No lessons published yet.';
  }
  async function refresh(){
    const current=++version;
    list.textContent='Loading lessons…';
    try{
      const snap=await collection.get();
      if(!active()||current!==version)return;
      rows=snap.docs.map(doc=>({id:doc.id,data:doc.data()}))
        .sort((a,b)=>(b.data.createdAt?.seconds||0)-(a.data.createdAt?.seconds||0));
      const last=topic.value;
      const topics=[...new Set(rows.map(i=>i.data.category).filter(Boolean))].sort();
      topic.replaceChildren(new Option('All topics',''),...topics.map(t=>new Option(t,t)));
      if(topics.includes(last))topic.value=last;
      draw();
    }catch{if(active()&&current===version){rows=[];list.textContent='Cannot load lessons. Check access and refresh.'}}
  }
  function editLesson(item){
    if(editor.querySelector('form')){editor.querySelector('input').focus();return}
    const d=item?.data||{};
    editor.dataset.editing=item?.id||'';
    renderMarkup(editor,`<form class="lesson-form card">
      <h2>${item?'Edit lesson':'New lesson'}</h2>
      <label>Title<input name="lessonTitle" class="form-input" required maxlength="160"></label>
      <label>Topic<input name="category" class="form-input" maxlength="80"></label>
      <label>Lesson URL<input type="url" name="videoUrl" class="form-input" required maxlength="2048" placeholder="https://…"></label>
      <label>Playback<select class="form-select" name="playback">
        <option value="auto">Detect automatically</option><option value="direct">Direct media file or stream</option>
        <option value="link">Open on original site</option></select></label>
      <small>Preview before saving. Use direct mode for media URLs without a file extension. Signed links can expire.</small>
      <label>Description<textarea name="description" class="form-input" maxlength="4000"></textarea></label>
      <p role="status"></p>
      <div class="lesson-actions"><button type="button" class="btn btn-secondary" id="preview-video">Preview</button>
      <button type="submit" class="btn btn-primary">${item?'Save changes':'Publish'}</button>
      <button type="button" class="btn btn-secondary" id="cancel-video">Cancel</button></div>
    </form>`);
    const form=editor.querySelector('form'), fields=form.elements, status=form.querySelector('p');
    for(const key of ['title','category','videoUrl','description','playback'])fields.namedItem(key==='title'?'lessonTitle':key).value=d[key]??(key==='playback'?'auto':'');
    fields.namedItem('lessonTitle').focus();
    get('cancel-video').onclick=()=>editor.replaceChildren();
    function detect(){
      try{
        const source=videoSource(fields.namedItem('videoUrl').value,fields.namedItem('playback').value);
        status.textContent=source.label+' · '+source.host;
        return source;
      }catch(err){status.textContent=err.message}
    }
    form.oninput=detect;
    if(item)detect();
    get('preview-video').onclick=()=>{
      const source=detect();
      if(source)play(page,fields.namedItem('lessonTitle').value||'Preview',source);
    };
    form.onsubmit=async event=>{
      event.preventDefault();
      if(!active()||form.dataset.saving)return;
      let data;
      try{data=videoData({...Object.fromEntries(new FormData(form)),title:fields.namedItem('lessonTitle').value})}catch(err){status.textContent=err.message;return}
      form.dataset.saving='yes';
      for(const el of fields)el.disabled=true;
      try{
        data.updatedAt=stamp();
        if(item)await collection.doc(item.id).update(data);
        else await collection.add({...data,createdBy:uid,createdAt:stamp()});
        if(!active())return;
        editor.replaceChildren();
        search.value='';topic.value='';
        showToast('Video saved.','success');
        await refresh();
      }catch{
        delete form.dataset.saving;
        for(const el of fields)el.disabled=false;
        status.textContent='Could not save this lesson. Check your publishing permission and connection.';
      }
    };
  }
  if(publish)get('add-video').onclick=()=>editLesson();
  search.oninput=topic.onchange=draw;
  get('refresh-video').onclick=refresh;
  await refresh();
}
