import assert from 'node:assert/strict'

// Called before a staging backup or switch, with the fully resolved Compose model.
// Never serialize the model: it may contain service credentials.
export function checkCompose(model, manifest) {
  for(const [service,key] of [['web','web'],['migrate','migrator'],['tools','tools']]){
    const spec=model.services?.[service]
    assert.ok(spec && !spec.build && !spec.develop,'build or watch not allowed')
    assert.equal(spec.image,manifest.images[key])
    assert.match(spec.image,/@sha256:[0-9a-f]{64}$/)
    assert.ok(!spec.privileged && !spec.use_api_socket)
    assert.ok(!(spec.volumes??[]).some(v=>v.type==='bind' && !v.read_only),'writable host bind refused')
  }
}
export function checkRunning(container,image,release) {
  assert.equal(container.State?.Running,true)
  assert.equal(container.Config?.Image,release.images.web)
  assert.equal(container.Image,image.Id)
  assert.ok(image.RepoDigests?.includes(release.images.web))
  assert.equal(image.Config?.Labels?.['org.opencontainers.image.revision'],release.commit)
  assert.equal(image.Config?.Labels?.['org.opencontainers.image.source'],'https://github.com/joaoCarlosGM/pap-saude')
}
