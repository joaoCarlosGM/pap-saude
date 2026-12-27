import {test} from 'node:test'
import assert from 'node:assert/strict'
import {syntheticCertificate} from '../../src/server/courses/certificate'

test('certificate requires persisted completion, ownership and a pass on this assessment',()=>{
 const record={id:'enrollment',learnerUserId:'learner',courseVersionId:'v1',completedAt:new Date(0),
  version:{title:'Sintético',versionNo:1,assessment:{id:'assessment'}},attempts:[{assessmentId:'assessment',passed:true}]}
 const issue=(value:Parameters<typeof syntheticCertificate>[0])=>syntheticCertificate(value,'learner','Exemplo')
 const certificate=issue(record)
 assert.ok(certificate)
 assert.match(certificate.notice,/Sem validade externa ou habilitação clínica/)
 assert.deepEqual(issue(record),certificate)
 assert.notEqual(issue({...record,id:'another'})?.reference,certificate.reference)
 assert.equal(issue({...record,learnerUserId:'other'}),null)
 assert.equal(issue({...record,completedAt:null}),null)
 assert.equal(issue({...record,version:{...record.version,assessment:null}}),null)
 assert.equal(issue({...record,attempts:[{assessmentId:'other',passed:true}]}),null)
 assert.equal(issue({...record,attempts:[{assessmentId:'assessment',passed:false}]}),null)
})
