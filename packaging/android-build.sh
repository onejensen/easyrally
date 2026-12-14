#!/bin/bash
set -e
cd "$(dirname "$0")/android"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
if [[ -d "$HOME/.gradle/jdks" ]]; then
 jdk=$(find "$HOME/.gradle/jdks" -path '*21*/Contents/Home/bin/java' | head -1)
 if [[ -n "$jdk" ]]; then export JAVA_HOME="${jdk%/bin/java}"; fi
fi
./gradlew assembleDebug bundleRelease
