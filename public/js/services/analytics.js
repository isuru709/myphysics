import { hasScoring } from './scoring.js';

export const sectionLabels={mcq:'Paper I • MCQ',written:'Paper II • written',se:'Structured',essay:'Essay'};

export function supportsSection(exam,key){
  if(!key)return true;
  if(!hasScoring(exam))return false;
  if(key==='written')return !!(exam.parts?.se && exam.parts?.essay);
  return Object.hasOwn(sectionLabels,key) && !!exam.parts?.[key];
}

// Percentages are calculated on selected question maxima, before the overall 50/50 weighting.
export function sections(result){
  if(result.score===null)return {};
  return Object.fromEntries(Object.entries(result.raw).map(([key,{earned,max}])=>
    [key,Math.round((earned/max*100+1e-10)*100)/100]));
}

const monthFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',month:'2-digit',year:'numeric'});
export function monthKey(exam){
  const ms=exam.createdAt?.toMillis?.();
  if(!Number.isFinite(ms))return '';
  const parts=monthFormat.formatToParts(ms);
  return ['year','month'].map(k=>parts.find(p=>p.type===k).value).join('-');
}

export function reviewList(students,cutoff=40){
  return students.filter(s=>s.history.length>=3 &&
    s.history.slice(-3).every(h=>h.score<cutoff));
}

export function csvSafe(value){
  return typeof value==='string' && /^[\s\u0000-\u001f]*[=+@-]/.test(value)?"'"+value:value;
}

export function reportRows(ranked,people,metric,heading){
  const extra=Object.entries({avgMarks:'Average %',wins:'Firsts',podiums:'Top 3',best:'Best %'})
    .filter(([key])=>key!==metric);
  const unit=metric==='change'?' (pp)':['best','avgMarks'].includes(metric)?' %':'';
  return [['Rank','Registration','Student','Stream','District','Papers',heading+unit,...extra.map(([,label])=>label)],
    ...ranked.map(r=>{
      const user=people.get(r.uid);
      return [r.rank,String(user?.registrationNo??''),String(user?.fullName||r.fullName),
        String(user?.stream||''),String(user?.district||''),r.count,r[metric],...extra.map(([key])=>r[key])];
    })];
}
