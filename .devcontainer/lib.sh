#!/usr/bin/env bash

set -euo pipefail

readonly DEVCONTAINER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly REPOSITORY_ROOT="$(cd "${DEVCONTAINER_DIR}/.." && pwd)"
readonly REQUIRED_NODE_VERSION="$(tr -d '[:space:]' < "${REPOSITORY_ROOT}/.nvmrc")"
readonly REQUIRED_PNPM_VERSION=10.34.7

ensure_runtime() {
  if [[ "$(node --version)" != "v${REQUIRED_NODE_VERSION}" ]]; then
    # The base image can lag security releases; refresh existing Codespaces too.
    local nvm_script="${NVM_DIR:-/usr/local/share/nvm}/nvm.sh"
    if [[ ! -s "${nvm_script}" ]]; then
      printf 'Install Node.js %s from .nvmrc before continuing.\n' \
        "${REQUIRED_NODE_VERSION}" >&2
      return 1
    fi
    source "${nvm_script}" --no-use
    nvm install "${REQUIRED_NODE_VERSION}"
    nvm use "${REQUIRED_NODE_VERSION}"
    nvm alias default "${REQUIRED_NODE_VERSION}"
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
