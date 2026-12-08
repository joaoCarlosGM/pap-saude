import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { verifyReleaseIdentity } from './release-identity.mjs';
import { assertDockerEndpoint } from '../local/policy.mjs';

try {
  if (process.argv.length !== 5) throw Error('Use: node scripts/h47/wsl-homologar.mjs manifest.json evidence.json sha256:<reviewed-digest>');
  const [, , manifestPath, evidencePath, expectedManifestDigest] = process.argv;
  const cwd = process.cwd();
  const git = args => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  if (git(['status','--porcelain'])) throw Error('H47 requires a clean checkout');
  const expectedCommit = git(['rev-parse','HEAD']);
  const evidence = readFileSync(evidencePath), manifestBytes = readFileSync(manifestPath);
  verifyReleaseIdentity({ cwd, manifestBytes, expectedCommit, expectedManifestDigest, evidence });
  assertDockerEndpoint(process.env.DOCKER_HOST || JSON.parse(execFileSync('docker',['context','inspect'],{encoding:'utf8'}))[0].Endpoints.docker.Host);
  const { images } = JSON.parse(manifestBytes);
  for (const image of Object.values(images)) {
    execFileSync('docker',['pull',image],{stdio:'inherit'});
    const labels = JSON.parse(execFileSync('docker',['image','inspect','--format','{{json .Config.Labels}}',image],{encoding:'utf8'}));
    if (labels['org.opencontainers.image.revision'] !== expectedCommit ||
        labels['org.opencontainers.image.source'] !== 'https://github.com/joaoCarlosGM/pap-saude') throw Error('H47 image identity mismatch');
  }
  execFileSync('npm',['ci'],{stdio:'inherit'});
  const env = { ...process.env, DATABASE_URL:'postgresql://build_no_connect:unused@127.0.0.1:1/beta_build_only' };
  execFileSync('npx',['--no-install','prisma','generate'],{stdio:'inherit',env});
  const result = spawnSync(process.execPath,['tests/beta1/run-isolated.mjs','commercial-browser'],{
    stdio:'inherit',env:{...env,PAP_H47_TEST:'1',PAP_H47_WEB_IMAGE:images.web,PAP_COMMERCIAL_GREP:'H47 canonical'},
  });
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error instanceof Error ? error.message : 'H47 acceptance refused');
  process.exitCode = 1;
}
