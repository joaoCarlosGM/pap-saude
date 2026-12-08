#!/usr/bin/env bash
set -euo pipefail
[[ $# = 3 ]] || { echo "Usage: $0 owned-loopback-port identity-file known-hosts-file" >&2; exit 2; }
if [[ ! $1 =~ ^[0-9]{4,5}$ ]] || (( 10#$1 < 1024 || 10#$1 > 65535 )); then
  echo "Use an unprivileged port on the disposable loopback target." >&2
  exit 2
fi
[[ -f $2 && -f $3 && ! -L $2 && ! -L $3 ]]
identity=$(realpath -- "$2")
known_hosts=$(realpath -- "$3")
# This rehearsal client cannot name a VPS or forward a connection.
exec ssh -F /dev/null -o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes \
  -o LogLevel=ERROR -o CheckHostIP=yes -o ClearAllForwardings=yes -o ForwardAgent=no \
  -o GlobalKnownHostsFile=/dev/null -o "UserKnownHostsFile=$known_hosts" \
  -p "$((10#$1))" -i "$identity" "pap-h47-rehearsal@127.0.0.1" pap-h47-rehearse
