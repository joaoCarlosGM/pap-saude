import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Independent approval pin. No directory count can promote a new migration.
const bytes=readFileSync(new URL('../../deploy/admin-beta/migration-manifest.json',import.meta.url))
if(createHash('sha256').update(bytes).digest('hex')!=='aba3d1db8c5c4e30835d90cf507f1027a381265627f9182098740014255dd606')throw Error('UNREVIEWED_MIGRATION_TARGET')
const manifest=JSON.parse(bytes).migrations
export const targetCount=manifest.length
export const migrationNames=Object.freeze(manifest.map(row=>row.name))
export function verifyMigrationFiles(){
  const root=new URL('../../prisma/migrations/',import.meta.url)
  const actual=readdirSync(root).sort()
  if(JSON.stringify(actual)!==JSON.stringify([...migrationNames,'migration_lock.toml']))throw Error('UNAUTHORIZED_MIGRATION_PATH')
  for(const {name,sha256} of manifest){
    const dir=new URL(name+'/',root)
    const file=new URL('migration.sql',dir)
    if(!lstatSync(new URL(name,root)).isDirectory()||readdirSync(dir).join()!=='migration.sql'||!lstatSync(file).isFile()||
      createHash('sha256').update(readFileSync(file)).digest('hex')!==sha256)throw Error('MIGRATION_FILE_MISMATCH')
  }
  return targetCount
}
verifyMigrationFiles()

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

export function verifyOrderedHistory(applied,phase){
  const count=verifyUpgradeHistory(applied,phase)
  if(applied.some((row,i)=>row.name!==migrationNames[i]))throw Error('MIGRATION_ORDER_MISMATCH')
  return count
}
