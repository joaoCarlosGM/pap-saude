import {committedInputs,schemaInputs,verifyFiles} from '../stability/persistence-inputs.mjs'
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const sha = /^[0-9a-f]{40}$/;
const digest = /^sha256:[0-9a-f]{64}$/;
const repositories = {
  web: 'ghcr.io/joaocarlosgm/pap-saude-admin-beta',
  migrator: 'ghcr.io/joaocarlosgm/pap-saude-admin-beta-migrator',
  tools: 'ghcr.io/joaocarlosgm/pap-saude-admin-beta-tools',
};

const sources = {
  schema: ['prisma/schema.prisma', 'prisma/migrations', 'deploy/admin-beta/migration-manifest.json', 'deploy/h47/synthetic-schema.sql'],
  fixtures: ['src/features/vitrine-premium/lib/demo/fixtures.ts', 'src/features/vitrine-premium/lib/scenario-appointments.ts'],
  assets: ['public', 'src/app/fonts'],
  environment: [
    'Dockerfile', 'deploy/admin-beta/Dockerfile.tools', 'deploy/admin-beta/compose.yml',
    'deploy/admin-beta/entrypoint.mjs', 'deploy/admin-beta/nginx.conf',
    'deploy/admin-beta/routes.commercial.map.conf', 'deploy/admin-beta/runtime-acl.psql',
    'scripts/admin-beta/build-images.sh', 'deploy/h47/routes.map.conf',
  ],
};

const hash = value => 'sha256:' + createHash('sha256').update(value).digest('hex');

function git(cwd, args) {
  return execFileSync('git', args, { cwd });
}

export function releaseIdentity({ cwd, commit, images, evidence }) {
  assert.match(commit, sha, 'Use a full, lowercase commit SHA');
  assert.equal(git(cwd, ['rev-parse', '--verify', commit + '^{commit}']).toString().trim(), commit);
  assert.deepEqual(Object.keys(images).sort(), Object.keys(repositories).sort());
  for (const [kind, repository] of Object.entries(repositories)) {
    const [path, imageDigest, extra] = images[kind].split('@');
    assert.equal(path, repository, kind);
    assert.match(imageDigest ?? '', digest, kind);
    assert.equal(extra, undefined, kind);
  }

  const tree = git(cwd, ['rev-parse', commit + '^{tree}']).toString().trim();
  const sourceDigests = Object.fromEntries(Object.entries(sources).map(([name, paths]) => {
    // Git's NUL-delimited tree entries bind each path, mode and blob ID.
    for (const path of paths) git(cwd, ['cat-file', '-e', commit + ':' + path]);
    return [name, hash(git(cwd, ['ls-tree', '-rz', commit, '--', ...paths]))];
  }));
  return { version: 1, commit, tree, platform: 'linux/amd64', images, sources: sourceDigests, evidence: hash(evidence) };
}

// A review bundle contains no registry authorization. Conversion requires separate
// observed repository digests and binds the unmodified review as evidence.
export function releaseFromReview({cwd,commit,images,evidence}){
  const base=releaseIdentity({cwd,commit,images,evidence})
  const review=JSON.parse(evidence)
  assert.equal(review.commit,commit)
  assert.equal(review.tree,base.tree)
  assert.match(review.build,/^[0-9]+$/)
  assert.equal(review.database,git(cwd,['rev-parse',commit+':prisma/migrations']).toString().trim())
  verifyFiles(review.files,committedInputs(cwd,commit))
  assert.deepEqual(Object.keys(review.images).sort(),Object.keys(repositories).sort())
  for(const [kind,descriptor] of Object.entries(review.images)){
    assert.equal(descriptor.platform,base.platform)
    for(const key of ['platformManifest','configDigest','layoutDigest','sbom'])assert.match(descriptor[key],digest)
    assert.ok(Array.isArray(descriptor.layerDigests)&&descriptor.layerDigests.length)
    for(const layer of descriptor.layerDigests)assert.match(layer,digest)
    if(descriptor.indexDigest!==null)assert.match(descriptor.indexDigest,digest)
    const root=descriptor.indexDigest??descriptor.platformManifest
    assert.equal(descriptor.localIdKind,descriptor.indexDigest?'index':'config')
    assert.equal(descriptor.localId,descriptor.indexDigest??descriptor.configDigest)
    assert.equal(images[kind],repositories[kind]+'@'+root)
    if(descriptor.registryDigest!==null)assert.equal(descriptor.registryDigest,root)
  }
  return {...base,version:2,build:review.build,oci:review.images,inputs:review.files,
    sources:{...base.sources,schema:hash(git(cwd,['ls-tree','-rz',commit,'--',...schemaInputs]))}}
}

export function verifyReleaseIdentity({ cwd, manifestBytes, expectedCommit, expectedManifestDigest, evidence }) {
  assert.match(expectedManifestDigest, digest);
  assert.equal(hash(manifestBytes), expectedManifestDigest, 'The reviewed manifest changed');
  const manifest = JSON.parse(manifestBytes);
  assert.equal(manifest.commit, expectedCommit, 'The selected candidate SHA changed');
  const rebuild=manifest.version===2?releaseFromReview:releaseIdentity
  assert.deepEqual(manifest, rebuild({ cwd, commit: expectedCommit, images: manifest.images, evidence }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , action, commit, evidencePath, publicationPath, expectedManifestDigest] = process.argv;
    const input = readFileSync(publicationPath);
    const evidence = readFileSync(evidencePath);
    if (action === 'create' || action === 'from-review') {
      assert.equal(process.argv.length, 6);
      const build=action==='from-review'?releaseFromReview:releaseIdentity
      const manifest = build({ cwd: process.cwd(), commit, images: JSON.parse(input), evidence });
      console.log(JSON.stringify(manifest, null, 2));
    } else {
      assert.equal(action, 'verify');
      assert.equal(process.argv.length, 7);
      verifyReleaseIdentity({ cwd: process.cwd(), manifestBytes: input, expectedCommit: commit, expectedManifestDigest, evidence });
      console.log('Release identity matches the selected commit and evidence.');
    }
  } catch {
    console.error('Release identity rejected. Verify the SHA, evidence and three immutable GHCR references.');
    process.exitCode = 1;
  }
}
