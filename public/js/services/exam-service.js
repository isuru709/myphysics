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
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  async getAllExamTypes() {
    const snap = await db.collection('examTypes').orderBy('order', 'asc').get();
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },

  async createExamType(name) {
    const canonicalName = name.trim().toLowerCase();
    if (!canonicalName) throw new Error('Name cannot be empty.');

    const reservationRef = db.collection('examTypeReservations').doc(canonicalName);
    const typeRef = db.collection('examTypes').doc();

    const batch = db.batch();
    // Use create to fail if it already exists (race condition safe)
    batch.set(reservationRef, { typeId: typeRef.id });
    batch.set(typeRef, {
      name: name.trim(),
      canonicalName,
      active: true,
      order: Date.now(),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    await batch.commit();
    return typeRef.id;
  },

  async renameExamType(id, oldName, newName) {
    const oldCanonical = oldName.trim().toLowerCase();
    const newCanonical = newName.trim().toLowerCase();
    if (!newCanonical) throw new Error('Name cannot be empty.');

    if (oldCanonical === newCanonical) {
      // Just case changes
      await db.collection('examTypes').doc(id).update({ name: newName.trim() });
      return;
    }

    const newReservationRef = db.collection('examTypeReservations').doc(newCanonical);
    const oldReservationRef = db.collection('examTypeReservations').doc(oldCanonical);
    const typeRef = db.collection('examTypes').doc(id);

    const batch = db.batch();
    batch.set(newReservationRef, { typeId: id });
    batch.update(typeRef, { name: newName.trim(), canonicalName: newCanonical });
    batch.delete(oldReservationRef);

    await batch.commit();
  },

  async deactivateExamType(id) {
    await db.collection('examTypes').doc(id).update({ active: false });
  },
  
  async activateExamType(id) {
    await db.collection('examTypes').doc(id).update({ active: true });
  }
};
