import {selectSyntheticGeneration} from '../registration-scope'
import {readChart,writeChart,readProfile,writeProfile} from './workspace-longitudinal'
import {createWorkspacePatient,hydratePatients,patientProjection} from './workspace-records'
import {workspaceCommit} from './workspace-commit'
import {appendWorkspaceNote,saveWorkspaceRegistration,readWorkspaceRecords,workspacePayload} from './workspace-records'
import {localClinicalLab} from './clinical-workspace'
import {assessRegistration} from './clinical-assessment'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Pool } from 'pg'
import { PrismaClient, type Prisma } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { z } from 'zod'
import { initialDemo, saveDemo, type DemoState } from '@/features/vitrine-premium/lib/demo/data'
import { normalizeIdentifier } from '@/features/vitrine-premium/lib/demo/validation'
import { editDemoProfile } from '@/features/vitrine-premium/lib/demo/profile'
import { chartCommand, chartData, chartRegistration } from '@/features/vitrine-premium/lib/longitudinal'
import { addSyntheticIdentity } from '@/features/vitrine-premium/lib/pap-id'
import type { StoredCard } from './showcase-card-model'
import { appendShowcaseChart, ShowcaseStateError } from './showcase-chart'
export { ShowcaseStateError } from './showcase-chart'
import { issueShowcaseCard, publicShowcaseCards, showcaseIdentity } from './showcase-cards'
import { inspectShowcasePdf, listShowcaseDocuments, storeShowcaseDocument } from './showcase-documents'
import { reviewPatientInput } from '@/features/vitrine-premium/lib/review-registry'
import type { ShowcaseSnapshot } from '@/features/vitrine-premium/lib/demo/persistence'

const identityFields = z.strictObject({
  cpf: z.string().max(20), nomeCompleto: z.string().trim().max(80), dataNascimento: z.iso.date(),
})
const soapNote = chartRegistration.shape.soapNotes.unwrap().element
const identity = { generation: z.uuid(), operationId: z.uuid() }
const request = z.discriminatedUnion('kind', [
  z.strictObject({ ...identity, kind: z.literal('registration'), data: z.object({
    ...identityFields.shape, ...chartRegistration.shape,
  }).strict() }),
  z.strictObject({ ...identity, kind: z.literal('soap'), encounterId: z.uuid(), note: soapNote }),
  z.strictObject({ ...identity, kind: z.literal('reset') }),
  z.strictObject({ ...identity, kind:z.literal('profile'),data:z.strictObject({
    name:z.string().trim().min(1).max(100),email:z.string().max(100),phone:z.string().max(100),
    profession:z.string().max(100),professionalRegistration:z.string().max(100),initials:z.string().max(100),
    municipality:z.string().max(100),uf:z.string().max(2),unit:z.string().max(160),
  }) }),
  z.strictObject({ ...identity, kind: z.literal('create'), data: reviewPatientInput }),
  z.strictObject({ ...identity, kind: z.literal('issue'), patientId: z.string().max(80) }),
  z.strictObject({ ...identity, kind: z.literal('revoke'), subject: z.uuid() }),
  z.strictObject({ ...identity, kind: z.literal('chart'), patientId: z.string().max(80), command: chartCommand }),
  z.strictObject({ ...identity, kind: z.literal('archive'), patientId: z.string().max(80), id: z.uuid() }),
])
const fixtureReference = '2026-12-08'
const connections = new Map<boolean,{client:PrismaClient,driver:Pool}>()

export function showcasePersistenceEnabled(env: Record<string, string | undefined> = process.env) {
  if (env.PAP_R03_LAB) return localClinicalLab(env as NodeJS.ProcessEnv)
  return env.PAP_ADMIN_BETA_ONLY === '1' && env.PAP_BETA_COMMERCIAL_ENABLED === '1' &&
    env.PAP_H47_SYNTHETIC_ENABLED === '1'
}

function pool(clinical: boolean) {
  if (clinical && !localClinicalLab()) throw new ShowcaseStateError(403, "ACCESS_DENIED")
  const connection = connections.get(clinical)
  if (connection) return connection
  const file = process.env.PAP_H47_DATABASE_URL_FILE
  const value = clinical ? process.env.PAP_R03_CLINICAL_URL : file ? readFileSync(file, 'utf8').trim() : process.env.PAP_H47_DATABASE_URL
  let url: URL
  try { url = new URL(value ?? '') } catch { throw new ShowcaseStateError(503, 'SYNTHETIC_STORE_UNAVAILABLE') }
  if (!['postgresql:', 'postgres:'].includes(url.protocol) || url.username !== 'pap_h47_runtime' ||
      url.pathname !== '/pap_h47_showcase' || !url.hostname || !url.password || url.hash ||
      [...url.searchParams.keys()].some(key => key !== 'sslmode')) {
    throw new ShowcaseStateError(503, 'SYNTHETIC_STORE_UNAVAILABLE')
  }
  const created = new Pool({ connectionString: value, max: 8, connectionTimeoutMillis: 3000, statement_timeout: 5000 })
  created.on('error', () => { /* requests fail closed and the pool replaces idle connections */ })
  const client = new PrismaClient({adapter:new PrismaPg(created,{schema:'h47_showcase'})})
  const store={client,driver:created}
  connections.set(clinical,store)
  return store
}

function fixture(): DemoState {
  const state = initialDemo(fixtureReference)
  for (const visit of state.encounters) {
    if (!visit.registration) continue
    visit.assessment = assessRegistration(visit.registration)
    visit.classificacao = visit.assessment.classification
  }
  return { ...state, profile: editDemoProfile(state.profile, { name: 'Ana Paula Ferreira' }) }
}

type Workspace = Pick<ShowcaseSnapshot, 'generation' | 'revision' | 'state' | 'events'> & {
  operations: Record<string, string>
  cards: StoredCard[]
  documents: ShowcaseSnapshot['documents']
}
const reply = ({ generation, revision, state, cards, events, documents }: Workspace): ShowcaseSnapshot => ({
  generation, revision, state, events, documents, ...publicShowcaseCards(state, generation, cards),
})
const checksum = (value: string) => createHash('sha256').update(value).digest('hex')

export async function showcaseState(userId: string, input?: unknown): Promise<ShowcaseSnapshot> {
  return reply(await workspace(userId, input))
}

export async function loadShowcaseCard(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null
  const row = await workspace(userId)
  const now = Date.now()
  const card = row.cards.find(item => item.id === id && !item.revokedAt && Date.parse(item.expiresAt) > now)
  if (!card) return null
  const ledger = publicShowcaseCards(row.state, row.generation, row.cards).ledgers
    .find(item => 'patientId' in item.patient && item.patient.patientId === card.patientId)
  return ledger ? { card, ledger } : null
}

export async function uploadShowcaseDocument(userId: string, input: unknown, data: Buffer) {
  const file = await inspectShowcasePdf(input, data)
  return reply(await workspace(userId, undefined, async (client, scope, row) => {
    if (file.generation !== row.generation) throw new ShowcaseStateError(409, 'SYNTHETIC_GENERATION_CHANGED')
    if (!row.state.patients.some(patient => patient.id === file.patientId)) throw new ShowcaseStateError(404, 'SYNTHETIC_PATIENT_NOT_FOUND')
    if (await storeShowcaseDocument(client, scope, file)) {
      const [revision] = await client.$queryRaw<{revision:number}[]>`UPDATE h47_showcase.workspaces SET revision=revision+1
        WHERE scope=${scope} RETURNING revision`
      row.revision = revision.revision
    }
  }))
}

export async function loadShowcaseDocument(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null
  let data: Buffer | null = null
  await workspace(userId, undefined, async (client, scope, row) => {
    const [document] = await client.$queryRaw<{data:Uint8Array;sha256:string}[]>`SELECT data,sha256 FROM h47_showcase.documents
      WHERE scope=${scope} AND generation=${row.generation}::uuid AND id=${id}::uuid AND NOT archived`
    if (document && createHash('sha256').update(document.data).digest('hex') === document.sha256) data = Buffer.from(document.data)
  })
  return data
}

async function workspace(userId: string, input?: unknown,
  resource?: (client: Prisma.TransactionClient, scope: string, row: Workspace) => Promise<void>): Promise<Workspace> {
  const command = input === undefined ? undefined : request.safeParse(input)
  if (command && !command.success) throw new ShowcaseStateError(400, 'INVALID_SYNTHETIC_COMMAND')
  const change = command?.data
  // Only requireWorkspaceSession can construct the clinical subject.
  const clinical = userId.startsWith('clinical:')
  const parts = userId.split(':')
  if (clinical && (parts.length !== 3 || !parts[1] || !parts[2] || change?.kind === 'reset')) {
    throw new ShowcaseStateError(403, 'ACCESS_DENIED')
  }
  const actorHash = checksum('pap-r03-actor:' + userId)
  const scope = clinical ? checksum('pap-r03-unit:' + parts[1]) : checksum('pap-h47-showcase:' + userId)
  const store=pool(clinical)
  return store.client.$transaction(async client=>{
    const [contract] = await client.$queryRaw<{version:number;database:string;role:string}[]>
      `SELECT version, current_database()::text AS database, current_user::text AS role FROM h47_showcase.contract`
    if (contract?.version !== 1 || contract.database !== 'pap_h47_showcase' || contract.role !== 'pap_h47_runtime') {
      throw new ShowcaseStateError(503, 'SYNTHETIC_STORE_UNAVAILABLE')
    }
    await client.$queryRaw`SELECT set_config('pap.h47_scope', ${scope}, true),set_config('pap.r03_actor', ${actorHash}, true)`
    if (localClinicalLab()) {
      const audit = await client.$queryRaw<unknown[]>`SELECT 1 FROM pg_trigger WHERE tgrelid='h47_showcase.workspaces'::regclass
        AND tgname='log_revision' AND tgenabled IN ('O','A') AND NOT tgisinternal`
      if (!audit.length) throw new ShowcaseStateError(503, 'SYNTHETIC_STORE_UNAVAILABLE')
    }
    await client.$executeRaw`INSERT INTO h47_showcase.workspaces(scope, generation, state)
      VALUES (${scope}, ${randomUUID()}::uuid, ${JSON.stringify(fixture())}::jsonb) ON CONFLICT (scope) DO NOTHING`
    const [row] = await client.$queryRaw<Workspace[]>`SELECT generation,revision,state,operations,cards,events
      FROM h47_showcase.workspaces WHERE scope=${scope} FOR UPDATE`
    await selectSyntheticGeneration(client,scope,row.generation)
    const baseProfile=row.state.profile
    const history=row.events
    row.state.profile=await readProfile(client)??baseProfile
    row.events=[...await readChart(client),...history]
    const refs=await hydratePatients(client,scope,row.state.patients)
    const historicalVisits=structuredClone(row.state.encounters)
    const relational=await readWorkspaceRecords(client,scope,row.state.encounters)
    if (change) {
      const fingerprint = checksum((clinical ? actorHash : '') + JSON.stringify(change))
      const prior = row.operations[change.operationId]
      if (prior && prior !== fingerprint) throw new ShowcaseStateError(409, 'SYNTHETIC_OPERATION_CONFLICT')
      if (!prior) {
        if (row.generation !== change.generation) throw new ShowcaseStateError(409, 'SYNTHETIC_GENERATION_CHANGED')
        let changedPatient:string|undefined
        if (change.kind === 'reset') {
          refs.clear()
          relational.clear()
          row.state = fixture()
          row.generation = randomUUID()
          row.operations = {}
          row.cards = []
          row.events = []
        } else {
          if (Object.keys(row.operations).length >= 250) throw new ShowcaseStateError(409, 'SYNTHETIC_WORKSPACE_LIMIT')
          if(change.kind==='profile'){
            row.state.profile=editDemoProfile(baseProfile,change.data)
            await writeProfile(client,row.state.profile,row.revision+1)
          }else if (change.kind === 'registration') {
            // Persist only a verified fixture identity or an explicitly fictitious identifier.
            const { cpf, nomeCompleto, dataNascimento } = change.data
            const existing = row.state.patients.find(patient => normalizeIdentifier(patient.cpf) === normalizeIdentifier(cpf))
            const known = existing?.nome === nomeCompleto && existing.dataNascimento === dataNascimento
            const synthetic = reviewPatientInput.safeParse({
              name: nomeCompleto, birthDate: dataNascimento, document: normalizeIdentifier(cpf), syntheticConsent: true,
            })
            if (!known && (!synthetic.success || existing)) throw new ShowcaseStateError(400, 'SYNTHETIC_IDENTITY_REQUIRED')
            if (change.data.soapNotes?.length) throw new ShowcaseStateError(400, 'UNEXPECTED_SOAP_NOTES')
            let payload:ReturnType<typeof workspacePayload>
            try {
              payload=workspacePayload(change.data)
              row.state = saveDemo(row.state, change.data, {
                assessment: assessRegistration(change.data), at: new Date().toISOString(), agendaIdentity: randomUUID(), encounterId: change.operationId,
              })
              const saved = row.state.encounters.at(-1)
              if (!saved || saved.id !== change.operationId) throw new Error('ENCOUNTER_ID_MISMATCH')
            } catch { throw new ShowcaseStateError(400, 'INVALID_SYNTHETIC_REGISTRATION') }
            const visit=row.state.encounters.at(-1)!
            const record=await saveWorkspaceRegistration(client,scope,visit,row.revision+1,payload)
            relational.set(visit.id,record.encounterId)
            changedPatient=visit.paciente.id
            refs.set(visit.paciente.id,record.patientId)
          } else if (change.kind === 'create') {
            const patient = row.state.patients.find(item => normalizeIdentifier(item.cpf) === change.data.document)
            if (patient && (patient.nome !== change.data.name || patient.dataNascimento !== change.data.birthDate)) {
              throw new ShowcaseStateError(409, 'SYNTHETIC_IDENTITY_CONFLICT')
            }
            const patientId = patient?.id ?? 'demo-patient-' + row.state.next
            changedPatient=patientId
            refs.set(patientId,await createWorkspacePatient(client,scope,change.data))
            if (!patient) row.state = addSyntheticIdentity(row.state, showcaseIdentity({
              id: patientId, nome: change.data.name, dataNascimento: change.data.birthDate, cpf: change.data.document,
            }, row.generation))
            if (!row.cards.some(card => card.patientId === patientId && !card.revokedAt && Date.parse(card.expiresAt) > Date.now())) {
              if (row.cards.filter(card => card.patientId === patientId).length >= 50) throw new ShowcaseStateError(409, 'SYNTHETIC_CARD_LIMIT')
              issueShowcaseCard(row.cards, patientId, change.operationId)
            }
          } else if (change.kind === 'issue') {
            if (!row.state.patients.some(item => item.id === change.patientId)) throw new ShowcaseStateError(404, 'SYNTHETIC_PATIENT_NOT_FOUND')
            if (row.cards.filter(card => card.patientId === change.patientId).length >= 50) throw new ShowcaseStateError(409, 'SYNTHETIC_CARD_LIMIT')
            issueShowcaseCard(row.cards, change.patientId, change.operationId)
          } else if (change.kind === 'revoke') {
            const patient = row.state.patients.find(item => showcaseIdentity(item, row.generation).subject === change.subject)
            if (!patient) throw new ShowcaseStateError(404, 'SYNTHETIC_PATIENT_NOT_FOUND')
            for (const card of row.cards) if (card.patientId === patient.id && !card.revokedAt) card.revokedAt = new Date().toISOString()
          } else if (change.kind === 'archive') {
            const result = await client.$executeRaw`UPDATE h47_showcase.documents SET archived=true
              WHERE scope=${scope} AND generation=${row.generation}::uuid AND patient_id=${change.patientId} AND id=${change.id}::uuid`
            if (!result) throw new ShowcaseStateError(404, 'SYNTHETIC_DOCUMENT_NOT_FOUND')
          } else if (change.kind === 'chart') {
            if (change.command.operationId !== change.operationId) throw new ShowcaseStateError(400, 'SYNTHETIC_OPERATION_CONFLICT')
            row.events = appendShowcaseChart(row.events, row.state, change.patientId, change.command,
              await listShowcaseDocuments(client, scope, row.generation))
            await writeChart(client,row.events[0],row.revision+1)
          } else {
            const encounter = row.state.encounters.find(item => item.id === change.encounterId)
            if (!encounter?.registration || change.operationId !== change.note.id) {
              throw new ShowcaseStateError(404, 'SYNTHETIC_RECORD_NOT_FOUND')
            }
            const note = { ...change.note, recordedAt: new Date().toISOString() }
            const validated = chartData.safeParse({ kind: 'soap', encounterId: encounter.id, author: note.author, content: note.content })
            if (!validated.success) throw new ShowcaseStateError(400, 'INVALID_SYNTHETIC_SOAP')
            const key=relational.get(encounter.id)
            await appendWorkspaceNote(client,key??encounter.id,row.revision+1,note,!key)
            encounter.registration.soapNotes = [...encounter.registration.soapNotes ?? [], note]
          }
        }
        row.operations[change.operationId] = fingerprint
        row.revision++
        const persisted={...row.state,profile:change.kind==='reset'?row.state.profile:baseProfile,patients:await patientProjection(client,row.state.patients,refs,row.revision,changedPatient),encounters:change.kind==='reset'?row.state.encounters:historicalVisits}
        const [stored] = await client.$queryRaw<Workspace[]>`UPDATE h47_showcase.workspaces
          SET generation=${row.generation}::uuid,revision=${row.revision}::int,state=${JSON.stringify(persisted)}::jsonb,
          operations=${JSON.stringify(row.operations)}::jsonb,cards=${JSON.stringify(row.cards)}::jsonb,
          events=${JSON.stringify(change.kind==='reset'?[]:history)}::jsonb WHERE scope=${scope} RETURNING generation,revision,state,operations,cards,events`
        if(!stored) throw new ShowcaseStateError(409,'SYNTHETIC_WORKSPACE_CONFLICT')
        Object.assign(row,stored)
        if(change.kind!=='reset'){
          row.state.profile=await readProfile(client)??baseProfile
          row.events=[...await readChart(client),...history]
        }
        await hydratePatients(client,scope,row.state.patients)
        if(change.kind!=='reset') await readWorkspaceRecords(client,scope,row.state.encounters)
      }
    }
    if (resource) await resource(client, scope, row)
    row.documents = await listShowcaseDocuments(client,scope,row.generation)
    await workspaceCommit.getStore()?.()
    return row
  },{maxWait:3000,timeout:10000}).catch(async error=>{
    // Prisma wraps multiple network failures in P1001. Preserve the pg
    // transport error when still offline, without ever retrying a mutation.
    if(error?.code==='P1001') (await store.driver.connect()).release()
    throw error
  })
}
