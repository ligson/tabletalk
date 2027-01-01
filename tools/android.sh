#!/usr/bin/env bash
# A test APK only. Keep the locally generated test identity out of source control.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root/tabletalk-app"
tools=${BUILD_TOOLS:-${ANDROID_HOME}/build-tools/35.0.0}
jar=${ANDROID_JAR:-${ANDROID_HOME}/platforms/android-35/android.jar}
version=$(sed -n 's/.*version: "\([^"]*\)".*/\1/p' package.blood)
IFS=. read -r major minor patch <<< "$version"
code=$((major*1000000+minor*1000+patch))
mkdir -p "$root/build" "$root/dist"
work=$(mktemp -d "$root/build/apk.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
mkdir "$work/assets" "$work/classes"
cp "$root/dist/web/offline.html" "$work/assets/index.html"
javac --release 8 -classpath "$jar" -d "$work/classes" platform/android/MainActivity.java
"$tools/d8" --min-api 26 --lib "$jar" --output "$work" "$work"/classes/org/tabletalk/offline/*.class
"$tools/aapt" package -f -M platform/android/AndroidManifest.xml -S platform/android/res -I "$jar" -A "$work/assets" \
  --version-name "$version" --version-code "$code" -F "$work/base.apk"
(cd "$work" && zip -q base.apk classes.dex)
"$tools/zipalign" -f 4 "$work/base.apk" "$work/aligned.apk"
key="$root/build/android-test.p12"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -storetype PKCS12 -keystore "$key" -storepass android -alias androiddebugkey \
    -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Android Debug,O=Android,C=US"
fi
"$tools/apksigner" sign --ks "$key" --ks-pass pass:android --out "$root/dist/tabletalk-test.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$root/dist/tabletalk-test.apk"
"$tools/aapt" dump badging "$root/dist/tabletalk-test.apk" | grep -E '^(package:|launchable-activity:)'
