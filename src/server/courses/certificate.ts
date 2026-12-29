import {createHash} from 'node:crypto'

type Completion = {
  id:string
  learnerUserId:string
  courseVersionId:string
  completedAt:Date|null
  version:{title:string;versionNo:number;assessment:{id:string}|null}
  attempts:{assessmentId:string;passed:boolean}[]
}

export function approvedCompletion(record:Completion) {
  return !!record.completedAt && !!record.version.assessment &&
    record.attempts.some(a=>a.assessmentId===record.version.assessment?.id && a.passed)
}

export function syntheticCertificate(record:Completion,userId:string,learner:string) {
  if(record.learnerUserId!==userId || !record.completedAt || !approvedCompletion(record)) return null
  const completed=record.completedAt.toISOString()
  const reference=createHash('sha256').update(JSON.stringify([
    'pap-lab-v1',record.id,userId,record.courseVersionId,completed,
  ])).digest('hex')
  return {reference,completed,learner,title:record.version.title,version:record.version.versionNo,
    notice:'Certificado sintético de conclusão. Sem validade externa ou habilitação clínica.'}
}
