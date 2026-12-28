import UnitPicker from './UnitPicker'
import {cookies,headers} from 'next/headers'
import {notFound} from 'next/navigation'
import {localClinicalLab,selectWorkspaceUnit,workspaceUnits} from '@/server/demo/clinical-workspace'
import {CommercialAccessError} from '@/server/demo/commercial-access.service'
import {assertTrustedRequestOrigin} from '@/server/auth/http-auth'
import {SESSION_COOKIE_NAME} from '@/server/security/constants'

async function select(id:string){
  'use server'
  if(!localClinicalLab()) notFound()
  try {
    assertTrustedRequestOrigin(new Request('http://127.0.0.1/',{headers:await headers()}))
  } catch { notFound() }
  if(typeof id!=='string') notFound()
  try {
    await selectWorkspaceUnit((await cookies()).get(SESSION_COOKIE_NAME)?.value,id)
  } catch(error){
    if(error instanceof CommercialAccessError) notFound()
    throw error
  }
}

export default async function Page(){
  if(!localClinicalLab()) notFound()
  const token=(await cookies()).get(SESSION_COOKIE_NAME)?.value
  const units=await workspaceUnits(token).catch(error=>{
    if(error instanceof CommercialAccessError) notFound()
    throw error
  })
  return <main className="mx-auto max-w-lg px-5 py-16 text-slate-900">
    <h1 className="text-2xl font-semibold">Selecione a unidade de saúde</h1>
    <p className="my-4 text-sm">A escolha vale para todas as abas desta sessão. Salve o atendimento antes de trocar de unidade.</p>
    <UnitPicker units={units} select={select}/>
  </main>
}
