#!/usr/bin/env bash

set -euo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

printf 'Preparing the jayantgoyal Codespace...\n'
prepare_workspace
printf 'Codespace setup complete. Run pnpm dev:codespaces:<product> to start one client.\n'
