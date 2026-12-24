#!/usr/bin/env bash
# Builds a single-folder preview (preview/) that the claude.ai page host accepts:
# relative paths, and the _next folder renamed to nx (names starting with _ are reserved there).
set -euo pipefail
cd "$(dirname "$0")/.."
PREVIEW=1 npx next build
rm -rf preview && cp -r out preview && cd preview
sed -i 's#_next/static/#nx/static/#g; s#"\./_next/"#"./nx/"#g' index.html _next/static/chunks/*.js
mv _next nx
rm -rf nx/static/*/_*Manifest.js
echo "preview/ is ready"
