import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export const targetCount=37
const manifest=JSON.parse(readFileSync(new URL('../../deploy/admin-beta/migration-manifest.json',import.meta.url),'utf8')).migrations
if(manifest.length!==targetCount)throw Error('UNREVIEWED_MIGRATION_TARGET')

// Check the complete approved prefix, independently of query ordering.
export function verifyUpgradeHistory(applied,phase){
  const allowed={before:[35],copy:[35,36,targetCount],after:[targetCount]}
  if(!Object.hasOwn(allowed,phase)||!allowed[phase].includes(applied.length))throw Error('UNEXPECTED_MIGRATION_COUNT')
  const actual=new Map(applied.map(row=>[row.name,row.checksum]))
  if(actual.size!==applied.length)throw Error('DUPLICATE_MIGRATION')
  for(const {name,sha256} of manifest.slice(0,applied.length)){
    if(!/^\d{14}_[a-z0-9_]+$/.test(name)||!actual.has(name))throw Error('UNEXPECTED_MIGRATION_HISTORY')
    const file=new URL('../../prisma/migrations/'+name+'/migration.sql',import.meta.url)
    if(actual.get(name)!==sha256||createHash('sha256').update(readFileSync(file)).digest('hex')!==sha256){
      throw Error('MIGRATION_CHECKSUM_MISMATCH')
    }
  }
  return applied.length
}
