#!/usr/bin/env bash

set -euo pipefail

readonly DEVCONTAINER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly REPOSITORY_ROOT="$(cd "${DEVCONTAINER_DIR}/.." && pwd)"
readonly REQUIRED_NODE_MAJOR=22
readonly REQUIRED_PNPM_VERSION=10.32.1

ensure_runtime() {
  local node_major
  node_major="$(node --version | sed -E 's/^v([0-9]+).*/\1/')"

  if [[ ! "${node_major}" =~ ^[0-9]+$ ]] || ((node_major < REQUIRED_NODE_MAJOR)); then
    printf 'Node.js %s or newer is required; found %s.\n' \
      "${REQUIRED_NODE_MAJOR}" "$(node --version)" >&2
    return 1
  fi

  local pnpm_version
  pnpm_version="$(pnpm --version 2>/dev/null || true)"
  if [[ "${pnpm_version}" == "${REQUIRED_PNPM_VERSION}" ]]; then
    return
  fi

  mkdir -p "${HOME}/.local/bin"
  corepack prepare "pnpm@${REQUIRED_PNPM_VERSION}" --activate
  corepack enable pnpm --install-directory "${HOME}/.local/bin"
  export PATH="${HOME}/.local/bin:${PATH}"

  pnpm_version="$(pnpm --version)"
  if [[ "${pnpm_version}" != "${REQUIRED_PNPM_VERSION}" ]]; then
    printf 'pnpm %s is required; found %s.\n' \
      "${REQUIRED_PNPM_VERSION}" "${pnpm_version}" >&2
    return 1
  fi
}

install_dependencies() {
  pnpm install --frozen-lockfile --prefer-offline
}

generate_route_types() {
  local workspace
  local workspaces=(
    '@jayantgoyal/portfolio-web'
    '@jayantgoyal/studio-web'
    '@jayantgoyal/admin-web'
    '@jayantgoyal/auth-web'
  )

  for workspace in "${workspaces[@]}"; do
    pnpm --filter "${workspace}" exec next typegen
  done
}

prepare_workspace() {
  cd "${REPOSITORY_ROOT}"
  ensure_runtime
  install_dependencies
  generate_route_types
}
