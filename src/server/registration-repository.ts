import type {Prisma} from '@prisma/client'
import {createPatient,findPatientByCpf} from './patients/patient.service'
import {createPregnancy,getActivePregnancyForPatient} from './pregnancies/pregnancy.service'
import type {NormalizedRegistrationPayload} from './clinical-registration/registration.validation'
import {AccessDeniedError} from './iam/authorization.errors'

// The caller owns the transaction and must establish its scope before invoking the repository.
export async function registrationPatient(tx:Prisma.TransactionClient, data:NormalizedRegistrationPayload['patient'],
  authorizeExisting:(id:string)=>Promise<void>, attach:(id:string)=>Promise<void>) {
  const existing=data.cpf ? await findPatientByCpf(data.cpf,tx) : null
  if(existing){
    await authorizeExisting(existing.id)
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
    encounter:(args:{data:Prisma.EncounterUncheckedCreateInput})=>tx.encounter.create(args),
    vitals:(args:{data:Prisma.VitalSignsUncheckedCreateInput})=>tx.vitalSigns.create(args),
    obstetrics:(args:{data:Prisma.ObstetricDataUncheckedCreateInput})=>tx.obstetricData.create(args),
  }
}
