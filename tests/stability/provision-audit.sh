#!/usr/bin/env bash
# Dedicated socket only. Preserve the isolated cluster and logs for review.
set -euo pipefail
umask 077
pg=${PG_BINDIR:-$(pg_config --bindir)}
private=$(mktemp -d)
echo "Isolated audit $private"
"$pg/initdb" -U pap_h47_owner --auth-local=trust --auth-host=reject --no-locale -E UTF8 -D "$private/data" >"$private/init.log"
"$pg/pg_ctl" -D "$private/data" -o "-h '' -k $private" -l "$private/db.log" -w start
trap '"$pg/pg_ctl" -D "$private/data" -m fast -w stop' EXIT
node --input-type=module - "$private" <<'JS'
import {Client} from 'pg'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const opts={host:process.argv[2],port:5432,user:'pap_h47_owner',database:'postgres'}
const owner=new Client(opts)
await owner.connect()
await owner.query('CREATE DATABASE pap_h47_showcase')
await owner.query('CREATE ROLE pap_h47_runtime LOGIN')
await owner.end()
opts.database='pap_h47_showcase'
const admin=new Client(opts)
await admin.connect()
for(const path of ['deploy/h47/synthetic-schema.sql','scripts/stability/002-workspace-audit.sql',
  'scripts/stability/003-clinical.sql','scripts/stability/004-longitudinal.sql']){
  await admin.query(readFileSync(path,'utf8'))
}
const runtime=new Client({...opts,user:'pap_h47_runtime'})
await runtime.connect()
const count=async(client,table)=>(await client.query('SELECT count(*)::int AS n FROM h47_showcase.'+table)).rows[0].n
try{
 const forced=await admin.query("SELECT relname FROM pg_class WHERE relnamespace='h47_showcase'::regnamespace AND relrowsecurity AND relforcerowsecurity")
 assert.equal(forced.rowCount,14)
 await runtime.query("SELECT set_config('pap.h47_scope',repeat('a',64),false),set_config('pap.r03_actor',repeat('b',64),false)")
 await runtime.query("INSERT INTO h47_showcase.workspaces(scope,generation,state) VALUES(repeat('a',64),gen_random_uuid(),'{}')")
 assert.equal((await runtime.query('UPDATE h47_showcase.workspaces SET revision=revision+1')).rowCount,1)
 await assert.rejects(runtime.query('UPDATE h47_showcase.workspaces SET revision=revision+2'),/invalid synthetic revision/)
 assert.equal(await count(admin,'revision_log'),1)
 for(const command of ['SELECT * FROM','DELETE FROM','TRUNCATE'])await assert.rejects(runtime.query(command+' h47_showcase.revision_log'),{code:'42501'})
 await runtime.query("SELECT set_config('pap.h47_scope',repeat('c',64),false)")
 assert.equal(await count(runtime,'workspaces'),0)
 console.log('PASS 14 forced RLS tables, owner audit, invalid revision, runtime denial, scope isolation')
}finally{await runtime.end();await admin.end()}
JS
