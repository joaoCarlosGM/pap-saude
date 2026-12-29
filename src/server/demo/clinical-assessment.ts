import { evaluateMeowsDraft } from '../meows/meows-engine'
import { validateMeasures, type DemoMeowsInput } from '../../features/vitrine-premium/lib/demo/meows'
import type { MeowsResult } from '../../features/vitrine-premium/types/meows'

function measure(raw?:string) {
  return raw?.trim() ? Number(raw.trim().replace(',','.')) : null
}

export function assessRegistration(data: DemoMeowsInput): MeowsResult {
  const observed = validateMeasures(data)
  if (observed.errors.length) throw new Error('INVALID_MEASURE')
  // Preserve the original oxygen and consciousness observations in the record.
  // No clinical mapping between the two consciousness vocabularies is approved.
  const result = evaluateMeowsDraft({
    systolicBp:measure(data.paSistolica), diastolicBp:measure(data.paDiastolica),
    heartRate:measure(data.frequenciaCardiaca), respiratoryRate:measure(data.frequenciaRespiratoria),
    temperature:measure(data.temperatura), oxygenSaturation:measure(data.saturacaoO2),
  })
  if (result.totalScore !== null || result.alertLevel !== null || result.clinicallyValidated ||
      result.protocolStatus !== 'DRAFT_UNVALIDATED') throw new Error('POLICY_CHANGE_REQUIRES_REVIEW')
  const status = result.status === 'INCOMPLETE' ? 'INCOMPLETO' : 'POLICY_UNRESOLVED'
  return {...observed,protocolId:result.protocolId,protocolVersion:result.protocolVersion,
    serverStatus:status==='INCOMPLETO'?'INCOMPLETE':'POLICY_UNRESOLVED',status,classification:status}
}
