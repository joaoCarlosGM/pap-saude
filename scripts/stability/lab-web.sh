# Sourced by check-lab.sh. Own only the process group started here.
web=
webLog=
webGone(){
  ! ps -eo pgid=,stat= | awk -v g="$1" '$1==g && $2 !~ /^Z/ {live=1} END{exit !live}'
}
stopweb(){
  [[ -n "$web" ]] || return 0
  local pid=$web rc=0
  web=
  if webGone "$pid"; then
    wait "$pid" || rc=$?
    echo "web exited unexpectedly ($rc)" >&2
    return 1
  fi
  kill -TERM -- "-$pid" || return 1
  for i in {1..100}; do
    if webGone "$pid"; then
      wait "$pid" || rc=$?
      [[ "$rc" == 0 || "$rc" == 143 ]] || return "$rc"
      node -e 'require("net").createServer().listen(+process.argv[1],"127.0.0.1",function(){this.close()})' "$port"
      return $?
    fi
    sleep 0.2
  done
  kill -KILL -- "-$pid"
  wait "$pid" || rc=$?
  echo "web shutdown timeout ($rc)" >&2
  return 1
}
startweb(){
  webLog=$(mktemp "$private/web.XXXXXXXX")
  setsid "$@" >"$webLog" 2>&1 &
  web=$!
  for i in {1..90};do
    kill -0 "$web" || return 1
    if grep -q Ready "$webLog" && node -e '
      const s=require("net").connect(+process.argv[1],"127.0.0.1",()=>s.end())
      s.setTimeout(2000,()=>process.exit(1))
      s.on("error",()=>process.exit(1))' "$port";then return 0;fi
    sleep 1
  done
  return 1
}
