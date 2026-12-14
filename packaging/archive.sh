#!/bin/bash
set -eu
cd "$(dirname "$0")"
node verify.cjs
cd out
mkdir -p builds
cp ../android/app/build/outputs/apk/debug/app-debug.apk builds/EasyRally-Android-debug.apk
cp ../android/app/build/outputs/bundle/release/app-release.aab builds/EasyRally-Android-unsigned.aab
for n in darwin-arm64 darwin-x64 win32-x64; do
 zip -q -1 -yr -FS "builds/EasyRally-$n.zip" "EasyRally-$n"
done
tar -czf builds/EasyRally-linux-x64.tar.gz EasyRally-linux-x64
ditto -c -k --keepParent ios/Build/Products/Debug-iphonesimulator/App.app builds/EasyRally-iOS-simulator.zip
cd builds
shasum -a 256 EasyRally* > SHA256SUMS
