// Independent PostgreSQL execution. Does not create Prisma history or replace migrate deploy.
import assert from 'node:assert/strict'
import {Client} from 'pg'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {verifyUpgradeHistory} from '../../scripts/local/upgrade-history.mjs'
import {checkContinuity} from './continuity-fixture'
import {db} from '../../src/server/db/client'

async function run(){
  const url=new URL(process.env.DATABASE_URL!)
  assert.equal(url.host,'127.0.0.1:25449')
  assert.equal(url.pathname,'/pap_beta1_test')
  assert.equal(url.username,'pap_close')
  assert.equal(url.search,'?schema=public')
  assert.equal(process.env.PAP_EMAIL_EXTERNAL_ENABLED,'0')
  const owner=new Client({connectionString:new URL('/postgres',url).href})
  await owner.connect()
  try{await owner.query('CREATE DATABASE pap_beta1_test')}finally{await owner.end()}
  const sql=new Client({connectionString:url.href})
  await sql.connect()
  try{
    const applied:{name:string;checksum:string}[]=[]
    const files=readdirSync('prisma/migrations').filter(name=>/^\d{14}_[a-z0-9_]+$/.test(name)).sort()
      .map(name=>({name,bytes:readFileSync('prisma/migrations/'+name+'/migration.sql')}))
    const plan=files.map(({name,bytes})=>({name,checksum:createHash('sha256').update(bytes).digest('hex')}))
    verifyUpgradeHistory(plan,'after')
    for(const [i,file] of files.entries()){
      await sql.query(file.bytes.toString('utf8'))
      applied.push(plan[i])
      if(applied.length===35){
        verifyUpgradeHistory(applied,'before')
        await checkContinuity('before')
      }
    }
    verifyUpgradeHistory(applied,'after')
    await checkContinuity('after')
    console.log('PASS PostgreSQL SQL 35 -> 37 without Prisma migration runner')
  }finally{await sql.end()}
}
run().catch(e=>{console.error(e.name,e.code,e.stack?.split('\n').filter((line:string)=>line.includes('continuity')&&line.includes(' at ')));process.exitCode=1}).finally(()=>db.$disconnect())
