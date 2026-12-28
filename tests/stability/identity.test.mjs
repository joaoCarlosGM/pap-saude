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
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const base='b622ba720e6afc548485d596fdc2b28759ab08a8'
const approved='33a049d7f4926e0733fd3b6b97bbd1527d20ebe7'
const addition='prisma/migrations/20261228010000_r03_observations/migration.sql'
const engine='src/server/meows/meows-engine.ts'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()

// Read the same protected paths from HEAD, the index or the working tree.
// An approved change must pin the reviewed tree, not just a filename pattern.
function differences(run,target){
  const changed=(ref,path)=>run('diff','--no-ext-diff','--no-renames','--name-only',...target,ref,'--',path)
  return [changed(base,'src/server/meows'),changed(approved,'prisma')].filter(Boolean)
}

test('integrity: exact authorized migration and schema, historical tree preserved',()=>{
  assert.deepEqual(git('diff','--no-renames','--name-status',base,approved,'--','prisma').split('\n'),[
    'A\t'+addition,'M\tprisma/schema.prisma',
  ])
  assert.equal(git('rev-parse',approved+':prisma'),'cb306290b6ae1409730ed5d635cc6695116879ff')
  assert.deepEqual(differences(git,['--cached']),[])
  assert.deepEqual(differences(git,[]),[])
  assert.equal(git('ls-files','--others','--exclude-standard','--','prisma','src/server/meows'),'')
})

test('integrity: reject historical edits, deletion, engine changes and unapproved additions',()=>{
  const env={...process.env,GIT_INDEX_FILE:join(mkdtempSync(join(tmpdir(),'pap-integrity-')),'index')}
  const isolated=(...args)=>execFileSync('git',args,{encoding:'utf8',env}).trim()
  const historical=git('ls-tree','-r','--name-only',base,'--','prisma/migrations').split('\n').filter(p=>p.endsWith('/migration.sql'))
  assert.equal(historical.length,36)
  // Reuse an unrelated existing blob. No writes to the repository or working files.
  const blob=git('rev-parse',base+':package.json')
  const check=()=>differences(isolated,['--cached'])
  isolated('read-tree',approved)
  assert.deepEqual(check(),[])
  for(const path of [...historical,engine,addition,'prisma/schema.prisma','prisma/migrations/unauthorized/migration.sql']){
    isolated('update-index','--add','--cacheinfo','100644',blob,path)
    assert.deepEqual(check(),[path])
    isolated('update-index','--force-remove','--',path)
    if(historical.includes(path)||path===addition||path===engine)assert.deepEqual(check(),[path])
    isolated('read-tree',approved)
  }
  assert.deepEqual(check(),[])
})
