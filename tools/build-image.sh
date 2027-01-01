#!/usr/bin/env bash
set -euo pipefail
# Keep secrets, source files and local databases outside the Docker build context.
root="$(cd "$(dirname "$0")/.." && pwd)"
binary="${1:?Usage: build-image.sh LINUX_SERVER IMAGE}"
image="${2:?Set an image tag}"
context="$(mktemp -d)"
trap 'rm -rf "$context"' EXIT
cp "$root"/deploy/docker/{Dockerfile,start.sh,.dockerignore} "$context/"
cp "$binary" "$context/tabletalk-server"
cp "$root"/dist/web/{index.html,tabletalk.wasm} "$context/"
cp "$root/tabletalk-admin/dist/index.html" "$context/admin.html"
docker build -t "$image" "$context"
