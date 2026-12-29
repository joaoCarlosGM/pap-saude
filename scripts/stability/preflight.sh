#!/usr/bin/env bash
# Local, offline, independent checks. Raw logs stay private.
set -uo pipefail
umask 077
cd "$(dirname "$0")/../.." || exit 1
out=$(mktemp -d) || exit 1
export PATH="$PWD/node_modules/.bin:$PATH"
echo "Private logs $out"
echo "HEAD $(git rev-parse HEAD)"
failed=0
check(){
  local name=$1 rc=0
  shift
  "$@" >"$out/$name.log" 2>&1 || rc=$?
  printf '%s exit=%d %s\n' "$name" "$rc" "$*"
  if (( rc ));then failed=1;fi
}
for f in scripts/stability/{check-lab,lab-web,runner-check,image-inventory,import-review,seal-review,restore}.sh tests/stability/{lab-web.test,provision-audit}.sh;do
  check "syntax-${f##*/}" bash -n "$f"
done
check beta-syntax node --check tests/beta1/run-isolated.mjs
check history node --input-type=module -e 'import "./scripts/local/upgrade-history.mjs"'
check science git diff --exit-code 1bb9d19 -- prisma/migrations src/server/meows
check sql node --test tests/beta1/row-lock-policy.test.mjs
check isolation node --test tests/vitrine-premium/isolation.test.mjs
check runner node --test tests/stability/{compatibility-ci,preventive}.test.mjs
check transport node --test --test-name-pattern=V15 tests/stability/oci-review.test.mjs
check processes bash tests/stability/lab-web.test.sh
check cms openssl x509 -in scripts/stability/r03-recipient.pem -noout -checkend 0
check lint eslint scripts/stability/oci-review.mjs tests/stability/oci-review.test.mjs tests/beta1/{row-lock-policy.test,run-isolated}.mjs tests/h47/showcase-state.integration.test.ts tests/commercial-beta/h47-parity.ts tests/stability/preventive.test.mjs
check types tsc --noEmit --incremental false
exit "$failed"
