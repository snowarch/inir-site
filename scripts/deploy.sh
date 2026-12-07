#!/usr/bin/env bash
# Builds the site and publishes dist/ to the gh-pages branch, which GitHub Pages serves.
# CI does the same on every push; this is for publishing from a local checkout.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE_BASE="${SITE_BASE:-/}" npm run build
touch dist/.nojekyll
remote="$(git remote get-url origin)"
name="$(git config user.name)"; email="$(git config user.email)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
# The local publication path has the same immutable-version gate as CI.
git fetch --quiet --depth=1 origin gh-pages
baseline=$(git rev-parse FETCH_HEAD)
git archive FETCH_HEAD hub/index.json hub/packages hub/prerelease/index.json hub/prerelease/packages | tar -x -C "$work"
python3 scripts/check-hub-versions.py "$work/hub/index.json" "$work/hub/prerelease/index.json" dist/hub/index.json dist/hub/prerelease/index.json
# Only the verified candidate is staged below.
rm -r "$work/hub"
cp -r dist/. "$work"
cd "$work"
git init -q -b gh-pages
git add -A
git -c user.name="$name" -c user.email="$email" commit -q -m "build: publish site"
git push -q --force-with-lease="refs/heads/gh-pages:$baseline" "$remote" gh-pages
echo "Published to gh-pages."
