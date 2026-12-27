import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checkCompose,checkRunning} from '../../scripts/stability/identity.mjs'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

test('promotion rejects moving tags, local build and inactive web',()=>{
  const tag='postgres:16-alpine'
  assert.throws(()=>checkCompose({services:{web:{image:tag}}},{images:{web:tag}}))
  assert.throws(()=>checkCompose({services:{web:{build:'.'}}},{images:{}}))
  assert.throws(()=>checkRunning({State:{Running:false}},{},{}))
})
test('staging has no web build, checks both model and running digest',()=>{
  const source=readFileSync('deploy/h47/promote.mjs','utf8')
  assert.match(source,/checkCompose\(JSON.parse/)
  assert.match(source,/checkRunning\(container,image,release\)/)
  assert.match(source,/'--no-build','--pull','never'/)
  assert.doesNotMatch(source,/['"]build['"]|docker build/)
})
test('operational methodology and migrations unchanged from PR 8',()=>{
  execFileSync('git',['diff','--exit-code','b622ba720e6afc548485d596fdc2b28759ab08a8','--','src/server/meows','prisma'])
})
