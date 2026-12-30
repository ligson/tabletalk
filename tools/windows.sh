#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/windows dist
cp platform/windows/{main.go,go.mod,go.sum} dist/web/index.html build/windows/
cd build/windows
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -mod=readonly -trimpath -buildvcs=false -ldflags="-s -w -H=windowsgui" -o ../../dist/tabletalk.exe .
