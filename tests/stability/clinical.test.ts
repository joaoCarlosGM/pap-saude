import {verifyWorkspaceContract} from '../helpers/workspace-contract'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assessRegistration } from '../../src/server/demo/clinical-assessment'
import { localClinicalLab,requireWorkspaceSession } from '../../src/server/demo/clinical-workspace'
import { actor,setup } from './fixture'
import { db } from '../../src/server/db/client'
import { createSession } from '../../src/server/auth/session.service'
import { showcaseState } from '../../src/server/demo/showcase-state'

test('R03 operational policy is shared and never released by the synthetic client',()=>{
  const data={paSistolica:'120',paDiastolica:'80',frequenciaCardiaca:'90',frequenciaRespiratoria:'16',
    temperatura:'37,5',nivelConsciencia:'alerta',oxygenMode:'air' as const}
  for(const temperature of ['35','35.1','37.4','37,5','38.9','39','']){
    const result=assessRegistration({...data,temperatura:temperature})
    assert.equal(result.protocolVersion,'1.0-draft')
    assert.equal(result.serverStatus,temperature?'POLICY_UNRESOLVED':'INCOMPLETE')
    assert.equal(result.score,null)
    assert.equal(result.critical,false)
    assert.ok(result.parameters.every(p=>p.points===null))
  }
  assert.throws(()=>assessRegistration({...data,temperatura:'37.55'}))
  assert.throws(()=>assessRegistration({...data,paDiastolica:'140'}))
})

test('R03 isolated stores, sessions, replay and reset',async t=>{
  t.after(()=>db.$disconnect())
  await setup()
  assert.ok(localClinicalLab())
  assert.ok(!localClinicalLab({...process.env,PAP_R03_CLINICAL_URL:process.env.PAP_H47_DATABASE_URL}))
  assert.ok(!localClinicalLab({...process.env,PAP_EMAIL_EXTERNAL_ENABLED:'1'}))
  const pro=await actor(), commercial=await actor('COMMERCIAL'), admin=await actor('PAP_ADMIN')
  const primary=await createSession({userId:pro.user.id})
  for(const token of [undefined,primary.token,admin.session.token]) await assert.rejects(()=>requireWorkspaceSession(token))
  const a=await requireWorkspaceSession(pro.session.token),b=await requireWorkspaceSession(commercial.session.token)
  assert.equal(a.userId,'clinical:'+pro.unit.id+':'+pro.user.id)
  assert.equal(b.userId,commercial.user.id)
  const s=await showcaseState(a.userId), other=await showcaseState(b.userId)
  assert.deepEqual(s.state,other.state)
  assert.notEqual(s.generation,other.generation)
  const command={kind:'registration',generation:s.generation,operationId:crypto.randomUUID(),data:s.state.encounters[0].registration}
  await assert.rejects(()=>showcaseState(b.userId,command))
  await assert.rejects(()=>showcaseState(a.userId,{...command,data:{...command.data,score:0}}))
  const [first,retry]=await Promise.all([showcaseState(a.userId,command),showcaseState(a.userId,command)])
  assert.deepEqual(first,retry)
  assert.equal(first.state.encounters.length,s.state.encounters.length+1)
  assert.equal(first.state.encounters.at(-1)?.assessment?.serverStatus,'POLICY_UNRESOLVED')
  assert.equal(first.state.encounters.at(-1)?.score,null)
  assert.deepEqual(await showcaseState(b.userId),other)
  const peer=await actor('PROFESSIONAL',pro.unit.id), outsider=await actor()
  const same=await requireWorkspaceSession(peer.session.token)
  const foreign=await requireWorkspaceSession(outsider.session.token)
  assert.deepEqual(await showcaseState(same.userId),first)
  await assert.rejects(()=>showcaseState(same.userId,command))
  assert.notEqual((await showcaseState(foreign.userId)).generation,s.generation)
  await assert.rejects(()=>showcaseState(foreign.userId,command))
  await assert.rejects(()=>showcaseState(a.userId,{kind:'reset',generation:s.generation,operationId:crypto.randomUUID()}))
  const reset=await showcaseState(b.userId,{kind:'reset',generation:other.generation,operationId:crypto.randomUUID()})
  assert.notEqual(reset.generation,other.generation)
  await assert.rejects(()=>showcaseState(b.userId,{...command,generation:other.generation}))
  assert.deepEqual(await showcaseState(a.userId),first)
  await db.membership.updateMany({where:{userId:peer.user.id},data:{status:'SUSPENDED'}})
  await assert.rejects(()=>requireWorkspaceSession(peer.session.token))
})

test('R03 identical persisted chart, cards, attachments and appointment contracts in both contexts',async t=>{
  t.after(()=>db.$disconnect())
  await setup()
  for (const role of ['COMMERCIAL','PROFESSIONAL'] as const) {
    const source=await actor(role), outside=await actor(role)
    const a=await requireWorkspaceSession(source.session.token)
    const b=await requireWorkspaceSession(outside.session.token)
    const {scheduled}=await verifyWorkspaceContract(a.userId,b.userId)
    const reader=role==='PROFESSIONAL'?await requireWorkspaceSession((await actor(role,source.unit.id)).session.token):a
    assert.deepEqual(await showcaseState(reader.userId),scheduled)
    assert.equal((await showcaseState(b.userId)).events.length,0)
  }
})
