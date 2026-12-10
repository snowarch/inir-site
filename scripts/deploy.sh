#!/usr/bin/env bash
# Trigger the same verified publication pipeline as an automatic deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -n $(git status --porcelain) || $(git rev-parse HEAD) != $(git ls-remote origin refs/heads/main | cut -f1) ]]; then
  echo "Deploy requires a clean checkout of the published main revision." >&2
  exit 1
fi
gh workflow run deploy.yml --ref main
echo "Deployment requested; verify the workflow's result before claiming publication."
