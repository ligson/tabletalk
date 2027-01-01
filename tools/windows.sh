#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/tabletalk-app"
mkdir -p "$root/build/windows" "$root/dist"
cp platform/windows/{main.go,go.mod,go.sum} "$root/build/windows/"
cp "$root/dist/web/offline.html" "$root/build/windows/index.html"
cd "$root/build/windows"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -mod=readonly -trimpath -buildvcs=false -ldflags="-s -w -H=windowsgui" -o "$root/dist/tabletalk.exe" .
