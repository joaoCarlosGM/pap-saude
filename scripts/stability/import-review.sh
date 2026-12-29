#!/usr/bin/env bash
# Local OCI transport only. No registry, daemon, rebuild or production target.
set -euo pipefail
umask 077
dir=${1:?verified inventory}
sha=${2:?revision}
node scripts/stability/oci-review.mjs verify "$dir" "$sha" >/dev/null
target=$(mktemp -d)
for kind in web migrator tools;do
  skopeo copy --all --preserve-digests "oci:$dir/$kind" "oci:$target/$kind:review"
  node --input-type=module - "$dir" "$target" "$kind" <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {verifyLayout} from './scripts/stability/oci-review.mjs'
const [dir,target,kind]=process.argv.slice(2)
const report=JSON.parse(readFileSync(dir+'/manifesto-release.json'))
const image=report.images[kind]
const imported=await verifyLayout(target+'/'+kind,report.commit,image.localId)
// Transport index.json may carry a new local name. Image descriptors remain immutable.
for(const key of Object.keys(imported)){
  if(key!=='layoutDigest')assert.deepEqual(imported[key],image[key])
}
console.log('PASS OCI import',kind,image.platformManifest)
JS
done
