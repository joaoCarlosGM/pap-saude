import {notFound} from 'next/navigation'
import {requireCommercialPageSession, readWorkspaceSnapshot} from '@/server/demo/commercial-page-session'
import Patient from '@/features/vitrine-premium/components/pacientes/DemoPatientView'
import {showcasePersistenceEnabled} from '@/server/demo/showcase-state'
export const dynamic='force-dynamic'
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const actor=await requireCommercialPageSession({workspace:true})
 if (actor.mfaRequired) notFound()
 const {id}=await params
 const query = await searchParams
 if (!showcasePersistenceEnabled()) notFound()
  if (Object.keys(query).some(key => key !== 'aba') || (query.aba !== undefined && query.aba !== 'documentos')) notFound()
  if (!(await readWorkspaceSnapshot(actor.userId)).state.patients.some(patient => patient.id === id)) notFound()
  return <Patient id={id}/>
}
