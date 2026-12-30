#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

mkdir -p build/macos dist
app="dist/tabletalk.app"
version=$(sed -n 's/.*version: "\([^"]*\)".*/\1/p' package.blood)
rm -rf "$app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"

swiftc platform/macos/main.swift \
  -framework Cocoa \
  -framework WebKit \
  -o "$app/Contents/MacOS/tabletalk"

cp dist/web/index.html "$app/Contents/Resources/index.html"
sed "s/@VERSION@/$version/g" platform/macos/Info.plist > "$app/Contents/Info.plist"
codesign --force --deep --sign - "$app"
ditto -c -k --sequesterRsrc --keepParent "$app" dist/tabletalk-macos-arm64.zip
