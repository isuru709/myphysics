import {monthKey,sectionLabels,supportsSection,reviewList} from '../../services/analytics.js';
import {attachReport} from './rank-report.js';
import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { renderMarkup } from '../../services/render.js';
import { display, aliasFor, published } from '../../services/results.js';
import { adminRows, sharedRows, rankable, summary } from '../../services/rankings.js';
import { examCatalog, competition, orderBoard, paperFormat, visibleBoard } from '../../services/competition.js';

const pct=n=>n.toFixed(2)+'%';
const titles={single:'Single paper',avgMarks:'Overall average',wins:'Most first places',podiums:'Most top-three finishes',best:'Best single score',change:'Improvement',timeline:'Test by test'};
const formats={full:'Full • MCQ + structured + essay',mcq:'MCQ only',written:'Structured + essay',se:'Structured only',essay:'Essay only',mixed:'Other combinations',legacy:'Legacy marks'};
const stamp=e=>e.createdAt?.toMillis?.()||0;
const date=e=>stamp(e)?new Date(stamp(e)).toLocaleDateString('en-GB',{timeZone:'Asia/Colombo'}):'';
const label=e=>[e.locked?'':'[Draft]',e.name||'Untitled paper',date(e)].filter(Boolean).join(' · ');
const choices=items=>Object.entries(items).map(([id,name])=>`<option value="${id}">${name}</option>`).join('');

export async function renderRankings(container,admin){
  if(admin && store.get('role')!=='admin')throw Error('Administrator access required.');
  const profile=store.get('userProfile'),batch=admin?store.get('selectedBatch'):profile.alYear;
  const title=admin?'Rankings':'Leaderboard';
  renderMarkup(container,renderDashboardLayout(title,`
    <div class="page-header"><div><h1>🏆 ${title}</h1>
    <p class="page-header-subtitle">A/L ${display(batch)} · ${admin?'Private results. Drafts are available for single-paper preview only.':'Only papers shared by your teacher count here.'}</p></div></div>
    <section id="rank-panel">
      <div class="filter-bar">
        <label>Ranking view<select class="form-select" id="lb-view">${choices(titles)}</select></label>
        <label>Exam type<select class="form-select" id="lb-category"><option value="*">All types</option></select></label>
        <label>Paper format<select class="form-select" id="lb-format"><option value="">All formats</option>${choices(formats)}</select></label>
        <label><span id="lb-scope">Paper</span><select class="form-select" id="lb-test"></select></label>
        <label>Month added<select id="lb-month" class="form-select"><option value="">All months</option></select></label>
        ${admin?`<label>Rank by<select id="lb-section" class="form-select"><option value="">Final score</option>${choices(sectionLabels)}</select></label>`:''}
        <label>District<select class="form-select" id="lb-district"><option value="">All districts</option><option>Matara</option><option>Hambantota/Tangalle</option></select></label>
        <label>Stream<select class="form-select" id="lb-stream"><option value="">All streams</option><option>Mathematics</option><option>Biology</option></select></label>
        <label id="lb-limit">Minimum papers<select class="form-select" id="lb-min"></select></label>
        <button class="btn btn-secondary" id="lb-refresh">Refresh</button>
      </div>
      <p id="lb-info" class="mb-4"></p>
      <div id="lb-results" aria-live="polite">Loading rankings…</div>
    </section>`));
  attachLayoutListeners();
  const panel=container.querySelector('#rank-panel'),el=k=>panel.querySelector('#lb-'+k);
  const out=el('results'),view=el('view'),type=el('category'),format=el('format'),test=el('test'),min=el('min');
  const cache=new Map(),people=new Map();
  const month=el('month'),section=el('section'),aliases=new Map();
  const scoreKey=()=>section?.value||'';
  const selectedText=id=>el(id)?.selectedOptions?.[0]?.textContent||'';
  let exams=[],roster=[],me,catalog,revision=0,eligible=[];
  const name=r=>admin?display(people.get(r.uid)?.fullName||r.fullName):r.uid===me?'You':r.fullName;
  const signed=n=>(n>0?'+':'')+n.toFixed(2)+' pp';
  const showValue=(mode,v)=>mode==='change'?signed(v):['wins','podiums'].includes(mode)?String(v):pct(v);
  const live=v=>panel.isConnected && revision===v;
  const statsText=s=>`<span>Students <b>${s.count}</b></span><span>Average <b>${pct(s.mean)}</b></span><span>Median <b>${pct(s.median)}</b></span><span>Highest <b>${pct(s.best)}</b></span>`;

  function timeline(data){
    const mine=new Map(data.students.find(s=>s.uid===me)?.history.map(h=>[h.exam.id,h])||[]);
    renderMarkup(out,`<div class="rank-papers">${data.papers.map(({exam,count,leaders,mean},i)=>{
      const result=mine.get(exam.id);
      return `<article class="card"><h3>${display(label(exam))}</h3>
        ${count?`<p>${count} students · Average ${pct(mean)}</p>
        <p>🥇 ${leaders.map(name).join(', ')} · ${pct(leaders[0].avgMarks)}</p>`:'<p>No scores for this group.</p>'}
        ${result?`<p>You · #${result.rank} · ${pct(result.score)} · Running average ${pct(result.average)}</p>`:''}
        <button class="btn btn-secondary" data-paper="${i}">See paper ranks</button>
        <button class="btn btn-secondary" data-through="${i}">Overall average up to here</button></article>`;
    }).join('')}</div>`);
    out.querySelectorAll('[data-paper]').forEach(b=>b.onclick=()=>{
      test.value=data.papers[Number(b.dataset.paper)].exam.id;
      view.value='single';options(test.value);
    });
    out.querySelectorAll('[data-through]').forEach(b=>b.onclick=()=>{
      view.value='avgMarks';min.value='1';options(data.papers[Number(b.dataset.through)].exam.id);
    });
  }

  function show(data,mode){
    if(mode==='timeline')return timeline(data);
    const single=mode==='single',metric=single?'avgMarks':mode;
    const ranked=orderBoard(data.students,metric,single?1:Number(min.value)||1);
    if((metric==='wins'||metric==='podiums') && ranked.length && ranked[0].value===0){
      out.textContent='Nobody meeting the minimum paper count earned this placing.';
      return;
    }
    const stats=summary(ranked.map(r=>r.avgMarks));
    if(!stats){out.textContent='No eligible scores. Check the group and minimum papers.';return}
    const mine=ranked.find(r=>r.uid===me);
    const heading=single?'Score':{wins:'Firsts',podiums:'Top 3',change:'Change',avgMarks:'Average',best:'Best'}[metric];
    renderMarkup(out,`<div class="card mb-4 rank-stats">
        ${mine?`<strong>Your rank #${mine.rank} of ${stats.count} · ${showValue(metric,mine.value)}</strong>`:''}
        ${statsText(stats)}
      </div>
      <div class="rank-papers mb-4">${ranked.filter(r=>r.rank<=3).map(r=>`<div class="card">
        <strong>${['🥇','🥈','🥉'][r.rank-1]} #${r.rank} · ${showValue(metric,r.value)} ${['wins','podiums'].includes(metric)?heading:''}</strong>
        <p>${name(r)}</p></div>`).join('')}</div>
      <label class="rank-search">Find in these ranks<input type="search" id="lb-search" class="form-input" placeholder="${admin?'Name or index':'Student alias or You'}"></label>
      <p id="lb-empty" hidden>No matching student.</p>
      <div class="table-container"><table class="data-table">
      <thead><tr><th>Rank</th><th>Student</th>${admin?'<th>Index</th>':''}<th>Stream</th><th>District</th><th>Papers</th><th>${heading}</th></tr></thead>
      <tbody id="lb-tbody">${ranked.map((r,i)=>`<tr class="${r.uid===me?'highlight':''}">
        <td>#${r.rank}</td><td>${single?name(r):`<button class="rank-person" data-person="${i}">${name(r)} ▾</button>`}</td>
        ${admin?'<td>'+display(people.get(r.uid)?.registrationNo)+'</td>':''}
        <td>${r.stream}</td><td>${r.district}</td><td>${r.count}</td><td><b>${showValue(metric,r.value)}</b></td>
      </tr>`).join('')}</tbody></table></div>`);
    if(admin){
      const title=['A/L '+batch,titles[mode],...['category','format','section','month','district','stream','test'].map(selectedText),
        single?'':'Minimum papers '+min.value].filter(Boolean).join(' · ');
      attachReport(out,ranked,people,metric,heading,title,batch);
      if(!single){
        const review=document.createElement('details');
        review.className='card mb-4';
        const candidates=reviewList(ranked);
        renderMarkup(review,`<summary>Follow-up suggestions (${candidates.length})</summary>
          <p>Students below 40% on each of their last three completed papers in this selection. Check the individual results before making a decision.</p>
          ${candidates.map(r=>`<p>${name(r)} · ${display(people.get(r.uid)?.registrationNo)} · ${r.history.slice(-3).map(h=>pct(h.score)).join(' → ')}</p>`).join('')}`);
        out.querySelector('.rank-search').before(review);
      }
    }
    const rows=[...el('tbody').rows];
    el('search').oninput=()=>{
      const q=el('search').value.trim().toLowerCase();
      rows.forEach((row,i)=>{row.hidden=![row.cells[1].textContent,admin?row.cells[2].textContent:''].some(s=>s.toLowerCase().includes(q))});
      el('empty').hidden=rows.some(r=>!r.hidden);
    };
    out.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{
      const r=ranked[Number(b.dataset.person)];
      const dialog=document.createElement('dialog');
      dialog.className='rank-history';
      dialog.setAttribute('aria-label','Paper history');
      renderMarkup(dialog,`<button class="btn btn-secondary">Close</button><h2>${name(r)}</h2>
        <p>Average ${pct(r.avgMarks)} · Best ${pct(r.best)} · Firsts ${r.wins} · Top three ${r.podiums}</p>
        ${r.history.map(h=>`<div><strong>${display(label(h.exam))}</strong>
        <progress aria-label="Score" value="${h.score}" max="100"></progress><p>#${h.rank} · ${pct(h.score)} · Running average ${pct(h.average)}</p></div>`).join('')}`);
      dialog.querySelector('button').onclick=()=>dialog.close();
      dialog.onclose=()=>dialog.remove();out.append(dialog);dialog.showModal();
    });
  }

  async function calculate(){
    const v=++revision,mode=view.value,single=mode==='single';
    el('limit').hidden=single||mode==='timeline';
    const start=eligible.findIndex(e=>e.id===test.value);
    const selected=single?eligible.filter(e=>e.id===test.value):eligible.slice(Math.max(0,start)).filter(e=>e.locked===true);
    const minimum=min.value;
    min.replaceChildren(new Option('Any','1'));
    for(let i=2;i<=selected.length;i++)min.add(new Option(String(i),String(i)));
    if(Number(minimum)<=selected.length && minimum)min.value=minimum;
    el('scope').textContent=single?'Paper':'Include papers through';
    const note={
      single:'Equal scores share a rank. Zero counts. Missing, incomplete and absent results are excluded.',
      avgMarks:'Each completed paper counts equally. Zero counts. Missing and absent results are excluded.',
      wins:'Each joint winner earns one first place. Ties use ranks 1, 1, 3.',
      podiums:'Counts every paper finished at rank 1, 2 or 3, including ties.',
      best:'Highest percentage achieved on any one selected paper.',
      change:'Latest minus earliest completed score in percentage points (pp), by creation date. At least two papers required.',
      timeline:'Oldest to newest by creation date. Select a paper to see every rank.'
    }[mode];
    el('info').textContent=(single?(selected.length?label(selected[0])+' · ':''):selected.length+' published papers'+(test.value?' through '+label(eligible[start]):'')+' · ')+note+
      (!single && mode!=='timeline'?' Select a student for their history. Summary statistics use student averages.':'');
    if(scoreKey())el('info').textContent+=' Section rankings use completed exams and show percentages before weighting.';
    if(!single && selected.some(e=>!stamp(e)))el('info').textContent+=' Undated papers are placed first in document ID order.';
    if(!selected.length){
      out.textContent=admin?'No eligible paper for these filters. Check publication and scoring settings.':'No shared papers for this selection yet.';
      return;
    }
    out.textContent='Loading rankings…';
    try{
      const series=[];
      for(const exam of selected.reverse()){
        if(!live(v))return;
        if(!cache.has(exam.id))cache.set(exam.id,admin?adminRows(exam,batch,roster,aliases):sharedRows(exam));
        const rows=await cache.get(exam.id);
        if(rows===null)continue;
        const key=scoreKey();
        series.push({exam,rows:key?rows.map(r=>({...r,score:r.sections?.[key]})):rows});
      }
      if(!live(v))return;
      if(series.length<selected.length)el('info').textContent+=' Excluded '+(selected.length-series.length)+' missing leaderboard(s).';
      if(!series.length){out.textContent='This paper has no published leaderboard. Ask the teacher to share it.';return}
      show(competition(series,el('district').value,el('stream').value),mode);
    }catch{if(live(v))out.textContent='Could not load rankings. Refresh to retry.'}
  }

  function options(keep=''){
    eligible=exams.filter(e=>(!month.value||monthKey(e)===month.value) && supportsSection(e,scoreKey()) && (type.value==='*'||type.value==='type:'+catalog.type(e)) && (!format.value||format.value===paperFormat(e)));
    test.replaceChildren(new Option('All published papers',''));
    for(const e of eligible)if(view.value==='single'||e.locked)test.add(new Option(label(e),e.id));
    test.value=view.value==='single'?(eligible.find(e=>e.id===keep)?.id||eligible.find(e=>e.locked)?.id||eligible[0]?.id||''):'';
    if(view.value!=='single' && eligible.some(e=>e.id===keep && e.locked))test.value=keep;
    return calculate();
  }

  async function load(){
    const v=++revision;
    out.textContent='Loading rankings…';
    panel.querySelectorAll('select,button').forEach(b=>b.disabled=true);
    cache.clear();people.clear();aliases.clear();
    try{
      const ref=db.collection('batches').doc(batch);
      const [snap,types]=await Promise.all([(admin?ref.collection('tests'):published(ref)).get({source:'server'}),db.collection('examTypes').get({source:'server'})]);
      if(!live(v))return;
      const visible=snap.docs.map(d=>({...d.data(),id:d.id,ref:d.ref})).filter(e=>!e.archived && (admin||visibleBoard(e)));
      catalog=examCatalog(types.docs.map(d=>({...d.data(),id:d.id})),visible);
      exams=visible.filter(rankable).sort((a,b)=>stamp(b)-stamp(a)||b.id.localeCompare(a.id));
      if(admin){
        const users=await db.collection('users').where('role','==','student').where('alYear','==',batch).get({source:'server'});
        roster=users.docs.map(d=>({...d.data(),uid:d.id})).filter(s=>s.status==='approved'&&!s.banned);
        await Promise.all(roster.map(async s=>{
          const alias=await aliasFor(batch,s.uid);
          aliases.set(alias,s.uid);people.set(alias,s);
        }));
      }else me=await aliasFor(batch,profile.uid);
      if(!live(v))return;
      const previousMonth=month.value;
      const months=[...new Set(exams.map(monthKey).filter(Boolean))].sort().reverse();
      month.replaceChildren(new Option('All months',''),...months.map(m=>new Option(m,m)));
      if(months.includes(previousMonth))month.value=previousMonth;
      const old=type.value;
      type.replaceChildren(new Option('All types','*'));
      for(const [id,name] of catalog.labels){
        const n=exams.filter(e=>catalog.type(e)===id && e.locked).length;
        type.add(new Option(name+' ('+n+(admin?' published':' shared')+')','type:'+id));
      }
      if([...type.options].some(o=>o.value===old))type.value=old;
      await options(test.value);
      panel.querySelectorAll('select,button').forEach(b=>b.disabled=false);
    }catch{out.textContent='Cannot load ranking data. Refresh to retry.'}
    finally{el('refresh').disabled=false}
  }
  type.onchange=month.onchange=format.onchange=()=>{min.value='1';return options()};
  if(section)section.onchange=()=>{min.value='1';return options(test.value)};
  view.onchange=()=>options();
  test.onchange=()=>{if(view.value==='single'&&!test.value){view.value='avgMarks';return options()}return calculate()};
  min.onchange=el('stream').onchange=el('district').onchange=calculate;
  el('refresh').onclick=load;
  await load();
}
