#!/usr/bin/env bash

set -euo pipefail

readonly CODEX_CLOUD_PNPM_VERSION="10.32.1"
readonly CODEX_CLOUD_MINIMUM_NODE_MAJOR="22"

codex_cloud_repo_root() {
  cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd
}

ensure_runtime() {
  if ! command -v node >/dev/null 2>&1; then
    echo "Codex Cloud setup requires Node.js ${CODEX_CLOUD_MINIMUM_NODE_MAJOR} or newer." >&2
    return 1
  fi

  local node_major
  node_major="$(node --version | sed -E 's/^v([0-9]+).*/\1/')"
  if [[ ! "$node_major" =~ ^[0-9]+$ ]] || (( node_major < CODEX_CLOUD_MINIMUM_NODE_MAJOR )); then
    echo "Codex Cloud setup requires Node.js ${CODEX_CLOUD_MINIMUM_NODE_MAJOR} or newer; found $(node --version)." >&2
    return 1
  fi

  if ! command -v corepack >/dev/null 2>&1; then
    echo "Codex Cloud setup requires Corepack so the repository-pinned pnpm version can be activated." >&2
    return 1
  fi

  if ! command -v pnpm >/dev/null 2>&1 || [[ "$(pnpm --version)" != "$CODEX_CLOUD_PNPM_VERSION" ]]; then
    corepack enable
    corepack prepare "pnpm@${CODEX_CLOUD_PNPM_VERSION}" --activate
  fi

  if [[ "$(pnpm --version)" != "$CODEX_CLOUD_PNPM_VERSION" ]]; then
    echo "Expected pnpm ${CODEX_CLOUD_PNPM_VERSION}; found $(pnpm --version)." >&2
    return 1
  fi
}

install_dependencies() {
  pnpm install --frozen-lockfile --prefer-offline
}

generate_route_types() {
  local workspace
  local -a web_workspaces=(
    "@jayantgoyal/portfolio-web"
    "@jayantgoyal/studio-web"
    "@jayantgoyal/admin-web"
    "@jayantgoyal/auth-web"
  )

  for workspace in "${web_workspaces[@]}"; do
    pnpm --filter "$workspace" exec next typegen
  done
}

prepare_codex_cloud_workspace() {
  local repo_root
  repo_root="$(codex_cloud_repo_root)"
  cd "$repo_root"

  ensure_runtime
  install_dependencies
  generate_route_types
}
