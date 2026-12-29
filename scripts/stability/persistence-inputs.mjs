import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const schemaInputs=Object.freeze(['prisma/schema.prisma','prisma.config.ts','prisma/migrations',
  'deploy/admin-beta/migration-manifest.json','deploy/h47/synthetic-schema.sql',
  'scripts/stability/002-workspace-audit.sql','scripts/stability/003-clinical.sql','scripts/stability/004-longitudinal.sql',
  'deploy/admin-beta/runtime-acl.psql','scripts/db/f04-role-separation.sql'])
const runtime=['.dockerignore','next.config.ts','deploy/admin-beta/init-db.sh','package.json','package-lock.json','docker/migrator/package.json','docker/migrator/package-lock.json',
  'docker/migrator/migrate.mjs','Dockerfile','deploy/admin-beta/Dockerfile.tools','deploy/admin-beta/entrypoint.mjs',
  'deploy/admin-beta/compose.yml','scripts/admin-beta/build-images.sh']
export function committedInputs(cwd,commit){
  assert.match(commit,/^[a-f0-9]{40}$/)
  const git=(...args)=>execFileSync('git',args,{cwd,maxBuffer:16*1024*1024})
  const paths=[...schemaInputs,...runtime]
  const names=git('ls-tree','-r','--name-only',commit,'--',...paths).toString().trim().split('\n')
  for(const name of paths)assert.ok(names.some(n=>n===name||n.startsWith(name+'/')),name)
  return Object.fromEntries(names.map(name=>[name,'sha256:'+createHash('sha256').update(git('show',commit+':'+name)).digest('hex')]))
}
export function verifyFiles(actual,expected){
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(expected).sort())
  for(const [name,digest] of Object.entries(expected))assert.equal(actual[name],digest,'uncommitted review input: '+name)
}
