import {createHash} from 'node:crypto'
import {lstatSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// Called before a staging backup or switch, with the fully resolved Compose model.
// Never serialize the model: it may contain service credentials.
export function checkCompose(model, manifest) {
  for(const [service,key] of [['web','web'],['migrate','migrator'],['tools','tools']]){
    const spec=model.services?.[service]
    assert.ok(spec && !spec.build && !spec.develop,'build or watch not allowed')
    assert.equal(spec.image,manifest.images[key])
    if(manifest.version===2){
      for(const mount of spec.volumes??[]){
        assert.ok(mount.type==='bind'&&mount.read_only,'unexpected runtime mount')
        assert.ok(['/beta/entrypoint.mjs','/beta/migration-manifest.json'].includes(mount.target),'unexpected runtime target')
        assert.ok(lstatSync(mount.source).isFile())
        const name='deploy/admin-beta/'+mount.target.slice(6)
        assert.equal('sha256:'+createHash('sha256').update(readFileSync(mount.source)).digest('hex'),manifest.inputs[name])
      }
      const d=manifest.oci[key]
      assert.equal(spec.image.split('@')[1],d.indexDigest??d.platformManifest)
      assert.ok(!spec.platform||spec.platform==='linux/amd64')
    }
    assert.match(spec.image,/@sha256:[0-9a-f]{64}$/)
    assert.ok(!spec.privileged && !spec.use_api_socket)
    assert.ok(!(spec.volumes??[]).some(v=>v.type==='bind' && !v.read_only),'writable host bind refused')
  }
}
export function checkRunning(container,image,release) {
  assert.equal(container.State?.Running,true)
  assert.equal(container.Config?.Image,release.images.web)
  assert.equal(container.Image,image.Id)
  checkImage(image,release,'web')
}
export function checkImage(image,release,kind){
  if(release.version===2){
    const d=release.oci[kind]
    assert.equal(image.Os+'/'+image.Architecture,d.platform)
    assert.ok([d.configDigest,d.indexDigest].filter(Boolean).includes(image.Id))
    assert.equal(release.images[kind].split('@')[1],d.indexDigest??d.platformManifest)
  }
  assert.ok(image.RepoDigests?.includes(release.images[kind]))
  assert.equal(image.Config?.Labels?.['org.opencontainers.image.revision'],release.commit)
  assert.equal(image.Config?.Labels?.['org.opencontainers.image.source'],'https://github.com/joaoCarlosGM/pap-saude')
}
