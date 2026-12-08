import { createHash, randomBytes } from 'node:crypto'
import { v5Uuid, syntheticCardView, type StoredCard } from './showcase-card-model'
import { DEMO_CARD_PREFIX, demoLedgerSchema, syntheticIdentitySchema, type DemoLedger } from '@/features/vitrine-premium/lib/pap-id'
import type { DemoState } from '@/features/vitrine-premium/lib/demo/data'
import type { Patient } from '@/features/vitrine-premium/types/paciente'

export function showcaseIdentity(patient: Pick<Patient, 'id' | 'nome' | 'dataNascimento' | 'cpf'>, generation: string) {
  const subject = v5Uuid(generation, patient.id)
  return syntheticIdentitySchema.parse({
    ...(patient.id.startsWith('demo-patient-') && { kind: 'PAP_ID_SHOWCASE_PERSON_V1' }),
    subject, patientId: patient.id, name: patient.nome, birthDate: patient.dataNascimento,
    document: patient.cpf.replace(/\D/g, ''), rg: { number: 'DEMO-' + subject.slice(0, 6).toUpperCase(), uf: 'PA', issuer: 'DEMO' },
  })
}

export function issueShowcaseCard(cards: StoredCard[], patientId: string, operationId: string, now = Date.now()) {
  const at = new Date(now).toISOString()
  for (const card of cards) if (card.patientId === patientId && !card.revokedAt) card.revokedAt = at
  cards.unshift({
    patientId, id: operationId, token: DEMO_CARD_PREFIX + randomBytes(32).toString('base64url'),
    issuedAt: at, expiresAt: new Date(now + 86400000).toISOString(), revokedAt: null,
  })
}

export function publicShowcaseCards(state: DemoState, generation: string, records: StoredCard[]) {
  const patients = new Map(state.patients.map(patient => [patient.id, showcaseIdentity(patient, generation)]))
  const ledgers = new Map<string, DemoLedger>()
  for (const card of records) {
    const patient = patients.get(card.patientId)
    if (!patient) throw Error('INCONSISTENT_SYNTHETIC_CARD')
    const ledger = ledgers.get(card.patientId) ?? { kind: 'PAP_ID_DEMO_V1', revision: 1, patient, cards: [] }
    ledger.cards.push({
      hash: createHash('sha256').update(card.token).digest('hex'),
      expiresAt: card.expiresAt, revoked: !!card.revokedAt,
    })
    ledger.revision = ledger.cards.length
    ledgers.set(card.patientId, ledger)
  }
  return { people: [...patients.values()], ledgers: [...ledgers.values()].map(ledger => demoLedgerSchema.parse(ledger)), cards: records.map(syntheticCardView) }
}
