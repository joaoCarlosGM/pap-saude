#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
test -f .next/standalone/server.js
umask 077
run_dir=$(mktemp -d)
env -u PAP_ID_REVIEW_PROFILE -u PAP_PRIVATE_REVIEW_MOBILE_ORIGIN \
  PAP_PROTOCOLS_EVIDENCE="$run_dir/fixture" \
  node tests/protocols/run-browser.mjs --integrated --serve >"$run_dir/fixture.log" 2>&1 &
fixture_pid=$!
trap 'kill "$fixture_pid" 2>/dev/null || true; wait "$fixture_pid" 2>/dev/null || true' EXIT
origin=''
for ((attempt = 0; attempt < 120; attempt++)); do
  origin=$(sed -nE 's@^Preview sintético: (http://127\.0\.0\.1:[0-9]+)/vitrine/protocolos .*@\1@p' "$run_dir/fixture.log")
  if [[ -n "$origin" ]]; then break; fi
  if ! kill -0 "$fixture_pid" 2>/dev/null; then break; fi
  sleep 1
done
if [[ -z "$origin" ]]; then
  printf 'Fixture did not start. Private diagnostic: %s\n' "$run_dir/fixture.log" >&2
  exit 1
fi
PAP_H47_LOCAL_ORIGIN="$origin" PAP_COMMERCIAL_GREP='H47 presentation parity' \
  node tests/beta1/run-isolated.mjs commercial-browser
