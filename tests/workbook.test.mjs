import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadWorkbook} from '../public/js/services/workbook.js';

test('Excel parser loads once on demand and retries after a connection failure',async()=>{
  const added=[];
  globalThis.window={};
  globalThis.document={createElement:()=>({remove(){}}),head:{append:script=>added.push(script)}};
  try {
    const first=loadWorkbook();
    assert.equal(first,loadWorkbook());
    assert.equal(added.length,1);
    added[0].onerror();
    await assert.rejects(first,/Excel/);
    const second=loadWorkbook();
    assert.equal(added.length,2);
    window.XLSX={read(){}};
    added[1].onload();
    assert.equal(await second,window.XLSX);
    assert.equal(await loadWorkbook(),window.XLSX);
    assert.equal(added.length,2);
  } finally {delete globalThis.window;delete globalThis.document;}
});
