#!/usr/bin/env bash

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

prepare_codex_cloud_workspace

echo "Codex Cloud maintenance complete: cached dependencies and route types match the checked-out branch."
