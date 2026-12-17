import { db } from '../../firebase-config.js';
import { store } from '../../store.js';
import { renderDashboardLayout, attachLayoutListeners } from '../../layout.js';
import { renderMarkup } from '../../services/render.js';
import { display, aliasFor, published, standings } from '../../services/results.js';
import { adminRows, sharedRows, matchesGroup, rankable, summary } from '../../services/rankings.js';
import { hasScoring } from '../../services/scoring.js';

const percent = n => n.toFixed(2) + '%';

export async function renderRankings(container,admin) {
  if (admin && store.get('role') !== 'admin') throw new Error('Administrator access required.');
  const profile = store.get('userProfile');
  const batch = admin ? store.get('selectedBatch') : profile.alYear;
  const title = admin ? 'Rankings' : 'Leaderboard';
  renderMarkup(container,renderDashboardLayout(title,`
    <div class="page-header"><div><h1>🏆 ${title}</h1>
      <p class="page-header-subtitle">A/L ${display(batch)} · ${admin ?
        'Private view of eligible students. Choose a draft to preview it.' :
        'Only leaderboards shared by your teacher appear here.'}</p></div></div>
    <section id="rank-panel">
      <div class="filter-bar">
        <label>Category<select class="form-select" id="lb-category">
          <option value="*">All categories</option><option value="full">Full Physics papers</option></select></label>
        <label>Exam<select class="form-select" id="lb-test"></select></label>
        <label>District<select class="form-select" id="lb-district"><option value="">All districts</option>
          <option>Matara</option><option>Hambantota/Tangalle</option></select></label>
        <label>Stream<select class="form-select" id="lb-stream"><option value="">All streams</option>
          <option>Mathematics</option><option>Biology</option></select></label>
        <button class="btn btn-secondary" id="lb-refresh">Refresh</button>
      </div>
      <p class="mb-4">Averages use completed published exams in this selection. Zero counts. Absences and missing marks are excluded. Equal percentages share a rank.</p>
      <div id="lb-results" aria-live="polite">Loading rankings…</div>
    </section>`));
  attachLayoutListeners();
  const panel = container.querySelector('#rank-panel');
  const el = id => panel.querySelector('#lb-'+id);
  const output = el('results');
  const category = el('category'), test = el('test');
  const refresh = el('refresh');
  const people = new Map();
  const cache = new Map();
  let exams = [], roster = [], me, revision = 0;
  const failed = () => {output.textContent='Could not load rankings. Refresh to try again.';};
  const name = r => admin ? display(people.get(r.uid)?.fullName || r.fullName)
    : r.uid === me ? 'You' : r.fullName;

  function show(ranked) {
    const stats = summary(ranked.map(r=>r.avgMarks));
    if (!stats) {
      output.textContent = 'No eligible scores for these filters.';
      return;
    }
    const mine = ranked.find(r=>r.uid===me);
    const top = ranked.filter(r=>r.rank<=3);
    renderMarkup(output,`
      <div class="card mb-4">
        <div style="display:flex;gap:1.5rem;flex-wrap:wrap">
          ${mine ? '<strong>Your rank #' + mine.rank + ' of ' + stats.count + '</strong>' : ''}
          <span>Students <b>${stats.count}</b></span><span>Average <b>${percent(stats.mean)}</b></span>
          <span>Median <b>${percent(stats.median)}</b></span><span>Highest <b>${percent(stats.best)}</b></span>
        </div>
      </div>
      <div class="mb-4" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:1rem">
        ${top.map(r=>`<div class="card"><strong>${['🥇','🥈','🥉'][r.rank-1]} #${r.rank} · ${percent(r.avgMarks)}</strong>
          <p>${name(r)}</p></div>`).join('')}
      </div>
      <div class="table-container"><table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th>${admin?'<th>Index</th>':''}
          <th>Stream</th><th>District</th><th>Exams</th><th>Score</th></tr></thead>
        <tbody id="lb-tbody">${ranked.map(r=>`<tr class="${r.uid===me?'highlight':''}">
          <td>#${r.rank}</td><td>${name(r)}</td>
          ${admin?'<td>'+display(people.get(r.uid)?.registrationNo)+'</td>':''}
          <td>${r.stream}</td><td>${r.district}</td><td>${r.count}</td><td><b>${percent(r.avgMarks)}</b></td>
          </tr>`).join('')}</tbody></table></div>`);
  }

  async function calculate() {
    const version = ++revision;
    output.textContent='Loading rankings…';
    const selected = exams.filter(e=>matchesGroup(e,category.value) &&
      (test.value ? e.id===test.value : e.locked===true));
    const snapshots = [];
    try {
      for (const exam of selected) {
        if (!panel.isConnected || revision!==version) return;
        if (!cache.has(exam.id)) cache.set(exam.id,admin ? adminRows(exam,batch,roster) : sharedRows(exam));
        snapshots.push(await cache.get(exam.id));
      }
      if (revision===version && panel.isConnected)
        show(standings(snapshots,el('district').value,el('stream').value));
    } catch {
      if (revision===version) failed();
    }
  }

  function options(keep='') {
    const list = exams.filter(e=>matchesGroup(e,category.value));
    test.replaceChildren(new Option('Published average',''));
    for (const exam of list) test.add(new Option((exam.locked?'':'[Draft] ')+exam.name,exam.id));
    test.value = keep === '' || list.some(e=>e.id===keep) ? keep : (list.find(e=>e.locked)?.id || list[0]?.id || '');
    return calculate();
  }

  async function load(initial) {
    revision++;
    output.textContent='Loading rankings…';
    panel.querySelectorAll('select,button').forEach(b=>b.disabled=true);
    cache.clear();
    people.clear();
    try {
      const ref = db.collection('batches').doc(batch);
      const snap = await (admin ? ref.collection('tests') : published(ref)).get({source:'server'});
      exams = snap.docs.map(d=>({...d.data(),id:d.id,ref:d.ref}))
        .filter(e=>rankable(e) && (admin || (e.locked && (hasScoring(e) ? e.ranksShared===true : e.ranksShared!==false))))
        .sort((a,b)=>(b.createdAt?.toMillis?.()||0)-(a.createdAt?.toMillis?.()||0));
      if (admin) {
        const users = await db.collection('users').where('role','==','student').where('alYear','==',batch).get({source:'server'});
        roster = users.docs.map(d=>({...d.data(),uid:d.id})).filter(s=>s.status==='approved' && !s.banned);
        await Promise.all(roster.map(async s=>people.set(await aliasFor(batch,s.uid),s)));
      } else me = await aliasFor(batch,profile.uid);
      const types = await db.collection('examTypes').get();
      const labels = new Map([['main','Main tests'],['mock','Mock tests'],['unit_paper','Unit papers'],['full_paper','Full paper tests']]);
      for (const d of types.docs) labels.set(d.id,d.data().name);
      const old = category.value;
      while (category.options.length>2) category.remove(2);
      for (const id of new Set(exams.map(e=>e.typeId||e.category||'other')))
        category.add(new Option(labels.get(id)||id,'type:'+id));
      if ([...category.options].some(o=>o.value===old)) category.value=old;
      if (panel.isConnected) await options(initial ? null : test.value);
    } catch { failed(); }
    finally {panel.querySelectorAll('select,button').forEach(b=>b.disabled=false);}
  }
  category.onchange=()=>options(null);
  test.onchange=el('stream').onchange=el('district').onchange=calculate;
  refresh.onclick=()=>load(false);
  await load(true);
}
