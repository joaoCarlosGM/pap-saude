/** Explicit harness for the disposable two-instance R03 environment only.
 * Run in separate processes before, during and after an operator-owned restart. */
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'
import {showcaseState} from '../../src/server/demo/showcase-state'
import {localClinicalLab} from '../../src/server/demo/clinical-workspace'
import {actor,setup} from './fixture'
import {db} from '../../src/server/db/client'
import {requireWorkspaceSession} from '../../src/server/demo/clinical-workspace'
const path='.test-audit/restart-'+process.env.R03_RESTART_ID+'.json'
const hash=(data:unknown)=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
async function main(){
  assert.match(process.env.R03_RESTART_ID??'',/^[a-f0-9]{24}$/)
  assert.ok(localClinicalLab())
  assert.equal(new URL(process.env.PAP_R03_CLINICAL_URL!).port,'25444')
  const mode=process.argv[2]
  if(mode==='before'){
    await setup()
    const records=[]
    for(const role of ['COMMERCIAL','PROFESSIONAL'] as const){
      const account=await actor(role)
      const {userId}=await requireWorkspaceSession(account.session.token)
      const first=await showcaseState(userId)
      const command={kind:'registration',generation:first.generation,operationId:randomUUID(),data:{...first.state.encounters[0].registration,nivelConsciencia:'ALERT'}}
      const saved=await showcaseState(userId,command)
      assert.equal(saved.state.encounters.length,first.state.encounters.length+1)
      assert.equal(saved.state.encounters.at(-1)?.score,null)
      records.push({userId,command,hash:hash(saved)})
    }
    writeFileSync(path,JSON.stringify(records),{mode:0o600,flag:'wx'})
  }else{
    assert.ok(mode==='offline'||mode==='after')
    const rows=JSON.parse(readFileSync(path,'utf8'))
    assert.equal(rows.length,2)
    for(const row of rows){
      if(mode==='offline'){
        await assert.rejects(showcaseState(row.userId,row.command),{code:'ECONNREFUSED'})
      }else{
        assert.equal(hash(await showcaseState(row.userId)),row.hash)
        assert.equal(hash(await showcaseState(row.userId,row.command)),row.hash)
      }
    }
  }
  console.log('PASS',mode,'two synthetic stores')
}
main().catch(()=>{console.error('Restart check failed');process.exitCode=1}).finally(()=>db.$disconnect())
