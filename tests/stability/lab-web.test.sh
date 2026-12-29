#!/usr/bin/env bash
set -euo pipefail
source scripts/stability/lab-web.sh
private=$(mktemp -d)
trap stopweb EXIT
port=$(node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')
for cycle in 1 2; do
  startweb node -e '
    const {spawn}=require("child_process")
    spawn(process.execPath,["-e","setInterval(()=>{},1000)"],{stdio:"ignore"})
    require("net").createServer(s=>s.end()).listen(+process.argv[1],"127.0.0.1",()=>console.log("Ready"))
  ' "$port"
  pid=$web
  stopweb
  webGone "$pid"
done
startweb node -e 'require("net").createServer(s=>s.end()).listen(+process.argv[1],"127.0.0.1",()=>console.log("Ready"));process.on("SIGTERM",()=>process.exit(17))' "$port"
rc=0
stopweb || rc=$?
[[ "$rc" == 17 ]]
echo 'PASS group restart, port reuse and failed shutdown propagation'
