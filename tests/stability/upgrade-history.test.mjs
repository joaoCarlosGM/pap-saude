import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {verifyUpgradeHistory} from '../../scripts/local/upgrade-history.mjs'

function fromGit(ref){
  return execFileSync('git',['ls-tree','-r','--name-only',ref,'--','prisma/migrations'],{encoding:'utf8'})
    .split('\n').filter(p=>p.endsWith('/migration.sql')).map(path=>({
      name:path.split('/')[2],checksum:createHash('sha256').update(execFileSync('git',['show',ref+':'+path])).digest('hex'),
    }))
}
test('R03 upgrade: exact Git baselines and complete restore only',()=>{
  const baseline=fromGit('c7b1d755'),previous=fromGit('b622ba720e6a'),current=fromGit('33a049d7f492')
  assert.equal(verifyUpgradeHistory(baseline,'before'),35)
  assert.equal(verifyUpgradeHistory(baseline,'copy'),35)
  assert.equal(verifyUpgradeHistory(previous,'copy'),36)
  assert.equal(verifyUpgradeHistory(current,'copy'),37)
  assert.equal(verifyUpgradeHistory([...current].reverse(),'after'),37)
  assert.throws(()=>verifyUpgradeHistory(previous,'after'),/COUNT/)
  assert.throws(()=>verifyUpgradeHistory(current,'before'),/COUNT/)
  assert.throws(()=>verifyUpgradeHistory(current.slice(1),'copy'),/HISTORY/)
  assert.throws(()=>verifyUpgradeHistory([...previous,previous[0]],'after'),/DUPLICATE/)
  assert.throws(()=>verifyUpgradeHistory([...current,current[0]],'after'),/COUNT/)
  for(const row of current){
    const edited=current.map(v=>v===row?{...v,checksum:'0'.repeat(64)}:v)
    assert.throws(()=>verifyUpgradeHistory(edited,'after'),/CHECKSUM/)
  }
})

test('V01–V04 enforce application order independently of the ledger set',async()=>{
  const {verifyOrderedHistory,verifyMigrationFiles,targetCount}=await import('../../scripts/local/upgrade-history.mjs')
  const current=fromGit('33a049d7f492')
  assert.equal(verifyMigrationFiles(),targetCount)
  assert.equal(verifyOrderedHistory(current,'after'),current.length)
  assert.throws(()=>verifyOrderedHistory(current.reverse(),'after'),/ORDER/)
})
