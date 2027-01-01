#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/tabletalk-app"

mkdir -p "$root/build/macos" "$root/dist"
app="$root/dist/tabletalk.app"
version=$(sed -n 's/.*version: "\([^"]*\)".*/\1/p' package.blood)
rm -rf "$app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"

if [[ "$(uname -s)" == Darwin && -x "$(command -v swiftc || true)" ]]; then
  swiftc platform/macos/main.swift \
    -framework Cocoa \
    -framework WebKit \
    -o "$app/Contents/MacOS/tabletalk"
else
  # Ubuntu CI cannot link Apple's frameworks. The fallback remains a valid
  # macOS app bundle and opens the same self-contained page in the system browser.
  cat > "$app/Contents/MacOS/tabletalk" <<'LAUNCHER'
#!/bin/sh
set -eu
page="$(cd "$(dirname "$0")/../Resources" && pwd)/index.html"
open "$page"
LAUNCHER
  chmod +x "$app/Contents/MacOS/tabletalk"
fi

cp "$root/dist/web/offline.html" "$app/Contents/Resources/index.html"
sed "s/@VERSION@/$version/g" platform/macos/Info.plist > "$app/Contents/Info.plist"
if [[ -f assets/brand/tabletalk-icon.icns ]]; then
  cp assets/brand/tabletalk-icon.icns "$app/Contents/Resources/tabletalk-icon.icns"
fi
if [[ "$(uname -s)" == Darwin && -x "$(command -v codesign || true)" ]]; then
  codesign --force --deep --sign - "$app"
fi
if [[ "$(uname -s)" == Darwin && -x "$(command -v ditto || true)" ]]; then
  ditto -c -k --sequesterRsrc --keepParent "$app" "$root/dist/tabletalk-macos-arm64.zip"
else
  (cd "$root/dist" && zip -qr tabletalk-macos-arm64.zip tabletalk.app)
fi
