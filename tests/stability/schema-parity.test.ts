import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Client} from 'pg'
import {localClinicalLab} from '../../src/lib/r03-lab'

const core=['patients','patient_organizations','pregnancies','encounters','vital_signs','obstetric_data']
const domain=[...core,'encounter_links','encounter_notes','encounter_extensions','chart_versions','patient_versions','professional_profiles']
async function catalog(connectionString:string,schema:string){
  const client=new Client({connectionString})
  await client.connect()
  try{
    await client.query('BEGIN READ ONLY')
    const query=async(sql:string)=>(await client.query(sql,[schema,domain])).rows
    const fields=await query(`SELECT c.relname AS relation,a.attname AS field,
      replace(format_type(a.atttypid,a.atttypmod),'h47_showcase.','') AS type,a.attnotnull AS required,
      pg_get_expr(d.adbin,d.adrelid) AS initial
      FROM pg_class c JOIN pg_namespace s ON s.oid=c.relnamespace
      JOIN pg_attribute a ON a.attrelid=c.oid
      LEFT JOIN pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
      WHERE s.nspname=$1 AND c.relname=ANY($2) AND a.attnum>0 AND NOT a.attisdropped ORDER BY 1,2`)
    const constraints=await query(`SELECT c.relname,pg_get_constraintdef(k.oid) FROM pg_class c
      JOIN pg_namespace s ON s.oid=c.relnamespace JOIN pg_constraint k ON k.conrelid=c.oid
      WHERE s.nspname=$1 AND c.relname=ANY($2) ORDER BY 1,2`)
    const policies=await query(`SELECT tablename,policyname,cmd,roles,qual,with_check FROM pg_policies
      WHERE schemaname=$1 AND tablename=ANY($2) ORDER BY 1,2`)
    const indexes=await query(`SELECT tablename,indexdef FROM pg_indexes
      WHERE schemaname=$1 AND tablename=ANY($2) ORDER BY 1,2`)
    await client.query('ROLLBACK')
    return {fields,constraints,policies,indexes}
  }finally{await client.end()}
}
test('P01 compare local synthetic schemas and institutional core columns',async()=>{
  assert.ok(localClinicalLab())
  const a=await catalog(process.env.PAP_H47_DATABASE_URL!,'h47_showcase')
  const b=await catalog(process.env.PAP_R03_CLINICAL_URL!,'h47_showcase')
  assert.deepEqual(a,b)
  assert.deepEqual([...new Set(a.fields.map(f=>f.relation))].sort(),[...domain].sort())
  assert.deepEqual([...new Set(a.policies.map(p=>p.tablename))].sort(),[...domain].sort())
  const base=await catalog(process.env.DATABASE_URL!,'public')
  const columns=(rows:typeof a.fields)=>rows.filter(f=>core.includes(f.relation)&&!['scope','generation'].includes(f.field))
    .map(({relation,field,type,required})=>({relation,field,type,required}))
  assert.deepEqual(columns(a.fields),columns(base.fields))
  console.log('Matched',domain.length,'tables and',columns(base.fields).length,'core columns')
})
