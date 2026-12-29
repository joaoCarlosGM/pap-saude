import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse} from 'yaml'
const read=path=>readFileSync(path,'utf8')
test('V14 every disposable synthetic provisioner installs owner audit before clinical records',()=>{
  for(const path of ['scripts/stability/lab-database.mjs','scripts/stability/wsl.mjs','scripts/stability/restore.sh',
    'tests/beta1/run-isolated.mjs','tests/h47/showcase-state.integration.test.ts']){
    const sql=read(path).match(/(?:synthetic-schema|00[234]-[a-z-]+)\.sql/g)
    assert.deepEqual(sql,['synthetic-schema.sql','002-workspace-audit.sql','003-clinical.sql','004-longitudinal.sql'],path)
  }
})
test('V16 restore rechecks privileges and schema before restart',()=>{
 const s=read('tests/beta1/run-isolated.mjs')
 let last=-1
 for(const key of ['baseline35-migrate','baseline35-fixture','upgrade\x27+targetCount','replay','drift','pg_dump','pg_restore',
  "runtimeAcl('pap_beta1_restore_test')","restored-drift","restored-continuity","restart-original-continuity","restart-restore-continuity"]){
   const next=s.indexOf(key,last+1)
   assert.ok(next>last,key)
   last=next
 }
})
test('V13 V19 mandatory runner preparation and retained parity widths',()=>{
 const job=parse(read('.github/workflows/stability-review.yml')).jobs['isolated-review']
 const commands=job.steps.map(s=>s.run||'')
 for(const [check,use] of [['runner-check.sh','check-lab.sh'],['chromium.executablePath','check-lab.sh']]){
   const i=commands.findIndex(s=>s.includes(check))
   assert.ok(i>=0&&i<commands.findIndex(s=>s.includes(use)))
   assert.ok(!job.steps[i].if&&!job.steps[i]['continue-on-error'])
 }
 assert.match(read('tests/commercial-beta/h47-parity.ts'),/for \(const width of \[375, 390, 768, 1440\]\)/)
})
