import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Client } from 'pg'
import { assertDockerEndpoint } from '../../scripts/local/policy.mjs'
import { cardImage, cardPdf } from '../../src/lib/pap-gest-renderer'
import { resolveDemoCard } from '../../src/features/vitrine-premium/lib/pap-id'
import { loadShowcaseCard, loadShowcaseDocument, showcaseState, uploadShowcaseDocument } from '../../src/server/demo/showcase-state'

const postgres = 'postgres:16-alpine@sha256:721873c34ceb9f8d8fc265984940dc982404c105f19ad51be9fdc5970a6080ea'
const docker = (args: string[], input?: string) =>
  execFileSync('docker', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }).trim()

test('H47 persists and isolates synthetic activity, handles retries and resets atomically', { timeout: 120000 }, async () => {
  assertDockerEndpoint(process.env.DOCKER_HOST || JSON.parse(docker(['context', 'inspect']))[0].Endpoints.docker.Host)
  const owner = randomUUID()
  const runtimePassword = randomBytes(24).toString('hex')
  const container = docker(['run', '-d', '--rm', '--name', 'pap-h47-test-' + owner, '--label', 'pap.h47.owner=' + owner,
    '--tmpfs', '/var/lib/postgresql/data:rw,size=536870912', '-p', '127.0.0.1::5432',
    '-e', 'POSTGRES_USER=pap_h47_owner', '-e', 'POSTGRES_DB=pap_h47_showcase',
    '-e', 'POSTGRES_PASSWORD=' + randomBytes(24).toString('hex'), postgres])
  try {
    const psql = (sql: string) => docker(['exec', '-i', container, 'psql', '-X', '-U', 'pap_h47_owner',
      '-d', 'pap_h47_showcase', '-v', 'ON_ERROR_STOP=1'], sql)
    let ready = false
    for (let i = 0; i < 90 && !ready; i++) {
      try {
        docker(['exec', container, 'pg_isready', '-h', '127.0.0.1', '-d', 'pap_h47_showcase'])
        ready = true
      } catch { await new Promise(resolve => setTimeout(resolve, 500)) }
    }
    assert.ok(ready)
    psql("CREATE ROLE pap_h47_runtime LOGIN PASSWORD '" + runtimePassword + "';")
    psql(readFileSync('deploy/h47/synthetic-schema.sql', 'utf8'))
    const port = JSON.parse(docker(['inspect', '--format', '{{json .NetworkSettings.Ports}}', container]))['5432/tcp'][0].HostPort
    process.env.PAP_H47_DATABASE_URL = 'postgresql://pap_h47_runtime:' + runtimePassword + '@127.0.0.1:' + port + '/pap_h47_showcase'

    const alice = randomUUID(), bob = randomUUID()
    const initial = await showcaseState(alice)
    const other = await showcaseState(bob)
    assert.deepEqual(initial.state, other.state)
    assert.notEqual(initial.generation, other.generation)
    const { registration } = initial.state.encounters[0]
    assert.ok(registration)
    const change = { kind: 'registration', generation: initial.generation, operationId: randomUUID(), data: registration }
    const [first, retry] = await Promise.all([showcaseState(alice, change), showcaseState(alice, change)])
    assert.deepEqual(first, retry)
    assert.equal(first.state.encounters.length, initial.state.encounters.length + 1)
    assert.deepEqual(await showcaseState(alice), first)
    assert.deepEqual(await showcaseState(bob), other)
    await assert.rejects(showcaseState(bob, change), /SYNTHETIC_GENERATION_CHANGED/)
    await assert.rejects(showcaseState(alice, { ...change, data: { ...registration, nomeCompleto: 'Pessoa Real' } }), /SYNTHETIC_OPERATION_CONFLICT/)
    await assert.rejects(showcaseState(alice, { ...change, operationId: randomUUID(), data: { ...registration, nomeCompleto: 'Pessoa Real' } }), /SYNTHETIC_IDENTITY_REQUIRED/)
    const noteId = randomUUID()
    const withNote = await showcaseState(alice, { kind: 'soap', generation: first.generation, operationId: noteId,
      encounterId: change.operationId, note: { id: noteId, recordedAt: '2026-12-08T11:00:00Z', author: 'enfermagem',
        content: { subjective: 'Caso sintético', objective: '', assessment: '', plan: '' } } })
    assert.equal(withNote.state.encounters.at(-1)?.registration?.soapNotes?.[0]?.id, noteId)
    const cardId = randomUUID()
    const issue = { kind: 'issue', generation: first.generation, operationId: cardId, patientId: initial.state.patients[0].id }
    const issued = await showcaseState(alice, issue)
    assert.equal(issued.cards[0].id, cardId)
    assert.deepEqual(await showcaseState(alice, issue), issued)
    assert.equal(await loadShowcaseCard(bob, cardId), null)
    const card = await loadShowcaseCard(alice, cardId)
    assert.ok(card)
    assert.doesNotMatch(JSON.stringify(issued), /PAP-ID-DEMO-1\./)
    assert.equal((await resolveDemoCard(card.ledger, card.card.token))?.name, initial.state.patients[0].nome)
    const png = await cardImage(card.ledger, card.card.token)
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    const pdf = await cardPdf(png)
    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
    const document = { generation: first.generation, operationId: randomUUID(), patientId: initial.state.patients[0].id,
      name:'Cartao sintetico.pdf', category:'OUTRO_SINTETICO', syntheticConsent:true }
    const attached = await uploadShowcaseDocument(alice, document, pdf)
    assert.equal(attached.documents[0].pages, 1)
    assert.deepEqual(await uploadShowcaseDocument(alice, document, pdf), attached)
    const original = readFileSync('docs/protocolos/documentos-originais/sepse-obstetrica.pdf')
    await assert.rejects(uploadShowcaseDocument(alice, document, original), /ORIGINAL_DOCUMENT_RESTRICTED/)
    assert.equal(await loadShowcaseDocument(bob, document.operationId), null)
    assert.deepEqual(await loadShowcaseDocument(alice, document.operationId), pdf)
    const replaced = await uploadShowcaseDocument(alice, {...document,operationId:randomUUID(),groupId:document.operationId},pdf)
    assert.equal(replaced.documents[0].version, 2)
    await showcaseState(alice,{kind:'archive',generation:first.generation,operationId:randomUUID(),patientId:document.patientId,id:document.operationId})
    assert.equal(await loadShowcaseDocument(alice,document.operationId),null)
    assert.equal(await resolveDemoCard(card.ledger, card.card.token, Date.parse(card.card.expiresAt)), null)
    const revoked = await showcaseState(alice, {kind: 'revoke', generation: first.generation, operationId: randomUUID(),
      subject: card.ledger.patient.subject})
    assert.equal(await loadShowcaseCard(alice, cardId), null)
    assert.equal(await resolveDemoCard(revoked.ledgers[0], card.card.token), null)
    const created = await showcaseState(alice, {kind: 'create', generation: first.generation, operationId: randomUUID(),
      data: {name:'Gestante Sintética Exemplo', birthDate:'1998-08-14', document:'98000000000', syntheticConsent:true}})
    assert.equal(created.state.patients.length, initial.state.patients.length + 1)
    assert.equal(created.cards.length, 2)
    const agendaId = randomUUID()
    const appointment = {kind:'agenda',appointmentKind:'consulta',notes:'Consulta sintética',status:'planejado',
      professional:'Profissional da Vitrine',unit:'UBS Sintética',slot:{date:'2026-12-09',time:'09:00'}}
    const schedule = {kind:'chart',generation:first.generation,patientId:document.patientId,operationId:agendaId,
      command:{entityId:agendaId,operationId:agendaId,expectedVersion:0,data:appointment}}
    const scheduled = await showcaseState(alice,schedule)
    assert.equal(scheduled.events[0].data.kind,'agenda')
    assert.deepEqual(await showcaseState(alice,schedule),scheduled)
    assert.deepEqual((await showcaseState(bob)).events,[])
    const exported = execFileSync('docker',['exec',container,'pg_dump','-U','pap_h47_owner','-d','pap_h47_showcase','--format=custom'],{
      stdio:['ignore','pipe','pipe'],
    })
    docker(['exec',container,'createdb','-U','pap_h47_owner','pap_h47_showcase_restore'])
    execFileSync('docker',['exec','-i',container,'pg_restore','-U','pap_h47_owner','-d','pap_h47_showcase_restore',
      '--exit-on-error','--single-transaction'],{input:exported,stdio:['pipe','pipe','pipe']})
    const fingerprint = (database:string) => docker(['exec',container,'psql','-X','-U','pap_h47_owner','-d',database,'-Atqc',
      "SELECT md5((SELECT jsonb_agg(to_jsonb(w) ORDER BY scope) FROM h47_showcase.workspaces w)::text || "+
      "(SELECT jsonb_agg(to_jsonb(d) ORDER BY scope,generation,id) FROM h47_showcase.documents d)::text)"])
    assert.match(fingerprint('pap_h47_showcase'),/^[0-9a-f]{32}$/)
    assert.equal(fingerprint('pap_h47_showcase_restore'),fingerprint('pap_h47_showcase'))
    const reset = { kind: 'reset', generation: initial.generation, operationId: randomUUID() }
    const resetState = await showcaseState(alice, reset)
    assert.deepEqual(resetState.state, initial.state)
    assert.deepEqual(await showcaseState(alice, reset), resetState)
    assert.notEqual(resetState.generation, initial.generation)
    await assert.rejects(showcaseState(alice, change), /SYNTHETIC_GENERATION_CHANGED/)

    const runtime = new Client({ connectionString: process.env.PAP_H47_DATABASE_URL })
    try {
      await runtime.connect()
      assert.equal((await runtime.query('SELECT * FROM h47_showcase.workspaces')).rowCount, 0)
      await assert.rejects(runtime.query('TRUNCATE h47_showcase.workspaces'), /permission denied/)
      await assert.rejects(runtime.query('DELETE FROM h47_showcase.workspaces'), /permission denied/)
      await assert.rejects(runtime.query('SELECT * FROM public.patients'), /does not exist/)
    } finally { await runtime.end() }
  } finally {
    const actual = docker(['inspect', '--format', '{{index .Config.Labels "pap.h47.owner"}}', container])
    assert.equal(actual, owner)
    docker(['stop', container])
  }
})
