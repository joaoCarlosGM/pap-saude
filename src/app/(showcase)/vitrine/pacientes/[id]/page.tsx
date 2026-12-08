import {notFound} from 'next/navigation'
import {requireCommercialPageSession} from '@/server/demo/commercial-page-session'
import Patient from '@/features/vitrine-premium/components/pacientes/DemoPatientView'
import {showcasePersistenceEnabled, showcaseState} from '@/server/demo/showcase-state'
import {initialDemo} from '@/features/vitrine-premium/lib/demo/data'
export const dynamic='force-dynamic'
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const actor=await requireCommercialPageSession()
 if (actor.mfaRequired) notFound()
 const {id}=await params
 const query = await searchParams
 if (showcasePersistenceEnabled()) {
  if (Object.keys(query).some(key => key !== 'aba') || (query.aba !== undefined && query.aba !== 'documentos')) notFound()
  if (!(await showcaseState(actor.userId)).state.patients.some(patient => patient.id === id)) notFound()
  return <Patient id={id}/>
 }
 if(Object.keys(query).length||(!initialDemo().patients.some(p=>p.id===id)&&!/^demo-patient-[1-9]\d*$/.test(id)))notFound()
 return <Patient id={id}/>
}
