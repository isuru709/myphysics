import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maintenance, monitorMaintenance, readMode, changeMaintenance } from '../public/js/services/maintenance.js';

const snap = (enabled, metadata = {}) => ({
  exists: enabled !== undefined, data: () => ({enabled}), metadata
});
const db = { collection(name) {
  assert.equal(name, 'system');
  return { doc(id) { assert.equal(id, 'maintenance'); return db; } };
} };

test('new installs are open, malformed flags never authorize access', () => {
  assert.equal(readMode(snap()), false);
  for (const v of ['false', 0, null]) assert.throws(() => readMode(snap(v)));
});

test('concurrent changes do not reverse another admin decision', async () => {
  let current = snap();
  const writes = [];
  db.runTransaction = run => run({
    get: async () => current,
    set(ref, data) { writes.push(data); current = snap(data.enabled); }
  });
  assert.equal(await changeMaintenance(db,false),true);
  assert.equal(await changeMaintenance(db,false),false);
  assert.equal(await changeMaintenance(db,true),true);
  assert.deepEqual(writes,[{enabled:true},{enabled:false}]);
});

test('wait for server, reject speculative changes, handle outages and recover', async () => {
  let send, fail;
  const events = [];
  db.onSnapshot = (opts,next,error) => {
    assert.ok(opts.includeMetadataChanges);
    send = next;
    fail = error;
  };
  const start = monitorMaintenance(db, v => events.push(v));
  send(snap(false,{fromCache:true}));
  assert.equal(maintenance,null);
  send(snap(true));
  await start;
  assert.equal(maintenance,true);
  send(snap(false,{hasPendingWrites:true}));
  send(snap(true));
  send(snap(false));
  fail();
  assert.deepEqual(events,[false,null]);
  await monitorMaintenance(db,v => events.push(v),5);
  assert.equal(maintenance,null);
  send(snap());
  assert.equal(maintenance,false);
});
