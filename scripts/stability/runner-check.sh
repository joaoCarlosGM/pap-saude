#!/usr/bin/env bash
# Runner only. Use the installed PostgreSQL distribution, including server tools.
set -euo pipefail
[[ "$GITHUB_ACTIONS" == true && $(uname -m) == x86_64 && $EUID != 0 ]]
node -e 'require("node:assert/strict").equal(process.versions.node.split(".")[0],"24")'
npm --version
node -p 'require("prisma/package.json").version'
docker version
docker buildx version
docker buildx inspect
openssl version
openssl x509 -checkend 0 -noout -in scripts/stability/r03-recipient.pem
command -v setsid
command -v timeout
command -v tar
skopeo --version
pg=$(pg_config --bindir)
if [[ ! -x "$pg/initdb" && -x /usr/lib/postgresql/16/bin/initdb ]];then
  pg=/usr/lib/postgresql/16/bin
fi
for name in postgres pg_ctl initdb; do "$pg/$name" --version; done
echo "PG_BINDIR=$pg" >> "$GITHUB_ENV"
df -h "$RUNNER_TEMP" .
