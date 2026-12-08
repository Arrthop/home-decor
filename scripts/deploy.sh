#!/usr/bin/env bash
# Publish the site: build, then commit the built files to `main`, which GitHub Pages serves as-is.
# The source code lives on the `source` branch.
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
git push origin HEAD:source
tmp="$(mktemp -d)"
git fetch -q origin main
git worktree add -q --detach "$tmp" origin/main
find "$tmp" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$tmp/"
touch "$tmp/.nojekyll"   # serve the _astro/ folder; Jekyll would skip it
src="$(git rev-parse --short HEAD)"
git -C "$tmp" add -A
git -C "$tmp" commit -q -m "deploy: site built from source@$src" || echo "Nothing changed."
git -C "$tmp" push -q origin HEAD:main
git worktree remove --force "$tmp"
echo "Published source@$src to main."
