import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {verifyLayout} from '../../scripts/stability/oci-review.mjs'

test('OCI binds every blob, local config, platform and revision independently',async t=>{
  const root=mkdtempSync(join(tmpdir(),'r03-oci-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const blobs=join(root,'blobs','sha256')
  mkdirSync(blobs,{recursive:true})
  function store(value){
    const bytes=Buffer.from(JSON.stringify(value))
    const hex=createHash('sha256').update(bytes).digest('hex')
    writeFileSync(join(blobs,hex),bytes)
    return {digest:'sha256:'+hex,size:bytes.length}
  }
  const sha='a'.repeat(40)
  const layer=store('synthetic integrity fixture')
  const config=store({config:{Labels:{'org.opencontainers.image.revision':sha}},os:'linux',architecture:'amd64',rootfs:{diff_ids:[layer.digest]}})
  const platform=store({schemaVersion:2,config,layers:[layer]})
  const index={schemaVersion:2,manifests:[{...platform,mediaType:'application/vnd.oci.image.manifest.v1+json'}]}
  writeFileSync(join(root,'index.json'),JSON.stringify(index))
  const report=await verifyLayout(root,sha,config.digest)
  assert.notEqual(report.indexDigest,report.platformManifest)
  assert.equal(report.platformManifest,platform.digest)
  await assert.rejects(verifyLayout(root,sha,platform.digest))
  await assert.rejects(verifyLayout(root,'b'.repeat(40),config.digest))
  writeFileSync(join(blobs,layer.digest.slice(7)),'tampered')
  await assert.rejects(verifyLayout(root,sha,config.digest))
})
