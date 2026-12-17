import { readParts, weightedRows } from './rankings.js';
import { validateResults } from './physics.js';

// Freeze draft edits during the server reads. A retry takes over an interrupted review.
// Only the current review can publish or clear its own freeze.
export async function publishPhysics(db, ref, shareBatch = null) {
  const token = ref.collection('history').doc().id;
  const paper = await db.runTransaction(async tx => {
    const exam = (await tx.get(ref)).data();
    if (exam?.archived || exam?.locked !== false || exam.engine !== 3) throw new Error('Refresh the exam list.');
    tx.update(ref, {reviewToken:token});
    return exam;
  });
  let rows = null;
  async function finish(changes) {
    return db.runTransaction(async tx => {
      const exam = (await tx.get(ref)).data();
      if (exam?.reviewToken !== token || exam.locked) throw new Error('Review changed. Refresh the exam list.');
      if (changes) {
        const board = ref.collection('rankings').doc('published');
        if (rows) tx.set(board,{rows});
        else tx.delete(board);
      }
      tx.update(ref, {...changes, reviewToken:null});
    });
  }
  let marksCount;
  try {
    const records = await readParts(ref,paper.parts);
    marksCount = validateResults(paper.parts,records);
    if (shareBatch) {
      const users = await db.collection('users').where('role','==','student')
        .where('alYear','==',shareBatch).get({source:'server'});
      const students = users.docs.map(d=>({...d.data(),uid:d.id}));
      rows = await weightedRows(paper,records,shareBatch,students);
    }
  } catch (error) {
    await finish(null);
    throw error;
  }
  try {
    await finish({locked:true, marksCount, ranksShared:!!rows});
  } catch (error) {
    // A failed board write must not leave the draft frozen.
    await finish(null).catch(()=>{});
    throw error;
  }
}
