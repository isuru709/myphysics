import { examCatalog } from './competition.js';

const server = { source: 'server' };
const changed = () => Error('The selection changed. Refresh and review the list again.');
const record = d => ({...d.data(),id:d.id,ref:d.ref});
const version = t => JSON.stringify([t.ref.path,t.name,t.typeId,t.category,t.createdAt,
  !!t.locked,!!t.archived,!!t.deleting,t.marksRevision,t.lastImportCount,t.marksCount,t.reviewToken]);

export function linkedTests(types, tests, id) {
  const catalog = examCatalog(types, tests);
  return tests.filter(t => t.typeId ? t.typeId === id :
    !!t.category && catalog.type(t) === id);
}

export async function previewRemoval(db, target) {
  if (!target.batch) {
    const types = (await db.collection('examTypes').get(server)).docs.map(record);
    const type = types.find(t => t.id === target.id);
    if (!type || type.name !== target.name) throw changed();
    const tests = (await db.collectionGroup('tests').get(server)).docs
      .filter(d => /^batches\/[^/]+\/tests\/[^/]+$/.test(d.ref.path)).map(record);
    return {type, tests:linkedTests(types, tests, type.id)};
  }
  const doc = await db.collection('batches').doc(target.batch).collection('tests').doc(target.id).get(server);
  if (!doc.exists || doc.data().name !== target.name) throw changed();
  return {tests:[record(doc)]};
}

// A parent remains hidden and resumable until every supported child collection is empty.
async function drain(db, collection) {
  for (;;) {
    const page = await collection.limit(150).get(server);
    if (!page.docs.length) return;
    const batch = db.batch();
    for (const doc of page.docs) batch.delete(doc.ref);
    await batch.commit();
    if (page.docs.length < 150) return;
  }
}

async function eraseTest(db, test) {
  const ref = test.ref;
  await db.runTransaction(async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists || version(record(snap)) !== version(test)) throw changed();
    if (!test.deleting) tx.update(ref,{deleting:true,archived:true,locked:false,ranksShared:false});
  });
  const parts = ref.collection('parts');
  const parents = await parts.get(server);
  // Part mark subcollections can exist even when their part document never existed.
  const keys = new Set(['mcq','se','essay',...Object.keys(test.parts||{}),...parents.docs.map(d=>d.id)]);
  for (const key of keys) {
    if (!key || key.includes('/')) throw Error('Invalid paper part. Cleanup stopped.');
    await drain(db,parts.doc(key).collection('marks'));
  }
  for (const name of ['marks','history','rankings','parts']) await drain(db,ref.collection(name));
  await ref.delete();
}

const signature = list => JSON.stringify(list.map(version).sort());

export async function eraseSelection(db, plan, progress = () => {}) {
  const {type,tests} = plan;
  if (type) {
    const check = async () => {
      const fresh = await previewRemoval(db,{id:type.id,name:type.name});
      if (signature(fresh.tests) !== signature(tests)) throw changed();
    };
    await check();
    await db.runTransaction(async tx => {
      const snap = await tx.get(type.ref);
      if (!snap.exists || snap.data().name !== type.name || !!snap.data().deleting !== !!type.deleting) throw changed();
      if (!type.deleting) tx.update(type.ref,{active:false,deleting:true});
    });
    // A new test might have arrived between preview and freeze. Never widen consent.
    await check();
  }
  for (const [index,test] of tests.entries()) {
    progress(index+1,tests.length);
    await eraseTest(db,test);
  }
  if (!type) return;
  if ((await previewRemoval(db,{id:type.id,name:type.name})).tests.length) throw changed();
  const reservations = await db.collection('examTypeReservations').where('typeId','==',type.id).get(server);
  await db.runTransaction(async tx => {
    const current = await tx.get(type.ref);
    if (!current.exists || !current.data().deleting) throw changed();
    const owned = await Promise.all(reservations.docs.map(d=>tx.get(d.ref)));
    for (const d of owned) if (d.exists && d.data().typeId===type.id) tx.delete(d.ref);
    tx.delete(type.ref);
  });
}
