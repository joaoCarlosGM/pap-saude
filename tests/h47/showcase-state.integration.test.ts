import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Client } from 'pg'
import { assertDockerEndpoint } from '../../scripts/local/policy.mjs'
import { verifyWorkspaceContract } from '../helpers/workspace-contract'
import { showcaseState } from '../../src/server/demo/showcase-state'
const postgres = 'postgres:16-alpine@sha256:721873c34ceb9f8d8fc265984940dc982404c105f19ad51be9fdc5970a6080ea'
const docker = (args: string[], input?: string) =>
  execFileSync('docker', args, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] }).trim()

test('H47 persists and isolates synthetic activity, handles retries and resets atomically', { timeout: 120000 }, async () => {
  assertDockerEndpoint(process.env.DOCKER_HOST || JSON.parse(docker(['context', 'inspect']))[0].Endpoints.docker.Host)
  const owner = randomUUID()
  const runtimePassword = randomBytes(24).toString('hex')
  const container = docker(['run', '-d', '--rm', '--name', 'pap-h47-test-' + owner, '--label', 'pap.h47.owner=' + owner,
    '--tmpfs', '/var/lib/postgresql/data:rw,size=536870912', '-p', '127.0.0.1::5432',
    '-e', 'POSTGRES_USER=pap_h47_owner', '-e', 'POSTGRES_DB=pap_h47_showcase',
    '-e', 'POSTGRES_PASSWORD=' + randomBytes(24).toString('hex'), postgres])
  try {
    const psql = (sql: string) => docker(['exec', '-i', container, 'psql', '-X', '-U', 'pap_h47_owner',
      '-d', 'pap_h47_showcase', '-v', 'ON_ERROR_STOP=1'], sql)
    let ready = false
    for (let i = 0; i < 90 && !ready; i++) {
      try {
        docker(['exec', container, 'pg_isready', '-h', '127.0.0.1', '-d', 'pap_h47_showcase'])
        ready = true
      } catch { await new Promise(resolve => setTimeout(resolve, 500)) }
    }
    assert.ok(ready)
    psql("CREATE ROLE pap_h47_runtime LOGIN PASSWORD '" + runtimePassword + "';")
    psql(readFileSync('deploy/h47/synthetic-schema.sql', 'utf8'))
    psql(readFileSync('scripts/stability/002-workspace-audit.sql', 'utf8'))
    psql(readFileSync('scripts/stability/003-clinical.sql', 'utf8'))
    psql(readFileSync('scripts/stability/004-longitudinal.sql', 'utf8'))
    const port = JSON.parse(docker(['inspect', '--format', '{{json .NetworkSettings.Ports}}', container]))['5432/tcp'][0].HostPort
    process.env.PAP_H47_DATABASE_URL = 'postgresql://pap_h47_runtime:' + runtimePassword + '@127.0.0.1:' + port + '/pap_h47_showcase'

    const alice = randomUUID(), bob = randomUUID()
    const { initial, change } = await verifyWorkspaceContract(alice,bob)
    const auditCount = (database:string) => Number(docker(['exec',container,'psql','-X','-U','pap_h47_owner','-d',database,'-Atqc',
      'SELECT count(*) FROM h47_showcase.revision_log']))
    const audited = auditCount('pap_h47_showcase')
    assert.ok(audited > 0)
    const exported = execFileSync('docker',['exec',container,'pg_dump','-U','pap_h47_owner','-d','pap_h47_showcase','--format=custom'],{
      stdio:['ignore','pipe','pipe'],
    })
    docker(['exec',container,'createdb','-U','pap_h47_owner','pap_h47_showcase_restore'])
    execFileSync('docker',['exec','-i',container,'pg_restore','-U','pap_h47_owner','-d','pap_h47_showcase_restore',
      '--exit-on-error','--single-transaction'],{input:exported,stdio:['pipe','pipe','pipe']})
    assert.equal(auditCount('pap_h47_showcase_restore'),audited)
    const fingerprint = (database:string) => docker(['exec',container,'psql','-X','-U','pap_h47_owner','-d',database,'-Atqc',
      "SELECT md5((SELECT jsonb_agg(to_jsonb(w) ORDER BY scope) FROM h47_showcase.workspaces w)::text || "+
      "(SELECT jsonb_agg(to_jsonb(d) ORDER BY scope,generation,id) FROM h47_showcase.documents d)::text)"])
    assert.match(fingerprint('pap_h47_showcase'),/^[0-9a-f]{32}$/)
    assert.equal(fingerprint('pap_h47_showcase_restore'),fingerprint('pap_h47_showcase'))
    const reset = { kind: 'reset', generation: initial.generation, operationId: randomUUID() }
    const resetState = await showcaseState(alice, reset)
    assert.deepEqual(resetState.state, initial.state)
    assert.deepEqual(await showcaseState(alice, reset), resetState)
    assert.notEqual(resetState.generation, initial.generation)
    await assert.rejects(showcaseState(alice, change), /SYNTHETIC_GENERATION_CHANGED/)

    const runtime = new Client({ connectionString: process.env.PAP_H47_DATABASE_URL })
    try {
      await runtime.connect()
      assert.equal((await runtime.query('SELECT * FROM h47_showcase.workspaces')).rowCount, 0)
      await assert.rejects(runtime.query('TRUNCATE h47_showcase.workspaces'), /permission denied/)
      await assert.rejects(runtime.query('DELETE FROM h47_showcase.workspaces'), /permission denied/)
      await assert.rejects(runtime.query('SELECT * FROM public.patients'), /does not exist/)
    } finally { await runtime.end() }
  } finally {
    const actual = docker(['inspect', '--format', '{{index .Config.Labels "pap.h47.owner"}}', container])
    assert.equal(actual, owner)
    docker(['stop', container])
  }
})
