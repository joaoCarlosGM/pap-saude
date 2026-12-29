import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';import {spawnSync} from 'node:child_process';import {resolve,join} from 'node:path';import {tmpdir} from 'node:os';
import {AUDITED_COURSE_LOCK_PATH,auditCourseLockShape,validateAuditedCourseLocks} from '../../scripts/security/course-locks-policy.mjs';
const source=readFileSync(AUDITED_COURSE_LOCK_PATH,'utf8');
test('audited lock helper has exactly16 closed SELECT lock templates and an exact source fingerprint',()=>{assert.deepEqual(validateAuditedCourseLocks(source),{ok:true,statements:16});assert.equal(validateAuditedCourseLocks(source+'\n').ok,false);});
test('lock AST rejects Unsafe execution, DML, private columns, arbitrary tables, concatenation and direct pg',()=>{const mutants=[source.replace('tx.$queryRaw`','tx.$queryRawUnsafe`'),source.replace('SELECT id FROM users','DELETE FROM users'),source.replace('SELECT id FROM users','SELECT "passwordHash" FROM password_credentials'),source.replace('FROM users','FROM arbitrary_table'),source.replace('${userId}','${userId + " injected"}'),source.replace('tx.$queryRaw`SELECT id FROM users WHERE id=${userId} FOR SHARE`','tx.$queryRaw("SELECT id FROM users FOR SHARE")'),source+"\nimport pg from 'pg';\n",source+'\neval("unsafe")\n'];for(const value of mutants){assert.equal(auditCourseLockShape(value).ok,false);assert.equal(validateAuditedCourseLocks(value).ok,false);}});
import {copyFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {workspacePaths} from '../../scripts/security/workspace-sql-policy.mjs'

test('repository scanner requires every reviewed file and rejects raw SQL elsewhere', t=>{
 const dir=mkdtempSync(join(tmpdir(),'pap-beta1-sql-guard-'))
 t.after(()=>rmSync(dir,{recursive:true}))
 const guard=resolve('scripts/security/guard-sql-injection.mjs')
 function check(status,reason){
   const result=spawnSync(process.execPath,[guard],{cwd:dir,encoding:'utf8'})
   assert.equal(result.status,status,result.stderr)
   if(reason)assert.match(result.stderr,reason)
 }
 function install(path){
   const target=join(dir,path)
   mkdirSync(dirname(target),{recursive:true})
   copyFileSync(path,target)
   assert.deepEqual(readFileSync(target),readFileSync(path))
 }
 const [required,...others]=workspacePaths
 for(const path of [AUDITED_COURSE_LOCK_PATH,...others])install(path)
 check(1,/MISSING_REVIEWED_SQL_SOURCE/)
 install(required)
 check(0)
 writeFileSync(join(dir,required),'\n',{flag:'a'})
 check(1,/SQL_SOURCE_CHANGED/)
 install(required)
 for(const sql of [
   'await tx.$queryRaw`SELECT id FROM users WHERE id=${userId} FOR SHARE`;',
   'await tx.$executeRaw`DELETE FROM users`;',
   'await tx.$queryRawUnsafe("SELECT 1");',
   'await tx.$executeRawUnsafe("DELETE FROM users");'
 ]){
   writeFileSync(join(dir,'src/server/rogue.ts'),sql)
   check(1,/src\/server\/rogue.ts/)
 }
})
