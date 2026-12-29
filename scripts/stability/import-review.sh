#!/usr/bin/env bash
# Local OCI transport only. No registry, daemon, rebuild or production target.
set -euo pipefail
umask 077
dir=${1:?verified inventory}
sha=${2:?revision}
node scripts/stability/oci-review.mjs verify "$dir" "$sha" >/dev/null
target=$(mktemp -d)
trap 'rm -rf -- "$target"' EXIT
for kind in web migrator tools;do
  skopeo copy --all --preserve-digests "oci:$dir/$kind" "oci:$target/$kind:review"
  node --input-type=module - "$dir" "$target" "$kind" <<'JS'
import {readFileSync} from 'node:fs'
import {verifyImported} from './scripts/stability/oci-review.mjs'
const [dir,target,kind]=process.argv.slice(2)
const report=JSON.parse(readFileSync(dir+'/manifesto-release.json'))
const image=report.images[kind]
await verifyImported(target+'/'+kind,report.commit,image)
console.log('PASS OCI import',kind,image.platformManifest)
JS
  rm -rf -- "$target/$kind"
done
