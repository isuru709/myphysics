import { db } from '../firebase-config.js';
import { store } from '../store.js';

/**
 * Service to manage reusable Exam Types, Test Configurations, and Marks safely.
 */
export const ExamService = {
  // ==========================
  // Exam Types
  // ==========================

  async getActiveExamTypes() {
    const snap = await db.collection('examTypes')
      .where('active', '==', true)
      .orderBy('order', 'asc')
      .get();
    return snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
  },

  async getAllExamTypes() {
    const snap = await db.collection('examTypes').get();
    return snap.docs.map(d => ({ ...d.data(), id: d.id })).sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
  },

  async createExamType(name) {
    const canonicalName = name.trim().toLowerCase();
    if (!canonicalName) throw new Error('Name cannot be empty.');

    if (canonicalName.includes('/')) throw Error('Use a name without a slash.');
    const reservationRef = db.collection('examTypeReservations').doc(canonicalName);
    const typeRef = db.collection('examTypes').doc();

    await db.runTransaction(async tx=>{
      if ((await tx.get(reservationRef)).exists) throw Error('This exam type name is already in use.');
      tx.set(reservationRef,{typeId:typeRef.id});
      tx.set(typeRef,{name:name.trim(),canonicalName,active:true,order:Date.now(),
        createdAt:firebase.firestore.FieldValue.serverTimestamp()});
    });
    return typeRef.id;
  },

  async renameExamType(id, oldName, newName) {
    const oldCanonical = oldName.trim().toLowerCase();
    const newCanonical = newName.trim().toLowerCase();
    if (!newCanonical) throw new Error('Name cannot be empty.');

    if (newCanonical.includes('/')) throw Error('Use a name without a slash.');
    const keys=db.collection('examTypeReservations');
    const typeRef=db.collection('examTypes').doc(id);
    await db.runTransaction(async tx=>{
      const current=await tx.get(typeRef);
      if (!current.exists || current.data().name!==oldName) throw Error('Type changed. Refresh first.');
      const next=await tx.get(keys.doc(newCanonical));
      if (next.exists && next.data().typeId!==id) throw Error('This exam type name is already in use.');
      const old=await tx.get(keys.doc(oldCanonical));
      if (oldCanonical!==newCanonical && old.exists && old.data().typeId===id) tx.delete(old.ref);
      tx.set(next.ref,{typeId:id});
      tx.update(typeRef,{name:newName.trim(),canonicalName:newCanonical});
    });
  },

  async deactivateExamType(id) {
    await db.collection('examTypes').doc(id).update({ active: false });
  },
  
  async activateExamType(id) {
    await db.collection('examTypes').doc(id).update({ active: true });
  }
};
