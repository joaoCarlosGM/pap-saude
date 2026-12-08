import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { adminBetaPathAllowed } from '../../src/lib/admin-beta-policy'
import { nginxRouteMap } from '../../scripts/admin-beta/render-nginx'
import { showcasePersistenceEnabled } from '../../src/server/demo/showcase-state'

test('H47 routes remain closed unless both Commercial and the synthetic store are enabled', () => {
  const options = { commercialEnabled: true, syntheticEnabled: true }
  const explicit = readFileSync('deploy/h47/routes.map.conf','utf8')
  assert.equal(explicit, nginxRouteMap(options))
  const actual = [
    ['/api/showcase-state','GET'], ['/api/showcase-state','POST'],
    ['/api/showcase-state/cartao/550e8400-e29b-41d4-a716-446655440000','GET'],
    ['/api/showcase-state/documento/550e8400-e29b-41d4-a716-446655440000','GET'],
  ]
  for (const [path, method] of actual) {
    assert.ok(adminBetaPathAllowed(path,method,false,true,true))
    assert.ok(!adminBetaPathAllowed(path,method,false,true,false))
    assert.ok(!adminBetaPathAllowed(path,method,false,false,true))
    assert.ok(!adminBetaPathAllowed(path,'DELETE',false,true,true))
  }
  for (const path of ['/homologacao/carteirinhas','/api/showcase-state/unknown','/api/showcase-state/cartao/invalid',
    '/api/showcase-state/documento/invalid','/api/vitrine/dashboard','/api/clinical/patients','/api/showcase-state/%252e%252e']) {
    for (const method of ['GET','POST']) assert.ok(!adminBetaPathAllowed(path,method,false,true,true), path)
  }
  for (const value of [undefined,'','0','true']) assert.equal(showcasePersistenceEnabled({
    PAP_ADMIN_BETA_ONLY:'1', PAP_BETA_COMMERCIAL_ENABLED:'1', PAP_H47_SYNTHETIC_ENABLED:value,
  }),false)
  assert.equal(showcasePersistenceEnabled({PAP_H47_SYNTHETIC_ENABLED:'1'}),false)
})
