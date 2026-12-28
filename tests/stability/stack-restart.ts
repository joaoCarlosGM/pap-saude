// Run in separate processes with an operator-managed local stack.
// Persist only synthetic actor IDs and response hashes. Never persist tokens.
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {createInterface} from 'node:readline/promises'
import {actor,setup} from './fixture'
import {db} from '../../src/server/db/client'
import {localClinicalLab} from '../../src/lib/r03-lab'
import {type ShowcaseSnapshot,showcaseStatePath} from '../../src/features/vitrine-premium/lib/demo/persistence'

const origin='http://127.0.0.1:3118'
const endpoint=origin+showcaseStatePath
const hash=(data:unknown)=>createHash('sha256').update(JSON.stringify(data)).digest('hex')
async function request(token:string,command?:unknown):Promise<ShowcaseSnapshot>{
  const response=await fetch(endpoint,{method:command?'POST':'GET',redirect:'error',
    headers:{origin,cookie:'pap_session='+token,'content-type':'application/json'},body:JSON.stringify(command)})
  assert.equal(response.status,200)
  return response.json()
}
async function run(){
  assert.ok(localClinicalLab())
  assert.match(process.env.R03_RESTART_ID??'',/^[a-f0-9]{24}$/)
  const path='.test-audit/http-'+process.env.R03_RESTART_ID+'.json'
  const mode=process.argv[2]
  if(mode==='offline'){
    await assert.rejects(fetch(endpoint),(e:unknown)=>e instanceof TypeError && (e.cause as NodeJS.ErrnoException)?.code==='ECONNREFUSED')
  }else if(mode==='cycle'){
    const tokens:string[]=[]
    await setup()
    const records=[]
    for(const role of ['COMMERCIAL','PROFESSIONAL'] as const){
      const user=await actor(role)
      const token=user.session.token
      const first=await request(token)
      tokens.push(token)
      const generation=first.generation
      const data={...first.state.encounters[0].registration,nivelConsciencia:'ALERT',conditions:['Condição sintética'],
        comorbidityStatus:'sim',medications:[{name:'Exemplo',dose:'Teste',frequency:'Teste',route:'Teste'}]}
      const registered=await request(token,{kind:'registration',operationId:randomUUID(),generation,data})
      assert.deepEqual(registered.state.encounters.at(-1)?.registration?.medications,data.medications)
      const profile={...first.state.profile,name:'Teste Persistente'}
      const updated=await request(token,{kind:'profile',generation,operationId:randomUUID(),data:profile})
      assert.equal(updated.state.profile.name,profile.name)
      const operationId=randomUUID()
      const appointment={kind:'agenda',appointmentKind:'consulta',notes:'Consulta sintética',status:'planejado',
        professional:'Profissional da Vitrine',unit:'UBS Sintética',slot:{date:'2026-12-09',time:'09:00'}}
      const scheduled=await request(token,{kind:'chart',generation,operationId,patientId:first.state.patients[0].id,
        command:{entityId:operationId,operationId,expectedVersion:0,data:appointment}})
      assert.deepEqual(scheduled.events[0].data,appointment)
      records.push({id:user.user.id,digest:hash(scheduled)})
    }
    writeFileSync(path,JSON.stringify(records),{flag:'wx',mode:0o600})
    await db.$disconnect()
    const input=createInterface({input:process.stdin})
    try{
      console.log('PASS HTTP before')
      assert.equal(await input.question(''),'offline')
      await assert.rejects(fetch(endpoint),(e:unknown)=>e instanceof TypeError && (e.cause as NodeJS.ErrnoException)?.code==='ECONNREFUSED')
      console.log('PASS HTTP offline')
      assert.equal(await input.question(''),'after')
      const stored=JSON.parse(readFileSync(path,'utf8'))
      assert.equal(stored.length,2)
      for(const [i,row] of stored.entries())assert.equal(hash(await request(tokens[i])),row.digest)
      console.log('PASS HTTP after')
    }finally{input.close()}
  }else throw Error('Use cycle or offline')
  console.log('PASS HTTP',mode)
}
run().catch(e=>{console.error(e.name,e.stack?.split('\n').filter((s:string)=>s.includes('stack-restart.ts')),e.actual?.status);process.exitCode=1}).finally(()=>db.$disconnect())
