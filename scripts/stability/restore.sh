#!/usr/bin/env bash
# Standalone SQL replay rehearsal. Deliberately no access to host DBs.
set -euo pipefail
node --input-type=module -e 'import {execFileSync} from "node:child_process";import {assertDockerEndpoint} from "./scripts/local/policy.mjs";assertDockerEndpoint(process.env.DOCKER_HOST||JSON.parse(execFileSync("docker",["context","inspect"]))[0].Endpoints.docker.Host)'
export POSTGRES_PASSWORD=$(openssl rand -hex 32)
image=postgres@sha256:e7642ac3e515e24afb33f63eb6a21f3326e4c0ae6110129f5ef206ee48502c93
id=$(docker run -d --network none --rm --tmpfs /var/lib/postgresql/data:rw,size=384m -e POSTGRES_PASSWORD "$image")
trap 'docker stop "$id" >/dev/null' EXIT
for n in {1..60}; do
  docker exec "$id" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break
  sleep 1
done
sql(){ docker exec -i "$id" psql -XqAt -v ON_ERROR_STOP=1 -U postgres -d "$1"; }
sql postgres <<'SQL'
CREATE DATABASE pap_h47_showcase;
CREATE DATABASE lab_iam;
CREATE DATABASE restored;
CREATE DATABASE restored_iam;
SQL
printf "CREATE ROLE pap_h47_runtime LOGIN PASSWORD '%s';\n" "$(openssl rand -hex 32)" | sql postgres
sql pap_h47_showcase <deploy/h47/synthetic-schema.sql
sql pap_h47_showcase <scripts/stability/003-clinical.sql
sql pap_h47_showcase <scripts/stability/004-longitudinal.sql
sql pap_h47_showcase <<'SQL'
INSERT INTO h47_showcase.workspaces(scope,generation,state) VALUES (repeat('a',64),gen_random_uuid(),'{"synthetic":true}');
SQL
export LC_ALL=C
count=0
for file in prisma/migrations/[0-9]*/migration.sql; do
  sql lab_iam <"$file" >/dev/null
  count=$((count+1))
done
echo "SQL migrations $count"
docker exec "$id" sh -ec '
for pair in pap_h47_showcase:restored lab_iam:restored_iam;do
  pg_dump -Fc -U postgres -d "${pair%:*}" -f /tmp/check.dump
  sha256sum /tmp/check.dump
  pg_restore --exit-on-error -U postgres -d "${pair#*:}" /tmp/check.dump
done'
check="SELECT md5(string_agg(row_to_json(w)::text,',' ORDER BY scope)) FROM h47_showcase.workspaces w;"
a=$(sql pap_h47_showcase <<<"$check")
test -n "$a" && test "$a" = "$(sql restored <<<"$check")" || exit 1
check="SELECT string_agg(tgname,',' ORDER BY tgname) FROM pg_trigger WHERE NOT tgisinternal AND tgenabled='O';"
a=$(sql lab_iam <<<"$check")
[[ "$a" == *p0_clinical_provenance_immutable_row* && "$a" == *f0410_audit_events_immutable_row* ]]
test "$a" = "$(sql restored_iam <<<"$check")"
echo "PASS restore / synthetic workspace and active triggers"
