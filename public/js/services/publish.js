import { validateResults } from './physics.js';

// Freeze draft edits during the server reads. A retry takes over an interrupted review.
// Only the current review can publish or clear its own freeze.
export async function publishPhysics(db, ref) {
  const token = ref.collection('history').doc().id;
  const parts = await db.runTransaction(async tx => {
    const exam = (await tx.get(ref)).data();
    if (exam?.locked !== false || exam.engine !== 3) throw new Error('Refresh the exam list.');
    tx.update(ref, {reviewToken:token});
    return exam.parts;
  });
  async function finish(changes) {
    return db.runTransaction(async tx => {
      const exam = (await tx.get(ref)).data();
      if (exam?.reviewToken !== token || exam.locked) throw new Error('Review changed. Refresh the exam list.');
      if (changes) tx.delete(ref.collection('rankings').doc('published'));
      tx.update(ref, {...changes, reviewToken:null});
    });
  }
  let marksCount;
  try {
    const records = {};
    for (const id of Object.keys(parts)) {
      const snap = await ref.collection('parts').doc(id).collection('marks').get({source:'server'});
      records[id] = new Map(snap.docs.map(doc => [doc.id, doc.data()]));
    }
    marksCount = validateResults(parts, records);
  } catch (error) {
    await finish(null);
    throw error;
  }
  await finish({locked:true, marksCount});
}
