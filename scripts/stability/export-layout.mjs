import {readFileSync,writeFileSync,mkdirSync,linkSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {verifyLayout} from './oci-review.mjs'

// Docker's local ID may identify the BuildKit index. Keep the signed-over
// bytes of the native graph, including provenance, instead of rebuilding it.
export async function exportLayout(source,target,revision,id){
  const files=new Set()
  const verified=await verifyLayout(source,revision,id,files)
  const entries=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'))
  // Docker's compatibility manifest may include attestations as other entries.
  const matching=entries.filter(entry=>entry.Config==='blobs/sha256/'+verified.configDigest.slice(7))
  assert.equal(matching.length,1,'missing or ambiguous Docker configuration')
  assert.deepEqual(matching[0].Layers,verified.layerDigests.map(d=>'blobs/sha256/'+d.slice(7)))
  mkdirSync(target)
  mkdirSync(join(target,'blobs','sha256'),{recursive:true})
  for(const relative of files)linkSync(join(source,relative),join(target,relative))
  writeFileSync(join(target,'oci-layout'),JSON.stringify({imageLayoutVersion:'1.0.0'}),{flag:'wx'})
  writeFileSync(join(target,'index.json'),readFileSync(join(source,'index.json')),{flag:'wx'})
  assert.deepEqual(await verifyLayout(target,revision,id),verified)
}
if(import.meta.filename===process.argv[1])await exportLayout(...process.argv.slice(2))
