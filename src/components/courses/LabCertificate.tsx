'use client'
import {useState} from 'react'
import {courseApi} from '@/lib/courses/http'
import type {issueLabCertificate} from '@/server/courses/progress.service'

type Certificate = Awaited<ReturnType<typeof issueLabCertificate>>

export default function LabCertificate({id}:{id:string}) {
  const [result,setResult]=useState<Certificate>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  async function issue(){
    setBusy(true)
    setError(false)
    setResult(undefined)
    try { setResult(await courseApi<Certificate>('enrollments/'+id+'/certificate','POST',{})) }
    catch { setError(true) }
    finally { setBusy(false) }
  }
  return <section className="space-y-3 rounded-xl border p-5" aria-label="Certificado sintético">
    <button disabled={busy} onClick={issue} className="min-h-11 rounded-xl bg-pink-700 px-4 text-white">
      {busy?'Verificando aprovação…':'Consultar certificado sintético'}
    </button>
    {error&&<p role="alert">Não foi possível confirmar a aprovação e o acesso à matrícula.</p>}
    {result&&<article aria-live="polite" className="space-y-2">
      <h2 className="text-xl font-semibold">Certificado de conclusão · Laboratório PAP Saúde</h2>
      <p>{result.learner} concluiu {result.title} (versão {result.version}).</p>
      <p>Conclusão em {new Date(result.completed).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'})} (Fortaleza).</p>
      <p className="break-all">Referência {result.reference}</p>
      <strong>{result.notice}</strong>
    </article>}
  </section>
}
