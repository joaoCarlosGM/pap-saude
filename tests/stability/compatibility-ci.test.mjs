import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parse} from 'yaml'

test('V09/V10 PR8 requires SQL, migration replay, clinical, LMS and offline OCI checks',()=>{
  const read=file=>readFileSync(file,'utf8')
  const workflow=parse(read('.github/workflows/stability-review.yml'))
  const job=workflow.jobs['isolated-review']
  assert.ok(!job['continue-on-error'])
  assert.match(job.if,/github.head_ref == 'docs\/r02-meows-transparencia-review'/)
  for(const cmd of ['node scripts/security/guard-sql-injection.mjs','node tests/premium-unified/seed-isolated.mjs',
    'bash scripts/stability/check-lab.sh clinical','bash scripts/stability/check-lab.sh lms']){
    const step=job.steps.find(s=>s.run===cmd)
    assert.ok(step&&!step.if&&!step['continue-on-error'],cmd)
  }
  const seal=job.steps.find(s=>s.run?.trim()==='bash scripts/stability/seal-review.sh')
  assert.match(seal.if,/pull_request.number == 8/)
  assert.ok(!seal['continue-on-error'])
  assert.match(read('scripts/stability/seal-review.sh'),/^bash scripts\/stability\/import-review.sh "\$out" "\$sha"$/m)
  const lab=read('scripts/stability/check-lab.sh')
  for(const name of ['clinical-registration.integration','registration-access','schema-parity','clinical,','unit-browser',
    'profile-browser','stack-restart','lab-courses'])assert.ok(lab.includes(name),name)
})
