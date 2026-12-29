import {committedInputs,verifyFiles} from './persistence-inputs.mjs'
import {verifyMigrationFiles} from '../local/upgrade-history.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createReadStream,lstatSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'

const sha = bytes => 'sha256:'+createHash('sha256').update(bytes).digest('hex')
export async function hash(path) {
  const digest=createHash('sha256')
  let size=0
  for await(const chunk of createReadStream(path)){digest.update(chunk);size+=chunk.length}
  return {digest:'sha256:'+digest.digest('hex'),size}
}
const json = path => JSON.parse(readFileSync(path,'utf8'))
export async function verifyLayout(root,revision,localId,files=new Set()) {
  assert.match(revision,/^[a-f0-9]{40}$/)
  async function blob(desc,parse=true){
    assert.match(desc.digest,/^sha256:[a-f0-9]{64}$/)
    const relative=join('blobs','sha256',desc.digest.slice(7))
    const file=join(root,relative)
    assert.ok(lstatSync(file).isFile())
    files.add(relative)
    assert.deepEqual(await hash(file),{digest:desc.digest,size:desc.size})
    if(parse)return json(file)
  }
  const indexFile=join(root,'index.json')
  const index=json(indexFile)
  assert.equal(index.schemaVersion,2)
  assert.equal(index.manifests.length,1)
  const [entry]=index.manifests
  const indexed=entry.mediaType==='application/vnd.oci.image.index.v1+json'
  const manifestType='application/vnd.oci.image.manifest.v1+json'
  let platform=entry
  if(indexed){
    assert.equal(entry.digest,localId,'local ID must match the exported BuildKit index')
    const graph=await blob(entry)
    assert.equal(graph.schemaVersion,2)
    const selected=graph.manifests.filter(d=>d.platform?.os==='linux' && d.platform.architecture==='amd64')
    assert.equal(selected.length,1,'expected one linux/amd64 image')
    platform=selected[0]
    for(const desc of graph.manifests){
      if(desc===platform)continue
      assert.equal(desc.mediaType,manifestType)
      assert.equal(desc.annotations?.['vnd.docker.reference.type'],'attestation-manifest')
      assert.equal(desc.annotations?.['vnd.docker.reference.digest'],platform.digest)
      const attestation=await blob(desc)
      assert.equal(attestation.schemaVersion,2)
      await blob(attestation.config,false)
      for(const layer of attestation.layers)await blob(layer,false)
    }
  }
  assert.equal(platform.mediaType,manifestType)
  const manifest=await blob(platform)
  assert.equal(manifest.schemaVersion,2)
  if(!indexed)assert.equal(manifest.config.digest,localId,'classic Docker config ID mismatch')
  const config=await blob(manifest.config)
  assert.equal(config.config.Labels['org.opencontainers.image.revision'],revision)
  assert.equal(config.os+'/'+config.architecture,'linux/amd64')
  assert.ok(manifest.layers.length>0)
  assert.equal(config.rootfs.diff_ids.length,manifest.layers.length)
  for(const layer of manifest.layers)await blob(layer,false)
  return {layoutDigest:sha(readFileSync(indexFile)),indexDigest:indexed?entry.digest:null,
    platformManifest:platform.digest,configDigest:manifest.config.digest,
    layerDigests:manifest.layers.map(d=>d.digest),localId,localIdKind:indexed?'index':'config',platform:'linux/amd64',created:config.created}
}

// The external SQL scripts are runtime inputs even when not installed in the web layer.
// Local transport may change index.json annotations only. Revalidate the full
// graph, including provenance, and compare every image identity separately.
export async function verifyImported(root,commit,image){
  const imported=await verifyLayout(root,commit,image.localId)
  for(const key of Object.keys(imported)){
    if(key!=='layoutDigest')assert.deepEqual(imported[key],image[key],key)
  }
  return imported
}

export async function reviewInputs(commit){
  assert.match(commit,/^[a-f0-9]{40}$/)
  verifyMigrationFiles()
  assert.equal((await hash('prisma/schema.prisma')).digest,sha(execFileSync('git',['show',commit+':prisma/schema.prisma'])),
    'uncommitted review input: prisma/schema.prisma')
  const files={}
  const expected=committedInputs(process.cwd(),commit)
  for(const name of Object.keys(expected)){
    assert.ok(lstatSync(name).isFile(),name)
    files[name]=(await hash(name)).digest
  }
  verifyFiles(files,expected)
  return files
}

async function review([mode,dir,commit]){
  assert.ok(['create','verify'].includes(mode))
  assert.match(commit,/^[a-f0-9]{40}$/)
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
  assert.equal(git('rev-parse','HEAD'),commit)
  const target=join(dir,'manifesto-release.json')
  const baseline=mode==='verify'?json(target):null
  const build=baseline?.build??process.env.GITHUB_RUN_ID
  assert.match(build,/^\d+$/)
  const report={commit,tree:git('rev-parse','HEAD^{tree}'),build,files:{},images:{}}
  report.files=await reviewInputs(commit)
  report.database=git('ls-tree','HEAD','prisma/migrations').split(/\s+/)[2]
  for(const kind of ['web','migrator','tools']){
    const id=readFileSync(join(dir,kind+'.id'),'utf8').split(' ')[0]
    const image=await verifyLayout(join(dir,kind),commit,id)
    const sbom=join(dir,kind+'.cdx.json')
    assert.equal(json(sbom).bomFormat,'CycloneDX')
    assert.ok(json(sbom).components.length)
    report.images[kind]={...image,sbom:(await hash(sbom)).digest,registryDigest:null}
  }
  if(baseline)assert.deepEqual(report,baseline)
  else writeFileSync(target,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify(report))
}
if(process.argv[1] && import.meta.filename===process.argv[1])await review(process.argv.slice(2))
