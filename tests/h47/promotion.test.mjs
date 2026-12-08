import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promote } from '../../deploy/h47/promote.mjs';

const previous = {commit:'old', sources:{schema:'stable'}};
const candidate = {commit:'new', sources:{schema:'stable'}};
function operations(fail = []) {
  const calls = [];
  const phase = (name, release) => {
    calls.push(release ? name+':'+release.commit : name);
    if (fail.includes(calls.at(-1))) throw Error('fixture failure');
  };
  return {
    calls, pull:r=>phase('pull',r), backup:()=>phase('backup'), migrate:r=>phase('migrate',r),
    switchWeb:r=>phase('switch',r), smoke:()=>phase('smoke'), record:r=>phase('record',r),
  };
}

test('promotion reuses the approved artifacts and backs up before any deployment', async () => {
  const runner = operations();
  await promote({previous,candidate,operations:runner});
  assert.deepEqual(runner.calls,['pull:new','pull:old','backup','migrate:new','switch:new','smoke','record:new']);
});

test('promotion refuses incompatible schemas, preserves the old image on backup failure', async () => {
  const runner = operations(['backup']);
  await assert.rejects(promote({previous,candidate:{...candidate,sources:{schema:'pending'}},operations:runner}),/Changed schema/);
  assert.deepEqual(runner.calls,[]);
  await assert.rejects(promote({previous,candidate,operations:runner}),/fixture failure/);
  assert.deepEqual(runner.calls,['pull:new','pull:old','backup']);
});

test('when the candidate cannot start, promotion rolls back to the exact prior image', async () => {
  const runner = operations(['switch:new']);
  await assert.rejects(promote({previous,candidate,operations:runner}),/H47_CANDIDATE_ROLLED_BACK/);
  assert.deepEqual(runner.calls,['pull:new','pull:old','backup','migrate:new','switch:new','switch:old','smoke']);
  await assert.rejects(promote({previous,candidate,operations:operations(['switch:new','switch:old'])}),/H47_ROLLBACK_FAILED/);
});
