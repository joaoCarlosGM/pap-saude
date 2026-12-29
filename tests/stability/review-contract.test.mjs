import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {reviewInputs} from '../../scripts/stability/oci-review.mjs'
import {committedInputs,verifyFiles} from '../../scripts/stability/persistence-inputs.mjs'
import {releaseFromReview,verifyReleaseIdentity} from '../../scripts/h47/release-identity.mjs'
import {checkImage,checkCompose} from '../../scripts/stability/identity.mjs'

const cwd=process.cwd()
const rev=ref=>execFileSync('git',['rev-parse',ref],{encoding:'utf8'}).trim()
const commit=rev('HEAD')
const hash=s=>'sha256:'+createHash('sha256').update(s).digest('hex')
test('V05: reject each mutated or missing file and reject additional inputs',async()=>{
  const expected=committedInputs(cwd,commit),actual=await reviewInputs(commit)
  verifyFiles(actual,expected)
  for(const name of Object.keys(actual)){
    assert.throws(()=>verifyFiles({...actual,[name]:hash('altered')},expected))
    const incomplete={...actual}
    delete incomplete[name]
    assert.throws(()=>verifyFiles(incomplete,expected))
  }
  assert.throws(()=>verifyFiles({...actual,extra:hash('extra')},expected))
  console.log('Checked inputs',Object.keys(actual).length)
})
test('V06: convert fixture descriptors to fixed repositories; reject reassignment and config swap',()=>{
  const review={commit,tree:rev('HEAD^{tree}'),database:rev('HEAD:prisma/migrations'),build:'123',
    files:committedInputs(cwd,commit),images:{}}
  const images={},services={}
  for(const kind of ['web','migrator','tools']){
    const indexDigest=kind==='web'?hash(kind+'index'):null
    const configDigest=hash(kind+'config'),platformManifest=hash(kind+'platform')
    review.images[kind]={configDigest,indexDigest,platformManifest,registryDigest:null,layoutDigest:hash(kind+'layout'),
      platform:'linux/amd64',localIdKind:indexDigest?'index':'config',localId:indexDigest??configDigest,
      sbom:hash(kind+'sbom'),layerDigests:[hash(kind+'layer')]}
    images[kind]='ghcr.io/joaocarlosgm/pap-saude-admin-beta'+(kind==='web'?'':'-'+kind)+'@'+(indexDigest??platformManifest)
    services[kind==='migrator'?'migrate':kind]={image:images[kind]}
  }
  const evidence=Buffer.from(JSON.stringify(review))
  const release=releaseFromReview({cwd,commit,images,evidence})
  const manifestBytes=Buffer.from(JSON.stringify(release))
  verifyReleaseIdentity({cwd,manifestBytes,expectedCommit:commit,expectedManifestDigest:hash(manifestBytes),evidence})
  checkCompose({services},release)
  const mounted=(source,target)=>checkCompose({services:{...services,web:{...services.web,
    volumes:[{type:'bind',source,target,read_only:true}]}}},release)
  mounted('deploy/admin-beta/entrypoint.mjs','/beta/entrypoint.mjs')
  assert.throws(()=>mounted('package.json','/beta/entrypoint.mjs'))
  assert.throws(()=>mounted('deploy/admin-beta/entrypoint.mjs','/app/server.js'))
  for(const kind of Object.keys(images)){
    const descriptor=review.images[kind]
    const image={Id:descriptor.configDigest,RepoDigests:[images[kind]],Os:'linux',Architecture:'amd64',
      Config:{Labels:{'org.opencontainers.image.revision':commit,'org.opencontainers.image.source':'https://github.com/joaoCarlosGM/pap-saude'}}}
    checkImage(image,release,kind)
    assert.throws(()=>checkImage({...image,Id:hash('different')},release,kind))
    assert.throws(()=>checkImage({...image,RepoDigests:[]},release,kind))
    const swapped={...images,[kind]:images[kind].split('@')[0]+'@'+descriptor.configDigest}
    assert.throws(()=>releaseFromReview({cwd,commit,images:swapped,evidence}))
  }
})
