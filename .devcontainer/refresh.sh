#!/usr/bin/env bash

set -euo pipefail

source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib.sh"

printf 'Refreshing dependencies and generated route types for the current branch...\n'
prepare_workspace
printf 'Codespace refresh complete.\n'
