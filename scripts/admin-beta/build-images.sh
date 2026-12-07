#!/usr/bin/env bash
set -Eeuo pipefail
SHA="${1:?explicit source SHA required}"
[[ "$SHA" =~ ^[a-f0-9]{40}$ ]] || exit 2
node --input-type=module -e 'import {execFileSync} from "node:child_process"; import {assertDockerEndpoint} from "./scripts/local/policy.mjs"; assertDockerEndpoint(process.env.DOCKER_HOST||JSON.parse(execFileSync("docker",["context","inspect"],{encoding:"utf8"}))[0].Endpoints.docker.Host);'
EXTRA=()
for proxy in HTTP_PROXY HTTPS_PROXY NO_PROXY; do if [[ -n "${!proxy:-}" ]]; then EXTRA+=(--build-arg "$proxy"); fi; done
if [[ -n "${NODE_EXTRA_CA_CERTS:-}" ]]; then EXTRA+=(--secret "id=build_ca,src=${NODE_EXTRA_CA_CERTS}"); fi
BASE_CONTEXT=()
case "${2:-}" in
  --h46)
    # Keep the historical Dockerfiles while pinning the patched Alpine base for H46.
    HISTORICAL_BASE=docker.io/library/node:22-alpine@sha256:0a7108bf6c7bf5de370ffb1a3ed6be93d405b43ff159f681a8d18c0e2bc2e402
    H46_BASE=docker.io/library/node:22-alpine@sha256:4e5e4d771c83a7427bf92fa7706b43a3bb0e0374ff2583319a4af2e46e05e694
    BASE_CONTEXT=(--build-context "$HISTORICAL_BASE=docker-image://$H46_BASE")
    ;;
  '') ;;
  *) exit 2 ;;
esac
LABELS=(--label "org.opencontainers.image.revision=$SHA" --label org.opencontainers.image.source=https://github.com/joaoCarlosGM/pap-saude --label pap.purpose=admin-beta)
docker build "${BASE_CONTEXT[@]}" "${EXTRA[@]}" "${LABELS[@]}" --target builder -t "pap-admin-beta-builder:$SHA" .
docker build "${BASE_CONTEXT[@]}" "${EXTRA[@]}" "${LABELS[@]}" --target runner -t "pap-admin-beta-web:$SHA" .
docker build "${BASE_CONTEXT[@]}" "${EXTRA[@]}" "${LABELS[@]}" --target migrator -t "pap-admin-beta-migrator:$SHA" .
docker build "${BASE_CONTEXT[@]}" "${LABELS[@]}" --build-arg "BETA_BUILDER_IMAGE=pap-admin-beta-builder:$SHA" -f deploy/admin-beta/Dockerfile.tools -t "pap-admin-beta-tools:$SHA" .
