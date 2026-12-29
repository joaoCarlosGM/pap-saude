#!/usr/bin/env bash
set -euo pipefail
umask 077
out="${RUNNER_TEMP:?}/r03-inventory"
sha="${REVIEW_SHA:?}"
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$sha" ]]
# Recheck the layouts produced from the exact archives scanned by Trivy.
node scripts/stability/oci-review.mjs create "$out" "$sha"
node scripts/stability/oci-review.mjs verify "$out" "$sha"
bash scripts/stability/import-review.sh "$out" "$sha"
file="$RUNNER_TEMP/r03-$sha.cms"
tar -C "$out" -cf - web migrator tools {web,migrator,tools}.{id,cdx.json} manifesto-release.json |
  openssl cms -encrypt -binary -stream -outform DER -aes-256-gcm \
    -recip scripts/stability/r03-recipient.pem -keyopt rsa_padding_mode:oaep -out "$file"
sha256sum "$file"
