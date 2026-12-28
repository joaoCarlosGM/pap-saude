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
test('operational methodology and historical migrations unchanged; pin P01 schema and migration',()=>{
  const base='b622ba720e6afc548485d596fdc2b28759ab08a8'
  const observations='33a049d7f4926e0733fd3b6b97bbd1527d20ebe7'
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
  git('diff','--exit-code',base,'--','src/server/meows')
  assert.deepEqual(git('diff','--name-only',base,observations,'--','prisma').split('\n'),[
    'prisma/migrations/20261228010000_r03_observations/migration.sql','prisma/schema.prisma',
  ])
  assert.equal(git('rev-parse',observations+':prisma'),'cb306290b6ae1409730ed5d635cc6695116879ff')
  git('diff','--exit-code',observations,'--','prisma')
  assert.equal(git('ls-files','--others','--exclude-standard','--','prisma','src/server/meows'),'')
})
