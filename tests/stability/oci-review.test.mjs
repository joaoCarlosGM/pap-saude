import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {verifyLayout,verifyImported} from '../../scripts/stability/oci-review.mjs'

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
  assert.notEqual(report.layoutDigest,report.platformManifest)
  assert.equal(report.platformManifest,platform.digest)
  await assert.rejects(verifyLayout(root,sha,platform.digest))
  await assert.rejects(verifyLayout(root,'b'.repeat(40),config.digest))
  writeFileSync(join(blobs,layer.digest.slice(7)),'tampered')
  await assert.rejects(verifyLayout(root,sha,config.digest))
})

import {exportLayout} from '../../scripts/stability/export-layout.mjs'
import {readFileSync,existsSync} from 'node:fs'

function fixture(t) {
  const source=mkdtempSync(join(tmpdir(),'pap-native-'))
  t.after(()=>rmSync(source,{recursive:true,force:true}))
  const target=join(source,'export')
  const revision='b'.repeat(40)
  const blobs=join(source,'blobs','sha256')
  mkdirSync(blobs,{recursive:true})
  const file=descriptor=>join(blobs,descriptor.digest.slice(7))
  function put(body,mediaType) {
    const bytes=Buffer.from(JSON.stringify(body,null,2))
    const descriptor={digest:'sha256:'+createHash('sha256').update(bytes).digest('hex'),size:bytes.length,mediaType}
    writeFileSync(file(descriptor),bytes)
    return descriptor
  }
  const manifestType='application/vnd.oci.image.manifest.v1+json'
  const mediaType='application/vnd.oci.image.index.v1+json'
  const layer=put('test layer','application/vnd.oci.image.layer.v1.tar')
  const config=put({architecture:'amd64',os:'linux',config:{Labels:{'org.opencontainers.image.revision':revision}},
    rootfs:{diff_ids:[layer.digest]}},'application/vnd.oci.image.config.v1+json')
  const platform={...put({schemaVersion:2,mediaType:manifestType,config,layers:[layer]},manifestType),platform:{os:'linux',architecture:'amd64'}}
  const proof=put({predicate:'fixture'},'application/vnd.in-toto+json')
  const attestation={...put({schemaVersion:2,config:put({},'application/vnd.oci.image.config.v1+json'),layers:[proof]},manifestType),
    annotations:{'vnd.docker.reference.type':'attestation-manifest','vnd.docker.reference.digest':platform.digest}}
  const index=put({schemaVersion:2,mediaType,manifests:[attestation,platform]},mediaType)
  const layout=entry=>writeFileSync(join(source,'index.json'),JSON.stringify({schemaVersion:2,mediaType,manifests:[entry]}))
  layout(index)
  const docker=join(source,'manifest.json')
  const name=d=>'blobs/sha256/'+d.digest.slice(7)
  writeFileSync(docker,JSON.stringify([{Config:name(config),Layers:[name(layer)]}]))
  return {source,target,revision,index,proof,platform,config,file,docker,layout,put,mediaType,attestation}
}

test('Docker with containerd keeps the exact index, platform, config and provenance bytes',async t=>{
  const f=fixture(t)
  const unused=f.put('not referenced','text/plain')
  await exportLayout(f.source,f.target,f.revision,f.index.digest)
  const result=await verifyLayout(f.target,f.revision,f.index.digest)
  assert.equal(result.localIdKind,'index')
  assert.equal(result.indexDigest,f.index.digest)
  assert.equal(result.platformManifest,f.platform.digest)
  assert.equal(result.configDigest,f.config.digest)
  assert.notEqual(result.layoutDigest,result.indexDigest)
  assert.ok(!existsSync(join(f.target,'blobs','sha256',unused.digest.slice(7))))
  for(const d of [f.index,f.platform,f.config,f.proof]){
    assert.deepEqual(readFileSync(f.file(d)),readFileSync(join(f.target,'blobs','sha256',d.digest.slice(7))))
  }
  for(const wrong of [f.config,f.platform])await assert.rejects(verifyLayout(f.target,f.revision,wrong.digest))
  writeFileSync(f.file(f.proof),'different attestation')
  await assert.rejects(verifyLayout(f.source,f.revision,f.index.digest))
})
test('Docker classic still requires the config ID, never the platform ID',async t=>{
  const f=fixture(t)
  f.layout(f.platform)
  await exportLayout(f.source,f.target,f.revision,f.config.digest)
  const report=await verifyLayout(f.target,f.revision,f.config.digest)
  assert.equal(report.localIdKind,'config')
  assert.equal(report.indexDigest,null)
  assert.equal(report.platformManifest,f.platform.digest)
  await assert.rejects(verifyLayout(f.target,f.revision,f.platform.digest))
})
test('reject ambiguous platform, unrelated provenance and mismatching Docker layers',async t=>{
  const f=fixture(t)
  for(const manifests of [[f.platform,f.platform],[f.platform,{...f.attestation,annotations:{}}]]){
    const bad=f.put({schemaVersion:2,manifests},f.mediaType)
    f.layout(bad)
    await assert.rejects(exportLayout(f.source,f.target,f.revision,bad.digest))
    assert.ok(!existsSync(f.target))
  }
  f.layout(f.index)
  const compatibility=JSON.parse(readFileSync(f.docker))
  compatibility[0].Layers=[]
  writeFileSync(f.docker,JSON.stringify(compatibility))
  await assert.rejects(exportLayout(f.source,f.target,f.revision,f.index.digest))
  assert.ok(!existsSync(f.target))
})

test('R38 input binding includes both relational upgrades and rejects a stale clinical schema',async()=>{
  const {execFileSync}=await import('node:child_process')
  const {reviewInputs}=await import('../../scripts/stability/oci-review.mjs')
  const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
  const files=await reviewInputs(sha)
  for(const name of ['scripts/stability/003-clinical.sql','scripts/stability/004-longitudinal.sql',
    'deploy/admin-beta/migration-manifest.json']){
    const original=execFileSync('git',['show',sha+':'+name])
    assert.equal(files[name],'sha256:'+createHash('sha256').update(original).digest('hex'))
  }
  const old=execFileSync('git',['rev-parse','f724539'],{encoding:'utf8'}).trim()
  await assert.rejects(reviewInputs(old),/uncommitted review input: prisma\/schema.prisma/)
})

test('V15/V18 exported blobs survive staging cleanup and import rejects changed descriptors',async t=>{
  const f=fixture(t)
  await exportLayout(f.source,f.target,f.revision,f.index.digest)
  const image=await verifyLayout(f.target,f.revision,f.index.digest)
  rmSync(join(f.source,'blobs'),{recursive:true})
  const path=join(f.target,'index.json')
  const index=JSON.parse(readFileSync(path))
  index.manifests[0].annotations={'org.opencontainers.image.ref.name':'review'}
  writeFileSync(path,JSON.stringify(index))
  const restored=await verifyImported(f.target,f.revision,image)
  assert.notEqual(restored.layoutDigest,image.layoutDigest)
  for(const key of ['localId','indexDigest','platformManifest','configDigest','layerDigests','platform']){
    await assert.rejects(verifyImported(f.target,f.revision,{...image,[key]:null}))
  }
  writeFileSync(join(f.target,'blobs','sha256',f.proof.digest.slice(7)),'altered')
  await assert.rejects(verifyImported(f.target,f.revision,image))
})
