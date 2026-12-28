import {requireSyntheticScope} from './registration-scope'
import {requireEncounterOrganizationContext} from './encounters/encounter-organization.service'
import type {CreateEncounterInput} from './encounters/encounter.types'
import {validateEncounterPregnancy} from './encounters/encounter-consistency'
import {normalizeEncounterDate,normalizeChiefComplaint} from './encounters/encounter.validation'
import {hasActivePatientOrganizationLink} from './patients/patient-organization.service'
import type {Prisma} from '@prisma/client'
import {createPatient,findPatientByCpf} from './patients/patient.service'
import {createPregnancy,getActivePregnancyForPatient} from './pregnancies/pregnancy.service'
import type {NormalizedRegistrationPayload} from './clinical-registration/registration.validation'
import {AccessDeniedError} from './iam/authorization.errors'

// The caller owns the transaction and must establish its scope before invoking the repository.
export async function registrationPatient(tx:Prisma.TransactionClient, data:NormalizedRegistrationPayload['patient'],
  organizationId:string, inactiveLink:()=>Error, attach:(id:string)=>Promise<void>) {
  const existing=data.cpf ? await findPatientByCpf(data.cpf,tx) : null
  if(existing){
    if(!await hasActivePatientOrganizationLink(existing.id,organizationId,tx))throw inactiveLink()
    if(!existing.isActive) throw new AccessDeniedError()
    return existing
  }
  const patient=await createPatient(data,tx)
  await attach(patient.id)
  return patient
}

export async function registrationPregnancy(tx:Prisma.TransactionClient,patientId:string,data:NormalizedRegistrationPayload['pregnancy']){
  const current=await getActivePregnancyForPatient(patientId,tx)
  if(current || (!data.firstPrenatal && !data.lastMenstrualDate))return current
  return createPregnancy({patientId,lastMenstrualDate:data.lastMenstrualDate,firstPrenatalAt:data.firstPrenatal?new Date():null},tx)
}

export function registrationRepository(tx:Prisma.TransactionClient){
  return {
    async encounter(input:CreateEncounterInput,mode:'draft'|'syntheticSnapshot'){
      const {organizationId,patientId}=input
      const pregnancyId=input.pregnancyId??null
      const occurredAt=normalizeEncounterDate(input.occurredAt)
      const chiefComplaint=normalizeChiefComplaint(input.chiefComplaint)
      // Snapshot writes are insert-only and only valid on the scoped synthetic connection.
      if(mode==='syntheticSnapshot'){
        requireSyntheticScope(tx,organizationId)
        if(!await hasActivePatientOrganizationLink(patientId,organizationId,tx))throw new AccessDeniedError()
        const patient=await tx.patient.findUnique({where:{id:patientId},select:{isActive:true}})
        if(!patient?.isActive)throw new AccessDeniedError()
      }else if(mode==='draft'){
        await requireEncounterOrganizationContext(patientId,organizationId,tx)
      }else throw new AccessDeniedError()
      await validateEncounterPregnancy(patientId,pregnancyId,occurredAt,tx)
      return tx.encounter.create({data:{patientId,organizationId,pregnancyId,occurredAt,chiefComplaint,
        ...(mode==='draft'?{status:'DRAFT' as const}:
          {status:'COMPLETED' as const,startedAt:occurredAt,completedAt:occurredAt})}})
    },
    vitals:(args:{data:Prisma.VitalSignsUncheckedCreateInput})=>tx.vitalSigns.create(args),
    obstetrics:(args:{data:Prisma.ObstetricDataUncheckedCreateInput})=>tx.obstetricData.create(args),
  }
}
