import {verifyWorkspaceContract} from '../helpers/workspace-contract'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assessRegistration } from '../../src/server/demo/clinical-assessment'
import {assignSystemRole} from '../../src/server/iam/role-assignment.service'
import {localClinicalLab,requireWorkspaceSession,selectWorkspaceUnit,workspaceUnits,withWorkspaceSession,UnitChoiceRequired} from '../../src/server/demo/clinical-workspace'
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
  const command={kind:'registration',generation:s.generation,operationId:crypto.randomUUID(),data:{...s.state.encounters[0].registration,nivelConsciencia:'ALERT'}}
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

test('R03 scoped commands reject unknown resources, stale agenda updates and actor substitution',async t=>{
  t.after(()=>db.$disconnect())
  await setup()
  for(const role of ['PROFESSIONAL','COMMERCIAL'] as const){
    const principal=await actor(role)
    const {userId}=await requireWorkspaceSession(principal.session.token)
    const initial=await showcaseState(userId)
    const {generation}=initial, patientId=initial.state.patients[0].id
    const uuid=()=>crypto.randomUUID()
    const send=(kind:string,fields:object)=>showcaseState(userId,{kind,generation,operationId:uuid(),...fields})
    await assert.rejects(send('issue',{patientId:uuid()}),/PATIENT_NOT_FOUND/)
    await assert.rejects(send('revoke',{subject:uuid()}),/PATIENT_NOT_FOUND/)
    await assert.rejects(send('archive',{patientId,id:uuid()}),/DOCUMENT_NOT_FOUND/)
    await assert.rejects(send('issue',{patientId,userId}),/INVALID_SYNTHETIC_COMMAND/)
    await assert.rejects(send('soap',{encounterId:uuid(),note:{id:uuid(),recordedAt:'2026-12-08T11:00:00Z',author:'enfermagem',content:{subjective:'Sintético',objective:'',assessment:'',plan:''}}}),/RECORD_NOT_FOUND/)
    const entityId=uuid()
    const data={kind:'agenda',appointmentKind:'consulta',notes:'Consulta sintética',status:'planejado',
      professional:'Profissional da Vitrine',unit:'UBS Sintética',slot:{date:'2026-12-09',time:'09:00'}}
    const write=(expectedVersion:number,patch:object={},operationId=uuid())=>send('chart',{
      patientId,operationId,command:{operationId,entityId,expectedVersion,data:{...data,...patch}}})
    await assert.rejects(send('chart',{patientId,command:{operationId:uuid(),entityId,expectedVersion:0,data}}),/OPERATION_CONFLICT/)
    assert.deepEqual(await showcaseState(userId),initial)
    await write(0)
    const slot={date:'2026-12-10',time:'10:00'}
    await assert.rejects(write(0,{slot}),/VERSION_CONFLICT/)
    await assert.rejects(write(1),/NO_CHANGE/)
    const edited=await write(1,{slot})
    assert.deepEqual(edited.events.map(event=>event.version),[2,1])
    assert.equal(edited.events[0].entityId,entityId)
    assert.equal(edited.events[0].data.kind,'agenda')
    if (edited.events[0].data.kind==='agenda')assert.deepEqual(edited.events[0].data.slot,slot)
    for(const patch of [{unit:'Outra UBS'},{professional:'Outro profissional'},{notes:'Substituição'},{appointmentKind:'exame'}]){
      await assert.rejects(write(2,{slot,...patch}),/APPOINTMENT_CONFLICT/)
    }
    assert.deepEqual(await showcaseState(userId),edited)
    const identity={name:'Gestante Sintética Exemplo',birthDate:'1998-08-14',document:'98000000000',syntheticConsent:true}
    await send('create',{data:identity})
    await assert.rejects(send('create',{data:{...identity,name:'Gestante Sintética Distinta'}}),/IDENTITY_CONFLICT/)
    const again=await send('create',{data:identity})
    assert.equal(again.cards.length,1)
    await assert.rejects(send('create',{data:{...identity,birthDate:'1997-08-14'}}),/IDENTITY_CONFLICT/)
  }
})

test('P01 equivalent observations persist across Prisma and both synthetic stores', async t => {
  await setup()
  t.after(()=>db.$disconnect())
  const {clinicalRegistrationService} = await import('../../src/server/clinical-registration/registration.service')
  const pro = await actor()
  const sales = await actor('COMMERCIAL')
  const measures = {paSistolica:'120',paDiastolica:'80',frequenciaCardiaca:'90',
    frequenciaRespiratoria:'16',temperatura:'37.5',saturacaoO2:'98'}
  const observations={movimentacaoFetal:'reduzida',edema:'nao_avaliado',sangramentoVaginal:'moderado'} as const
  const input = {...pro.identity,payload:{
    ...measures,cpf:'000'+(await import('node:crypto')).randomInt(100000000).toString().padStart(8,'0'),nomeCompleto:'Paciente Sintética P01',dataNascimento:'1995-01-02',
    primeiroAtendimento:true,dum:'',nivelConsciencia:'ALERT',debitoUrinario:'',proteinuria:'',
    alturaUterina:'',bcf:'',...observations,pesoAtual:'',
    queixasPrincipais:'Acompanhamento pré-natal',observacoesProfissional:'',
  }}
  const result = await clinicalRegistrationService.submit(input)
  assert.equal(result.replayed,false)
  const otherUnit = await actor()
  await assert.rejects(clinicalRegistrationService.submit({...otherUnit.identity,payload:input.payload}), {code:'REGISTRATION_PATIENT_REQUIRES_REVIEW'})
  assert.equal((await clinicalRegistrationService.submit(input)).replayed,true)
  const {encounterId} = result.registration
  const stored = await db.vitalSigns.findUniqueOrThrow({where:{encounterId},
    select:{consciousness:true,systolicBp:true,diastolicBp:true,heartRate:true,respiratoryRate:true,temperature:true,oxygenSaturation:true}})
  assert.equal(stored.temperature?.toNumber(),37.5)
  const o=await db.obstetricData.findUniqueOrThrow({where:{encounterId}})
  assert.deepEqual([o.recordVersion,o.source,o.fetalMovement,o.bleeding,o.edema,o.movementDetail,o.bleedingDetail,o.edemaObservation],
    [2,'CLINICAL',null,null,null,'reduzida','moderado','nao_avaliado'])
  for(const subject of [pro,sales]){
    const {userId} = await requireWorkspaceSession(subject.session.token)
    const {state,generation} = await showcaseState(userId)
    const operationId = crypto.randomUUID()
    const command={kind:'registration',generation,operationId,
      data:{...state.encounters[0].registration,...measures,...observations,nivelConsciencia:'ALERT',temperatura:'37,5'}}
    const {workspaceCommit}=await import('../../src/server/demo/workspace-commit')
    await assert.rejects(workspaceCommit.run(async()=>{throw new Error('IAM offline')},()=>showcaseState(userId,command)),/IAM offline/)
    assert.deepEqual((await showcaseState(userId)).state,state)
    await withWorkspaceSession(subject.session.token,session=>showcaseState(session.userId,command),userId)
    const saved = (await showcaseState(userId)).state.encounters.find(e=>e.id===operationId)
    assert.deepEqual(saved?.vitalSigns,{...stored,temperature:stored.temperature?.toNumber()})
    assert.equal(saved?.registration?.temperatura,'37,5')
    for(const [key,value] of Object.entries(observations)) assert.equal(saved?.registration?.[key as keyof typeof observations],value)
    const {Client}=await import('pg')
    const {createHash}=await import('node:crypto')
    assert.ok(localClinicalLab())
    const client=new Client({connectionString:subject===pro?process.env.PAP_R03_CLINICAL_URL:process.env.PAP_H47_DATABASE_URL})
    const scope=createHash('sha256').update(subject===pro?'pap-r03-unit:'+pro.unit.id:'pap-h47-showcase:'+userId).digest('hex')
    await client.connect()
    try{
      await client.query('BEGIN READ ONLY')
      await client.query("SELECT set_config('pap.h47_scope',$1,true),set_config('pap.generation',$2,true)",[scope,generation])
      const {rows}=await client.query(`SELECT o."recordVersion",o.source,o."originalMovement",o."originalBleeding",o."originalEdema",
        o."fetalMovement",o.bleeding,o.edema,o."movementDetail",o."bleedingDetail",o."edemaObservation",
        NOT EXISTS (SELECT FROM jsonb_array_elements(w.state->'encounters') e WHERE e->>'id'=l.external_id) AS unique_visit,
        EXISTS (SELECT FROM jsonb_array_elements(w.state->'patients') p WHERE p->>'patientKey'=v."patientId"
          AND NOT (p ?| array['nome','cpf','dataNascimento'])) AS linked
        FROM h47_showcase.encounter_links l JOIN h47_showcase.encounters v ON v.id=l.id
        JOIN h47_showcase.obstetric_data o ON o."encounterId"=v.id
        JOIN h47_showcase.workspaces w ON w.scope=l.scope WHERE l.external_id=$1`,[operationId])
      assert.deepEqual(rows,[{recordVersion:2,source:'SYNTHETIC',originalMovement:'reduzida',originalBleeding:'moderado',
        originalEdema:'nao_avaliado',fetalMovement:null,bleeding:null,edema:null,movementDetail:'reduzida',
        bleedingDetail:'moderado',edemaObservation:'nao_avaliado',unique_visit:true,linked:true}])
      await client.query("SELECT set_config('pap.h47_scope',$1,true)",[createHash('sha256').update(crypto.randomUUID()).digest('hex')])
      assert.equal((await client.query('SELECT id FROM h47_showcase.encounter_links WHERE external_id=$1',[operationId])).rowCount,0)
      await client.query('ROLLBACK')
    }finally{await client.end()}
    assert.equal(saved?.score,null)
  }
})

test('R32 explicit session scope, stale writes and revoked unit isolation',async t=>{
  await setup()
  t.after(()=>db.$disconnect())
  const first=await actor(), second=await actor(), outsider=await actor(), sales=await actor('COMMERCIAL')
  const token=first.session.token
  const initial=await requireWorkspaceSession(token)
  const state=await showcaseState(initial.userId)
  await db.membership.create({data:{userId:first.user.id,organizationId:second.unit.id,status:'ACTIVE'}})
  await assignSystemRole({userId:first.user.id,roleKey:'PROFESSIONAL',organizationId:second.unit.id})
  await assert.rejects(requireWorkspaceSession(token),UnitChoiceRequired)
  assert.deepEqual((await workspaceUnits(token)).map(u=>u.id).sort(),[first.unit.id,second.unit.id].sort())
  await assert.rejects(selectWorkspaceUnit(token,outsider.unit.id),{status:403})
  await assert.rejects(selectWorkspaceUnit(sales.session.token,second.unit.id),{status:403})
  await selectWorkspaceUnit(token,first.unit.id)
  assert.equal((await requireWorkspaceSession(token)).userId,initial.userId)
  await selectWorkspaceUnit(token,second.unit.id)
  await assert.rejects(withWorkspaceSession(token,async()=>assert.fail('stale upload'),initial.userId),{status:403})
  const now=await requireWorkspaceSession(token)
  assert.equal(now.unit?.id,second.unit.id)
  const peer=await requireWorkspaceSession(second.session.token)
  assert.deepEqual(await showcaseState(now.userId),await showcaseState(peer.userId))
  assert.notEqual((await showcaseState(now.userId)).generation,state.generation)
  await db.membership.updateMany({where:{userId:first.user.id,organizationId:second.unit.id},data:{status:'SUSPENDED'}})
  await assert.rejects(requireWorkspaceSession(token),UnitChoiceRequired)
  await assert.rejects(selectWorkspaceUnit(token,second.unit.id),{status:403})
  await selectWorkspaceUnit(token,first.unit.id)
  assert.deepEqual(await showcaseState((await requireWorkspaceSession(token)).userId),state)
  assert.equal(await db.auditEvent.count({where:{sessionId:first.session.session.id,actorUserId:first.user.id,action:'CLINICAL_UNIT_SELECTED'}}),3)
})

test('P01 profile is private within the same unit and revocation serializes with writes', async t=>{
  await setup()
  t.after(()=>db.$disconnect())
  const a=await actor(),peer=await actor('PROFESSIONAL',a.unit.id)
  const token=a.session.token
  const initial=await withWorkspaceSession(token,s=>showcaseState(s.userId))
  const command={kind:'profile',operationId:crypto.randomUUID(),generation:initial.generation,
    data:{...initial.state.profile,name:'Perfil Sintético'}}
  const saved=await withWorkspaceSession(token,async s=>{
    // A distinct connection attempts the real revocation inside a bounded transaction.
    await assert.rejects(db.$transaction(async tx=>{
      await tx.$executeRaw`SET LOCAL lock_timeout='250ms'`
      await tx.$executeRaw`UPDATE memberships SET status='SUSPENDED' WHERE "userId"=${a.user.id}`
    }), (e:unknown)=>JSON.stringify(e).includes('55P03')||String(e).includes('lock timeout'))
    return showcaseState(s.userId,command)
  })
  assert.equal(saved.state.profile.name,command.data.name)
  assert.deepEqual(await withWorkspaceSession(token,s=>showcaseState(s.userId)),saved)
  const readPeer=()=>withWorkspaceSession(peer.session.token,s=>showcaseState(s.userId))
  const before=await readPeer()
  assert.equal(before.generation,saved.generation)
  assert.deepEqual(before.state.profile,initial.state.profile)
  assert.equal((await db.membership.updateMany({where:{userId:a.user.id},data:{status:'SUSPENDED'}})).count,1)
  let invoked=false
  await assert.rejects(withWorkspaceSession(token,s=>{
    invoked=true
    return showcaseState(s.userId,{...command,operationId:crypto.randomUUID()})
  }),{status:403})
  assert.equal(invoked,false)
  assert.deepEqual(await readPeer(),before)
})

test('P01 SOAP appends to a historical visit without rewriting the original snapshot',async t=>{
  await setup()
  t.after(()=>db.$disconnect())
  assert.ok(localClinicalLab())
  const seed=await actor('COMMERCIAL'), owner=await actor('COMMERCIAL')
  const {state}=await showcaseState(seed.user.id)
  const visit=state.encounters[0]
  visit.id=crypto.randomUUID()
  const generation=crypto.randomUUID()
  const {createHash}=await import('node:crypto')
  const scope=createHash('sha256').update('pap-h47-showcase:'+owner.user.id).digest('hex')
  const {Client}=await import('pg')
  const client=new Client({connectionString:process.env.PAP_H47_DATABASE_URL})
  await client.connect()
  try{
    await client.query("SELECT set_config('pap.h47_scope',$1,false),set_config('pap.generation',$2,false)",[scope,generation])
    await client.query('INSERT INTO h47_showcase.workspaces(scope,generation,state) VALUES ($1,$2,$3)',[scope,generation,state])
    const operationId=crypto.randomUUID()
    const command={kind:'soap',generation,operationId,encounterId:visit.id,note:{id:operationId,
      author:'enfermagem',recordedAt:new Date().toISOString(),content:{subjective:'Nota sintética',objective:'',assessment:'',plan:''}}}
    const after=await withWorkspaceSession(owner.session.token,s=>showcaseState(s.userId,command))
    assert.equal(after.state.encounters[0].registration?.soapNotes?.at(-1)?.id,operationId)
    assert.deepEqual(await showcaseState(owner.user.id,command),after)
    assert.deepEqual((await client.query('SELECT state FROM h47_showcase.workspaces WHERE scope=$1',[scope])).rows[0].state,state)
    assert.equal((await client.query('SELECT id FROM h47_showcase.encounter_notes WHERE historical_id=$1',[visit.id])).rowCount,1)
  }finally{await client.end()}
})
