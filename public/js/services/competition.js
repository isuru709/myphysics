import { standings } from './results.js';
import { fullPaper, hasScoring } from './scoring.js';

const legacy=new Map([['main','Main Tests'],['mock','Mock Tests'],['unit_paper','Unit Paper Tests'],['full_paper','Full Paper Tests']]);
const keyOf=e=>String(e.typeId||e.category||'other');
const norm=s=>String(s).trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');

// Keep configured types even without results. Legacy names only label existing papers.
export function examCatalog(types,exams) {
  const labels=new Map(),aliases=new Map();
  const ordered=[...types].sort((a,b)=>(a.order??Infinity)-(b.order??Infinity)||String(a.name).localeCompare(String(b.name)));
  for(const t of ordered) labels.set(t.id,String(t.name||t.id)+(t.active===false?' (inactive)':''));
  for(const [key,label] of legacy) {
    if(labels.has(key))continue;
    const names=[key,label,label.replace(/ Tests$/,'')].map(norm);
    const matches=ordered.filter(t=>[t.canonicalName,t.name].some(v=>v && names.includes(norm(v))));
    if(matches.length===1)aliases.set(key,matches[0].id);
    else if(exams.some(e=>keyOf(e)===key))labels.set(key,label);
  }
  const type=e=>aliases.get(keyOf(e))||keyOf(e);
  for(const e of exams)if(!labels.has(type(e)))labels.set(type(e),e.typeName||e.categoryName||(type(e)==='other'?'Uncategorized':type(e)));
  return {labels,type};
}

export function paperFormat(e) {
  if(!hasScoring(e))return 'legacy';
  if(fullPaper(e))return 'full';
  const parts=['mcq','se','essay'].filter(k=>e.parts?.[k]);
  if(parts.length===1)return parts[0];
  return e.parts?.mcq?'mixed':'written';
}

export function visibleBoard(e) {
  return e.locked===true && (e.parts ? hasScoring(e) && e.ranksShared===true : e.ranksShared!==false);
}

// Input is chronological. Apply cohort filters before awarding places on each paper.
// Accumulate integer hundredths so rounding never changes an earlier result.
export function competition(series,district='',stream=''){
  const totals=new Map(),papers=[];
  for(const {exam,rows} of series){
    const table=standings([rows.filter(r=>r && typeof r.alias==='string' && r.score>=0 && r.score<=100)],district,stream);
    const leaders=[];
    let sum=0;
    for(const r of table){
      const s=totals.get(r.uid)||{...r,count:0,sum:0,wins:0,podiums:0,best:0,history:[],first:r.avgMarks};
      s.count++;
      s.sum+=Math.round(r.avgMarks*100);
      s.avgMarks=Math.round(s.sum/s.count)/100;
      s.best=Math.max(s.best,r.avgMarks);
      s.change=(Math.round(r.avgMarks*100)-Math.round(s.first*100))/100;
      s.stream=r.stream;
      s.district=r.district;
      if(r.rank===1){s.wins++;leaders.push(r)}
      if(r.rank<=3)s.podiums++;
      s.history.push({exam,score:r.avgMarks,rank:r.rank,average:s.avgMarks});
      totals.set(r.uid,s);
      sum+=Math.round(r.avgMarks*100);
    }
    papers.push({exam,leaders,count:table.length,mean:table.length?sum/100/table.length:null});
  }
  return {papers,students:[...totals.values()]};
}

export function orderBoard(students,metric='avgMarks',minimum=1){
  if(!['avgMarks','wins','podiums','best','change'].includes(metric))throw Error('Unknown ranking mode');
  const required=Math.max(metric==='change'?2:1,minimum);
  const list=students.filter(r=>r.count>=required).map(r=>({...r,value:r[metric]}));
  list.sort((a,b)=>b.value-a.value || b.avgMarks-a.avgMarks || a.uid.localeCompare(b.uid));
  list.forEach((r,i)=>r.rank=i && r.value===list[i-1].value?list[i-1].rank:i+1);
  return list;
}
