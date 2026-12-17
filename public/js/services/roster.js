import { db } from '../firebase-config.js';
import { store } from '../store.js';
import { publicRosterEntry } from './access.js';

export const classRoster = year => db.collection('batches').doc(year).collection('roster');

export async function approvedStudents(year) {
  if (store.get('role') !== 'admin') {
    const rows = await classRoster(year).get();
    return rows.docs.map(d => ({...d.data(), uid:d.id}));
  }
  const rows = await db.collection('users').where('role','==','student').where('alYear','==',year).get();
  return rows.docs.map(d => ({...d.data(),uid:d.id})).filter(s => publicRosterEntry(s));
}

// Keep approval, suspension and removal atomic with the roster projection.
export async function manageStudent(uid, changes) {
  const ref = db.collection('users').doc(uid);
  await db.runTransaction(async tx => {
    const doc = await tx.get(ref);
    if (!doc.exists || doc.data().role !== 'student') throw new Error('Student not found.');
    const current = doc.data();
    const roster = classRoster(current.alYear).doc(uid);
    const entry = changes && publicRosterEntry({...current, ...changes});
    if (changes) tx.update(ref, changes);
    else tx.delete(ref);
    if (entry) tx.set(roster,entry);
    else tx.delete(roster);
  });
}

// Existing students predate the roster. Refresh it before granting access.
export async function syncRoster(year) {
  const rows = await db.collection('users').where('role','==','student').where('alYear','==',year).get({source:'server'});
  const old = await classRoster(year).get({source:'server'});
  const ids = [...new Set([...rows.docs,...old.docs].map(d => d.id))];
  for (let i=0; i<ids.length; i+=100) {
    const group = ids.slice(i,i+100);
    await db.runTransaction(async tx => {
      const people = await Promise.all(group.map(uid => tx.get(db.collection('users').doc(uid))));
      for (const person of people) {
        const entry = person.exists && person.data().alYear === year && publicRosterEntry(person.data());
        const ref = classRoster(year).doc(person.id);
        if (entry) tx.set(ref,entry);
        else tx.delete(ref);
      }
    });
  }
}
