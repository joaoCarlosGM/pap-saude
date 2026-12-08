import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { verifyReleaseIdentity } from './release-identity.mjs';

const sha = /^[0-9a-f]{40}$/;

export function verifyMerge({ cwd, manifestBytes, evidence, candidate, manifestDigest, targetHead, merge }) {
  for (const ref of [candidate, targetHead, merge]) assert.match(ref, sha);
  verifyReleaseIdentity({ cwd, manifestBytes, evidence, expectedCommit:candidate, expectedManifestDigest:manifestDigest });
  const git = args => execFileSync('git', args, { cwd, encoding:'utf8' }).trim();
  const [actual, ...parents] = git(['rev-list','--parents','-n','1',merge]).split(' ');
  assert.equal(actual, merge);
  assert.deepEqual(parents, [targetHead,candidate], 'Target HEAD or reviewed candidate changed');
  assert.equal(git(['rev-parse',merge+'^{tree}']), JSON.parse(manifestBytes).tree, 'Integration changed the approved tree');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    assert.equal(process.argv.length,8);
    const [, , manifest,evidence,manifestDigest,candidate,targetHead,merge] = process.argv;
    verifyMerge({cwd:process.cwd(),manifestBytes:readFileSync(manifest),evidence:readFileSync(evidence),
      manifestDigest,candidate,targetHead,merge});
    console.log('Integration preserves the reviewed tree and expected parents.');
  } catch {
    console.error('H47 integration rejected.');
    process.exitCode = 1;
  }
}
