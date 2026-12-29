import type {Prisma} from '@prisma/client'
import type {ChartEvent} from '../../features/vitrine-premium/lib/longitudinal'
import type {DemoProfile} from '../../features/vitrine-premium/lib/demo/profile'

type Tx=Prisma.TransactionClient
// A row type with explicit columns is the storage contract. Reject any field
// the SQL projection would silently discard. Scope and actor are server-owned.
export async function writeChart(tx:Tx,event:ChartEvent,ordinal:number){
  const {data,...header}=event
  const row={...data,...header,ordinal,data_source:'source' in data?data.source:undefined}
  const count=await tx.$executeRaw`WITH input AS (SELECT ${JSON.stringify(row)}::jsonb AS body),
    typed AS (SELECT body,jsonb_populate_record(null::h47_showcase.chart_versions,body ||
      jsonb_build_object('scope',current_setting('pap.h47_scope'),'generation',current_setting('pap.generation'),
        'operator_hash',current_setting('pap.r03_actor'))) AS r FROM input)
    INSERT INTO h47_showcase.chart_versions SELECT (r).* FROM typed WHERE to_jsonb(r) @> body`
  if(count!==1)throw new Error('CHART_CONTRACT_MISMATCH')
}
export async function readChart(tx:Tx):Promise<ChartEvent[]>{
  const rows=await tx.$queryRaw<{entry:ChartEvent}[]>`SELECT
    jsonb_strip_nulls(jsonb_build_object('id',id,'entityId',"entityId",'patientId',"patientId",'version',version,
      'actions',actions,'fields',fields,'occurrencePrecision',"occurrencePrecision",'occurredAt',"occurredAt",
      'recordedAt',"recordedAt",'actor',actor,'source',source,'reason',reason))
    || jsonb_build_object('data',jsonb_strip_nulls((to_jsonb(c)-ARRAY['scope','generation','operator_hash','ordinal',
      'id','entityId','patientId','version','actions','fields','occurrencePrecision','occurredAt','recordedAt',
      'actor','source','reason','data_source']) || jsonb_build_object('source',data_source))
      || CASE WHEN kind='agenda' THEN jsonb_build_object('slot',slot) ELSE '{}'::jsonb END) AS entry
    FROM h47_showcase.chart_versions c ORDER BY ordinal DESC`
  return rows.map(r=>r.entry)
}

export async function readProfile(tx:Tx){
  const [row]=await tx.$queryRaw<DemoProfile[]>`SELECT initials,name,profession,municipality,uf,unit,email,
    "professionalRegistration",phone FROM h47_showcase.professional_profiles ORDER BY revision DESC LIMIT 1`
  return row
}
export async function writeProfile(tx:Tx,p:DemoProfile,revision:number){
  await tx.$executeRaw`INSERT INTO h47_showcase.professional_profiles
    (revision,initials,name,profession,municipality,uf,unit,email,"professionalRegistration",phone)
    VALUES (${revision}::int,${p.initials},${p.name},${p.profession},${p.municipality},${p.uf},${p.unit},
      ${p.email},${p.professionalRegistration},${p.phone})`
}
