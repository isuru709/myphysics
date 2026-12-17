import { secureURL } from './access.js';

const local = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'});
export const todayLK = (now=new Date()) => local.format(now);
export function dateKey(value) {
  if (value?.toDate) return todayLK(value.toDate());
  if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value+'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===value ? value : '';
}
export function dueLabel(value,today=todayLK()) {
  const day = dateKey(value);
  if (!day) return 'No deadline';
  if (day===today) return 'Due today';
  return 'Due '+new Date(day+'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'Asia/Colombo',day:'numeric',month:'short',year:'numeric'});
}
export function stateFor(item,today=todayLK()) {
  if (item.completion?.completed===true) return 'Completed';
  const day = dateKey(item.dueDate);
  return day && day<today ? 'Overdue' : 'Pending';
}
export function deadlines(items,today=todayLK()) {
  return items.filter(i=>dateKey(i.dueDate)>=today && !i.completion?.completed)
    .sort((a,b)=>dateKey(a.dueDate).localeCompare(dateKey(b.dueDate)));
}
export function linkFor(value) {
  const url=secureURL(value);
  return url && url.length<=2048 && !url.includes('\\') ? url : '';
}
export function postData(hw,values) {
  const title=values.title.trim(), description=values.description.trim(), raw=values.url.trim();
  const url=linkFor(raw);
  if (!title || title.length>160) throw Error('Enter a title of up to 160 characters.');
  if (description.length>4000) throw Error('Keep the description under 4,001 characters.');
  if (raw && !url) throw Error('Enter a valid HTTPS link without a username or password.');
  if (hw) {
    if (values.date && !dateKey(values.date)) throw Error('Choose a valid due date.');
    return {title,description,url,dueDate:values.date||null};
  }
  const month=values.month.trim();
  if (!month || month.length>60) throw Error('Enter a month or topic of up to 60 characters.');
  if (!url && !description) throw Error('Add notes or a link for students to open.');
  return {name:title,month,description,url};
}
export function feedback(completed,rating,comment) {
  const note=comment.trim();
  if (note.length>500) throw Error('Use up to 500 characters for feedback.');
  if (!Number.isInteger(rating) || rating<0 || rating>5) throw Error('Choose a rating from 0 to 5.');
  return {completed,rating:completed?rating:0,feedback:note};
}
export function findStudent(students,index) {
  const term=index.trim();
  const matches=students.filter(s=>term && String(s.registrationNo??'').trim()===term);
  if (!matches.length) throw Error('No approved student with this registration number in this batch.');
  if (matches.length>1) throw Error('Duplicate registration number. Resolve it before marking homework.');
  return matches[0];
}
