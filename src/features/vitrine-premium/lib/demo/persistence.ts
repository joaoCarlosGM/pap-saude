import type { DemoState } from './data'
import type { RegistrationData } from '../../types/registration'
import type { DemoLedger, SyntheticIdentity } from '../pap-id'
import type { ReviewAttachment, ReviewCard, ReviewPatientInput } from '../review-registry'
import type { ChartCommand, ChartEvent } from '../longitudinal'
import type { SoapNote } from '../registration-record'

export const showcaseStatePath = '/api/showcase-state'

export type ShowcaseSnapshot = {
  generation: string
  revision: number
  state: DemoState
  cards: ReviewCard[]
  events: ChartEvent[]
  documents: ReviewAttachment[]
  ledgers: DemoLedger[]
  people: SyntheticIdentity[]
}

export type ShowcaseChange =
  | { kind: 'profile'; data: import('./profile').DemoProfile; operationId: string }
  | { kind: 'registration'; data: RegistrationData; operationId: string }
  | { kind: 'soap'; encounterId: string; note: SoapNote; operationId: string }
  | { kind: 'reset'; operationId: string }

  | { kind: 'create'; data: ReviewPatientInput; operationId: string }
  | { kind: 'issue'; patientId: string; operationId: string }
  | { kind: 'revoke'; subject: string; operationId: string }
  | { kind: 'chart'; patientId: string; command: ChartCommand; operationId: string }
  | { kind: 'archive'; patientId: string; id: string; operationId: string }
