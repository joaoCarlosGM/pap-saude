import { chartData, chartDelta, latestChartEvents, patchKinds, sameDose, singletons, type ChartCommand, type ChartEvent } from '@/features/vitrine-premium/lib/longitudinal'
import { availableStatuses } from '@/features/vitrine-premium/lib/demo-agenda'
import type { ReviewAttachment } from '@/features/vitrine-premium/lib/review-registry'
import type { DemoState } from '@/features/vitrine-premium/lib/demo/data'
import { normalizeIdentifier } from '@/features/vitrine-premium/lib/demo/validation'

export class ShowcaseStateError extends Error {
  constructor(readonly status: number, code: string) { super(code) }
}

export function appendShowcaseChart(events: ChartEvent[], state: DemoState, patientId: string, command: ChartCommand, documents: ReviewAttachment[]) {
  if (!state.patients.some(patient => patient.id === patientId)) throw new ShowcaseStateError(404, 'SYNTHETIC_PATIENT_NOT_FOUND')
  const latest = latestChartEvents(events)
  const previous = latest.find(event => event.entityId === command.entityId)
  if (previous && (previous.patientId !== patientId || previous.data.kind !== command.data.kind)) {
    throw new ShowcaseStateError(404, 'SYNTHETIC_RECORD_NOT_FOUND')
  }
  if (command.expectedVersion !== (previous?.version ?? 0)) throw new ShowcaseStateError(409, 'SYNTHETIC_VERSION_CONFLICT')
  const owned = latest.filter(event => event.patientId === patientId)
  const data = chartData.parse(patchKinds.includes(command.data.kind) ? { ...previous?.data, ...command.data } : command.data)
  if (data.kind === 'consulta' || data.kind === 'soap') throw new ShowcaseStateError(409, 'USE_SYNTHETIC_REGISTRATION')
  if (!previous && singletons.includes(data.kind) && owned.some(event => event.data.kind === data.kind)) {
    throw new ShowcaseStateError(409, 'SYNTHETIC_VERSION_CONFLICT')
  }
  const { fields, actions } = chartDelta(previous?.data, data, !!command.correction)
  if (previous && !fields.length) throw new ShowcaseStateError(409, 'SYNTHETIC_NO_CHANGE')
  if (previous && !command.reason && (actions.includes('corrected') ||
      (actions.includes('status_changed') && ['medicacao', 'alergia', 'comorbidade'].includes(data.kind)))) {
    throw new ShowcaseStateError(400, 'SYNTHETIC_REASON_REQUIRED')
  }
  if ('documentId' in data && data.documentId && !documents.some(document =>
    document.id === data.documentId && document.patientId === patientId && !document.archived)) {
    throw new ShowcaseStateError(404, 'SYNTHETIC_DOCUMENT_NOT_FOUND')
  }
  if (data.kind === 'resultado' && ((data.status === 'retificado' && !previous) ||
      (data.requestId && !owned.some(event => event.data.kind === 'pedido' && event.entityId === data.requestId)))) {
    throw new ShowcaseStateError(404, 'SYNTHETIC_REQUEST_NOT_FOUND')
  }
  if (data.kind === 'pedido' && data.encounterId &&
      !state.encounters.some(encounter => encounter.id === data.encounterId && encounter.paciente.id === patientId)) {
    throw new ShowcaseStateError(404, 'SYNTHETIC_ENCOUNTER_NOT_FOUND')
  }
  if (data.kind === 'identidade' && data.cpf && (
    state.patients.some(patient => patient.id !== patientId && normalizeIdentifier(patient.cpf) === data.cpf) ||
    latest.some(event => event.patientId !== patientId && event.data.kind === 'identidade' && event.data.cpf === data.cpf)
  )) throw new ShowcaseStateError(409, 'SYNTHETIC_IDENTITY_CONFLICT')
  if (data.kind === 'vacina') {
    const before = previous?.data
    if (before?.kind === 'vacina' && before.status === 'aplicada' && (data.status !== 'aplicada' || data.date !== before.date) &&
        (!command.correction || !command.reason)) throw new ShowcaseStateError(400, 'SYNTHETIC_REASON_REQUIRED')
    if (owned.some(event => event.entityId !== command.entityId && event.data.kind === 'vacina' && sameDose(event.data, data))) {
      throw new ShowcaseStateError(409, 'SYNTHETIC_DOSE_CONFLICT')
    }
  }
  if (data.kind === 'agenda') {
    if (data.vaccineId && !owned.some(event => event.data.kind === 'vacina' && event.entityId === data.vaccineId)) {
      throw new ShowcaseStateError(404, 'SYNTHETIC_DOSE_NOT_FOUND')
    }
    const before = previous?.data.kind === 'agenda' ? previous.data : undefined
    const changedSlot = !!before && (before.slot?.date !== data.slot?.date || before.slot?.time !== data.slot?.time)
    const kind = before?.appointmentKind === 'solicitacao' && changedSlot ? 'exame' : before?.appointmentKind
    const invalid = before ? data.appointmentKind !== kind || data.vaccineId !== before.vaccineId ||
      data.professional !== before.professional || data.unit !== before.unit || data.notes !== before.notes ||
      (changedSlot ? !['planejado', 'confirmado'].includes(before.status) || !data.slot || data.status !== 'planejado'
        : !availableStatuses(before).includes(data.status))
      : data.status !== 'planejado' || (data.appointmentKind === 'solicitacao') === !!data.slot ||
        (data.appointmentKind === 'vacinacao' && !data.vaccineId) || (!!data.vaccineId && owned.some(event =>
          event.data.kind === 'agenda' && event.data.vaccineId === data.vaccineId && ['planejado', 'confirmado'].includes(event.data.status)))
    if (invalid) throw new ShowcaseStateError(409, 'SYNTHETIC_APPOINTMENT_CONFLICT')
  }

  const recordedAt = new Date().toISOString()
  const day = 'date' in data ? data.date : 'start' in data ? data.start : undefined
  const time = 'time' in data ? data.time : undefined
  const event: ChartEvent = {
    id: command.operationId, entityId: command.entityId, patientId, version: command.expectedVersion + 1,
    data, actions, fields, occurredAt: !previous && day ? day + 'T' + (time ?? '00:00') + ':00-03:00' : recordedAt,
    occurrencePrecision: !previous && day && !time ? 'day' : 'time', recordedAt,
    actor: 'Profissional da Vitrine', source: 'source' in data ? data.source : 'registro_vitrine', reason: command.reason,
  }
  return [event, ...events]
}
