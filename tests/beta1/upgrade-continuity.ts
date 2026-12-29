import {verifyOrderedHistory} from '../../scripts/local/upgrade-history.mjs'
import assert from 'node:assert/strict'
import {db} from '../../src/server/db/client'
import {checkContinuity} from './continuity-fixture'
async function main(){try{
 const migrations=await db.$queryRaw<{name:string;checksum:string}[]>`SELECT migration_name AS name,checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY started_at,migration_name`;
 const phase=process.argv[2];assert.ok(phase==='before'||phase==='after')
 verifyOrderedHistory(migrations,process.argv[2])
 await checkContinuity(phase)
}finally{await db.$disconnect();}}
main().catch(error=>{console.error(error);process.exitCode=1;});
