// Only newly initialized local clusters. Reject occupied database names.
import {Client} from 'pg'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {migrationNames} from '../local/upgrade-history.mjs'
const {DATABASE_URL,PAP_R03_CLINICAL_URL,PAP_H47_DATABASE_URL,POSTGRES_PASSWORD,R03_DISPOSABLE}=process.env
const lab=new URL(DATABASE_URL)
const ports=lab.port==='25443'?['25443','25443','25444']:['16436','16437','16438']
assert.equal(lab.pathname,lab.port==='25443'?'/pap_r02_lab':'/pap_r03_close')
assert.match(R03_DISPOSABLE,/^[0-9a-f]{48}$/)
assert.match(POSTGRES_PASSWORD,/^[0-9a-f]{48}$/)
async function session(port,database,fn){
  const pg=new Client({host:'127.0.0.1',port:Number(port),database,user:'pap_close',password:POSTGRES_PASSWORD})
  await pg.connect()
  try{await fn(pg)}finally{await pg.end()}
}
const targets=[lab,new URL(PAP_H47_DATABASE_URL),new URL(PAP_R03_CLINICAL_URL)]
for(const [i,target] of targets.entries()){
  assert.equal(target.hostname,'127.0.0.1')
  assert.equal(target.port,ports[i])
  assert.match(target.password,/^[0-9a-f]{48}$/)
  const database=i?'pap_h47_showcase':lab.pathname.slice(1)
  assert.equal(target.pathname,'/'+database)
  await session(target.port,'postgres',async pg=>{
    await pg.query('CREATE DATABASE '+database)
    if(i)await pg.query("CREATE ROLE pap_h47_runtime LOGIN PASSWORD '"+target.password+"'")
    else if(database==='pap_r03_close'){
      await pg.query("COMMENT ON DATABASE pap_r03_close IS 'pap-local-r03-close'")
      await pg.query("ALTER DATABASE pap_r03_close SET pap.disposable='"+R03_DISPOSABLE+"'")
    }
  })
  await session(target.port,database,async pg=>{
    const files=i?['deploy/h47/synthetic-schema.sql','scripts/stability/002-workspace-audit.sql',
      'scripts/stability/003-clinical.sql','scripts/stability/004-longitudinal.sql']:
      migrationNames.map(name=>'prisma/migrations/'+name+'/migration.sql')
    for(const path of files)await pg.query(readFileSync(path,'utf8'))
  })
}
if(lab.port==='25443')await session(lab.port,'postgres',pg=>pg.query('CREATE DATABASE pap_p0_registration_test TEMPLATE pap_r02_lab'))
