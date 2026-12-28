'use client'

import {useState, useTransition, useSyncExternalStore} from 'react'

export default function UnitPicker({units,select}:{
  units:{id:string;name:string}[]
  select:(id:string)=>Promise<void>
}){
  const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false)
  const [pending,startTransition]=useTransition()
  const [error,setError]=useState(false)
  return <div className="grid gap-3" aria-busy={pending}>
    {units.map(unit=><button key={unit.id} type="button" disabled={!ready||pending}
      onClick={()=>startTransition(async()=>{
        setError(false)
        try {
          await select(unit.id)
          window.location.replace('/vitrine/dashboard')
        } catch { setError(true) }
      })}
      className="rounded-xl border border-slate-300 bg-white p-4 text-left font-medium hover:border-pink-500 focus-visible:ring-2">{unit.name}</button>)}
    {pending&&<p role="status">Abrindo unidade…</p>}
    {error&&<p role="alert">Não foi possível abrir a unidade. Atualize a página para verificar seus vínculos.</p>}
  </div>
}
