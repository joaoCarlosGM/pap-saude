#!/usr/bin/env bash
set -euo pipefail
umask 077
sha="${1:?commit}"
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$sha" ]]
out="${RUNNER_TEMP:?}/r03-inventory"
mkdir -m 700 "$out"
scratch=$(mktemp -d "$out/staging.XXXXXXXX")
trap 'rm -rf -- "$scratch"' EXIT
for kind in web migrator tools; do
  img="pap-admin-beta-$kind:$sha"
  [[ "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$img")" == "$sha" ]]
  docker image inspect --format '{{.Id}} {{.Os}}/{{.Architecture}} {{.Created}}' "$img" | tee "$out/$kind.id"
  read -r id _ < "$out/$kind.id"
  docker save -o "$scratch/image.tar" "$img"
  # Use the same export for provenance and the SBOM. Never resolve a tag twice.
  mkdir "$scratch/source-$kind"
  tar -C "$scratch/source-$kind" -xf "$scratch/image.tar"
  node scripts/stability/export-layout.mjs "$scratch/source-$kind" "$out/$kind" "$sha" "$id"
  docker run --rm -v "$scratch/image.tar:/scan/image.tar:ro" --entrypoint trivy \
    aquasec/trivy:0.76.0@sha256:2416d1f74045b57274df1a340eee6b510cacd73c66a6ccb8da092b117eb7d222 \
    image --input /scan/image.tar --format cyclonedx --offline-scan --skip-db-update --java-db-repository ghcr.io/aquasecurity/trivy-java-db:1 > "$out/$kind.cdx.json"
  node -e 'const j=require(process.argv[1]);if(j.bomFormat!=="CycloneDX"||!j.components?.length)process.exit(1)' "$out/$kind.cdx.json"
  (cd "$out" && sha256sum "$kind.cdx.json" "$kind.id")
  # Exported layers are separate hard links, verified before removing staging.
  rm -f -- "$scratch/image.tar"
  rm -rf -- "$scratch/source-$kind"
  df -h "$out"
done
