#!/usr/bin/env bash
# Fresh clone to runnable. Safe to re-run.
set -euo pipefail
cd "$(dirname "$0")/.."

required=$(cat .nvmrc)
current=$(node -p 'process.versions.node.split(".")[0]')
if [ "$current" -lt "$required" ]; then
  echo "Node $required or newer is required, but this is $current." >&2
  exit 1
fi

npm install

echo "Ready. Run: npm run dev"
