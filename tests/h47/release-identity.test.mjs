import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { releaseIdentity, verifyReleaseIdentity } from '../../scripts/h47/release-identity.mjs';

const cwd = process.cwd();
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
const evidence = Buffer.from('Synthetic local test evidence');
const images = Object.fromEntries(Object.entries({ web: '', migrator: '-migrator', tools: '-tools' })
  .map(([kind, suffix], index) => [kind, 'ghcr.io/joaocarlosgm/pap-saude-admin-beta' + suffix + '@sha256:' + String(index).repeat(64)]));

test('H47 binds release inputs to a committed Git tree and evidence bytes', () => {
  const manifest = releaseIdentity({ cwd, commit, images, evidence });
  const tree = execFileSync('git', ['rev-parse', commit + '^{tree}'], { cwd, encoding: 'utf8' }).trim();
  assert.equal(manifest.tree, tree);
  const manifestBytes = Buffer.from(JSON.stringify(manifest));
  const approvedDigest = 'sha256:' + createHash('sha256').update(manifestBytes).digest('hex');
  const input = { cwd, manifestBytes, expectedCommit: commit, expectedManifestDigest: approvedDigest, evidence };
  assert.doesNotThrow(() => verifyReleaseIdentity(input));
  for (const key of Object.keys(manifest.sources)) {
    const altered = { ...manifest, sources: { ...manifest.sources, [key]: 'sha256:' + 'f'.repeat(64) } };
    assert.throws(() => verifyReleaseIdentity({ ...input, manifestBytes: Buffer.from(JSON.stringify(altered)) }));
  }
  const substituted = { ...manifest, images: { ...images, web: images.web.replace(/0{64}$/, 'f'.repeat(64)) } };
  assert.throws(() => verifyReleaseIdentity({ ...input, manifestBytes: Buffer.from(JSON.stringify(substituted)) }));
  assert.throws(() => verifyReleaseIdentity({ ...input, expectedCommit: 'a'.repeat(40) }));
  assert.throws(() => verifyReleaseIdentity({ ...input, evidence: Buffer.from('different') }));

});

test('H47 accepts exactly the three fixed repositories addressed by immutable digest', () => {
  for (const web of [images.migrator, images.web.split('@')[0] + ':latest', 'localhost/test@sha256:' + '0'.repeat(64)]) {
    assert.throws(() => releaseIdentity({ cwd, commit, images: { ...images, web }, evidence }));
  }
  assert.throws(() => releaseIdentity({ cwd, commit, images: { web: images.web }, evidence }));
  assert.throws(() => releaseIdentity({ cwd, commit: 'HEAD', images, evidence }));
});

test('H47 integration verifies both parents and the exact approved tree without updating a ref', async () => {
  const { verifyMerge } = await import('../../scripts/h47/verify-merge.mjs');
  const env = { ...process.env, GIT_AUTHOR_NAME:'Synthetic CI', GIT_AUTHOR_EMAIL:'release@synthetic.invalid',
    GIT_COMMITTER_NAME:'Synthetic CI', GIT_COMMITTER_EMAIL:'release@synthetic.invalid' };
  const git = args => execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim();
  const manifest = releaseIdentity({cwd,commit,images,evidence});
  const older = git(['rev-parse',commit+'^']);
  const merge = git(['commit-tree',manifest.tree,'-p',older,'-p',commit,'-m','Disposable hypothetical merge']);
  const manifestBytes = Buffer.from(JSON.stringify(manifest));
  const manifestDigest = 'sha256:' + createHash('sha256').update(manifestBytes).digest('hex');
  const input = { cwd, manifestBytes, evidence, manifestDigest, candidate:commit, targetHead:older, merge };
  assert.doesNotThrow(() => verifyMerge(input));
  assert.throws(() => verifyMerge({...input,targetHead:commit}),/HEAD/);
  const wrongTree = git(['commit-tree',older+'^{tree}','-p',older,'-p',commit,'-m','Tree mismatch']);
  assert.throws(() => verifyMerge({...input,merge:wrongTree}),/approved tree/);
});
