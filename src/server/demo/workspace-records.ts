import type {DemoState} from '../../features/vitrine-premium/lib/demo/data'
import {normalizePatientBirthDate,normalizePatientCpf,normalizePatientName} from '../patients/patient.validation'
import type {Prisma} from '@prisma/client'
import {FIELDS,validateRegistrationPayload} from '../clinical-registration/registration.validation'
import {registrationPatient,registrationPregnancy,registrationRepository} from '../registration-repository'
import {hasActivePatientOrganizationLink} from '../patients/patient-organization.service'
import type {RegistrationData} from '../../features/vitrine-premium/types/registration'
import type {Atendimento} from '../../features/vitrine-premium/types/atendimento'
import type {SoapNote} from '../../features/vitrine-premium/lib/registration-record'
import {validateMeasures} from '../../features/vitrine-premium/lib/demo/meows'
import {ShowcaseStateError} from './showcase-chart'

type Tx=Prisma.TransactionClient
const protein = new Map([['nao_realizado','NOT_PERFORMED'],['negativa','NEGATIVE'],['tracos','TRACE'],['1+','ONE_PLUS'],['2+','TWO_PLUS'],['3+','THREE_PLUS'],['4+','FOUR_PLUS']])

export function workspacePayload(data:RegistrationData){
  if(data.saturacaoO2.trim() && !/^\d{1,3}$/.test(data.saturacaoO2.trim())) throw new Error('INVALID_MEASURE')
  const core=Object.fromEntries(FIELDS.map(key=>[key,data[key]]))
  for(const key of ['temperatura','alturaUterina','pesoAtual'] as const)core[key]=data[key].replace(',','.')
  core.proteinuria=protein.get(data.proteinuria)??data.proteinuria
  return validateRegistrationPayload(core)
}

async function scopedPatient(tx:Tx,scope:string,data:Parameters<typeof registrationPatient>[1]){
  const patient=await registrationPatient(tx,data,async id=>{
    if(!await hasActivePatientOrganizationLink(id,scope,tx)) throw new ShowcaseStateError(403,'ACCESS_DENIED')
  },async patientId=>{
    await tx.patientOrganization.create({data:{patientId,organizationId:scope,isPrimary:true}})
  })
  if(patient.fullName!==data.fullName||patient.birthDate.getTime()!==data.birthDate.getTime()){
    throw new ShowcaseStateError(409,'SYNTHETIC_IDENTITY_CONFLICT')
  }
  return patient.id
}

export function createWorkspacePatient(tx:Tx,scope:string,input:{name:string;document:string;birthDate:string}){
  return scopedPatient(tx,scope,{fullName:normalizePatientName(input.name),cpf:normalizePatientCpf(input.document),
    birthDate:normalizePatientBirthDate(input.birthDate)})
}

export async function hydratePatients(tx:Tx,scope:string,patients:DemoState['patients']){
  const refs=new Map<string,string>()
  for(const p of patients) if('patientKey' in p && typeof p.patientKey==='string')refs.set(p.id,p.patientKey)
  if(!refs.size)return refs
  const links=await tx.patientOrganization.findMany({where:{organizationId:scope,unlinkedAt:null,patientId:{in:[...refs.values()]}},
    select:{patient:{select:{id:true,fullName:true,cpf:true,birthDate:true,isActive:true}}}})
  const byId=new Map(links.map(link=>[link.patient.id,link.patient]))
  const versions=await tx.$queryRaw<{key:string;data:DemoState['patients'][number]}[]>`
    SELECT DISTINCT ON ("patientKey") "patientKey" AS key,
      jsonb_strip_nulls(to_jsonb(p)-ARRAY['scope','generation','operator_hash','revision','patientKey'])
        || jsonb_build_object('latestScore',p."latestScore",'obstetricHistory',p."obstetricHistory") AS data
    FROM h47_showcase.patient_versions p ORDER BY "patientKey",revision DESC`
  const snapshots=new Map(versions.map(v=>[v.key,v.data]))
  for(const p of patients){
    const key=refs.get(p.id)
    if(!key)continue
    const patient=byId.get(key)
    if(!patient?.isActive||!patient.cpf)throw new ShowcaseStateError(403,'ACCESS_DENIED')
    const version=snapshots.get(key)
    if(version){
      if(version.id!==p.id)throw new ShowcaseStateError(409,'SYNTHETIC_IDENTITY_CONFLICT')
      Object.assign(p,version)
    }else if(!p.pregnancy)throw new ShowcaseStateError(503,'SYNTHETIC_STORE_UNAVAILABLE')
    Reflect.deleteProperty(p,'patientKey')
    Object.assign(p,{nome:patient.fullName,cpf:patient.cpf,dataNascimento:patient.birthDate.toISOString().slice(0,10)})
  }
  return refs
}

export async function patientProjection(tx:Tx,patients:DemoState['patients'],refs:Map<string,string>,revision:number,changed?:string){
  // Only the UI ordering and opaque references belong in the workspace. Keep older
  // snapshots readable until their next write. Append new versions without UPDATE.
  const projected=[]
  const current=new Set((await tx.$queryRaw<{patientKey:string}[]>`SELECT DISTINCT "patientKey" FROM h47_showcase.patient_versions`).map(p=>p.patientKey))
  for(const p of patients){
    const patientKey=refs.get(p.id)
    if(!patientKey){projected.push(p);continue}
    if(current.has(patientKey)&&p.id!==changed){projected.push({id:p.id,patientKey});continue}
    const data={...p,patientKey,revision,nome:undefined,cpf:undefined,dataNascimento:undefined}
    const inserted=await tx.$executeRaw`WITH input AS (SELECT ${JSON.stringify(data)}::jsonb AS body),
      typed AS (SELECT body,jsonb_populate_record(null::h47_showcase.patient_versions,body ||
        jsonb_build_object('scope',current_setting('pap.h47_scope'),'generation',current_setting('pap.generation'),
          'operator_hash',current_setting('pap.r03_actor'))) AS r FROM input)
      INSERT INTO h47_showcase.patient_versions SELECT (r).* FROM typed
      WHERE to_jsonb(r) @> body`
    if(inserted!==1)throw new Error('PATIENT_PROJECTION_MISMATCH')
    projected.push({id:p.id,patientKey})
  }
  return projected
}

export async function saveWorkspaceRegistration(tx:Tx,scope:string,visit:Atendimento,ordinal:number,payload:ReturnType<typeof workspacePayload>){
  const r=visit.registration!
  const evaluation=visit.assessment
  if(!evaluation?.protocolId || !evaluation.serverStatus || evaluation.score!==null) throw new Error('INVALID_DRAFT')
  const patientId=await scopedPatient(tx,scope,payload.patient)
  const pregnancy=await registrationPregnancy(tx,patientId,payload.pregnancy)
  const repo=registrationRepository(tx)
  const occurredAt=new Date(visit.dataHora)
  const encounter=await repo.encounter({data:{
    patientId,organizationId:scope,pregnancyId:pregnancy?.id,
    chiefComplaint:payload.chiefComplaint,occurredAt,startedAt:occurredAt,completedAt:occurredAt,status:'COMPLETED',
  }})
  const encounterId=encounter.id
  await repo.vitals({data:{encounterId,...payload.vitalSigns,recordedAt:occurredAt}})
  await repo.obstetrics({data:{encounterId,...payload.obstetricData,source:'SYNTHETIC',recordedAt:occurredAt}})
  // Preserve original spelling/decimal separators separately from typed measurements.
  // Only display metadata and form extensions have no counterpart in the core contract.
  const extra=Object.fromEntries(Object.entries(r).filter(([key])=>!FIELDS.some(field=>field===key)&&key!=='soapNotes'))
  const extension={...extra,id:encounterId,professional:visit.profissional,age:visit.paciente.idadeGestacional}
  await tx.$executeRaw`INSERT INTO h47_showcase.encounter_links
    (id,external_id,patient_ref,ordinal,observed_at,consultation,raw_systolic,raw_diastolic,raw_hr,raw_rr,
     raw_temperature,raw_o2,raw_urine,raw_protein,raw_height,raw_fhr,raw_weight,raw_dum,first_visit,
     raw_name,raw_cpf,raw_complaint,raw_notes,supplement,protocol_id,protocol_version,policy_status)
    VALUES (${encounterId},${visit.id},${visit.paciente.id},${ordinal}::int,${visit.dataHora},${visit.consultaNumero}::int,
    ${r.paSistolica},${r.paDiastolica},${r.frequenciaCardiaca},${r.frequenciaRespiratoria},
    ${r.temperatura},${r.saturacaoO2},${r.debitoUrinario},${r.proteinuria},${r.alturaUterina},${r.bcf},
    ${r.pesoAtual},${r.dum},${r.primeiroAtendimento},${r.nomeCompleto},${r.cpf},${r.queixasPrincipais},
    ${r.observacoesProfissional},'{}'::jsonb,
    ${evaluation.protocolId},${evaluation.protocolVersion},${evaluation.serverStatus})`
  const inserted=await tx.$executeRaw`WITH input AS (SELECT ${JSON.stringify(extension)}::jsonb AS body),
    typed AS (SELECT body,jsonb_populate_record(null::h47_showcase.encounter_extensions,body ||
      jsonb_build_object('scope',current_setting('pap.h47_scope'),'generation',current_setting('pap.generation'),
        'operator_hash',current_setting('pap.r03_actor'))) AS r FROM input)
    INSERT INTO h47_showcase.encounter_extensions SELECT (r).* FROM typed WHERE to_jsonb(r) @> body`
  if(inserted!==1)throw new Error('EXTENSION_CONTRACT_MISMATCH')
  return {encounterId,patientId}
}

export async function appendWorkspaceNote(tx:Tx,encounter:string,ordinal:number,n:SoapNote,historical=false){
  const c=n.content
  await tx.$executeRaw`INSERT INTO h47_showcase.encounter_notes
    (id,encounter_id,historical_id,ordinal,author,category,at_text,subjective,objective,assessment,plan)
    VALUES (${(historical?crypto.randomUUID():encounter)+':'+n.id},${historical?null:encounter},${historical?encounter:null},${ordinal}::int,${n.author},${n.category??null},${n.recordedAt},
      ${c.subjective},${c.objective},${c.assessment},${c.plan})`
}

type Source={
 id:string;external_id:string;patient_ref:string;observed_at:string;consultation:number
 raw_name:string;raw_cpf:string;raw_complaint:string;raw_notes:string;first_visit:boolean|null
 raw_systolic:string;raw_diastolic:string;raw_hr:string;raw_rr:string;raw_temperature:string;raw_o2:string
 raw_urine:string;raw_protein:string;raw_height:string;raw_fhr:string;raw_weight:string;raw_dum:string
 protocol_id:string|null;protocol_version:string|null;policy_status:'INCOMPLETE'|'POLICY_UNRESOLVED'|null
 hydrated:{extra:Partial<RegistrationData>;professional:Atendimento['profissional'];age:string}
}
export async function readWorkspaceRecords(tx:Tx,scope:string,visits:Atendimento[]){
  const ids=new Map<string,string>()
  const links=await tx.$queryRaw<Source[]>`SELECT l.*,CASE WHEN x.id IS NULL THEN l.supplement ELSE
    jsonb_build_object('professional',x.professional,'age',x.age,'extra',
      jsonb_strip_nulls(to_jsonb(x)-ARRAY['scope','generation','operator_hash','id','professional','age'])) END AS hydrated
    FROM h47_showcase.encounter_links l LEFT JOIN h47_showcase.encounter_extensions x ON x.id=l.id ORDER BY l.ordinal`

  const records=await tx.encounter.findMany({where:{organizationId:scope,id:{in:links.map(l=>l.id)}},
    include:{patient:true,vitalSigns:true,obstetricData:true}})
  const byId=new Map(records.map(e=>[e.id,e]))
  const notes=await tx.$queryRaw<(SoapNote['content']&{id:string;encounter_id:string|null;historical_id:string|null;author:SoapNote['author'];at_text:string;category:string|null})[]>
    `SELECT * FROM h47_showcase.encounter_notes ORDER BY ordinal`
  for(const n of notes){
    if(!n.historical_id)continue
    const r=visits.find(v=>v.id===n.historical_id)?.registration
    if(!r)throw new ShowcaseStateError(503,'CLINICAL_RECORD_UNAVAILABLE')
    r.soapNotes=[...r.soapNotes??[],{id:n.id.split(':')[1],author:n.author,recordedAt:n.at_text,
      ...(n.category===null?{}:{category:n.category}),
      content:{subjective:n.subjective,objective:n.objective,assessment:n.assessment,plan:n.plan}}]
  }
  for(const l of links){
    const e=byId.get(l.id),v=e?.vitalSigns,o=e?.obstetricData
    if(!e||!v||!o||o.source!=='SYNTHETIC'||o.recordVersion!==2||!e.patient.isActive||e.status!=='COMPLETED'){
      throw new ShowcaseStateError(503,'CLINICAL_RECORD_UNAVAILABLE')
    }
    const r:RegistrationData={...l.hydrated.extra,
      nomeCompleto:l.raw_name,cpf:l.raw_cpf,dataNascimento:e.patient.birthDate.toISOString().slice(0,10),
      dum:l.raw_dum,primeiroAtendimento:l.first_visit,paSistolica:l.raw_systolic,paDiastolica:l.raw_diastolic,
      frequenciaCardiaca:l.raw_hr,frequenciaRespiratoria:l.raw_rr,temperatura:l.raw_temperature,saturacaoO2:l.raw_o2,
      nivelConsciencia:v.consciousness,debitoUrinario:l.raw_urine,proteinuria:l.raw_protein,
      alturaUterina:l.raw_height,bcf:l.raw_fhr,pesoAtual:l.raw_weight,movimentacaoFetal:o.originalMovement!,
      edema:o.originalEdema!,sangramentoVaginal:o.originalBleeding!,
      queixasPrincipais:l.raw_complaint,observacoesProfissional:l.raw_notes}
    const soap=notes.filter(n=>n.encounter_id===e.id).map(n=>({
      id:n.id.slice(e.id.length+1),author:n.author,recordedAt:n.at_text,...(n.category===null?{}:{category:n.category}),
      content:{subjective:n.subjective,objective:n.objective,assessment:n.assessment,plan:n.plan}}))
    if(soap.length)r.soapNotes=soap
    // Reconstruct the draft display from stored observations, never run today's engine on history.
    const assessment=validateMeasures(r)
    if(l.protocol_id && l.protocol_version && l.policy_status){
      assessment.protocolId=l.protocol_id
      assessment.protocolVersion=l.protocol_version
      assessment.serverStatus=l.policy_status
      assessment.classification=assessment.status=l.policy_status==='INCOMPLETE'?'INCOMPLETO':'POLICY_UNRESOLVED'
    }
    visits.push({id:l.external_id,dataHora:l.observed_at,consultaNumero:l.consultation,registration:r,
      paciente:{id:l.patient_ref,nome:e.patient.fullName,idadeGestacional:l.hydrated.age},
      profissional:l.hydrated.professional,assessment,assessmentSource:'PAP_MEOWS_DEMO',
      score:assessment.score,classificacao:assessment.classification,
      vitalSigns:{systolicBp:v.systolicBp,diastolicBp:v.diastolicBp,heartRate:v.heartRate,respiratoryRate:v.respiratoryRate,
        temperature:v.temperature?.toNumber()??null,oxygenSaturation:v.oxygenSaturation,consciousness:v.consciousness}})
    ids.set(l.external_id,e.id)
  }
  return ids
}
