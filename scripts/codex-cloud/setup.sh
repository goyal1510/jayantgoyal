#!/usr/bin/env bash

set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/lib.sh"

prepare_codex_cloud_workspace

echo "Codex Cloud setup complete: dependencies are locked and Next.js route types are ready."
