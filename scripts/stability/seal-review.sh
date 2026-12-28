#!/usr/bin/env bash
set -euo pipefail
umask 077
out="${RUNNER_TEMP:?}/r03-inventory"
sha="${REVIEW_SHA:?}"
[[ "$sha" =~ ^[0-9a-f]{40}$ && "$(git rev-parse HEAD)" == "$sha" ]]
# Export only the three scanned images. Preserve their config IDs.
for kind in web migrator tools; do
  mkdir "$out/source-$kind"
  docker save "pap-admin-beta-$kind:$sha" | tar -C "$out/source-$kind" -xf -
  read -r id _ < "$out/$kind.id"
  node scripts/stability/export-layout.mjs "$out/source-$kind" "$out/$kind" "$sha" "$id"
done
node scripts/stability/oci-review.mjs create "$out" "$sha"
node scripts/stability/oci-review.mjs verify "$out" "$sha"
file="$RUNNER_TEMP/r03-$sha.cms"
tar -C "$out" -cf - web migrator tools {web,migrator,tools}.{id,cdx.json} manifesto-release.json |
  openssl cms -encrypt -binary -stream -outform DER -aes-256-gcm \
    -recip scripts/stability/r03-recipient.pem -keyopt rsa_padding_mode:oaep -out "$file"
sha256sum "$file"
