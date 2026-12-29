#!/usr/bin/env bash
# Disposable data only. The service/HTTP lab is a separate gate from the release image.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
root=$PWD
export TSX_TSCONFIG_PATH="$root/tsconfig.json"
export PATH="$root/node_modules/.bin:$PATH"
mode=${1:?use clinical or lms}
case "$mode" in
  clinical) port=3118; db=pap_r02_lab; primary=25443; commercial=25443; professional=25444;;
  lms) port=3860; db=pap_r03_close; primary=16436; commercial=16437; professional=16438;;
  *) exit 64;;
esac
node -e 'require("net").createServer().listen(+process.argv[1],"127.0.0.1",function(){this.close()})' "$port"
unset PAP_H47_DATABASE_URL_FILE PAP_ADMIN_BETA_ONLY RESEND_API_KEY
private=$(mktemp -d)
export R03_AUDIT_DIR="$private/r32"
mkdir -p .test-audit "$private/.local/pap-r03-close"
export POSTGRES_PASSWORD=$(openssl rand -hex 24) R03_DISPOSABLE=$(openssl rand -hex 24)
export PAP_EMAIL_PROVIDER=disabled PAP_EMAIL_EXTERNAL_ENABLED=0 PAP_R03_LAB=1 NEXT_TELEMETRY_DISABLED=1
export PAP_FIRST_ACCESS_E2E=1 AUTH_ALLOWED_ORIGINS=http://127.0.0.1:$port PAP_PUBLIC_URL=http://127.0.0.1:$port
export MFA_SECRET_ENCRYPTION_KEY=$(openssl rand -base64 32) MFA_SECRET_ENCRYPTION_KEY_ID=synthetic-disposable
export R03_RESTART_ID=$(openssl rand -hex 12)
export DATABASE_URL="postgresql://pap_close:$POSTGRES_PASSWORD@127.0.0.1:$primary/$db?schema=public"
export CHROMIUM_PATH=${CHROMIUM_PATH:-$(node -p 'require("@playwright/test").chromium.executablePath()')}
ids=()
source scripts/stability/lab-web.sh
webcmd=(node node_modules/next/dist/bin/next dev --webpack -H 127.0.0.1 -p "$port")
pg=${PG_BINDIR:-$(pg_config --bindir)}
startpg(){
  "$pg/pg_ctl" -D "$private/$1" -o "-h 127.0.0.1 -k $private -p $1" -l "$private/log-$1" -w start
}
stoppg(){
  local rc=0
  for n in "${ids[@]}";do
    if "$pg/pg_ctl" -D "$private/$n" status >/dev/null;then "$pg/pg_ctl" -D "$private/$n" -m fast -w stop || rc=1;fi
  done
  return "$rc"
}
cleanup(){
  local rc=$?
  if [[ -n "${probe:-}" ]] && kill -0 "$probe" 2>/dev/null; then
    kill -TERM "$probe"
    wait "$probe" || rc=1
  fi
  stopweb || rc=1
  stoppg || rc=1
  exit "$rc"
}
trap cleanup EXIT
printf '%s\n' "$POSTGRES_PASSWORD" >"$private/key"
for n in "$primary" "$commercial" "$professional";do
  [[ -d "$private/$n" ]] && continue
  "$pg/initdb" -U pap_close -D "$private/$n" --auth=scram-sha-256 --pwfile="$private/key" --no-locale -E UTF8 >"$private/init-$n"
  ids+=("$n")
  startpg "$n"
done
export PAP_H47_DATABASE_URL="postgresql://pap_h47_runtime:$(openssl rand -hex 24)@127.0.0.1:$commercial/pap_h47_showcase"
export PAP_R03_CLINICAL_URL="postgresql://pap_h47_runtime:$(openssl rand -hex 24)@127.0.0.1:$professional/pap_h47_showcase"
node scripts/stability/lab-database.mjs >"$private/database.log" 2>&1
if [[ "$mode" == lms ]];then
  export NODE_ENV=development PAP_LOCAL_DEMO=1 PAP_LOCAL_PROFILE=r03-close
  (cd "$private"; node --import "$root/node_modules/tsx/dist/loader.mjs" "$root/scripts/local/seed-unified.ts") >"$private/seed.log" 2>&1
  startweb "${webcmd[@]}"
  (cd "$private"; node --import "$root/node_modules/tsx/dist/loader.mjs" "$root/tests/stability/lab-courses.ts" --browser) >"$private/lms.log" 2>&1
  grep '^PASS ' "$private/lms.log"
  exit 0
fi
(
 unset PAP_R03_LAB
 export DATABASE_URL="${DATABASE_URL/pap_r02_lab/pap_p0_registration_test}"
 tsx --test tests/p0-remediation/clinical-registration.integration.test.ts
)
tsx --test --test-concurrency=1 tests/stability/{registration-access,clinical,schema-parity,obstetric-observation,certificate}.test.ts
startweb "${webcmd[@]}"
tsx tests/stability/unit-browser.ts
tsx tests/stability/profile-browser.ts
coproc PROBE { exec node --import tsx tests/stability/stack-restart.ts cycle; }
probe=$PROBE_PID
phase(){
  read -r -t 180 line <&"${PROBE[0]}"
  [[ "$line" == "PASS HTTP $1" ]]
  echo "$line"
}
phase before
stopweb
stoppg
echo offline >&"${PROBE[1]}"
phase offline
for n in "${ids[@]}";do startpg "$n";done
startweb "${webcmd[@]}"
echo after >&"${PROBE[1]}"
phase after
wait "$probe"
probe=
