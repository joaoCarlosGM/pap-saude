import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cardImage, cardPdf } from '../../src/lib/pap-gest-renderer'
import { resolveDemoCard } from '../../src/features/vitrine-premium/lib/pap-id'
import { loadShowcaseCard, loadShowcaseDocument, showcaseState, uploadShowcaseDocument } from '../../src/server/demo/showcase-state'

export async function verifyWorkspaceContract(alice:string,bob:string){
    const initial = await showcaseState(alice)
    const other = await showcaseState(bob)
    assert.deepEqual(initial.state, other.state)
    assert.notEqual(initial.generation, other.generation)
    const historical = initial.state.encounters[0].registration
    assert.ok(historical)
    const registration = {...historical,nivelConsciencia:'VOICE'}
    const change = { kind: 'registration', generation: initial.generation, operationId: randomUUID(), data: registration }
    for (const nivelConsciencia of ['', 'confusa','sonolenta','alerta','inconsciente']) {
      await assert.rejects(showcaseState(alice,{...change,operationId:randomUUID(),data:{...registration,nivelConsciencia}}),/INVALID_SYNTHETIC_REGISTRATION/)
    }
    assert.deepEqual(await showcaseState(alice),initial)
    const [first, retry] = await Promise.all([showcaseState(alice, change), showcaseState(alice, change)])
    assert.deepEqual(first, retry)
    assert.equal(first.state.encounters.length, initial.state.encounters.length + 1)
    assert.deepEqual(await showcaseState(alice), first)
    assert.deepEqual(await showcaseState(bob), other)
    await assert.rejects(showcaseState(bob, change), /SYNTHETIC_GENERATION_CHANGED/)
    await assert.rejects(showcaseState(alice, { ...change, data: { ...registration, nomeCompleto: 'Pessoa Real' } }), /SYNTHETIC_OPERATION_CONFLICT/)
    await assert.rejects(showcaseState(alice, { ...change, operationId: randomUUID(), data: { ...registration, nomeCompleto: 'Pessoa Real' } }), /SYNTHETIC_IDENTITY_REQUIRED/)
    const saved = (await showcaseState(alice)).state.encounters.at(-1)
    assert.equal(saved?.id,change.operationId)
    assert.deepEqual(saved?.vitalSigns, {
      consciousness:'VOICE',
      systolicBp:Number(registration.paSistolica),diastolicBp:Number(registration.paDiastolica),
      heartRate:Number(registration.frequenciaCardiaca),respiratoryRate:Number(registration.frequenciaRespiratoria),
      temperature:registration.temperatura ? Number(registration.temperatura.replace(',','.')) : null,
      oxygenSaturation:registration.saturacaoO2 ? Number(registration.saturacaoO2) : null,
    })
    await assert.rejects(showcaseState(alice,{...change,operationId:randomUUID(),data:{...registration,saturacaoO2:'1e2'}}),/INVALID_SYNTHETIC_REGISTRATION/)
    assert.deepEqual(await showcaseState(alice),first)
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
    return {initial,change,scheduled,document}
}
