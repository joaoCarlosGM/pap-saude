import {checkCompose, checkRunning, checkImage} from '../../scripts/stability/identity.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyReleaseIdentity } from '../../scripts/h47/release-identity.mjs';
import { assertDockerEndpoint } from '../../scripts/local/policy.mjs';

export async function promote({ previous, candidate, operations }) {
  assert.notEqual(candidate.commit, previous.commit, 'The candidate is already installed');
  assert.equal(candidate.sources.schema, previous.sources.schema, 'Changed schema requires a separately reviewed recovery plan');
  await operations.pull(candidate);
  await operations.pull(previous);
  await operations.backup();
  await operations.migrate(candidate);
  try {
    await operations.switchWeb(candidate);
    await operations.smoke();
    await operations.record(candidate);
  } catch (error) {
    try {
      await operations.switchWeb(previous);
      await operations.smoke();
    } catch {
      throw new Error('H47_ROLLBACK_FAILED', { cause: error });
    }
    throw new Error('H47_CANDIDATE_ROLLED_BACK', { cause: error });
  }
}

const hash = data => createHash('sha256').update(data).digest('hex');
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));

function stagingTarget(path) {
  const root = resolve(path);
  assert.match(root, /^\/tmp\/pap-h47-staging-[a-zA-Z0-9]+$/, 'Disposable staging only');
  assert.equal(realpathSync(root), root, 'Staging path cannot be redirected');
  const stat = lstatSync(root);
  assert.ok(stat.isDirectory() && stat.uid === process.getuid() && (stat.mode & 0o077) === 0);
  const target = readJson(join(root, 'target.json'));
  assert.equal(target.kind, 'H47_DISPOSABLE_STAGING_V1');
  assert.match(target.project, /^pap-h47-staging-[a-z0-9]+$/);
  assert.ok(Number.isInteger(target.port) && target.port >= 1024 && target.port <= 65535);
  return { root, project: target.project, port: target.port };
}

async function runStaging(path) {
  const target = stagingTarget(path);
  const cwd = process.cwd(), { root } = target;
  const lock = join(root, 'promotion.lock');
  writeFileSync(lock, process.pid + '\n', { flag: 'wx', mode: 0o600 });
  let releaseLock = false;
  try {
    const approved = readJson(join(root, 'approved.json'));
    const current = readJson(join(root, 'current.json'));
    assert.equal(approved.scope, 'commercial');
    assert.equal(approved.target, target.project);
    const candidateBytes = readFileSync(join(root, 'manifest.json'));
    const evidence = readFileSync(join(root, 'evidence.json'));
    verifyReleaseIdentity({ cwd, manifestBytes:candidateBytes, evidence, expectedCommit:approved.commit,
      expectedManifestDigest:approved.manifestDigest });
    const candidate = JSON.parse(candidateBytes), previous = current.manifest;
    assert.equal(candidate.version,2,'Promotion requires a bound OCI review')
    verifyReleaseIdentity({ cwd, manifestBytes:Buffer.from(JSON.stringify(previous)), evidence:Buffer.from(current.evidence,'base64'),
      expectedCommit:current.commit, expectedManifestDigest:current.manifestDigest });
    const docker = (args, options={}) => execFileSync('docker',args,{maxBuffer:128*1024*1024,...options});
    const endpoint = process.env.DOCKER_HOST || JSON.parse(docker(['context','inspect']).toString())[0].Endpoints.docker.Host;
    assertDockerEndpoint(endpoint);
    const compose = (release,args,options={}) => docker(['compose','--project-name',target.project,'--env-file',join(root,'stack.env'),
      '-f',join(root,'compose.yml'),...args],{...options,env:{
      ...process.env, BETA_WEB_IMAGE:release.images.web, BETA_MIGRATOR_IMAGE:release.images.migrator, BETA_TOOLS_IMAGE:release.images.tools,
    }});
    for (const release of [previous,candidate]) {
      checkCompose(JSON.parse(compose(release,['config','--format','json'])),release);
    }
    const pull = release => {
      for (const [kind,image] of Object.entries(release.images)) {
        docker(['pull',image]);
        const [inspected]=JSON.parse(docker(['image','inspect',image]))
        checkImage(inspected,release,kind)
        const labels=inspected.Config.Labels
        assert.equal(labels['org.opencontainers.image.revision'],release.commit);
        assert.equal(labels['org.opencontainers.image.source'],'https://github.com/joaoCarlosGM/pap-saude');
      }
    };
    const backup = () => {
      const directory = join(root,'backup-'+candidate.commit);
      mkdirSync(directory,{mode:0o700});
      for (const [service,role,database] of [['beta-db','pap_beta_owner','pap_admin_beta'],
        ['showcase-db','pap_h47_owner','pap_h47_showcase']]) {
        const dump = compose(previous,['exec','-T',service,'pg_dump','-U',role,'-d',database,'--format=custom']);
        compose(previous,['exec','-T',service,'pg_restore','--list'],{input:dump});
        writeFileSync(join(directory,database+'.dump'),dump,{mode:0o600,flag:'wx'});
        writeFileSync(join(directory,database+'.sha256'),hash(dump)+'\n',{mode:0o600,flag:'wx'});
      }
    };
    const migrate = release => {
      compose(release,['run','--rm','--no-deps','migrate']);
      compose(release,['run','--rm','--no-deps','tools','node','/beta/entrypoint.mjs','verify']);
    };
    const switchWeb = release => {
      compose(release,['up','-d','--no-build','--pull','never','--no-deps','--force-recreate','web']);
      const id = compose(release,['ps','-q','web']).toString().trim();
      assert.match(id,/^[a-f0-9]{12,64}$/);
      const [container] = JSON.parse(docker(['inspect',id]));
      const [image] = JSON.parse(docker(['image','inspect',release.images.web]));
      checkRunning(container,image,release);
    };
    const smoke = async () => {
      for (let attempt=0;attempt<20;attempt++) {
        try {
          const response = await fetch('http://127.0.0.1:'+target.port+'/api/health',{
            redirect:'error',signal:AbortSignal.timeout(2000),
          });
          if (response.ok) return;
        } catch {}
        await new Promise(r=>setTimeout(r,1000));
      }
      throw Error('H47_STAGING_HEALTH_FAILED');
    };
    const record = manifest => {
      const bytes = Buffer.from(JSON.stringify(manifest));
      const next = { manifest, manifestDigest:'sha256:'+hash(bytes), commit:manifest.commit, evidence:evidence.toString('base64') };
      const temporary = join(root,'current.next.json');
      writeFileSync(temporary,JSON.stringify(next)+'\n',{flag:'wx',mode:0o600});
      renameSync(temporary,join(root,'current.json'));
    };
    await promote({previous,candidate,operations:{pull,backup,migrate,switchWeb,smoke,record}});
    releaseLock = true;
  } catch (error) {
    releaseLock = error.message === 'H47_CANDIDATE_ROLLED_BACK';
    throw error;
  } finally {
    if (releaseLock) unlinkSync(lock);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    assert.equal(process.env.SSH_ORIGINAL_COMMAND ?? 'pap-h47-rehearse', 'pap-h47-rehearse');
    assert.ok(process.env.PAP_H47_STAGING_ROOT, 'Disposable target is required');
    await runStaging(process.env.PAP_H47_STAGING_ROOT);
    console.log('H47 disposable staging promotion passed.');
  } catch (error) {
    const result = ['H47_CANDIDATE_ROLLED_BACK','H47_ROLLBACK_FAILED'].includes(error.message) ? error.message : 'H47_STAGING_REFUSED';
    console.error(result);
    process.exitCode = 1;
  }
}
