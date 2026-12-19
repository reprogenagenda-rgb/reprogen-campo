#!/usr/bin/env bash
set -euo pipefail
SDK="${ANDROID_HOME:?}"
BT="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
mkdir -p out/{classes,dex,assets}
cp index.html out/assets/index.html
"$BT/aapt2" compile --dir android/res -o out/resources.zip
"$BT/aapt2" link -o out/Campo-unsigned.apk -I "$PLATFORM" --manifest android/AndroidManifest.xml -A out/assets out/resources.zip
javac -source 8 -target 8 -bootclasspath "$PLATFORM" -d out/classes android/*.java
"$BT/d8" --lib "$PLATFORM" --min-api 26 --output out/dex $(find out/classes -name '*.class')
(cd out/dex && zip -q ../Campo-unsigned.apk classes.dex)
"$BT/aapt" dump badging out/Campo-unsigned.apk | head -n 15 || true
