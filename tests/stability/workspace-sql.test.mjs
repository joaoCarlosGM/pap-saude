import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {auditWorkspace,workspacePaths} from '../../scripts/security/workspace-sql-policy.mjs'

test('V08: each reviewed statement rejects mutation, relocation and extra SQL',()=>{
  let count=0
  for(const path of workspacePaths){
    const source=readFileSync(path,'utf8')
    const lines=auditWorkspace(path,source)
    for(const line of lines){
      const changed=source.split('\n')
      changed[line-1]=changed[line-1].replace(/\$queryRaw|\$executeRaw|Pool/,m=>m+'Unsafe')
      assert.throws(()=>auditWorkspace(path,changed.join('\n')),/SOURCE_CHANGED/)
      count++
    }
    assert.throws(()=>auditWorkspace('src/server/other.ts',source))
    assert.throws(()=>auditWorkspace(path,source+'\ntx.$executeRawUnsafe(query)'))
  }
  assert.equal(count,28)
})
